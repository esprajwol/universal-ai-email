// ============================================================
// AI Service Unit Tests
// ============================================================

import { describe, it, expect } from 'vitest';
import { summarizeEmail, prioritizeEmails, generateDraft, generateSmartReplies } from '@/lib/ai/service';

// These tests verify fallback behavior (no OpenAI API key in test env)

describe('AI Service — Fallback Mode', () => {
  describe('summarizeEmail', () => {
    it('should return a fallback summary when no API key', async () => {
      const summary = await summarizeEmail(
        'Test Subject',
        'This is a test email body with enough content to generate a summary. It contains important information about a project deadline.',
        'sender@test.com'
      );
      expect(summary).toBeTruthy();
      expect(typeof summary).toBe('string');
      expect(summary!.length).toBeGreaterThan(10);
    });

    it('should handle empty body gracefully', async () => {
      const summary = await summarizeEmail('Test', '', 'sender@test.com');
      expect(summary).toBeTruthy();
    });
  });

  describe('prioritizeEmails', () => {
    it('should assign priority to each email', async () => {
      const emails = [
        { id: '1', subject: 'URGENT: Server is down', from: 'ops@company.com', snippet: 'Production is down', date: new Date().toISOString() },
        { id: '2', subject: 'Your receipt', from: 'noreply@stripe.com', snippet: 'Payment received', date: new Date().toISOString() },
        { id: '3', subject: 'Lunch tomorrow?', from: 'friend@gmail.com', snippet: 'Want to grab lunch', date: new Date().toISOString() },
      ];

      const results = await prioritizeEmails(emails);
      expect(results).toHaveLength(3);

      results.forEach((r) => {
        expect(['high', 'medium', 'low']).toContain(r.priority);
        expect(r.category).toBeTruthy();
      });
    });

    it('should mark urgent emails as high priority', async () => {
      const results = await prioritizeEmails([
        { id: '1', subject: 'URGENT: Action needed', from: 'boss@work.com', snippet: 'Please respond ASAP', date: new Date().toISOString() },
      ]);
      expect(results[0].priority).toBe('high');
    });

    it('should mark notification emails as low priority', async () => {
      const results = await prioritizeEmails([
        { id: '1', subject: 'Weekly digest', from: 'noreply@linkedin.com', snippet: 'Your weekly update', date: new Date().toISOString() },
      ]);
      expect(results[0].priority).toBe('low');
    });
  });

  describe('generateDraft', () => {
    it('should return a draft reply', async () => {
      const draft = await generateDraft(
        'Can we meet tomorrow to discuss the project timeline?',
        'manager@company.com',
        'Project Timeline Discussion'
      );
      expect(draft).toBeTruthy();
      expect(typeof draft).toBe('string');
      expect(draft!.length).toBeGreaterThan(20);
    });
  });

  describe('generateSmartReplies', () => {
    it('should return exactly 3 reply options', async () => {
      const replies = await generateSmartReplies(
        'Meeting Request',
        'Can we schedule a call for next week?',
        'colleague@work.com'
      );
      expect(replies).toHaveLength(3);
      replies.forEach((reply) => {
        expect(typeof reply).toBe('string');
        expect(reply.length).toBeGreaterThan(5);
      });
    });
  });
});
