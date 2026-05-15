// ============================================================
// Tests: Email Store (Zustand)
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { useEmailStore } from '@/stores/emailStore';
import { Email } from '@/lib/email/types';

const mockEmail: Email = {
  id: 'test-1',
  accountId: 'demo',
  provider: 'gmail',
  from: { name: 'Test Sender', email: 'sender@test.com' },
  to: [{ email: 'me@test.com' }],
  subject: 'Test Subject',
  snippet: 'Test snippet',
  body: 'Test body',
  date: new Date().toISOString(),
  isRead: false,
  isStarred: false,
  labels: ['test'],
  folder: 'inbox',
  attachments: [],
};

const mockEmail2: Email = {
  ...mockEmail,
  id: 'test-2',
  subject: 'Second Email',
  isRead: true,
};

describe('EmailStore', () => {
  beforeEach(() => {
    // Reset store between tests
    useEmailStore.setState({
      emails: [],
      selectedEmail: null,
      folders: [],
      labels: [],
      currentFolder: 'inbox',
      searchQuery: '',
      viewMode: 'inbox',
      sidebarOpen: false,
      isLoading: false,
      isRefreshing: false,
      error: null,
      compose: null,
      aiSummary: null,
      aiSmartReplies: [],
      aiDraft: null,
      isAiLoading: false,
    });
  });

  describe('email operations', () => {
    it('should set emails', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail, mockEmail2]);
      expect(useEmailStore.getState().emails).toHaveLength(2);
    });

    it('should select email and change view', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail]);
      store.selectEmail(mockEmail);
      const state = useEmailStore.getState();
      expect(state.selectedEmail?.id).toBe('test-1');
      expect(state.viewMode).toBe('email');
    });

    it('should deselect email and return to inbox', () => {
      const store = useEmailStore.getState();
      store.selectEmail(mockEmail);
      store.selectEmail(null);
      const state = useEmailStore.getState();
      expect(state.selectedEmail).toBeNull();
      expect(state.viewMode).toBe('inbox');
    });

    it('should mark as read', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail]);
      store.markAsRead('test-1');
      expect(useEmailStore.getState().emails[0].isRead).toBe(true);
    });

    it('should mark as unread', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail2]);
      store.markAsUnread('test-2');
      expect(useEmailStore.getState().emails[0].isRead).toBe(false);
    });

    it('should toggle star', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail]);
      store.toggleStar('test-1');
      expect(useEmailStore.getState().emails[0].isStarred).toBe(true);
      store.toggleStar('test-1');
      expect(useEmailStore.getState().emails[0].isStarred).toBe(false);
    });

    it('should archive email and remove from list', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail, mockEmail2]);
      store.archiveEmail('test-1');
      expect(useEmailStore.getState().emails).toHaveLength(1);
      expect(useEmailStore.getState().emails[0].id).toBe('test-2');
    });

    it('should delete email and remove from list', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail, mockEmail2]);
      store.deleteEmail('test-2');
      expect(useEmailStore.getState().emails).toHaveLength(1);
    });

    it('should return to inbox when selected email is archived', () => {
      const store = useEmailStore.getState();
      store.setEmails([mockEmail]);
      store.selectEmail(mockEmail);
      store.archiveEmail('test-1');
      const state = useEmailStore.getState();
      expect(state.selectedEmail).toBeNull();
      expect(state.viewMode).toBe('inbox');
    });
  });

  describe('compose', () => {
    it('should open new compose', () => {
      const store = useEmailStore.getState();
      store.openCompose('new');
      const state = useEmailStore.getState();
      expect(state.compose).not.toBeNull();
      expect(state.compose?.mode).toBe('new');
      expect(state.viewMode).toBe('compose');
    });

    it('should open reply with pre-filled fields', () => {
      const store = useEmailStore.getState();
      store.openCompose('reply', mockEmail);
      const state = useEmailStore.getState();
      expect(state.compose?.to).toBe('sender@test.com');
      expect(state.compose?.subject).toBe('Re: Test Subject');
    });

    it('should open forward with pre-filled body', () => {
      const store = useEmailStore.getState();
      store.openCompose('forward', mockEmail);
      const state = useEmailStore.getState();
      expect(state.compose?.subject).toBe('Fwd: Test Subject');
      expect(state.compose?.body).toContain('Forwarded message');
    });

    it('should close compose', () => {
      const store = useEmailStore.getState();
      store.openCompose('new');
      store.closeCompose();
      expect(useEmailStore.getState().compose).toBeNull();
    });

    it('should update compose fields', () => {
      const store = useEmailStore.getState();
      store.openCompose('new');
      store.updateCompose({ to: 'new@email.com', subject: 'Updated' });
      const state = useEmailStore.getState();
      expect(state.compose?.to).toBe('new@email.com');
      expect(state.compose?.subject).toBe('Updated');
    });
  });

  describe('UI state', () => {
    it('should toggle sidebar', () => {
      const store = useEmailStore.getState();
      expect(store.sidebarOpen).toBe(false);
      store.toggleSidebar();
      expect(useEmailStore.getState().sidebarOpen).toBe(true);
      store.toggleSidebar();
      expect(useEmailStore.getState().sidebarOpen).toBe(false);
    });

    it('should set current folder', () => {
      const store = useEmailStore.getState();
      store.setCurrentFolder('sent');
      const state = useEmailStore.getState();
      expect(state.currentFolder).toBe('sent');
      expect(state.viewMode).toBe('inbox');
      expect(state.selectedEmail).toBeNull();
    });

    it('should set search query', () => {
      const store = useEmailStore.getState();
      store.setSearchQuery('test query');
      expect(useEmailStore.getState().searchQuery).toBe('test query');
    });
  });

  describe('AI state', () => {
    it('should set AI summary', () => {
      const store = useEmailStore.getState();
      store.setAiSummary('This is a summary');
      expect(useEmailStore.getState().aiSummary).toBe('This is a summary');
    });

    it('should set smart replies', () => {
      const store = useEmailStore.getState();
      store.setAiSmartReplies(['Reply 1', 'Reply 2']);
      expect(useEmailStore.getState().aiSmartReplies).toHaveLength(2);
    });

    it('should clear AI state when selecting new email', () => {
      const store = useEmailStore.getState();
      store.setAiSummary('Old summary');
      store.setAiSmartReplies(['Old reply']);
      store.selectEmail(mockEmail);
      const state = useEmailStore.getState();
      expect(state.aiSummary).toBeNull();
      expect(state.aiSmartReplies).toHaveLength(0);
    });
  });
});
