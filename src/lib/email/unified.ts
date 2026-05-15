// ============================================================
// Unified Inbox — Aggregates emails from multiple providers
// ============================================================

import { EmailProvider, EmailAccount, ListOptions, UnifiedEmail, Email, Folder, Label } from './types';
import { GmailProvider } from './gmail';
import { OutlookProvider } from './outlook';
import { IMAPProvider } from './imap';
import { DemoProvider } from './demo-provider';

const providers: Record<string, EmailProvider> = {
  gmail: new GmailProvider(),
  outlook: new OutlookProvider(),
  imap: new IMAPProvider(),
  demo: new DemoProvider(),
};

function getProvider(account: EmailAccount): EmailProvider {
  return providers[account.provider] || providers.demo;
}

function emailToUnified(email: Email, account: EmailAccount): UnifiedEmail {
  return {
    ...email,
    accountEmail: account.email,
    accountName: account.name,
    accountAvatar: account.avatar,
  };
}

export async function getUnifiedInbox(
  accounts: EmailAccount[],
  options: ListOptions = {}
): Promise<{ emails: UnifiedEmail[]; totalCount: number }> {
  const results = await Promise.allSettled(
    accounts.map(async (account) => {
      const provider = getProvider(account);
      const result = await provider.getMessages(account, options);
      return {
        account,
        emails: result.emails,
        totalCount: result.totalCount || result.emails.length,
      };
    })
  );

  const allEmails: UnifiedEmail[] = [];
  let totalCount = 0;

  for (const result of results) {
    if (result.status === 'fulfilled') {
      allEmails.push(
        ...result.value.emails.map((e) => emailToUnified(e, result.value.account))
      );
      totalCount += result.value.totalCount;
    } else {
      console.error('Provider fetch failed:', result.reason);
    }
  }

  // Sort unified inbox by date descending
  allEmails.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return { emails: allEmails, totalCount };
}

export async function getUnifiedFolders(accounts: EmailAccount[]): Promise<Folder[]> {
  const allFolders: Folder[] = [];

  for (const account of accounts) {
    try {
      const provider = getProvider(account);
      const folders = await provider.getFolders(account);
      allFolders.push(...folders);
    } catch (err) {
      console.error(`Failed to get folders for ${account.email}:`, err);
    }
  }

  // Merge folders with same type
  const merged = new Map<string, Folder>();
  for (const folder of allFolders) {
    const existing = merged.get(folder.type);
    if (existing) {
      existing.unreadCount += folder.unreadCount;
      existing.totalCount += folder.totalCount;
    } else {
      merged.set(folder.type, { ...folder });
    }
  }

  return Array.from(merged.values());
}

export async function getUnifiedLabels(accounts: EmailAccount[]): Promise<Label[]> {
  const allLabels: Label[] = [];
  const seen = new Set<string>();

  for (const account of accounts) {
    try {
      const provider = getProvider(account);
      const labels = await provider.getLabels(account);
      for (const label of labels) {
        if (!seen.has(label.id)) {
          seen.add(label.id);
          allLabels.push(label);
        }
      }
    } catch (err) {
      console.error(`Failed to get labels for ${account.email}:`, err);
    }
  }

  return allLabels;
}

export { getProvider };
