// ============================================================
// Tests: Demo Email Provider
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { DemoProvider } from '@/lib/email/demo-provider';
import { EmailAccount } from '@/lib/email/types';

const demoAccount: EmailAccount = {
  id: 'test',
  email: 'test@unimail.ai',
  name: 'Test User',
  provider: 'gmail',
  accessToken: 'test-token',
};

describe('DemoProvider', () => {
  let provider: DemoProvider;

  beforeEach(() => {
    provider = new DemoProvider();
  });

  describe('getMessages', () => {
    it('should return emails for inbox folder', async () => {
      const result = await provider.getMessages(demoAccount, { folder: 'inbox' });
      expect(result.emails).toBeDefined();
      expect(result.emails.length).toBeGreaterThan(0);
      expect(result.totalCount).toBeGreaterThan(0);
    });

    it('should return emails sorted by date descending', async () => {
      const result = await provider.getMessages(demoAccount, { folder: 'inbox' });
      for (let i = 1; i < result.emails.length; i++) {
        const prev = new Date(result.emails[i - 1].date).getTime();
        const curr = new Date(result.emails[i].date).getTime();
        expect(prev).toBeGreaterThanOrEqual(curr);
      }
    });

    it('should filter by search query', async () => {
      const result = await provider.getMessages(demoAccount, {
        query: 'URGENT',
      });
      expect(result.emails.length).toBeGreaterThan(0);
      expect(
        result.emails.every(
          (e) =>
            e.subject.toLowerCase().includes('urgent') ||
            e.body.toLowerCase().includes('urgent')
        )
      ).toBe(true);
    });

    it('should respect maxResults', async () => {
      const result = await provider.getMessages(demoAccount, {
        folder: 'inbox',
        maxResults: 3,
      });
      expect(result.emails.length).toBeLessThanOrEqual(3);
    });

    it('should filter by label', async () => {
      const result = await provider.getMessages(demoAccount, {
        label: 'work',
      });
      expect(result.emails.every((e) => e.labels.includes('work'))).toBe(true);
    });
  });

  describe('getMessage', () => {
    it('should return a single email by id', async () => {
      const email = await provider.getMessage(demoAccount, 'demo-1');
      expect(email.id).toBe('demo-1');
      expect(email.subject).toBeDefined();
      expect(email.from.email).toBeDefined();
    });

    it('should throw for unknown id', async () => {
      await expect(
        provider.getMessage(demoAccount, 'nonexistent')
      ).rejects.toThrow();
    });
  });

  describe('searchMessages', () => {
    it('should find emails matching query', async () => {
      const emails = await provider.searchMessages(demoAccount, 'Roadmap');
      expect(emails.length).toBeGreaterThan(0);
      expect(
        emails.some((e) => e.subject.includes('Roadmap'))
      ).toBe(true);
    });

    it('should return empty array for no matches', async () => {
      const emails = await provider.searchMessages(demoAccount, 'xyznonexistent123');
      expect(emails.length).toBe(0);
    });
  });

  describe('sendMessage', () => {
    it('should send a message and return an id', async () => {
      const result = await provider.sendMessage(demoAccount, {
        to: [{ email: 'test@example.com' }],
        subject: 'Test Subject',
        body: 'Test body',
      });
      expect(result.id).toBeDefined();
      expect(result.id.startsWith('demo-sent-')).toBe(true);
    });
  });

  describe('mutations', () => {
    it('should mark email as read', async () => {
      await provider.markAsRead(demoAccount, 'demo-1');
      const email = await provider.getMessage(demoAccount, 'demo-1');
      expect(email.isRead).toBe(true);
    });

    it('should mark email as unread', async () => {
      await provider.markAsRead(demoAccount, 'demo-1');
      await provider.markAsUnread(demoAccount, 'demo-1');
      const email = await provider.getMessage(demoAccount, 'demo-1');
      expect(email.isRead).toBe(false);
    });

    it('should star and unstar email', async () => {
      await provider.starMessage(demoAccount, 'demo-2');
      let email = await provider.getMessage(demoAccount, 'demo-2');
      expect(email.isStarred).toBe(true);

      await provider.unstarMessage(demoAccount, 'demo-2');
      email = await provider.getMessage(demoAccount, 'demo-2');
      expect(email.isStarred).toBe(false);
    });

    it('should archive email', async () => {
      await provider.archiveMessage(demoAccount, 'demo-3');
      const email = await provider.getMessage(demoAccount, 'demo-3');
      expect(email.folder).toBe('archive');
    });

    it('should add and remove labels', async () => {
      await provider.addLabel(demoAccount, 'demo-4', 'test-label');
      let email = await provider.getMessage(demoAccount, 'demo-4');
      expect(email.labels).toContain('test-label');

      await provider.removeLabel(demoAccount, 'demo-4', 'test-label');
      email = await provider.getMessage(demoAccount, 'demo-4');
      expect(email.labels).not.toContain('test-label');
    });
  });

  describe('getLabels', () => {
    it('should return labels', async () => {
      const labels = await provider.getLabels(demoAccount);
      expect(labels.length).toBeGreaterThan(0);
      expect(labels[0].id).toBeDefined();
      expect(labels[0].name).toBeDefined();
    });
  });

  describe('getFolders', () => {
    it('should return folders with counts', async () => {
      const folders = await provider.getFolders(demoAccount);
      expect(folders.length).toBeGreaterThan(0);
      const inbox = folders.find((f) => f.type === 'inbox');
      expect(inbox).toBeDefined();
      expect(inbox!.name).toBe('Inbox');
    });
  });
});
