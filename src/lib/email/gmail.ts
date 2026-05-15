// ============================================================
// Gmail Provider Adapter — Google Gmail API v1 integration
// Implements the EmailProvider interface for Gmail accounts
// ============================================================

import { google, gmail_v1 } from 'googleapis';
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
  Attachment,
} from './types';

function getGmailClient(account: EmailAccount): gmail_v1.Gmail {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  auth.setCredentials({
    access_token: account.accessToken,
    refresh_token: account.refreshToken,
  });
  return google.gmail({ version: 'v1', auth });
}

function parseEmailAddress(raw: string): EmailAddress {
  const match = raw.match(/^(.+?)\s*<(.+?)>$/);
  if (match) return { name: match[1].trim().replace(/"/g, ''), email: match[2] };
  return { email: raw.trim() };
}

function getHeader(headers: gmail_v1.Schema$MessagePartHeader[], name: string): string {
  const header = headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return header?.value || '';
}

function decodeBase64Url(data: string): string {
  const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
  try {
    return Buffer.from(base64, 'base64').toString('utf-8');
  } catch {
    return '';
  }
}

function extractBody(payload: gmail_v1.Schema$MessagePart): { text: string; html: string } {
  let text = '';
  let html = '';

  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    text = decodeBase64Url(payload.body.data);
  } else if (payload.mimeType === 'text/html' && payload.body?.data) {
    html = decodeBase64Url(payload.body.data);
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      const result = extractBody(part);
      if (result.text) text = result.text;
      if (result.html) html = result.html;
    }
  }

  return { text, html };
}

function extractAttachments(payload: gmail_v1.Schema$MessagePart, messageId: string): Attachment[] {
  const attachments: Attachment[] = [];

  if (payload.filename && payload.body?.attachmentId) {
    attachments.push({
      id: payload.body.attachmentId,
      filename: payload.filename,
      mimeType: payload.mimeType || 'application/octet-stream',
      size: payload.body.size || 0,
      url: `/api/emails/${messageId}/attachments/${payload.body.attachmentId}`,
    });
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      attachments.push(...extractAttachments(part, messageId));
    }
  }

  return attachments;
}

function parseGmailMessage(msg: gmail_v1.Schema$Message, accountId: string): Email {
  const headers = msg.payload?.headers || [];
  const from = parseEmailAddress(getHeader(headers, 'From'));
  const toRaw = getHeader(headers, 'To');
  const ccRaw = getHeader(headers, 'Cc');
  const to = toRaw ? toRaw.split(',').map((a) => parseEmailAddress(a.trim())) : [];
  const cc = ccRaw ? ccRaw.split(',').map((a) => parseEmailAddress(a.trim())) : undefined;
  const subject = getHeader(headers, 'Subject') || '(No Subject)';
  const date = getHeader(headers, 'Date');
  const { text, html } = msg.payload ? extractBody(msg.payload) : { text: '', html: '' };
  const attachments = msg.payload ? extractAttachments(msg.payload, msg.id || '') : [];
  const labelIds = msg.labelIds || [];

  return {
    id: msg.id || '',
    threadId: msg.threadId || undefined,
    accountId,
    provider: 'gmail',
    from,
    to,
    cc,
    subject,
    snippet: msg.snippet || '',
    body: text || html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
    bodyHtml: html || undefined,
    date: date ? new Date(date).toISOString() : new Date().toISOString(),
    isRead: !labelIds.includes('UNREAD'),
    isStarred: labelIds.includes('STARRED'),
    labels: labelIds.filter((l) => !['UNREAD', 'STARRED', 'IMPORTANT'].includes(l)),
    folder: labelIds.includes('INBOX')
      ? 'inbox'
      : labelIds.includes('SENT')
        ? 'sent'
        : labelIds.includes('DRAFT')
          ? 'drafts'
          : labelIds.includes('TRASH')
            ? 'trash'
            : labelIds.includes('SPAM')
              ? 'spam'
              : 'archive',
    attachments,
  };
}

function folderToGmailLabel(folder: string): string {
  const map: Record<string, string> = {
    inbox: 'INBOX',
    sent: 'SENT',
    drafts: 'DRAFT',
    trash: 'TRASH',
    spam: 'SPAM',
    starred: 'STARRED',
    important: 'IMPORTANT',
  };
  return map[folder] || folder;
}

function buildRawMessage(draft: Draft, from: string): string {
  const lines = [
    `From: ${from}`,
    `To: ${draft.to.map((a) => (a.name ? `${a.name} <${a.email}>` : a.email)).join(', ')}`,
  ];

  if (draft.cc?.length) {
    lines.push(`Cc: ${draft.cc.map((a) => (a.name ? `${a.name} <${a.email}>` : a.email)).join(', ')}`);
  }

  lines.push(`Subject: ${draft.subject}`);
  lines.push('MIME-Version: 1.0');
  lines.push('Content-Type: text/plain; charset="UTF-8"');

  if (draft.inReplyTo) {
    lines.push(`In-Reply-To: ${draft.inReplyTo}`);
    lines.push(`References: ${draft.inReplyTo}`);
  }

  lines.push('');
  lines.push(draft.body);

  const raw = lines.join('\r\n');
  return Buffer.from(raw).toString('base64url');
}

export class GmailProvider implements EmailProvider {
  readonly providerId: EmailProviderId = 'gmail';

