// ============================================================
// DemoProvider Unit Tests
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { DemoProvider } from '@/lib/email/demo-provider';
import { EmailAccount } from '@/lib/email/types';

const demoAccount: EmailAccount = {
  id: 'test',
  email: 'test@test.com',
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
    it('should return emails from inbox', async () => {
      const result = await provider.getMessages(demoAccount, { folder: 'inbox' });
      expect(result.emails.length).toBeGreaterThan(0);
      expect(result.totalCount).toBeGreaterThan(0);
    });

    it('should sort emails by date descending', async () => {
      const result = await provider.getMessages(demoAccount, {});
      const dates = result.emails.map((e) => new Date(e.date).getTime());
      for (let i = 1; i < dates.length; i++) {
        expect(dates[i]).toBeLessThanOrEqual(dates[i - 1]);
      }
    });

    it('should filter by search query', async () => {
      const result = await provider.getMessages(demoAccount, { query: 'URGENT' });
      expect(result.emails.length).toBeGreaterThan(0);
      result.emails.forEach((e) => {
        const match =
          e.subject.toLowerCase().includes('urgent') ||
          e.body.toLowerCase().includes('urgent') ||
          e.from.name?.toLowerCase().includes('urgent') ||
          e.from.email.toLowerCase().includes('urgent');
        expect(match).toBe(true);
      });
    });

    it('should respect maxResults', async () => {
      const result = await provider.getMessages(demoAccount, { maxResults: 3 });
      expect(result.emails.length).toBeLessThanOrEqual(3);
    });

    it('should filter by label', async () => {
      const result = await provider.getMessages(demoAccount, { label: 'work' });
      result.emails.forEach((e) => {
        expect(e.labels).toContain('work');
      });
    });
  });

  describe('getMessage', () => {
    it('should return a specific email by ID', async () => {
      const email = await provider.getMessage(demoAccount, 'demo-1');
      expect(email.id).toBe('demo-1');
      expect(email.subject).toBeTruthy();
      expect(email.from.email).toBeTruthy();
    });

    it('should throw for non-existent email', async () => {
      await expect(provider.getMessage(demoAccount, 'nonexistent')).rejects.toThrow();
    });
  });

  describe('searchMessages', () => {
    it('should search across subject and body', async () => {
      const results = await provider.searchMessages(demoAccount, 'roadmap');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should return empty for no matches', async () => {
      const results = await provider.searchMessages(demoAccount, 'xyznonexistent123');
      expect(results.length).toBe(0);
    });
  });

  describe('sendMessage', () => {
    it('should send a new email and return an ID', async () => {
      const result = await provider.sendMessage(demoAccount, {
        to: [{ email: 'recipient@test.com' }],
        subject: 'Test Subject',
        body: 'Test body content',
      });
      expect(result.id).toBeTruthy();
      expect(result.id).toContain('demo-sent');
    });
  });

  describe('mutations', () => {
    it('should mark email as read', async () => {
      await provider.markAsRead(demoAccount, 'demo-1');
      const email = await provider.getMessage(demoAccount, 'demo-1');
      expect(email.isRead).toBe(true);
    });

    it('should star and unstar email', async () => {
      await provider.starMessage(demoAccount, 'demo-3');
      let email = await provider.getMessage(demoAccount, 'demo-3');
      expect(email.isStarred).toBe(true);

      await provider.unstarMessage(demoAccount, 'demo-3');
      email = await provider.getMessage(demoAccount, 'demo-3');
      expect(email.isStarred).toBe(false);
    });

    it('should archive email', async () => {
      await provider.archiveMessage(demoAccount, 'demo-4');
      const email = await provider.getMessage(demoAccount, 'demo-4');
      expect(email.folder).toBe('archive');
    });

    it('should add and remove labels', async () => {
      await provider.addLabel(demoAccount, 'demo-5', 'test-label');
      let email = await provider.getMessage(demoAccount, 'demo-5');
      expect(email.labels).toContain('test-label');

      await provider.removeLabel(demoAccount, 'demo-5', 'test-label');
      email = await provider.getMessage(demoAccount, 'demo-5');
      expect(email.labels).not.toContain('test-label');
    });
  });

  describe('getLabels', () => {
    it('should return labels with required fields', async () => {
      const labels = await provider.getLabels(demoAccount);
      expect(labels.length).toBeGreaterThan(0);
      labels.forEach((label) => {
        expect(label.id).toBeTruthy();
        expect(label.name).toBeTruthy();
        expect(label.type).toMatch(/^(system|user)$/);
      });
    });
  });

  describe('getFolders', () => {
    it('should return folders with correct types', async () => {
      const folders = await provider.getFolders(demoAccount);
      expect(folders.length).toBeGreaterThan(0);
      const types = folders.map((f) => f.type);
      expect(types).toContain('inbox');
      expect(types).toContain('sent');
      expect(types).toContain('trash');
    });
  });
});
