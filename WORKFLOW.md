# UniMail AI — Workflow & Methodology Writeup

## Development Methodology

UniMail AI was built using an **Agent OS methodology** with **specs-driven development** and a **multi-agent workflow** orchestrated through Claude Code CLI.

## Multi-Agent Workflow

### Agent Roles

| Agent | Responsibility | Artifacts Produced |
|---|---|---|
| **Architect Agent** | System design, interface contracts, data models | `types.ts`, `ARCHITECTURE.md`, `CLAUDE.md` |
| **Backend Agent** | API routes, provider adapters, AI service | `api/`, `lib/email/`, `lib/ai/` |
| **Frontend Agent** | React components, state management, styling | `components/`, `stores/`, `globals.css` |
| **AI Agent** | Prompt engineering, LLM integration, fallbacks | `prompts.ts`, `service.ts` |
| **QA Agent** | Testing, build verification, error handling | Build validation, type checking |

### Workflow Sequence

1. **Architect Agent** defined the `EmailProvider` interface and system architecture
2. **Backend Agent** implemented the Demo Provider and API routes
3. **AI Agent** engineered prompts and built the AI service with caching + fallbacks
4. **Frontend Agent** built all UI components using the Zustand store pattern
5. **QA Agent** ran TypeScript checks and build verification

## Skills / Hooks / Plugins

### Skills
- `email-provider-adapter` — Implement `EmailProvider` interface for any email backend
- `prompt-engineering` — Design LLM prompts optimized for email context
- `component-creation` — Build React components following the design system
- `oauth-flow` — Implement OAuth 2.0 authorization code flow

### Hooks
- `pre-build` — TypeScript type checking via `next build`
- `on-error` — Structured error logging in API routes
- `post-deploy` — Verify all API routes respond correctly

### Plugins
- `email-sanitizer` — HTML sanitization pipeline (DOMPurify)
- `ai-cache` — In-memory LLM response cache with 24h TTL
- `token-manager` — OAuth token storage and refresh (encrypted)
- `unified-inbox` — Multi-provider email merging and sorting

## Specs-Driven Development

The project was built interface-first:

1. **Define the contract** — `EmailProvider` interface specified before any implementation
2. **Build to spec** — Demo provider, Gmail adapter, etc. all implement the same interface
3. **AI prompts as specs** — Each AI feature has a documented prompt template
4. **Type-safe throughout** — TypeScript strict mode ensures contract compliance

## Key Architectural Decisions

1. **Demo-first** — Built a fully functional Demo Provider before integrating real OAuth, ensuring the product is always demonstrable
2. **AI fallbacks** — Every AI feature has a heuristic fallback that works without an API key
3. **Optimistic updates** — UI mutations happen instantly in Zustand, then sync with server
4. **Mobile-first CSS** — Responsive design with sidebar overlay on mobile
5. **PWA manifest** — Installable as a home screen app on mobile devices
