// ============================================================
// EmailProvider Interface — Core abstraction for all providers
// ============================================================

export type EmailProviderId = 'gmail' | 'outlook' | 'imap';

export interface EmailAccount {
  id: string;
  email: string;
  name: string;
  provider: EmailProviderId;
  avatar?: string;
  accessToken: string;
  refreshToken?: string;
  tokenExpiry?: Date;
  imapConfig?: IMAPConfig;
}

export interface IMAPConfig {
  host: string;
  port: number;
  secure: boolean;
  smtpHost: string;
  smtpPort: number;
}

export interface Email {
  id: string;
  threadId?: string;
  accountId: string;
  provider: EmailProviderId;
  from: EmailAddress;
  to: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  subject: string;
  snippet: string;
  body: string;
  bodyHtml?: string;
  date: string;
  isRead: boolean;
  isStarred: boolean;
  labels: string[];
  folder: string;
  attachments: Attachment[];
  // AI-enriched fields
  aiSummary?: string;
  aiPriority?: 'high' | 'medium' | 'low';
  aiCategory?: string;
}

export interface EmailAddress {
  name?: string;
  email: string;
}

export interface Attachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  url?: string;
}

export interface Label {
  id: string;
  name: string;
  color?: string;
  type: 'system' | 'user';
}

export interface Folder {
  id: string;
  name: string;
  path: string;
  unreadCount: number;
  totalCount: number;
  type: 'inbox' | 'sent' | 'drafts' | 'trash' | 'spam' | 'archive' | 'custom';
}

export interface Draft {
  to: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  subject: string;
  body: string;
  bodyHtml?: string;
  attachments?: File[];
  inReplyTo?: string;
  threadId?: string;
}

export interface ListOptions {
  folder?: string;
  label?: string;
  query?: string;
  maxResults?: number;
  pageToken?: string;
  includeSpam?: boolean;
}

export interface ListResult {
  emails: Email[];
  nextPageToken?: string;
  totalCount?: number;
}

// ============================================================
// EmailProvider Interface — All providers must implement this
// ============================================================

export interface EmailProvider {
  readonly providerId: EmailProviderId;

  // Read operations
  getMessages(account: EmailAccount, options: ListOptions): Promise<ListResult>;
  getMessage(account: EmailAccount, messageId: string): Promise<Email>;
  searchMessages(account: EmailAccount, query: string, maxResults?: number): Promise<Email[]>;

  // Write operations
  sendMessage(account: EmailAccount, draft: Draft): Promise<{ id: string }>;
  replyToMessage(account: EmailAccount, messageId: string, draft: Draft): Promise<{ id: string }>;
  forwardMessage(account: EmailAccount, messageId: string, to: EmailAddress[]): Promise<{ id: string }>;

  // Organize operations
  markAsRead(account: EmailAccount, messageId: string): Promise<void>;
  markAsUnread(account: EmailAccount, messageId: string): Promise<void>;
  starMessage(account: EmailAccount, messageId: string): Promise<void>;
  unstarMessage(account: EmailAccount, messageId: string): Promise<void>;
  archiveMessage(account: EmailAccount, messageId: string): Promise<void>;
  deleteMessage(account: EmailAccount, messageId: string): Promise<void>;
  moveMessage(account: EmailAccount, messageId: string, folder: string): Promise<void>;
  addLabel(account: EmailAccount, messageId: string, label: string): Promise<void>;
  removeLabel(account: EmailAccount, messageId: string, label: string): Promise<void>;

  // Metadata
  getLabels(account: EmailAccount): Promise<Label[]>;
  getFolders(account: EmailAccount): Promise<Folder[]>;
}

// ============================================================
// API Response Types
// ============================================================

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  status: number;
}

export interface UnifiedEmail extends Email {
  accountEmail: string;
  accountName: string;
  accountAvatar?: string;
}
