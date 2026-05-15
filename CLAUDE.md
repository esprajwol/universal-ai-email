# CLAUDE.md — UniMail AI

## Project Overview
UniMail AI is an AI-first universal email client built as a mobile-ready Progressive Web App (PWA). It supports Gmail, Office 365, and IMAP providers (Yahoo, AOL) through a unified inbox experience with intelligent AI features.

## Tech Stack
- **Framework**: Next.js 14+ (App Router) with TypeScript
- **State Management**: Zustand
- **Styling**: Vanilla CSS with CSS Custom Properties (design tokens)
- **Rich Text**: TipTap editor
- **AI**: OpenAI GPT-4o-mini / GPT-4o
- **Auth**: NextAuth.js v5 (multi-provider OAuth)
- **Email Providers**: googleapis, @microsoft/microsoft-graph-client, imapflow
- **Deployment**: Vercel (serverless)
- **Animation**: Framer Motion

## Architecture

### Provider Abstraction Layer
All email providers implement the `EmailProvider` interface defined in `src/lib/email/types.ts`. This enables uniform handling regardless of backend protocol (REST API vs IMAP).

```
src/lib/email/
├── types.ts          # EmailProvider interface, Email, Thread types
├── gmail.ts          # Gmail API adapter
├── outlook.ts        # Microsoft Graph adapter
├── imap.ts           # IMAP/SMTP adapter (Yahoo, AOL, generic)
└── unified.ts        # Unified inbox aggregator
```

### AI Service Layer
AI features are integrated as first-class capabilities, not bolt-ons. Located in `src/lib/ai/`.

```
src/lib/ai/
├── service.ts        # Core AI service (OpenAI integration)
├── prompts.ts        # Prompt templates for all AI features
├── summarize.ts      # Email summarization
├── draft.ts          # Smart reply draft generation
└── prioritize.ts     # Email priority scoring
```

### Frontend Architecture
```
src/app/              # Next.js App Router pages
src/components/        # Reusable React components
src/hooks/             # Custom React hooks
src/stores/            # Zustand state stores
src/lib/               # Core libraries and utilities
```

## Agents (Multi-Agent Workflow)

### 1. Architect Agent
- System design, API contracts, DB schema
- Owns: `src/lib/email/types.ts`, architecture docs
- Skills: `system-design`, `api-contract-definition`

### 2. Backend Agent
- API routes, provider adapters, auth flows
- Owns: `src/app/api/`, `src/lib/email/`, `src/lib/auth/`
- Skills: `email-provider-adapter`, `oauth-flow`, `api-route-creation`

### 3. Frontend Agent
- React components, state management, UI/UX
- Owns: `src/components/`, `src/app/(pages)/`, `src/stores/`
- Skills: `component-creation`, `state-management`, `responsive-design`

### 4. AI Agent
- Prompt engineering, LLM integration, caching
- Owns: `src/lib/ai/`
- Skills: `prompt-engineering`, `streaming-response`, `ai-cache`

### 5. QA Agent
- Test writing, coverage analysis, bug fixing
- Owns: `__tests__/`, `*.test.ts`
- Skills: `unit-testing`, `integration-testing`, `e2e-testing`

## Skills Registry

| Skill | Description | Used By |
|---|---|---|
| `email-provider-adapter` | Create/modify email provider implementations | Backend Agent |
| `oauth-flow` | Implement OAuth 2.0 flows for email providers | Backend Agent |
| `prompt-engineering` | Design and optimize LLM prompts | AI Agent |
| `component-creation` | Build React components with design system | Frontend Agent |
| `responsive-design` | Ensure mobile-first responsive layouts | Frontend Agent |
| `api-route-creation` | Create Next.js API routes with validation | Backend Agent |
| `streaming-response` | Implement SSE streaming for AI responses | AI Agent |
| `unit-testing` | Write Jest/Vitest unit tests | QA Agent |

## Hooks

| Hook | Trigger | Action |
|---|---|---|
| `pre-commit` | Before git commit | Run ESLint + TypeScript check |
| `pre-build` | Before `next build` | Validate env vars, run type check |
| `post-deploy` | After Vercel deploy | Smoke test critical endpoints |
| `on-error` | Runtime error | Log structured error context |

## Plugins

| Plugin | Purpose |
|---|---|
| `email-sanitizer` | Sanitize HTML email content (DOMPurify) to prevent XSS |
| `token-manager` | Handle OAuth token encryption, storage, and refresh |
| `ai-cache` | Cache AI responses (summaries, priorities) with TTL |
| `unified-inbox` | Merge and sort emails from multiple providers |
| `pwa-manager` | Service worker registration, offline support, install prompt |

## Conventions

### Code Style
- TypeScript strict mode enabled
- All provider adapters implement `EmailProvider` interface
- AI features are behind feature flags (can work without API key)
- All API routes include error handling with structured responses
- Components use CSS Modules or inline CSS custom properties

### File Naming
- Components: PascalCase (`EmailList.tsx`)
- Utilities: camelCase (`formatDate.ts`)
- Types: PascalCase with `.types.ts` suffix when standalone
- API routes: kebab-case directories (`/api/emails/[id]/`)

### Error Handling
- All async operations wrapped in try/catch
- API routes return `{ data, error, status }` shape
- Client-side errors show toast notifications
- Never expose internal error details to client

### Security
- OAuth tokens stored server-side only (encrypted)
- Email HTML sanitized before rendering (DOMPurify)
- CSRF protection via NextAuth
- Rate limiting on AI endpoints
- No sensitive data in client-side state
