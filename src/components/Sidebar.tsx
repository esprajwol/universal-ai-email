'use client';

import { useEmailStore } from '@/stores/emailStore';
import {
  Inbox, Send, FileText, Archive, AlertTriangle, Trash2, Plus, Tag,
} from 'lucide-react';

const folderIcons: Record<string, React.ReactNode> = {
  inbox: <Inbox size={18} />,
  sent: <Send size={18} />,
  drafts: <FileText size={18} />,
  archive: <Archive size={18} />,
  spam: <AlertTriangle size={18} />,
  trash: <Trash2 size={18} />,
};

export default function Sidebar() {
  const {
    folders, labels, currentFolder, sidebarOpen,
    setCurrentFolder, setSidebarOpen, openCompose,
  } = useEmailStore();

  const handleFolder = (folderId: string) => {
    setCurrentFolder(folderId);
    setSidebarOpen(false);
  };

  return (
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">U</div>
        <span className="sidebar-title">UniMail AI</span>
      </div>

      <button className="compose-btn" onClick={() => openCompose('new')}>
        <Plus size={18} />
        Compose
      </button>

      <div className="folder-list">
        {folders.map((folder) => (
          <div
            key={folder.id}
            className={`folder-item ${currentFolder === folder.id ? 'active' : ''}`}
            onClick={() => handleFolder(folder.id)}
          >
            {folderIcons[folder.id] || <Inbox size={18} />}
            <span>{folder.name}</span>
            {folder.unreadCount > 0 && (
              <span className="badge">{folder.unreadCount}</span>
            )}
          </div>
        ))}

        <div className="sidebar-section-title">Labels</div>
        {labels.map((label) => (
          <div key={label.id} className="folder-item" onClick={() => handleFolder(label.id)}>
            <div className="label-dot" style={{ background: label.color }} />
            <span>{label.name}</span>
          </div>
        ))}

        <div className="sidebar-section-title">Accounts</div>
        <div className="folder-item">
          <Tag size={18} />
          <span style={{ fontSize: 13 }}>+ Add Account</span>
        </div>
      </div>

      <div className="account-switcher">
        <div className="account-avatar">D</div>
        <div className="account-info">
          <div className="account-name">Demo User</div>
          <div className="account-email">demo@unimail.ai</div>
        </div>
      </div>
    </aside>
  );
}