  async getMessages(account: EmailAccount, options: ListOptions): Promise<ListResult> {
    const gmail = getGmailClient(account);
    const labelIds: string[] = [];
    let q = options.query || '';

    if (options.folder) {
      labelIds.push(folderToGmailLabel(options.folder));
    }

    if (options.label) {
      labelIds.push(options.label);
    }

    const response = await gmail.users.messages.list({
      userId: 'me',
      maxResults: options.maxResults || 20,
      pageToken: options.pageToken || undefined,
      labelIds: labelIds.length > 0 ? labelIds : undefined,
      q: q || undefined,
      includeSpamTrash: options.includeSpam || false,
    });

    const messages = response.data.messages || [];
    const emails: Email[] = [];

    // Fetch full message data for each (batch for performance)
    const batchSize = 10;
    for (let i = 0; i < messages.length; i += batchSize) {
      const batch = messages.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map((m) =>
          gmail.users.messages.get({
            userId: 'me',
            id: m.id!,
            format: 'full',
          })
        )
      );
      emails.push(...results.map((r) => parseGmailMessage(r.data, account.id)));
    }

    return {
      emails,
      nextPageToken: response.data.nextPageToken || undefined,
      totalCount: response.data.resultSizeEstimate || emails.length,
    };
  }

  async getMessage(account: EmailAccount, messageId: string): Promise<Email> {
    const gmail = getGmailClient(account);
    const response = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full',
    });
    return parseGmailMessage(response.data, account.id);
  }

  async searchMessages(account: EmailAccount, query: string, maxResults = 20): Promise<Email[]> {
    const result = await this.getMessages(account, { query, maxResults });
    return result.emails;
  }

  async sendMessage(account: EmailAccount, draft: Draft): Promise<{ id: string }> {
    const gmail = getGmailClient(account);
    const raw = buildRawMessage(draft, account.email);

    const response = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw,
        threadId: draft.threadId || undefined,
      },
    });

    return { id: response.data.id || '' };
  }

  async replyToMessage(account: EmailAccount, messageId: string, draft: Draft): Promise<{ id: string }> {
    const original = await this.getMessage(account, messageId);
    return this.sendMessage(account, {
      ...draft,
      subject: draft.subject || `Re: ${original.subject}`,
      inReplyTo: messageId,
      threadId: original.threadId,
    });
  }

  async forwardMessage(account: EmailAccount, messageId: string, to: EmailAddress[]): Promise<{ id: string }> {
    const original = await this.getMessage(account, messageId);
    return this.sendMessage(account, {
      to,
      subject: `Fwd: ${original.subject}`,
      body: `---------- Forwarded message ----------\nFrom: ${original.from.name || original.from.email}\nDate: ${original.date}\nSubject: ${original.subject}\n\n${original.body}`,
    });
  }

  async markAsRead(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: ['UNREAD'] },
    });
  }

  async markAsUnread(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: ['UNREAD'] },
    });
  }

  async starMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: ['STARRED'] },
    });
  }

  async unstarMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: ['STARRED'] },
    });
  }

  async archiveMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: ['INBOX'] },
    });
  }

  async deleteMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.trash({ userId: 'me', id: messageId });
  }

  async moveMessage(account: EmailAccount, messageId: string, folder: string): Promise<void> {
    const gmail = getGmailClient(account);
    const targetLabel = folderToGmailLabel(folder);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: {
        addLabelIds: [targetLabel],
        removeLabelIds: ['INBOX'],
      },
    });
  }

  async addLabel(account: EmailAccount, messageId: string, label: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: [label] },
    });
  }

  async removeLabel(account: EmailAccount, messageId: string, label: string): Promise<void> {
    const gmail = getGmailClient(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: [label] },
    });
  }

  async getLabels(account: EmailAccount): Promise<Label[]> {
    const gmail = getGmailClient(account);
    const response = await gmail.users.labels.list({ userId: 'me' });
    const labels = response.data.labels || [];

    return labels
      .filter((l) => l.type === 'user' || ['INBOX', 'SENT', 'DRAFT', 'TRASH', 'SPAM', 'STARRED'].includes(l.id || ''))
      .map((l) => ({
        id: l.id || '',
        name: l.name || '',
        color: l.color?.backgroundColor || undefined,
        type: l.type === 'system' ? 'system' as const : 'user' as const,
      }));
  }

  async getFolders(account: EmailAccount): Promise<Folder[]> {
    const labels = await this.getLabels(account);
    const systemFolders: Folder[] = [
      { id: 'INBOX', name: 'Inbox', path: 'INBOX', unreadCount: 0, totalCount: 0, type: 'inbox' },
      { id: 'SENT', name: 'Sent', path: 'SENT', unreadCount: 0, totalCount: 0, type: 'sent' },
      { id: 'DRAFT', name: 'Drafts', path: 'DRAFT', unreadCount: 0, totalCount: 0, type: 'drafts' },
      { id: 'TRASH', name: 'Trash', path: 'TRASH', unreadCount: 0, totalCount: 0, type: 'trash' },
      { id: 'SPAM', name: 'Spam', path: 'SPAM', unreadCount: 0, totalCount: 0, type: 'spam' },
    ];

    const userFolders = labels
      .filter((l) => l.type === 'user')
      .map((l) => ({
        id: l.id,
        name: l.name,
        path: l.id,
        unreadCount: 0,
        totalCount: 0,
        type: 'custom' as const,
      }));

    return [...systemFolders, ...userFolders];
  }
}
