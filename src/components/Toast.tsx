'use client';

import { useEffect, useState } from 'react';

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error';
}

// Simple event-based toast system
const listeners: Array<(msg: ToastMessage) => void> = [];

export function showToast(text: string, type: 'success' | 'error' = 'success') {
  const msg: ToastMessage = { id: Date.now().toString(), text, type };
  listeners.forEach((fn) => fn(msg));
}

export default function Toast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handler = (msg: ToastMessage) => {
      setToasts((prev) => [...prev, msg]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== msg.id));
      }, 3000);
    };
    listeners.push(handler);
    return () => {
      const idx = listeners.indexOf(handler);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type}`}>
          {toast.text}
        </div>
      ))}
    </div>
  );
}
