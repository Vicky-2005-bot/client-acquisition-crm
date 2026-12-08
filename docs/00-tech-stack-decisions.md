# Technology Decisions

Chosen before any application code, per spec §31/§43. Each choice is justified against the actual requirements (AI-driven research/scoring, background jobs, human-approval gates, email/appointment/CRM workflows, solo-freelancer operating cost).

| Layer | Choice | Why this and not the alternative |
|---|---|---|
| Frontend | Next.js 14+ (App Router), React, TypeScript | Spec mandates it. App Router gives us server components for admin pages (DB reads without a separate API hop) and route handlers for the API in the same codebase — no second backend to deploy/version for an MVP run by one person. |
| Styling | Tailwind CSS | Fast to build consistent dashboard/kanban/table UI without a component-library lock-in; matches §30 "clean, modern, consistent" without custom design-system overhead. |
| Backend | Next.js Route Handlers (`app/api/**/route.ts`) | Spec says use Next.js server functionality "unless a separate backend is technically justified." Nothing here needs a separate backend — the only thing that needs isolation is long-running work, which goes to a **separate worker process**, not a separate web backend. |
| Database | PostgreSQL | Spec mandates it. Relational integrity (FKs, unique constraints) matters here: duplicate prospect detection, stage history, invoice/payment consistency. |
| ORM | Prisma | Typed schema-as-code, built-in migrations, good fit for a single evolving relational schema with ~25 tables and many FKs. (Drizzle is a reasonable alternative; Prisma is chosen for migration tooling maturity and the generated client's ergonomics for a solo dev.) Used consistently — no raw SQL except narrow, reviewed exceptions (e.g. full-text search). |
| Validation | Zod | Shared schemas between route handlers (server-side source of truth) and forms (client-side UX feedback). Every API input is parsed through Zod before touching Prisma. |
| Auth | Auth.js (NextAuth) credentials provider + Prisma adapter, server-side session checks | Admin-only login for MVP (§5/§25). Avoids hand-rolling session/cookie security. Every admin route is re-checked server-side in middleware **and** in the handler — never trust a client-side role check alone. |
| AI | Anthropic Claude API (Messages API), called only from server-side code (route handlers / worker jobs) | Spec requires "an LLM API exclusively through secure server-side code." Used for gap analysis, scoring rationale, email drafting — never for inventing "verified" facts (see Research Architecture, doc 1). |
| Background jobs | BullMQ + Redis, run in a separate Node worker process | Research, AI analysis, demo generation, and email sending are slow/flaky (external sites, external APIs) and must not block web requests (§17). BullMQ gives queues, retries, backoff, and job state out of the box; Redis is cheap to host (Upstash) and reused for rate limiting. |
| Email | Provider-agnostic `EmailProvider` interface (§16), initial implementation on Resend (transactional email, clean webhook model for bounces/opens) | Keeps us swappable to Postgres-backed SMTP or Postmark later without touching call sites. |
| File/image storage | Not required for MVP (demo templates use static assets + prospect-provided text); add S3-compatible storage (e.g. Cloudflare R2) in Phase 2 if logo/image personalization is added | Avoids an unnecessary dependency in the MVP. |
| Hosting (app) | Vercel (or any Node host) for the Next.js app | Matches Next.js App Router features (ISR for demo pages, edge-friendly) without extra ops. |
| Hosting (worker) | A small always-on Node process (Railway/Fly.io/Render) running the BullMQ worker | Vercel serverless functions cannot run long-lived queue consumers. |
| Hosting (DB) | Managed Postgres (Neon/Supabase/RDS) | Managed backups, point-in-time recovery, connection pooling (important with serverless Next.js functions). |
| Hosting (Redis) | Upstash Redis (or managed Redis) | Serverless-friendly, cheap at MVP scale. |
| Monitoring/Logging | Structured logs to stdout + a log sink (Axiom/Logtail) and error tracking (Sentry) | Needed for §28 error handling / §29 audit logging to be actionable, not just stored. |

No payment gateway, calendar API, or scraping/data-provider integration is wired into the MVP — those are named explicitly in the spec as Phase 2/3 or "future," and building them now would be inventing integrations ahead of need (§31: "do not invent unavailable integrations").
