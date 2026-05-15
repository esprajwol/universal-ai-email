// ============================================================
// Outlook Provider Adapter — Microsoft Graph API integration
// Implements the EmailProvider interface for Office 365
// ============================================================

import { Client } from '@microsoft/microsoft-graph-client';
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

interface GraphMessage {
  id: string;
  conversationId?: string;
  subject?: string;
  bodyPreview?: string;
  body?: { contentType: string; content: string };
  from?: { emailAddress: { name?: string; address: string } };
  toRecipients?: Array<{ emailAddress: { name?: string; address: string } }>;
  ccRecipients?: Array<{ emailAddress: { name?: string; address: string } }>;
  receivedDateTime?: string;
  isRead?: boolean;
  flag?: { flagStatus: string };
  categories?: string[];
  hasAttachments?: boolean;
  parentFolderId?: string;
  attachments?: Array<{
    id: string;
    name: string;
    contentType: string;
    size: number;
  }>;
}

interface GraphFolder {
  id: string;
  displayName: string;
  unreadItemCount: number;
  totalItemCount: number;
}

function getGraphClient(account: EmailAccount): Client {
  return Client.init({
    authProvider: (done) => {
      done(null, account.accessToken);
    },
  });
}

function parseGraphAddress(addr: { emailAddress: { name?: string; address: string } }): EmailAddress {
  return {
    name: addr.emailAddress.name || undefined,
    email: addr.emailAddress.address,
  };
}

