// ============================================================
// Demo Email Provider — Realistic mock data for demonstration
// ============================================================
// This provider serves as both a demo mode and a reference
// implementation of the EmailProvider interface.

import {
  EmailProvider,
  EmailProviderId,
  EmailAccount,
  Email,
  ListOptions,
  ListResult,
  Draft,
  EmailAddress,
  Label,
  Folder,
} from './types';

const DEMO_EMAILS: Email[] = [
  {
    id: 'demo-1',
    threadId: 'thread-1',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'Sarah Chen', email: 'sarah.chen@techcorp.com' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: 'Q3 Product Roadmap — Final Review Needed',
    snippet: 'Hi team, I\'ve finalized the Q3 roadmap with the changes we discussed...',
    body: `Hi team,

I've finalized the Q3 product roadmap with the changes we discussed in last week's planning session. Here are the key highlights:

1. **AI-Powered Search** — Launching mid-July with semantic search capabilities
2. **Mobile App Redesign** — New design system rolling out in August  
3. **Enterprise Dashboard** — Beta access for top-tier customers by September

Please review the attached document and share your feedback by EOD Friday. I've highlighted the sections that need your specific input.

Key decisions needed:
- Should we prioritize the API v3 migration or the new onboarding flow?
- Budget allocation between the mobile and web teams
- Timeline for the enterprise SSO integration

Looking forward to your thoughts.

Best,
Sarah Chen
VP of Product, TechCorp`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    isRead: false,
    isStarred: true,
    labels: ['important', 'work'],
    folder: 'inbox',
    attachments: [
      { id: 'att-1', filename: 'Q3_Roadmap_v3.pdf', mimeType: 'application/pdf', size: 2450000 },
    ],
    aiPriority: 'high',
    aiCategory: 'Work — Decision Required',
  },
  {
    id: 'demo-2',
    threadId: 'thread-2',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'GitHub', email: 'notifications@github.com' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: '[uni-email-ai] Pull Request #47: Add AI summarization pipeline',
    snippet: 'marcus-dev requested your review on this pull request...',
    body: `marcus-dev requested your review on this pull request.

**Add AI summarization pipeline** #47

This PR introduces the email summarization pipeline using OpenAI's GPT-4o-mini model.

Changes:
- Added \`src/lib/ai/summarize.ts\` with batch summarization support
- Implemented caching layer with 24h TTL
- Added streaming response support for real-time summaries
- Unit tests covering edge cases (empty body, HTML-only, attachments)

+487 −23 across 12 files

Review requested: @you

---
View on GitHub: https://github.com/uni-email-ai/pull/47`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    isRead: false,
    isStarred: false,
    labels: ['github', 'dev'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'high',
    aiCategory: 'Development — Review Required',
  },
  {
    id: 'demo-3',
    threadId: 'thread-3',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'Alex Rivera', email: 'alex.r@designstudio.io' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: 'Re: Brand refresh — Logo concepts ready',
    snippet: 'Hey! The team finished three logo concepts for the brand refresh...',
    body: `Hey!

The team finished three logo concepts for the brand refresh. I've attached the presentation with all variants — each in light/dark mode with usage guidelines.

My personal favorite is Concept B (the geometric mark) — it scales beautifully and works great at small sizes for app icons.

Can we schedule a 30-min review session tomorrow? I'm free between 2-5 PM EST.

Cheers,
Alex`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    isRead: true,
    isStarred: false,
    labels: ['design'],
    folder: 'inbox',
    attachments: [
      { id: 'att-2', filename: 'Brand_Concepts_2024.pdf', mimeType: 'application/pdf', size: 8900000 },
      { id: 'att-3', filename: 'Logo_Variants.zip', mimeType: 'application/zip', size: 15600000 },
    ],
    aiPriority: 'medium',
    aiCategory: 'Design — Review',
  },
  {
    id: 'demo-4',
    threadId: 'thread-4',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'Stripe', email: 'receipts@stripe.com' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: 'Your receipt from UniMail AI — $29.00',
    snippet: 'Payment of $29.00 to UniMail AI was successful...',
    body: `Payment Successful

Amount: $29.00
Date: ${new Date().toLocaleDateString()}
Description: UniMail AI Pro — Monthly Subscription
Card: •••• 4242

Your subscription is active. You have access to:
- Unlimited AI summaries
- Priority scoring for all accounts
- Smart reply drafts
- Advanced search

View your invoice: https://stripe.com/receipt/inv_xyz123

Questions? Contact support@unimail.ai`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    isRead: true,
    isStarred: false,
    labels: ['receipts'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'low',
    aiCategory: 'Finance — Receipt',
  },
  {
    id: 'demo-5',
    threadId: 'thread-5',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'Dr. Maya Patel', email: 'maya.patel@university.edu' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: 'Research collaboration opportunity — ML in email systems',
    snippet: 'Dear colleague, I came across your work on AI-driven email...',
    body: `Dear colleague,

I came across your recent work on AI-driven email classification and I was very impressed by the approach you took with the multi-modal prioritization system.

I'm a professor of Computer Science at Stanford, specializing in NLP applications. My research group is currently exploring the intersection of large language models and personal information management.

I believe there could be a strong synergy between our work. Would you be open to a conversation about potential collaboration? We have a grant proposal deadline coming up in August for an NSF program that seems perfectly aligned.

I'd be happy to share our recent paper (accepted at EMNLP 2024) on context-aware email threading.

Looking forward to hearing from you.

Warm regards,
Dr. Maya Patel
Associate Professor, CS Department
Stanford University`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    isRead: false,
    isStarred: false,
    labels: ['academic'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'medium',
    aiCategory: 'Networking — Opportunity',
  },
  {
    id: 'demo-6',
    threadId: 'thread-6',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'Vercel', email: 'notifications@vercel.com' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: '✓ Deployment successful — uni-email-ai',
    snippet: 'Your deployment to production was successful. Preview available at...',
    body: `✓ Production Deployment Successful

Project: uni-email-ai
Domain: unimail-ai.vercel.app
Branch: main
Commit: feat: add AI priority scoring
Duration: 34s

Changes deployed:
- AI priority scoring pipeline
- Updated inbox view with priority badges
- Performance optimizations for email list

View Deployment →
https://unimail-ai.vercel.app

---
Vercel — Develop. Preview. Ship.`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 420).toISOString(),
    isRead: true,
    isStarred: false,
    labels: ['dev', 'notifications'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'low',
    aiCategory: 'DevOps — Notification',
  },
  {
    id: 'demo-7',
    threadId: 'thread-7',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'Jamie Wong', email: 'jamie@startup.co' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: 'Lunch next week? Also, thoughts on the new AI feature',
    snippet: 'Hey! Haven\'t caught up in a while. Want to grab lunch...',
    body: `Hey!

Haven't caught up in a while. Want to grab lunch next week? I was thinking Thursday at that new ramen place downtown.

Also — I saw the demo of your AI email prioritization feature. That's really impressive! I have some thoughts on how we could integrate something similar into our productivity suite.

Let me know if Thursday works, or suggest another day.

Jamie`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
    isRead: true,
    isStarred: true,
    labels: ['personal'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'medium',
    aiCategory: 'Personal — Social',
  },
  {
    id: 'demo-8',
    threadId: 'thread-8',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'AWS', email: 'no-reply@aws.amazon.com' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: 'AWS Billing Alert: Estimated charges exceed $50.00',
    snippet: 'Your estimated charges for the current billing period have exceeded...',
    body: `AWS Billing Alert

Your estimated charges for the current billing period have exceeded $50.00.

Account: UniMail AI Production
Current estimated charges: $67.43
Threshold: $50.00

Top services:
- Amazon EC2: $32.10
- Amazon S3: $18.45
- Amazon RDS: $12.88
- Other: $4.00

We recommend reviewing your usage to avoid unexpected charges.

Manage your billing →
https://console.aws.amazon.com/billing/

---
Amazon Web Services`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 900).toISOString(),
    isRead: false,
    isStarred: false,
    labels: ['billing', 'important'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'high',
    aiCategory: 'Finance — Alert',
  },
  {
    id: 'demo-9',
    threadId: 'thread-9',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'LinkedIn', email: 'messages-noreply@linkedin.com' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    subject: '5 people viewed your profile this week',
    snippet: 'Your profile was viewed by recruiters and professionals in your network...',
    body: `Weekly Profile Views Summary

5 people viewed your profile this week

Notable viewers:
- Senior Engineering Manager at Google
- VP of Engineering at Anthropic  
- 3 others in your network

Your post "Building AI-first email" received 234 impressions.

Boost your visibility — update your profile today.

View on LinkedIn →`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 1200).toISOString(),
    isRead: true,
    isStarred: false,
    labels: ['social'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'low',
    aiCategory: 'Social — Notification',
  },
  {
    id: 'demo-10',
    threadId: 'thread-10',
    accountId: 'demo',
    provider: 'gmail',
    from: { name: 'Emma Foster', email: 'emma.f@enterprise.com' },
    to: [{ name: 'You', email: 'demo@unimail.ai' }],
    cc: [{ name: 'Team Leads', email: 'leads@enterprise.com' }],
    subject: 'URGENT: Production incident — API latency spike',
    snippet: 'We\'re seeing a significant latency spike on the email sync API...',
    body: `⚠️ URGENT — Production Incident

We're seeing a significant latency spike on the email sync API endpoint since 2:15 PM UTC.

Impact:
- P95 latency increased from 200ms to 3.2s
- Error rate at 12% (threshold: 1%)
- ~2,400 users affected

Root cause investigation:
- Database connection pool exhaustion suspected
- Recent deployment at 2:00 PM may be related

Current actions:
- Rolled back latest deployment
- Increased connection pool size
- Monitoring recovery

Please join the incident channel: #incident-0523

— Emma Foster
SRE Lead, Enterprise.com`,
    bodyHtml: '',
    date: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    isRead: false,
    isStarred: true,
    labels: ['urgent', 'work'],
    folder: 'inbox',
    attachments: [],
    aiPriority: 'high',
    aiCategory: 'Work — Urgent Incident',
  },
];

const DEMO_LABELS: Label[] = [
  { id: 'important', name: 'Important', color: '#ef4444', type: 'system' },
  { id: 'work', name: 'Work', color: '#3b82f6', type: 'user' },
  { id: 'personal', name: 'Personal', color: '#8b5cf6', type: 'user' },
  { id: 'dev', name: 'Development', color: '#10b981', type: 'user' },
  { id: 'design', name: 'Design', color: '#f59e0b', type: 'user' },
  { id: 'github', name: 'GitHub', color: '#6366f1', type: 'user' },
  { id: 'billing', name: 'Billing', color: '#ec4899', type: 'user' },
  { id: 'social', name: 'Social', color: '#14b8a6', type: 'user' },
  { id: 'receipts', name: 'Receipts', color: '#f97316', type: 'user' },
  { id: 'academic', name: 'Academic', color: '#06b6d4', type: 'user' },
  { id: 'urgent', name: 'Urgent', color: '#dc2626', type: 'user' },
  { id: 'notifications', name: 'Notifications', color: '#64748b', type: 'user' },
];

const DEMO_FOLDERS: Folder[] = [
  { id: 'inbox', name: 'Inbox', path: 'INBOX', unreadCount: 5, totalCount: 10, type: 'inbox' },
  { id: 'sent', name: 'Sent', path: 'SENT', unreadCount: 0, totalCount: 45, type: 'sent' },
  { id: 'drafts', name: 'Drafts', path: 'DRAFTS', unreadCount: 0, totalCount: 3, type: 'drafts' },
  { id: 'archive', name: 'Archive', path: 'ARCHIVE', unreadCount: 0, totalCount: 230, type: 'archive' },
  { id: 'spam', name: 'Spam', path: 'SPAM', unreadCount: 0, totalCount: 12, type: 'spam' },
  { id: 'trash', name: 'Trash', path: 'TRASH', unreadCount: 0, totalCount: 8, type: 'trash' },
];

// In-memory state for demo mutations
let demoEmails = [...DEMO_EMAILS];

export class DemoProvider implements EmailProvider {
  readonly providerId: EmailProviderId = 'gmail';

  async getMessages(_account: EmailAccount, options: ListOptions): Promise<ListResult> {
    let filtered = [...demoEmails];

    if (options.folder && options.folder !== 'inbox') {
      filtered = filtered.filter((e) => e.folder === options.folder);
    }

    if (options.label) {
      filtered = filtered.filter((e) => e.labels.includes(options.label!));
    }

    if (options.query) {
      const q = options.query.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.subject.toLowerCase().includes(q) ||
          e.from.name?.toLowerCase().includes(q) ||
          e.from.email.toLowerCase().includes(q) ||
          e.body.toLowerCase().includes(q)
      );
    }

    // Sort by date descending
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const maxResults = options.maxResults || 20;
    const emails = filtered.slice(0, maxResults);

    return { emails, totalCount: filtered.length };
  }

  async getMessage(_account: EmailAccount, messageId: string): Promise<Email> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (!email) throw new Error(`Email not found: ${messageId}`);
    return { ...email };
  }

  async searchMessages(_account: EmailAccount, query: string, maxResults = 20): Promise<Email[]> {
    const result = await this.getMessages(_account, { query, maxResults });
    return result.emails;
  }

  async sendMessage(_account: EmailAccount, draft: Draft): Promise<{ id: string }> {
    const id = `demo-sent-${Date.now()}`;
    const newEmail: Email = {
      id,
      accountId: 'demo',
      provider: 'gmail',
      from: { name: 'You', email: 'demo@unimail.ai' },
      to: draft.to,
      cc: draft.cc,
      bcc: draft.bcc,
      subject: draft.subject,
      snippet: draft.body.slice(0, 100),
      body: draft.body,
      bodyHtml: draft.bodyHtml,
      date: new Date().toISOString(),
      isRead: true,
      isStarred: false,
      labels: ['sent'],
      folder: 'sent',
      attachments: [],
    };
    demoEmails.unshift(newEmail);
    return { id };
  }

  async replyToMessage(_account: EmailAccount, messageId: string, draft: Draft): Promise<{ id: string }> {
    const original = demoEmails.find((e) => e.id === messageId);
    if (!original) throw new Error(`Email not found: ${messageId}`);
    return this.sendMessage(_account, {
      ...draft,
      subject: `Re: ${original.subject}`,
      inReplyTo: messageId,
      threadId: original.threadId,
    });
  }

  async forwardMessage(_account: EmailAccount, messageId: string, to: EmailAddress[]): Promise<{ id: string }> {
    const original = demoEmails.find((e) => e.id === messageId);
    if (!original) throw new Error(`Email not found: ${messageId}`);
    return this.sendMessage(_account, {
      to,
      subject: `Fwd: ${original.subject}`,
      body: `---------- Forwarded message ----------\nFrom: ${original.from.name} <${original.from.email}>\nDate: ${original.date}\nSubject: ${original.subject}\n\n${original.body}`,
    });
  }

  async markAsRead(_account: EmailAccount, messageId: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email) email.isRead = true;
  }

  async markAsUnread(_account: EmailAccount, messageId: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email) email.isRead = false;
  }

  async starMessage(_account: EmailAccount, messageId: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email) email.isStarred = true;
  }

  async unstarMessage(_account: EmailAccount, messageId: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email) email.isStarred = false;
  }

  async archiveMessage(_account: EmailAccount, messageId: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email) email.folder = 'archive';
  }

  async deleteMessage(_account: EmailAccount, messageId: string): Promise<void> {
    demoEmails = demoEmails.filter((e) => e.id !== messageId);
  }

  async moveMessage(_account: EmailAccount, messageId: string, folder: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email) email.folder = folder;
  }

  async addLabel(_account: EmailAccount, messageId: string, label: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email && !email.labels.includes(label)) email.labels.push(label);
  }

  async removeLabel(_account: EmailAccount, messageId: string, label: string): Promise<void> {
    const email = demoEmails.find((e) => e.id === messageId);
    if (email) email.labels = email.labels.filter((l) => l !== label);
  }

  async getLabels(): Promise<Label[]> {
    return [...DEMO_LABELS];
  }

  async getFolders(): Promise<Folder[]> {
    // Recalculate counts
    return DEMO_FOLDERS.map((f) => ({
      ...f,
      unreadCount: demoEmails.filter((e) => e.folder === f.id && !e.isRead).length,
      totalCount: demoEmails.filter((e) => e.folder === f.id).length,
    }));
  }
}
