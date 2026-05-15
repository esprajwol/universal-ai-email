'use client';

import { useEmailStore } from '@/stores/emailStore';
import { Star, Paperclip, Inbox } from 'lucide-react';
import { Email } from '@/lib/email/types';

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);

  if (mins < 1) return 'Now';
  if (mins < 60) return `${mins}m`;
  if (hrs < 24) return `${hrs}h`;
  if (hrs < 48) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getAvatarColor(name: string): string {
  const colors = [
    '#6c5ce7', '#00cec9', '#ff6b6b', '#fdcb6e', '#a29bfe',
    '#55efc4', '#fd79a8', '#74b9ff', '#e17055', '#81ecec',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function getInitials(name?: string, email?: string): string {
  if (name) {
    const parts = name.split(' ');
    return parts.length > 1
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  }
  return email ? email[0].toUpperCase() : '?';
}

function EmailItem({ email }: { email: Email }) {
  const { selectEmail, toggleStar, markAsRead } = useEmailStore();

  const handleClick = () => {
    selectEmail(email);
    if (!email.isRead) {
      markAsRead(email.id);
      fetch(`/api/emails/${email.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'markAsRead' }),
      });
    }
  };

  const handleStar = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleStar(email.id);
    fetch(`/api/emails/${email.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: email.isStarred ? 'unstar' : 'star' }),
    });
  };

  return (
    <div className={`email-item ${!email.isRead ? 'unread' : ''}`} onClick={handleClick}>
      <div
        className="email-avatar"
        style={{ background: getAvatarColor(email.from.name || email.from.email) }}
      >
        {getInitials(email.from.name, email.from.email)}
      </div>

      <div className="email-content">
        <div className="email-top-row">
          <span className="email-sender">{email.from.name || email.from.email}</span>
          <span className="email-date">{formatDate(email.date)}</span>
        </div>
        <div className="email-subject">{email.subject}</div>
        <div className="email-snippet">{email.snippet}</div>
        <div className="email-meta">
          {email.aiPriority && (
            <span className={`priority-badge ${email.aiPriority}`}>{email.aiPriority}</span>
          )}
          {email.aiCategory && <span className="ai-category">{email.aiCategory}</span>}
          {email.attachments.length > 0 && (
            <span className="attachment-indicator"><Paperclip size={12} /></span>
          )}
        </div>
      </div>

      <button
        className={`star-btn ${email.isStarred ? 'starred' : ''}`}
        onClick={handleStar}
      >
        <Star size={16} fill={email.isStarred ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}

export default function EmailList() {
  const { emails, currentFolder } = useEmailStore();
  const folderName = currentFolder.charAt(0).toUpperCase() + currentFolder.slice(1);

  if (emails.length === 0) {
    return (
      <div className="empty-state">
        <Inbox size={64} />
        <p>No emails in {folderName}</p>
      </div>
    );
  }

  return (
    <div className="email-list-container">
      <div className="email-list-header">
        <h1 className="email-list-title">{folderName}</h1>
        <span className="email-count">{emails.length} emails</span>
      </div>
      {emails.map((email) => (
        <EmailItem key={email.id} email={email} />
      ))}
    </div>
  );
}
