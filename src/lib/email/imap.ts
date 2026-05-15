// ============================================================
// IMAP Provider Adapter — Generic IMAP/SMTP integration
// Supports Yahoo, AOL, and any standard IMAP server
// ============================================================

import { ImapFlow } from 'imapflow';
import nodemailer from 'nodemailer';
import {
  EmailProvider,
  EmailProviderId,
  EmailAccount,
  Email,
  EmailAddress,
  ListOptions,
  ListResult,
  Draft,
  Label,
  Folder,
} from './types';

// Known IMAP configurations
const KNOWN_CONFIGS: Record<string, { imap: { host: string; port: number }; smtp: { host: string; port: number } }> = {
  'yahoo.com': {
    imap: { host: 'imap.mail.yahoo.com', port: 993 },
    smtp: { host: 'smtp.mail.yahoo.com', port: 465 },
  },
  'aol.com': {
    imap: { host: 'imap.aol.com', port: 993 },
    smtp: { host: 'smtp.aol.com', port: 465 },
  },
  'outlook.com': {
    imap: { host: 'outlook.office365.com', port: 993 },
    smtp: { host: 'smtp.office365.com', port: 587 },
  },
  'hotmail.com': {
    imap: { host: 'outlook.office365.com', port: 993 },
    smtp: { host: 'smtp.office365.com', port: 587 },
  },
};

function getConfigForEmail(email: string) {
  const domain = email.split('@')[1]?.toLowerCase();
  return KNOWN_CONFIGS[domain] || null;
}

function parseAddress(raw: { name?: string; address?: string }): EmailAddress {
  return { name: raw.name || undefined, email: raw.address || '' };
}

async function createImapClient(account: EmailAccount): Promise<ImapFlow> {
  const config = account.imapConfig || getConfigForEmail(account.email)?.imap;
  if (!config) throw new Error(`No IMAP config for ${account.email}`);

  const client = new ImapFlow({
    host: 'host' in config ? config.host : '',
    port: 'port' in config ? config.port : 993,
    secure: true,
    auth: {
      user: account.email,
      pass: account.accessToken,
    },
    logger: false,
  });

  await client.connect();
  return client;
}

function createSmtpTransport(account: EmailAccount) {
  const config = account.imapConfig
    ? { host: account.imapConfig.smtpHost, port: account.imapConfig.smtpPort }
    : getConfigForEmail(account.email)?.smtp;

  if (!config) throw new Error(`No SMTP config for ${account.email}`);

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: account.email,
      pass: account.accessToken,
    },
  });
}

export class IMAPProvider implements EmailProvider {
  readonly providerId: EmailProviderId = 'imap';

