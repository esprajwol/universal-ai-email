// ============================================================
// Email Store — Zustand state management for the email client
// ============================================================

import { create } from 'zustand';
import { Email, Folder, Label } from '@/lib/email/types';

export type ViewMode = 'inbox' | 'email' | 'compose';
export type ComposeMode = 'new' | 'reply' | 'forward';

interface ComposeState {
  mode: ComposeMode;
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  replyToId?: string;
  forwardId?: string;
}

interface EmailStore {
  // Email data
  emails: Email[];
  selectedEmail: Email | null;
  folders: Folder[];
  labels: Label[];
  currentFolder: string;
  searchQuery: string;

  // UI state
  viewMode: ViewMode;
  sidebarOpen: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;

  // Compose state
  compose: ComposeState | null;

  // AI state
  aiSummary: string | null;
  aiSmartReplies: string[];
  aiDraft: string | null;
  isAiLoading: boolean;

  // Actions
  setEmails: (emails: Email[]) => void;
  selectEmail: (email: Email | null) => void;
  setFolders: (folders: Folder[]) => void;
  setLabels: (labels: Label[]) => void;
  setCurrentFolder: (folder: string) => void;
  setSearchQuery: (query: string) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setLoading: (loading: boolean) => void;
  setRefreshing: (refreshing: boolean) => void;
  setError: (error: string | null) => void;

  // Compose actions
  openCompose: (mode: ComposeMode, replyTo?: Email) => void;
  closeCompose: () => void;
  updateCompose: (updates: Partial<ComposeState>) => void;

  // AI actions
  setAiSummary: (summary: string | null) => void;
  setAiSmartReplies: (replies: string[]) => void;
  setAiDraft: (draft: string | null) => void;
  setAiLoading: (loading: boolean) => void;

  // Email mutations
  markAsRead: (id: string) => void;
  markAsUnread: (id: string) => void;
  toggleStar: (id: string) => void;
  archiveEmail: (id: string) => void;
  deleteEmail: (id: string) => void;
}

export const useEmailStore = create<EmailStore>((set, get) => ({
  // Initial state
  emails: [],
  selectedEmail: null,
  folders: [],
  labels: [],
  currentFolder: 'inbox',
  searchQuery: '',
  viewMode: 'inbox',
  sidebarOpen: false,
  isLoading: true,
  isRefreshing: false,
  error: null,
  compose: null,
  aiSummary: null,
  aiSmartReplies: [],
  aiDraft: null,
  isAiLoading: false,

  // Data setters
  setEmails: (emails) => set({ emails }),
  selectEmail: (email) =>
    set({
      selectedEmail: email,
      viewMode: email ? 'email' : 'inbox',
      aiSummary: null,
      aiSmartReplies: [],
      aiDraft: null,
    }),
  setFolders: (folders) => set({ folders }),
  setLabels: (labels) => set({ labels }),
  setCurrentFolder: (folder) => set({ currentFolder: folder, selectedEmail: null, viewMode: 'inbox' }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setViewMode: (mode) => set({ viewMode: mode }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setLoading: (loading) => set({ isLoading: loading }),
  setRefreshing: (refreshing) => set({ isRefreshing: refreshing }),
  setError: (error) => set({ error }),

  // Compose
  openCompose: (mode, replyTo) => {
    const compose: ComposeState = {
      mode,
      to: mode === 'reply' && replyTo ? replyTo.from.email : '',
      cc: '',
      bcc: '',
      subject:
        mode === 'reply' && replyTo
          ? `Re: ${replyTo.subject}`
          : mode === 'forward' && replyTo
            ? `Fwd: ${replyTo.subject}`
            : '',
      body: mode === 'forward' && replyTo
        ? `\n\n---------- Forwarded message ----------\nFrom: ${replyTo.from.name || replyTo.from.email}\nDate: ${new Date(replyTo.date).toLocaleString()}\nSubject: ${replyTo.subject}\n\n${replyTo.body}`
        : '',
      replyToId: mode === 'reply' ? replyTo?.id : undefined,
      forwardId: mode === 'forward' ? replyTo?.id : undefined,
    };
    set({ compose, viewMode: 'compose' });
  },
  closeCompose: () => set({ compose: null, viewMode: get().selectedEmail ? 'email' : 'inbox' }),
  updateCompose: (updates) =>
    set((s) => ({
      compose: s.compose ? { ...s.compose, ...updates } : null,
    })),

  // AI
  setAiSummary: (summary) => set({ aiSummary: summary }),
  setAiSmartReplies: (replies) => set({ aiSmartReplies: replies }),
  setAiDraft: (draft) => set({ aiDraft: draft }),
  setAiLoading: (loading) => set({ isAiLoading: loading }),

  // Email mutations (optimistic updates)
  markAsRead: (id) =>
    set((s) => ({
      emails: s.emails.map((e) => (e.id === id ? { ...e, isRead: true } : e)),
      selectedEmail: s.selectedEmail?.id === id ? { ...s.selectedEmail, isRead: true } : s.selectedEmail,
    })),
  markAsUnread: (id) =>
    set((s) => ({
      emails: s.emails.map((e) => (e.id === id ? { ...e, isRead: false } : e)),
    })),
  toggleStar: (id) =>
    set((s) => ({
      emails: s.emails.map((e) => (e.id === id ? { ...e, isStarred: !e.isStarred } : e)),
      selectedEmail:
        s.selectedEmail?.id === id
          ? { ...s.selectedEmail, isStarred: !s.selectedEmail.isStarred }
          : s.selectedEmail,
    })),
  archiveEmail: (id) =>
    set((s) => ({
      emails: s.emails.filter((e) => e.id !== id),
      selectedEmail: s.selectedEmail?.id === id ? null : s.selectedEmail,
      viewMode: s.selectedEmail?.id === id ? 'inbox' : s.viewMode,
    })),
  deleteEmail: (id) =>
    set((s) => ({
      emails: s.emails.filter((e) => e.id !== id),
      selectedEmail: s.selectedEmail?.id === id ? null : s.selectedEmail,
      viewMode: s.selectedEmail?.id === id ? 'inbox' : s.viewMode,
    })),
}));
