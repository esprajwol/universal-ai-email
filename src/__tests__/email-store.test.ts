// ============================================================
// Zustand Store Tests
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { useEmailStore } from '@/stores/emailStore';
import { Email } from '@/lib/email/types';

const mockEmail: Email = {
  id: 'test-1',
  threadId: 'thread-1',
  accountId: 'demo',
  provider: 'gmail',
  from: { name: 'Test Sender', email: 'sender@test.com' },
  to: [{ name: 'You', email: 'you@test.com' }],
  subject: 'Test Email Subject',
  snippet: 'This is a test snippet...',
  body: 'Full test email body content.',
  date: new Date().toISOString(),
  isRead: false,
  isStarred: false,
  labels: ['inbox'],
  folder: 'inbox',
  attachments: [],
};

describe('EmailStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useEmailStore.setState({
      emails: [],
      selectedEmail: null,
      viewMode: 'inbox',
      sidebarOpen: false,
      isLoading: false,
      compose: null,
      aiSummary: null,
      aiSmartReplies: [],
      currentFolder: 'inbox',
      searchQuery: '',
    });
  });

  describe('email management', () => {
    it('should set emails', () => {
      useEmailStore.getState().setEmails([mockEmail]);
      expect(useEmailStore.getState().emails).toHaveLength(1);
      expect(useEmailStore.getState().emails[0].id).toBe('test-1');
    });

    it('should select an email and switch to email view', () => {
      useEmailStore.getState().setEmails([mockEmail]);
      useEmailStore.getState().selectEmail(mockEmail);
      expect(useEmailStore.getState().selectedEmail?.id).toBe('test-1');
      expect(useEmailStore.getState().viewMode).toBe('email');
    });

    it('should clear selection and return to inbox', () => {
      useEmailStore.getState().selectEmail(mockEmail);
      useEmailStore.getState().selectEmail(null);
      expect(useEmailStore.getState().selectedEmail).toBeNull();
      expect(useEmailStore.getState().viewMode).toBe('inbox');
    });

    it('should mark email as read', () => {
      useEmailStore.getState().setEmails([mockEmail]);
      useEmailStore.getState().markAsRead('test-1');
      expect(useEmailStore.getState().emails[0].isRead).toBe(true);
    });

    it('should toggle star', () => {
      useEmailStore.getState().setEmails([mockEmail]);
      useEmailStore.getState().toggleStar('test-1');
      expect(useEmailStore.getState().emails[0].isStarred).toBe(true);
      useEmailStore.getState().toggleStar('test-1');
      expect(useEmailStore.getState().emails[0].isStarred).toBe(false);
    });

    it('should archive email and return to inbox', () => {
      useEmailStore.getState().setEmails([mockEmail]);
      useEmailStore.getState().selectEmail(mockEmail);
      useEmailStore.getState().archiveEmail('test-1');
      expect(useEmailStore.getState().emails).toHaveLength(0);
      expect(useEmailStore.getState().selectedEmail).toBeNull();
      expect(useEmailStore.getState().viewMode).toBe('inbox');
    });

    it('should delete email', () => {
      useEmailStore.getState().setEmails([mockEmail]);
      useEmailStore.getState().deleteEmail('test-1');
      expect(useEmailStore.getState().emails).toHaveLength(0);
    });
  });

  describe('compose', () => {
    it('should open compose in new mode', () => {
      useEmailStore.getState().openCompose('new');
      const compose = useEmailStore.getState().compose;
      expect(compose).not.toBeNull();
      expect(compose!.mode).toBe('new');
      expect(compose!.to).toBe('');
      expect(compose!.subject).toBe('');
      expect(useEmailStore.getState().viewMode).toBe('compose');
    });

    it('should open compose in reply mode with pre-filled fields', () => {
      useEmailStore.getState().openCompose('reply', mockEmail);
      const compose = useEmailStore.getState().compose;
      expect(compose!.mode).toBe('reply');
      expect(compose!.to).toBe('sender@test.com');
      expect(compose!.subject).toBe('Re: Test Email Subject');
      expect(compose!.replyToId).toBe('test-1');
    });

    it('should open compose in forward mode', () => {
      useEmailStore.getState().openCompose('forward', mockEmail);
      const compose = useEmailStore.getState().compose;
      expect(compose!.mode).toBe('forward');
      expect(compose!.subject).toBe('Fwd: Test Email Subject');
      expect(compose!.body).toContain('Forwarded message');
    });

    it('should update compose fields', () => {
      useEmailStore.getState().openCompose('new');
      useEmailStore.getState().updateCompose({ to: 'new@test.com', subject: 'Updated' });
      const compose = useEmailStore.getState().compose;
      expect(compose!.to).toBe('new@test.com');
      expect(compose!.subject).toBe('Updated');
    });

    it('should close compose', () => {
      useEmailStore.getState().openCompose('new');
      useEmailStore.getState().closeCompose();
      expect(useEmailStore.getState().compose).toBeNull();
      expect(useEmailStore.getState().viewMode).toBe('inbox');
    });
  });

  describe('UI state', () => {
    it('should toggle sidebar', () => {
      expect(useEmailStore.getState().sidebarOpen).toBe(false);
      useEmailStore.getState().toggleSidebar();
      expect(useEmailStore.getState().sidebarOpen).toBe(true);
      useEmailStore.getState().toggleSidebar();
      expect(useEmailStore.getState().sidebarOpen).toBe(false);
    });

    it('should set current folder and reset selection', () => {
      useEmailStore.getState().selectEmail(mockEmail);
      useEmailStore.getState().setCurrentFolder('sent');
      expect(useEmailStore.getState().currentFolder).toBe('sent');
      expect(useEmailStore.getState().selectedEmail).toBeNull();
      expect(useEmailStore.getState().viewMode).toBe('inbox');
    });

    it('should set search query', () => {
      useEmailStore.getState().setSearchQuery('test query');
      expect(useEmailStore.getState().searchQuery).toBe('test query');
    });
  });

  describe('AI state', () => {
    it('should set AI summary', () => {
      useEmailStore.getState().setAiSummary('Test summary');
      expect(useEmailStore.getState().aiSummary).toBe('Test summary');
    });

    it('should set smart replies', () => {
      useEmailStore.getState().setAiSmartReplies(['Reply 1', 'Reply 2']);
      expect(useEmailStore.getState().aiSmartReplies).toHaveLength(2);
    });

    it('should clear AI state when selecting new email', () => {
      useEmailStore.getState().setAiSummary('Old summary');
      useEmailStore.getState().setAiSmartReplies(['Old reply']);
      useEmailStore.getState().selectEmail(mockEmail);
      expect(useEmailStore.getState().aiSummary).toBeNull();
      expect(useEmailStore.getState().aiSmartReplies).toHaveLength(0);
    });
  });
});