  async getMessages(account: EmailAccount, options: ListOptions): Promise<ListResult> {
    const client = await createImapClient(account);

    try {
      const mailbox = options.folder || 'INBOX';
      const lock = await client.getMailboxLock(mailbox);

      try {
        const maxResults = options.maxResults || 20;
        const emails: Email[] = [];

        // Fetch recent messages
        const totalMessages = (client.mailbox && typeof client.mailbox === 'object' && 'exists' in client.mailbox) ? (client.mailbox as { exists: number }).exists : 0;
        const startSeq = Math.max(1, totalMessages - maxResults + 1);

        if (options.query) {
          // IMAP SEARCH
          const results = await client.search({
            or: [
              { subject: options.query },
              { from: options.query },
              { body: options.query },
            ],
          });

          const uids = (Array.isArray(results) ? results : []).slice(-maxResults);
          for await (const msg of client.fetch(uids, {
            envelope: true,
            bodyStructure: true,
            flags: true,
            uid: true,
            source: { maxLength: 50000 },
          })) {
            emails.push(this.parseImapMessage(msg, account.id, mailbox));
          }
        } else {
          // Fetch by sequence range
          const range = `${startSeq}:*`;
          for await (const msg of client.fetch(range, {
            envelope: true,
            bodyStructure: true,
            flags: true,
            uid: true,
            source: { maxLength: 50000 },
          })) {
            emails.push(this.parseImapMessage(msg, account.id, mailbox));
          }
        }

        // Sort by date descending
        emails.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return { emails: emails.slice(0, maxResults), totalCount: totalMessages };
      } finally {
        lock.release();
      }
    } finally {
      await client.logout();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private parseImapMessage(msg: any, accountId: string, folder: string): Email {
    const envelope = msg.envelope || {};
    const from = envelope.from?.[0] ? parseAddress(envelope.from[0]) : { email: 'unknown' };
    const to = (envelope.to || []).map(parseAddress);
    const cc = envelope.cc?.length ? envelope.cc.map(parseAddress) : undefined;
    const flags = msg.flags || new Set();

    // Extract body from source if available
    let body = '';
    if (msg.source) {
      const source = msg.source.toString('utf-8');
      // Simple body extraction — find blank line after headers
      const bodyStart = source.indexOf('\r\n\r\n');
      if (bodyStart >= 0) {
        body = source.slice(bodyStart + 4).trim();
      }
    }

    return {
      id: String(msg.uid),
      threadId: envelope.messageId || undefined,
      accountId,
      provider: 'imap',
      from,
      to,
      cc,
      subject: envelope.subject || '(No Subject)',
      snippet: body.slice(0, 150).replace(/\s+/g, ' '),
      body,
      date: envelope.date ? new Date(envelope.date).toISOString() : new Date().toISOString(),
      isRead: flags.has('\\Seen'),
      isStarred: flags.has('\\Flagged'),
      labels: [],
      folder: this.normalizeFolder(folder),
      attachments: [],
    };
  }

  private normalizeFolder(folder: string): string {
    const lower = folder.toLowerCase();
    if (lower === 'inbox') return 'inbox';
    if (lower.includes('sent')) return 'sent';
    if (lower.includes('draft')) return 'drafts';
    if (lower.includes('trash') || lower.includes('deleted')) return 'trash';
    if (lower.includes('spam') || lower.includes('junk')) return 'spam';
    if (lower.includes('archive')) return 'archive';
    return 'custom';
  }

  async getMessage(account: EmailAccount, messageId: string): Promise<Email> {
    const client = await createImapClient(account);

    try {
      const lock = await client.getMailboxLock('INBOX');

      try {
        const uid = parseInt(messageId, 10);
        let email: Email | null = null;

        for await (const msg of client.fetch([uid], {
          envelope: true,
          bodyStructure: true,
          flags: true,
          uid: true,
          source: true,
        })) {
          email = this.parseImapMessage(msg, account.id, 'INBOX');
        }

        if (!email) throw new Error(`Message not found: ${messageId}`);
        return email;
      } finally {
        lock.release();
      }
    } finally {
      await client.logout();
    }
  }

  async searchMessages(account: EmailAccount, query: string, maxResults = 20): Promise<Email[]> {
    const result = await this.getMessages(account, { query, maxResults });
    return result.emails;
  }

  async sendMessage(account: EmailAccount, draft: Draft): Promise<{ id: string }> {
    const transport = createSmtpTransport(account);

    const info = await transport.sendMail({
      from: account.email,
      to: draft.to.map((a) => (a.name ? `${a.name} <${a.email}>` : a.email)).join(', '),
      cc: draft.cc?.map((a) => a.email).join(', '),
      bcc: draft.bcc?.map((a) => a.email).join(', '),
      subject: draft.subject,
      text: draft.body,
      html: draft.bodyHtml || undefined,
    });

    return { id: info.messageId || `sent-${Date.now()}` };
  }

  async replyToMessage(account: EmailAccount, messageId: string, draft: Draft): Promise<{ id: string }> {
    const original = await this.getMessage(account, messageId);
    return this.sendMessage(account, {
      ...draft,
      subject: `Re: ${original.subject}`,
      inReplyTo: messageId,
    });
  }

  async forwardMessage(account: EmailAccount, messageId: string, to: EmailAddress[]): Promise<{ id: string }> {
    const original = await this.getMessage(account, messageId);
    return this.sendMessage(account, {
      to,
      subject: `Fwd: ${original.subject}`,
      body: `---------- Forwarded ----------\nFrom: ${original.from.email}\nSubject: ${original.subject}\n\n${original.body}`,
    });
  }

  private async modifyFlags(account: EmailAccount, messageId: string, add: string[], remove: string[]): Promise<void> {
    const client = await createImapClient(account);
    try {
      const lock = await client.getMailboxLock('INBOX');
      try {
        const uid = parseInt(messageId, 10);
        if (add.length) await client.messageFlagsAdd([uid], add, { uid: true });
        if (remove.length) await client.messageFlagsRemove([uid], remove, { uid: true });
      } finally {
        lock.release();
      }
    } finally {
      await client.logout();
    }
  }

  async markAsRead(account: EmailAccount, messageId: string): Promise<void> {
    await this.modifyFlags(account, messageId, ['\\Seen'], []);
  }

  async markAsUnread(account: EmailAccount, messageId: string): Promise<void> {
    await this.modifyFlags(account, messageId, [], ['\\Seen']);
  }

  async starMessage(account: EmailAccount, messageId: string): Promise<void> {
    await this.modifyFlags(account, messageId, ['\\Flagged'], []);
  }

  async unstarMessage(account: EmailAccount, messageId: string): Promise<void> {
    await this.modifyFlags(account, messageId, [], ['\\Flagged']);
  }

  async archiveMessage(account: EmailAccount, messageId: string): Promise<void> {
    await this.moveMessage(account, messageId, 'Archive');
  }

  async deleteMessage(account: EmailAccount, messageId: string): Promise<void> {
    await this.modifyFlags(account, messageId, ['\\Deleted'], []);
    const client = await createImapClient(account);
    try {
      const lock = await client.getMailboxLock('INBOX');
      try { await client.messageDelete([parseInt(messageId, 10)], { uid: true }); }
      finally { lock.release(); }
    } finally {
      await client.logout();
    }
  }

  async moveMessage(account: EmailAccount, messageId: string, folder: string): Promise<void> {
    const client = await createImapClient(account);
    try {
      const lock = await client.getMailboxLock('INBOX');
      try {
        await client.messageMove([parseInt(messageId, 10)], folder, { uid: true });
      } finally {
        lock.release();
      }
    } finally {
      await client.logout();
    }
  }

  // IMAP doesn't have labels — these are no-ops
  async addLabel(): Promise<void> {}
  async removeLabel(): Promise<void> {}

  async getLabels(): Promise<Label[]> {
    return [];
  }

  async getFolders(account: EmailAccount): Promise<Folder[]> {
    const client = await createImapClient(account);
    try {
      const mailboxes = await client.list();
      return mailboxes.map((mb) => ({
        id: mb.path,
        name: mb.name,
        path: mb.path,
        unreadCount: 0,
        totalCount: 0,
        type: this.normalizeFolder(mb.path) as Folder['type'],
      }));
    } finally {
      await client.logout();
    }
  }
}
