'use client';

import { useEffect, useCallback } from 'react';
import { useEmailStore } from '@/stores/emailStore';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import EmailList from '@/components/EmailList';
import EmailDetail from '@/components/EmailDetail';
import ComposeView from '@/components/ComposeView';
import Toast from '@/components/Toast';

export default function Home() {
  const {
    viewMode,
    isLoading,
    sidebarOpen,
    setSidebarOpen,
    setEmails,
    setFolders,
    setLabels,
    setLoading,
    setError,
    currentFolder,
    searchQuery,
  } = useEmailStore();

  const fetchEmails = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (currentFolder) params.set('folder', currentFolder);
      if (searchQuery) params.set('q', searchQuery);

      const res = await fetch(`/api/emails?${params}`);
      const json = await res.json();

      if (json.data) {
        setEmails(json.data.emails);
      }
    } catch (err) {
      setError('Failed to load emails');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [currentFolder, searchQuery, setEmails, setLoading, setError]);

  const fetchMetadata = useCallback(async () => {
    try {
      const [foldersRes] = await Promise.all([
        fetch('/api/emails?folder=__folders__'),
      ]);
      // Labels and folders come from the demo provider
      void foldersRes;
    } catch (err) {
      console.error('Failed to fetch metadata:', err);
    }
  }, []);

  useEffect(() => {
    fetchEmails();
    fetchMetadata();

    // Set demo folders/labels directly
    setFolders([
      { id: 'inbox', name: 'Inbox', path: 'INBOX', unreadCount: 5, totalCount: 10, type: 'inbox' },
      { id: 'sent', name: 'Sent', path: 'SENT', unreadCount: 0, totalCount: 45, type: 'sent' },
      { id: 'drafts', name: 'Drafts', path: 'DRAFTS', unreadCount: 0, totalCount: 3, type: 'drafts' },
      { id: 'archive', name: 'Archive', path: 'ARCHIVE', unreadCount: 0, totalCount: 230, type: 'archive' },
      { id: 'spam', name: 'Spam', path: 'SPAM', unreadCount: 0, totalCount: 12, type: 'spam' },
      { id: 'trash', name: 'Trash', path: 'TRASH', unreadCount: 0, totalCount: 8, type: 'trash' },
    ]);
    setLabels([
      { id: 'work', name: 'Work', color: '#3b82f6', type: 'user' },
      { id: 'personal', name: 'Personal', color: '#8b5cf6', type: 'user' },
      { id: 'dev', name: 'Development', color: '#10b981', type: 'user' },
      { id: 'design', name: 'Design', color: '#f59e0b', type: 'user' },
      { id: 'urgent', name: 'Urgent', color: '#dc2626', type: 'user' },
    ]);
  }, [fetchEmails, fetchMetadata, setFolders, setLabels]);

  // Refetch on folder/search change
  useEffect(() => {
    fetchEmails();
  }, [currentFolder, searchQuery, fetchEmails]);

  return (
    <div className="app-layout">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <Sidebar />
      <div className="main-content">
        <TopBar />
        {isLoading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        ) : viewMode === 'compose' ? (
          <ComposeView />
        ) : viewMode === 'email' ? (
          <EmailDetail />
        ) : (
          <EmailList />
        )}
      </div>
      <Toast />
    </div>
  );
}
