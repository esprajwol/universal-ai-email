# UniMail AI — Architecture Document

## Overview
UniMail AI is an AI-first universal email client built as a mobile-ready PWA using Next.js 14+ (App Router). It provides a unified inbox across Gmail, Office 365, and IMAP providers with intelligent AI features including email summarization, smart reply drafts, and priority scoring.

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Client (PWA)                       │
│  Next.js App Router │ React 18 │ Zustand │ CSS     │
│  Service Worker │ Offline Support │ Install Prompt  │
└──────────────────────┬──────────────────────────────┘
                       │ fetch() / Server Actions
┌──────────────────────▼──────────────────────────────┐
│               API Layer (Serverless)                 │
│  /api/emails      — CRUD operations                 │
│  /api/emails/[id] — Single email + mutations        │
│  /api/emails/send — Send / Reply / Forward          │
│  /api/ai          — Summarize / Draft / Smart Reply │
└──────────┬───────────────────────┬──────────────────┘
           │                       │
┌──────────▼──────────┐  ┌────────▼─────────────────┐
│  Provider Adapters   │  │    AI Service Layer      │
│  ┌─────────────────┐ │  │  OpenAI GPT-4o-mini     │
│  │ Gmail Adapter   │ │  │  ├─ Summarization       │
│  │ (googleapis)    │ │  │  ├─ Draft Generation     │
│  ├─────────────────┤ │  │  ├─ Smart Replies        │
│  │ Outlook Adapter │ │  │  ├─ Priority Scoring     │
│  │ (MS Graph)      │ │  │  └─ Response Caching     │
│  ├─────────────────┤ │  │                          │
│  │ IMAP Adapter    │ │  │  Fallback: Heuristic     │
│  │ (imapflow)      │ │  │  (works without API key) │
│  ├─────────────────┤ │  └──────────────────────────┘
│  │ Demo Provider   │ │
│  │ (mock data)     │ │
│  └─────────────────┘ │
└──────────────────────┘
```

## Key Design Decisions

### 1. Provider Abstraction Layer
All email providers implement a unified `EmailProvider` interface (`src/lib/email/types.ts`). This allows the frontend to be completely provider-agnostic — it only interacts with normalized `Email`, `Folder`, and `Label` types.

### 2. AI-First Architecture
AI is not a bolt-on feature. Every email view includes:
- **Automatic summarization** on email open (lazy, cached)
- **Smart reply suggestions** generated alongside the summary
- **Priority badges** visible in the inbox list (HIGH/MEDIUM/LOW)
- **AI Draft** button in compose for one-click reply generation

Fallback heuristics ensure all AI features work even without an OpenAI API key.

### 3. Demo Provider Pattern
A `DemoProvider` implements the full `EmailProvider` interface with realistic mock data. This enables:
- Instant demo without OAuth setup
- Reference implementation for new provider adapters
- Test data for automated testing

### 4. State Management
Zustand provides a single store (`src/stores/emailStore.ts`) managing:
- Email data and selected email
- UI state (view mode, sidebar, loading)
- Compose state (new/reply/forward)
- AI state (summary, smart replies, draft)

Optimistic updates ensure snappy UX — mutations update the store immediately, then sync with the API.

## File Structure
```
src/
├── app/
│   ├── api/
│   │   ├── ai/route.ts              # AI endpoints
│   │   └── emails/
│   │       ├── route.ts             # List emails
│   │       ├── [id]/route.ts        # Single email + mutations
│   │       └── send/route.ts        # Send/reply/forward
│   ├── globals.css                  # Design system
│   ├── layout.tsx                   # Root layout + PWA meta
│   └── page.tsx                     # Main app page
├── components/
│   ├── Sidebar.tsx                  # Folders, labels, account
│   ├── TopBar.tsx                   # Search, navigation
│   ├── EmailList.tsx                # Inbox email list
│   ├── EmailDetail.tsx              # Email view + AI panel
│   ├── ComposeView.tsx              # Compose/reply/forward
│   └── Toast.tsx                    # Notifications
├── lib/
│   ├── ai/
│   │   ├── prompts.ts              # LLM prompt templates
│   │   └── service.ts              # AI service + caching
│   └── email/
│       ├── types.ts                # EmailProvider interface
│       └── demo-provider.ts        # Demo/mock provider
└── stores/
    └── emailStore.ts               # Zustand global state
```

## Security Considerations
- OAuth tokens stored server-side only (encrypted at rest)
- Email HTML sanitized via DOMPurify before rendering
- API routes validate input and return structured error responses
- CORS configured for same-origin only
- No sensitive data exposed to client-side state

## Deployment
- **Platform**: Vercel (free tier)
- **Build**: `next build` (static + serverless functions)
- **Environment**: Variables configured in Vercel dashboard
- **PWA**: Manifest + service worker for installability