function parseGraphMessage(msg: GraphMessage, accountId: string): Email {
  const from = msg.from ? parseGraphAddress(msg.from) : { email: 'unknown' };
  const to = (msg.toRecipients || []).map(parseGraphAddress);
  const cc = msg.ccRecipients?.length ? msg.ccRecipients.map(parseGraphAddress) : undefined;

  const bodyText =
    msg.body?.contentType === 'text'
      ? msg.body.content
      : (msg.body?.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  return {
    id: msg.id,
    threadId: msg.conversationId || undefined,
    accountId,
    provider: 'outlook',
    from,
    to,
    cc,
    subject: msg.subject || '(No Subject)',
    snippet: msg.bodyPreview || '',
    body: bodyText,
    bodyHtml: msg.body?.contentType === 'html' ? msg.body.content : undefined,
    date: msg.receivedDateTime || new Date().toISOString(),
    isRead: msg.isRead || false,
    isStarred: msg.flag?.flagStatus === 'flagged',
    labels: msg.categories || [],
    folder: 'inbox',
    attachments: (msg.attachments || []).map((att) => ({
      id: att.id,
      filename: att.name,
      mimeType: att.contentType,
      size: att.size,
    })),
  };
}

function folderTypeFromName(name: string): Folder['type'] {
  const lower = name.toLowerCase();
  if (lower === 'inbox') return 'inbox';
  if (lower.includes('sent')) return 'sent';
  if (lower.includes('draft')) return 'drafts';
  if (lower.includes('trash') || lower.includes('deleted')) return 'trash';
  if (lower.includes('junk') || lower.includes('spam')) return 'spam';
  if (lower.includes('archive')) return 'archive';
  return 'custom';
}

export class OutlookProvider implements EmailProvider {
  readonly providerId: EmailProviderId = 'outlook';

  async getMessages(account: EmailAccount, options: ListOptions): Promise<ListResult> {
    const client = getGraphClient(account);
    const maxResults = options.maxResults || 20;

    let request = client
      .api('/me/messages')
      .top(maxResults)
      .select('id,subject,bodyPreview,from,toRecipients,ccRecipients,receivedDateTime,isRead,flag,categories,hasAttachments,conversationId')
      .orderby('receivedDateTime desc');

    if (options.query) {
      request = request.filter(`contains(subject,'${options.query}') or contains(body/content,'${options.query}')`);
    }

    if (options.pageToken) {
      request = request.skip(parseInt(options.pageToken, 10));
    }

    const response = await request.get();
    const messages: GraphMessage[] = response.value || [];

    return {
      emails: messages.map((m) => parseGraphMessage(m, account.id)),
      nextPageToken: response['@odata.nextLink']
        ? String(messages.length + (options.pageToken ? parseInt(options.pageToken, 10) : 0))
        : undefined,
      totalCount: response['@odata.count'] || messages.length,
    };
  }

  async getMessage(account: EmailAccount, messageId: string): Promise<Email> {
    const client = getGraphClient(account);
    const msg: GraphMessage = await client
      .api(`/me/messages/${messageId}`)
      .select('id,subject,body,bodyPreview,from,toRecipients,ccRecipients,receivedDateTime,isRead,flag,categories,hasAttachments,conversationId')
      .expand('attachments')
      .get();

    return parseGraphMessage(msg, account.id);
  }

  async searchMessages(account: EmailAccount, query: string, maxResults = 20): Promise<Email[]> {
    const client = getGraphClient(account);
    const response = await client
      .api('/me/messages')
      .search(`"${query}"`)
      .top(maxResults)
      .select('id,subject,bodyPreview,from,toRecipients,receivedDateTime,isRead,flag,categories,hasAttachments')
      .get();

    return (response.value || []).map((m: GraphMessage) => parseGraphMessage(m, account.id));
  }

  async sendMessage(account: EmailAccount, draft: Draft): Promise<{ id: string }> {
    const client = getGraphClient(account);

    const message = {
      subject: draft.subject,
      body: { contentType: 'text', content: draft.body },
      toRecipients: draft.to.map((a) => ({
        emailAddress: { name: a.name, address: a.email },
      })),
      ccRecipients: draft.cc?.map((a) => ({
        emailAddress: { name: a.name, address: a.email },
      })),
    };

    await client.api('/me/sendMail').post({ message, saveToSentItems: true });
    return { id: `sent-${Date.now()}` };
  }

  async replyToMessage(account: EmailAccount, messageId: string, draft: Draft): Promise<{ id: string }> {
    const client = getGraphClient(account);
    await client.api(`/me/messages/${messageId}/reply`).post({
      comment: draft.body,
    });
    return { id: `reply-${Date.now()}` };
  }

  async forwardMessage(account: EmailAccount, messageId: string, to: EmailAddress[]): Promise<{ id: string }> {
    const client = getGraphClient(account);
    await client.api(`/me/messages/${messageId}/forward`).post({
      toRecipients: to.map((a) => ({
        emailAddress: { name: a.name, address: a.email },
      })),
    });
    return { id: `fwd-${Date.now()}` };
  }

  async markAsRead(account: EmailAccount, messageId: string): Promise<void> {
    const client = getGraphClient(account);
    await client.api(`/me/messages/${messageId}`).patch({ isRead: true });
  }

  async markAsUnread(account: EmailAccount, messageId: string): Promise<void> {
    const client = getGraphClient(account);
    await client.api(`/me/messages/${messageId}`).patch({ isRead: false });
  }

  async starMessage(account: EmailAccount, messageId: string): Promise<void> {
    const client = getGraphClient(account);
    await client.api(`/me/messages/${messageId}`).patch({ flag: { flagStatus: 'flagged' } });
  }

  async unstarMessage(account: EmailAccount, messageId: string): Promise<void> {
    const client = getGraphClient(account);
    await client.api(`/me/messages/${messageId}`).patch({ flag: { flagStatus: 'notFlagged' } });
  }

  async archiveMessage(account: EmailAccount, messageId: string): Promise<void> {
    const client = getGraphClient(account);
    const folders = await client.api('/me/mailFolders').filter("displayName eq 'Archive'").get();
    const archiveId = folders.value?.[0]?.id;
    if (archiveId) {
      await client.api(`/me/messages/${messageId}/move`).post({ destinationId: archiveId });
    }
  }

  async deleteMessage(account: EmailAccount, messageId: string): Promise<void> {
    const client = getGraphClient(account);
    await client.api(`/me/messages/${messageId}`).delete();
  }

  async moveMessage(account: EmailAccount, messageId: string, folder: string): Promise<void> {
    const client = getGraphClient(account);
    const folders = await client.api('/me/mailFolders').filter(`displayName eq '${folder}'`).get();
    const folderId = folders.value?.[0]?.id;
    if (folderId) {
      await client.api(`/me/messages/${messageId}/move`).post({ destinationId: folderId });
    }
  }

  async addLabel(account: EmailAccount, messageId: string, label: string): Promise<void> {
    const client = getGraphClient(account);
    const msg = await client.api(`/me/messages/${messageId}`).select('categories').get();
    const categories = [...(msg.categories || []), label];
    await client.api(`/me/messages/${messageId}`).patch({ categories });
  }

  async removeLabel(account: EmailAccount, messageId: string, label: string): Promise<void> {
    const client = getGraphClient(account);
    const msg = await client.api(`/me/messages/${messageId}`).select('categories').get();
    const categories = (msg.categories || []).filter((c: string) => c !== label);
    await client.api(`/me/messages/${messageId}`).patch({ categories });
  }

  async getLabels(account: EmailAccount): Promise<Label[]> {
    const client = getGraphClient(account);
    const response = await client.api('/me/outlook/masterCategories').get();
    return (response.value || []).map((c: { id: string; displayName: string; color: string }) => ({
      id: c.id,
      name: c.displayName,
      color: c.color || undefined,
      type: 'user' as const,
    }));
  }

  async getFolders(account: EmailAccount): Promise<Folder[]> {
    const client = getGraphClient(account);
    const response = await client
      .api('/me/mailFolders')
      .select('id,displayName,unreadItemCount,totalItemCount')
      .get();

    return (response.value || []).map((f: GraphFolder) => ({
      id: f.id,
      name: f.displayName,
      path: f.displayName,
      unreadCount: f.unreadItemCount,
      totalCount: f.totalItemCount,
      type: folderTypeFromName(f.displayName),
    }));
  }
}
