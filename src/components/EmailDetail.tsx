'use client';

import { useEffect, useCallback } from 'react';
import { useEmailStore } from '@/stores/emailStore';
import {
  Reply, Forward, Archive, Trash2, Star, MailOpen, Paperclip, Sparkles,
} from 'lucide-react';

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

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function EmailDetail() {
  const {
    selectedEmail, openCompose, archiveEmail, deleteEmail, toggleStar,
    aiSummary, aiSmartReplies, isAiLoading,
    setAiSummary, setAiSmartReplies, setAiLoading,
  } = useEmailStore();

  const fetchAiData = useCallback(async () => {
    if (!selectedEmail) return;
    setAiLoading(true);
    try {
      const [summaryRes, repliesRes] = await Promise.all([
        fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'summarize',
            subject: selectedEmail.subject,
            content: selectedEmail.body,
            from: selectedEmail.from.name || selectedEmail.from.email,
          }),
        }),
        fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'smart-replies',
            subject: selectedEmail.subject,
            content: selectedEmail.body,
            from: selectedEmail.from.name || selectedEmail.from.email,
          }),
        }),
      ]);

      const summaryData = await summaryRes.json();
      const repliesData = await repliesRes.json();

      if (summaryData.data?.summary) setAiSummary(summaryData.data.summary);
      if (repliesData.data?.replies) setAiSmartReplies(repliesData.data.replies);
    } catch (err) {
      console.error('AI fetch failed:', err);
    } finally {
      setAiLoading(false);
    }
  }, [selectedEmail, setAiSummary, setAiSmartReplies, setAiLoading]);

  useEffect(() => {
    fetchAiData();
  }, [fetchAiData]);

  if (!selectedEmail) return null;

  const e = selectedEmail;

  const handleSmartReply = (reply: string) => {
    openCompose('reply', e);
    // Slight delay to let compose state init
    setTimeout(() => {
      useEmailStore.getState().updateCompose({ body: reply });
    }, 50);
  };

  const handleArchive = () => {
    archiveEmail(e.id);
    fetch(`/api/emails/${e.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'archive' }),
    });
  };

  const handleDelete = () => {
    deleteEmail(e.id);
    fetch(`/api/emails/${e.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete' }),
    });
  };

  return (
    <div className="email-detail">
      <div className="email-detail-header">
        <h1 className="email-detail-subject">{e.subject}</h1>

        <div className="email-detail-meta">
          <div
            className="email-detail-avatar"
            style={{ background: getAvatarColor(e.from.name || e.from.email) }}
          >
            {getInitials(e.from.name, e.from.email)}
          </div>
          <div className="email-detail-sender">
            <div className="email-detail-sender-name">{e.from.name || e.from.email}</div>
            <div className="email-detail-sender-email">
              {e.from.email} → {e.to.map((t) => t.name || t.email).join(', ')}
            </div>
          </div>
          <div className="email-detail-date">
            {new Date(e.date).toLocaleString('en-US', {
              month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
            })}
          </div>
        </div>
      </div>

      <div className="email-detail-actions">
        <button className="action-btn primary" onClick={() => openCompose('reply', e)}>
          <Reply size={16} /> Reply
        </button>
        <button className="action-btn" onClick={() => openCompose('forward', e)}>
          <Forward size={16} /> Forward
        </button>
        <button className="action-btn" onClick={() => toggleStar(e.id)}>
          <Star size={16} fill={e.isStarred ? 'currentColor' : 'none'} />
          {e.isStarred ? 'Unstar' : 'Star'}
        </button>
        <button className="action-btn" onClick={handleArchive}>
          <Archive size={16} /> Archive
        </button>
        <button className="action-btn" onClick={() => {
          fetch(`/api/emails/${e.id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'markAsUnread' }),
          });
        }}>
          <MailOpen size={16} /> Mark Unread
        </button>
        <button className="action-btn danger" onClick={handleDelete}>
          <Trash2 size={16} /> Delete
        </button>
      </div>

      {/* AI Panel */}
      <div className="ai-panel">
        <div className="ai-panel-header">
          <Sparkles size={16} />
          <span>AI Assistant</span>
          {e.aiPriority && (
            <span className={`priority-badge ${e.aiPriority}`} style={{ marginLeft: 'auto' }}>
              {e.aiPriority} priority
            </span>
          )}
        </div>

        {isAiLoading ? (
          <div className="ai-loading">
            <div className="ai-loading-dots">
              <span /><span /><span />
            </div>
            <span>Analyzing email...</span>
          </div>
        ) : (
          <>
            {aiSummary && (
              <div className="ai-summary">
                <strong>Summary:</strong> {aiSummary}
              </div>
            )}
            {aiSmartReplies.length > 0 && (
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 8 }}>
                  Quick replies:
                </div>
                <div className="ai-smart-replies">
                  {aiSmartReplies.map((reply, i) => (
                    <button
                      key={i}
                      className="smart-reply-btn"
                      onClick={() => handleSmartReply(reply)}
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Email Body */}
      <div className="email-body">{e.body}</div>

      {/* Attachments */}
      {e.attachments.length > 0 && (
        <div className="email-attachments">
          {e.attachments.map((att) => (
            <div key={att.id} className="attachment-chip">
              <Paperclip size={14} />
              <span>{att.filename}</span>
              <span className="attachment-size">{formatFileSize(att.size)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
