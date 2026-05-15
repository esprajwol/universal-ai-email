'use client';

import { useState } from 'react';
import { useEmailStore } from '@/stores/emailStore';
import { Send, Sparkles, X } from 'lucide-react';

export default function ComposeView() {
  const { compose, updateCompose, closeCompose } = useEmailStore();
  const [isSending, setIsSending] = useState(false);
  const [isAiDrafting, setIsAiDrafting] = useState(false);

  if (!compose) return null;

  const handleSend = async () => {
    if (!compose.to.trim()) return;
    setIsSending(true);
    try {
      await fetch('/api/emails/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: compose.mode === 'reply' ? 'reply' : compose.mode === 'forward' ? 'forward' : 'send',
          to: compose.to,
          cc: compose.cc,
          bcc: compose.bcc,
          subject: compose.subject,
          content: compose.body,
          replyToId: compose.replyToId,
          forwardId: compose.forwardId,
        }),
      });
      closeCompose();
    } catch (err) {
      console.error('Send failed:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleAiDraft = async () => {
    setIsAiDrafting(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'draft',
          subject: compose.subject,
          content: compose.body || 'No context provided',
          from: compose.to,
        }),
      });
      const data = await res.json();
      if (data.data?.draft) {
        updateCompose({ body: data.data.draft });
      }
    } catch (err) {
      console.error('AI draft failed:', err);
    } finally {
      setIsAiDrafting(false);
    }
  };

  const title = compose.mode === 'reply' ? 'Reply' : compose.mode === 'forward' ? 'Forward' : 'New Message';

  return (
    <div className="compose-view">
      <div className="compose-header">
        <h2 className="compose-title">{title}</h2>
        <button className="icon-btn" onClick={closeCompose}>
          <X size={20} />
        </button>
      </div>

      <div className="compose-form" style={{
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border)',
      }}>
        <div className="compose-field">
          <label>To</label>
          <input
            type="text"
            placeholder="recipient@example.com"
            value={compose.to}
            onChange={(e) => updateCompose({ to: e.target.value })}
          />
        </div>
        <div className="compose-field">
          <label>CC</label>
          <input
            type="text"
            placeholder="cc@example.com"
            value={compose.cc}
            onChange={(e) => updateCompose({ cc: e.target.value })}
          />
        </div>
        <div className="compose-field">
          <label>Subject</label>
          <input
            type="text"
            placeholder="Email subject"
            value={compose.subject}
            onChange={(e) => updateCompose({ subject: e.target.value })}
          />
        </div>
        <div className="compose-body">
          <textarea
            placeholder="Write your message..."
            value={compose.body}
            onChange={(e) => updateCompose({ body: e.target.value })}
          />
        </div>
      </div>

      <div className="compose-footer">
        <button className="send-btn" onClick={handleSend} disabled={isSending}>
          <Send size={16} />
          {isSending ? 'Sending...' : 'Send'}
        </button>
        <button className="compose-ai-btn" onClick={handleAiDraft} disabled={isAiDrafting}>
          <Sparkles size={14} />
          {isAiDrafting ? 'Drafting...' : 'AI Draft'}
        </button>
      </div>
    </div>
  );
}
