// ============================================================
// Tests: AI Service (Fallback mode — no API key)
// ============================================================

import { describe, it, expect } from 'vitest';
import { summarizeEmail, prioritizeEmails, generateDraft, generateSmartReplies } from '@/lib/ai/service';

describe('AI Service (Fallback Mode)', () => {
  // These tests verify the heuristic fallbacks work without an OpenAI API key

  describe('summarizeEmail', () => {
    it('should return a fallback summary from body text', async () => {
      const summary = await summarizeEmail(
        'Q3 Roadmap Review',
        'The team has finalized the roadmap for Q3. Key initiatives include AI search and mobile redesign. Please review by Friday.',
        'Sarah Chen'
      );
      expect(summary).toBeDefined();
      expect(summary!.length).toBeGreaterThan(10);
      expect(summary!.length).toBeLessThan(300);
    });

    it('should handle empty body gracefully', async () => {
      const summary = await summarizeEmail('Empty Email', '', 'Nobody');
      expect(summary).toBeDefined();
    });

    it('should handle very short body', async () => {
      const summary = await summarizeEmail('Short', 'Ok', 'Bob');
      expect(summary).toBeDefined();
    });
  });

  describe('prioritizeEmails', () => {
    it('should assign high priority to urgent emails', async () => {
      const results = await prioritizeEmails([
        { id: '1', subject: 'URGENT: Server down', from: 'ops@company.com', snippet: 'Server is not responding', date: new Date().toISOString() },
      ]);
      expect(results[0].priority).toBe('high');
    });

    it('should assign low priority to notifications', async () => {
      const results = await prioritizeEmails([
        { id: '2', subject: 'Weekly digest', from: 'no-reply@linkedin.com', snippet: '5 people viewed your profile', date: new Date().toISOString() },
      ]);
      expect(results[0].priority).toBe('low');
    });

    it('should assign medium priority to general emails', async () => {
      const results = await prioritizeEmails([
        { id: '3', subject: 'Lunch next week?', from: 'friend@email.com', snippet: 'Want to grab lunch?', date: new Date().toISOString() },
      ]);
      expect(results[0].priority).toBe('medium');
    });

    it('should handle billing alerts as high priority', async () => {
      const results = await prioritizeEmails([
        { id: '4', subject: 'Billing Alert: charges exceed $50', from: 'aws@amazon.com', snippet: 'Your charges exceeded', date: new Date().toISOString() },
      ]);
      expect(results[0].priority).toBe('high');
    });

    it('should handle receipts as low priority', async () => {
      const results = await prioritizeEmails([
        { id: '5', subject: 'Your receipt from Store', from: 'receipts@stripe.com', snippet: 'Payment successful', date: new Date().toISOString() },
      ]);
      expect(results[0].priority).toBe('low');
    });
  });

  describe('generateDraft', () => {
    it('should return a fallback draft', async () => {
      const draft = await generateDraft(
        'Can we meet tomorrow?',
        'colleague@work.com',
        'Meeting Request'
      );
      expect(draft).toBeDefined();
      expect(draft!.length).toBeGreaterThan(20);
    });
  });

  describe('generateSmartReplies', () => {
    it('should return 3 reply options', async () => {
      const replies = await generateSmartReplies(
        'Project Update',
        'The project is on track for delivery next week.',
        'Manager'
      );
      expect(replies).toHaveLength(3);
      expect(replies.every((r) => r.length > 10)).toBe(true);
    });
  });
});
