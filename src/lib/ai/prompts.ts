// ============================================================
// AI Prompt Templates — Carefully engineered for email context
// ============================================================

export const PROMPTS = {
  summarize: (subject: string, body: string, from: string) => `You are an intelligent email assistant. Summarize this email in 1-2 concise sentences that capture the key information and any action items.

From: ${from}
Subject: ${subject}

Email Body:
${body.slice(0, 3000)}

Respond with ONLY the summary, no preamble or labels.`,

  prioritize: (emails: Array<{ subject: string; from: string; snippet: string; date: string }>) => `You are an email prioritization AI. Score each email's priority as "high", "medium", or "low" based on urgency, sender importance, and action required.

Rules:
- "high": Requires immediate action, urgent issues, important decisions, incidents
- "medium": Needs attention today, meeting-related, project updates from colleagues
- "low": Newsletters, notifications, social media, receipts, marketing

Emails:
${emails.map((e, i) => `${i + 1}. From: ${e.from} | Subject: ${e.subject} | Preview: ${e.snippet.slice(0, 100)} | Date: ${e.date}`).join('\n')}

Respond as JSON array of objects with "index" (1-based) and "priority" ("high"|"medium"|"low") and "category" (short 2-4 word category like "Work — Urgent", "Finance — Receipt", etc). Example:
[{"index": 1, "priority": "high", "category": "Work — Decision Required"}]`,

  draft: (originalEmail: string, from: string, subject: string, instruction?: string) => `You are a professional email assistant. Draft a thoughtful reply to this email.

From: ${from}
Subject: ${subject}

Original Email:
${originalEmail.slice(0, 3000)}

${instruction ? `User instruction: ${instruction}` : 'Write a professional, helpful reply that addresses the key points.'}

Write ONLY the reply body. Do not include subject line, greeting format ("Dear X"), or sign-off unless natural. Keep it concise but thorough. Match the tone of the original email.`,

  smartReply: (subject: string, body: string, from: string) => `Generate 3 short smart reply options (1-2 sentences each) for this email. These should be quick, natural responses covering different intents (positive, neutral, need-more-time).

From: ${from}
Subject: ${subject}
Body: ${body.slice(0, 1500)}

Respond as JSON array of 3 strings. Example: ["Sounds great, let's do it!", "Thanks for letting me know, I'll take a look.", "I need a bit more time to review this — I'll get back to you by Friday."]`,
};
