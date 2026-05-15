// ============================================================
// Gmail Adapter — Google Gmail API integration
// ============================================================
// This is the real Gmail adapter using the googleapis library.
// Requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET env vars.
// Currently a structural implementation ready for OAuth hookup.

import {
  EmailProvider,
  EmailProviderId,
  EmailAccount,
  Email,
  ListOptions,
  ListResult,
  Draft,
  EmailAddress,
  Label,
  Folder,
} from './types';

export class GmailAdapter implements EmailProvider {
  readonly providerId: EmailProviderId = 'gmail';

  private getAuth(account: EmailAccount) {
    // In production: create OAuth2 client with account tokens
    const { google } = require('googleapis');
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      `${process.env.NEXTAUTH_URL}/api/auth/callback/google`
    );
    oauth2Client.setCredentials({
      access_token: account.accessToken,
      refresh_token: account.refreshToken,
    });
    return google.gmail({ version: 'v1', auth: oauth2Client });
  }

  async getMessages(account: EmailAccount, options: ListOptions): Promise<ListResult> {
    const gmail = this.getAuth(account);
    const query = this.buildQuery(options);

    const res = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: options.maxResults || 20,
      pageToken: options.pageToken,
    });

    const messages = res.data.messages || [];
    const emails: Email[] = await Promise.all(
      messages.map((msg: { id: string }) => this.getMessage(account, msg.id))
    );

    return {
      emails,
      nextPageToken: res.data.nextPageToken,
      totalCount: res.data.resultSizeEstimate,
    };
  }

  async getMessage(account: EmailAccount, messageId: string): Promise<Email> {
    const gmail = this.getAuth(account);
    const res = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full',
    });

    return this.parseMessage(res.data, account);
  }

  async searchMessages(account: EmailAccount, query: string, maxResults = 20): Promise<Email[]> {
    const result = await this.getMessages(account, { query, maxResults });
    return result.emails;
  }

  async sendMessage(account: EmailAccount, draft: Draft): Promise<{ id: string }> {
    const gmail = this.getAuth(account);
    const raw = this.buildRawMessage(draft, account.email);

    const res = await gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw },
    });

    return { id: res.data.id };
  }

  async replyToMessage(account: EmailAccount, messageId: string, draft: Draft): Promise<{ id: string }> {
    const gmail = this.getAuth(account);
    const original = await this.getMessage(account, messageId);
    const raw = this.buildRawMessage(
      { ...draft, subject: `Re: ${original.subject}`, inReplyTo: messageId, threadId: original.threadId },
      account.email
    );

    const res = await gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw, threadId: original.threadId },
    });

    return { id: res.data.id };
  }

  async forwardMessage(account: EmailAccount, messageId: string, to: EmailAddress[]): Promise<{ id: string }> {
    const original = await this.getMessage(account, messageId);
    return this.sendMessage(account, {
      to,
      subject: `Fwd: ${original.subject}`,
      body: `---------- Forwarded message ----------\nFrom: ${original.from.email}\nDate: ${original.date}\nSubject: ${original.subject}\n\n${original.body}`,
    });
  }

  async markAsRead(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: ['UNREAD'] },
    });
  }

  async markAsUnread(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: ['UNREAD'] },
    });
  }

  async starMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: ['STARRED'] },
    });
  }

  async unstarMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: ['STARRED'] },
    });
  }

  async archiveMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: ['INBOX'] },
    });
  }

  async deleteMessage(account: EmailAccount, messageId: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.trash({ userId: 'me', id: messageId });
  }

  async moveMessage(account: EmailAccount, messageId: string, folder: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: [folder] },
    });
  }

  async addLabel(account: EmailAccount, messageId: string, label: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: [label] },
    });
  }

  async removeLabel(account: EmailAccount, messageId: string, label: string): Promise<void> {
    const gmail = this.getAuth(account);
    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: [label] },
    });
  }

  async getLabels(account: EmailAccount): Promise<Label[]> {
    const gmail = this.getAuth(account);
    const res = await gmail.users.labels.list({ userId: 'me' });

    return (res.data.labels || []).map((l: { id: string; name: string; type: string }) => ({
      id: l.id,
      name: l.name,
      type: l.type === 'system' ? 'system' : 'user',
    }));
  }

  async getFolders(account: EmailAccount): Promise<Folder[]> {
    const labels = await this.getLabels(account);
    const systemFolders = ['INBOX', 'SENT', 'DRAFT', 'TRASH', 'SPAM'];
    const folderTypeMap: Record<string, Folder['type']> = {
      INBOX: 'inbox', SENT: 'sent', DRAFT: 'drafts', TRASH: 'trash', SPAM: 'spam',
    };

    return labels
      .filter((l) => systemFolders.includes(l.id))
      .map((l) => ({
        id: l.id,
        name: l.name,
        path: l.id,
        unreadCount: 0,
        totalCount: 0,
        type: folderTypeMap[l.id] || 'custom',
      }));
  }

  // --- Private helpers ---

  private buildQuery(options: ListOptions): string {
    const parts: string[] = [];
    if (options.query) parts.push(options.query);
    if (options.folder === 'inbox') parts.push('in:inbox');
    if (options.folder === 'sent') parts.push('in:sent');
    if (options.folder === 'trash') parts.push('in:trash');
    if (options.folder === 'spam') parts.push('in:spam');
    if (options.label) parts.push(`label:${options.label}`);
    if (!options.includeSpam) parts.push('-in:spam -in:trash');
    return parts.join(' ');
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private parseMessage(data: any, account: EmailAccount): Email {
    const headers = data.payload?.headers || [];
    const getHeader = (name: string) =>
      headers.find((h: { name: string }) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

    const from = this.parseEmailAddress(getHeader('From'));
    const to = getHeader('To').split(',').map((a: string) => this.parseEmailAddress(a.trim()));

    let body = '';
    if (data.payload?.body?.data) {
      body = Buffer.from(data.payload.body.data, 'base64').toString('utf-8');
    } else if (data.payload?.parts) {
      const textPart = data.payload.parts.find(
        (p: { mimeType: string }) => p.mimeType === 'text/plain'
      );
      if (textPart?.body?.data) {
        body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
      }
    }

    return {
      id: data.id,
      threadId: data.threadId,
      accountId: account.id,
      provider: 'gmail',
      from,
      to,
      subject: getHeader('Subject'),
      snippet: data.snippet || '',
      body,
      date: new Date(parseInt(data.internalDate)).toISOString(),
      isRead: !data.labelIds?.includes('UNREAD'),
      isStarred: data.labelIds?.includes('STARRED') || false,
      labels: data.labelIds || [],
      folder: data.labelIds?.includes('INBOX') ? 'inbox' : 'sent',
      attachments: [],
    };
  }

  private parseEmailAddress(raw: string): EmailAddress {
    const match = raw.match(/^(.+?)\s*<(.+?)>$/);
    if (match) return { name: match[1].trim().replace(/"/g, ''), email: match[2] };
    return { email: raw.trim() };
  }

  private buildRawMessage(draft: Draft, fromEmail: string): string {
    const lines = [
      `From: ${fromEmail}`,
      `To: ${draft.to.map((t) => t.name ? `"${t.name}" <${t.email}>` : t.email).join(', ')}`,
      `Subject: ${draft.subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      '',
      draft.body,
    ];
    if (draft.cc?.length) {
      lines.splice(2, 0, `Cc: ${draft.cc.map((c) => c.email).join(', ')}`);
    }
    return Buffer.from(lines.join('\r\n')).toString('base64url');
  }
}
