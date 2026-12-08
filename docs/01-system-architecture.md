# System Architecture

## 1. High-level component diagram

```
                              ┌─────────────────────────┐
                              │        Admin User        │
                              └────────────┬─────────────┘
                                           │ HTTPS
                              ┌────────────▼─────────────┐
                              │   Next.js App (Vercel)    │
                              │ ───────────────────────── │
                              │  (admin)/*   – dashboard,  │
                              │  prospects, CRM, campaigns │
                              │  (public)/demo/[slug]      │
                              │  (public)/book/[slug]      │
                              │  app/api/**  route handlers│
                              └──────┬───────────┬────────┘
                                     │           │
                      Prisma Client  │           │  enqueue job
                                     │           │
                 ┌───────────────────▼──┐     ┌──▼─────────────────────┐
                 │   PostgreSQL (Neon)   │     │   Redis (Upstash)       │
                 │  all persistent state │◄────┤  BullMQ queues +        │
                 └───────────┬───────────┘     │  rate-limit counters    │
                             │                  └──────────┬──────────────┘
                             │ Prisma Client               │ consume
                             │                  ┌───────────▼───────────┐
                             │                  │  Worker process (Node) │
                             │                  │  - research jobs       │
                             │                  │  - AI analysis jobs    │
                             │                  │  - scoring jobs        │
                             │                  │  - demo generation     │
                             │                  │  - email send jobs     │
                             │                  │  - follow-up jobs      │
                             │                  └──────┬───────┬────────┘
                             │                          │       │
                             │              ┌───────────▼─┐   ┌▼────────────────┐
                             │              │ Research     │   │ AIProvider       │
                             │              │ fetcher      │   │ (Claude API)     │
                             │              │ (HTTP+HTML   │   └──────────────────┘
                             │              │  parser,     │
                             │              │  robots.txt) │
                             │              └──────┬───────┘
                             │                     │ fetch (rate-limited, timeout)
                             │              ┌──────▼───────────┐
                             │              │ Prospect website  │
                             │              │ (external, 3rd-   │
                             │              │  party, untrusted)│
                             │              └───────────────────┘
                             │
                             │                  ┌──────────────────┐
                             └──────────────────┤ EmailProvider     │
                                                 │ (Resend, pluggable)│
                                                 └─────────┬─────────┘
                                                           │ webhooks (bounce/open/click)
                                                 ┌─────────▼─────────┐
                                                 │ app/api/webhooks/  │
                                                 │ email               │
                                                 └────────────────────┘

                 ┌───────────────────────┐
                 │   Prospect (no login)  │── views demo/proposal, books consultation
                 └───────────┬────────────┘
                              │ HTTPS (public, unauthenticated)
                 ┌───────────▼────────────┐
                 │ (public)/demo/[slug]    │
                 │ (public)/book/[slug]    │
                 └─────────────────────────┘
```

Two trust boundaries matter architecturally:
1. **Admin surface** (`(admin)/*`, most of `app/api/**`) — requires an authenticated session with role `ADMIN`, enforced in middleware and again per-handler.
2. **Public surface** (`(public)/demo/[slug]`, `(public)/book/[slug]`, `app/api/public/**`) — unauthenticated by design (prospects never get accounts in the MVP), so every public endpoint is validated, rate-limited, and only ever reads/writes the narrow slice of data a prospect is allowed to touch (their own demo/proposal, appointment booking).

## 2. Component architecture

- **Web app (Next.js, App Router)** — renders the admin dashboard as server components (direct Prisma reads, no internal API round-trip) and exposes `app/api/**` route handlers for all mutations and for anything the public pages or client components need. Client components are used only where interactivity requires it (kanban drag-and-drop, forms, filters).
- **Worker process** — a separate Node entrypoint (`worker/index.ts`) that boots BullMQ workers for each queue. Deployed as a long-running process, independent from the web app's deploy/scale lifecycle. The web app never calls external sites or the AI API synchronously inside a request — it enqueues a job and returns immediately with a `QUEUED` status.
- **Research fetcher** — a library (`lib/research/*`), used only by the worker, responsible for fetching a prospect's website and extracting structured, verifiable observations. See §7 Research Architecture.
- **AIProvider** — a thin interface (`lib/ai/provider.ts`) wrapping the Claude API. All prompts live in `lib/ai/prompts/*` as versioned templates, not inline strings, so prompt changes are reviewable and testable.
- **EmailProvider** — interface (`lib/email/provider.ts`) implemented by `lib/email/providers/resend.ts`. Swapping providers means writing one new file, not touching call sites.
- **Database** — single PostgreSQL instance, accessed only through Prisma from the web app and the worker (both share `lib/db.ts`, a singleton Prisma client).

## 3. Authentication architecture

- Auth.js (NextAuth) with the Credentials provider (email + bcrypt-hashed password) and the Prisma adapter for session storage.
- Sessions: database-backed sessions (not pure JWT) so an admin can be revoked server-side immediately (important since this product holds prospect PII and draft outreach copy).
- `middleware.ts` protects every path under `(admin)` and every `app/api/*` route except the explicit public ones (`app/api/public/**`, `app/api/webhooks/**`, `app/api/auth/**`). Unauthenticated requests to protected routes are redirected (pages) or 401'd (API).
- Every route handler additionally re-checks `session.user.role === 'ADMIN'` server-side before touching data — middleware is a first line of defense, not the only one, per §25 "never rely only on frontend authorization."
- Roles: MVP ships one real role, `ADMIN`. The `roles` table and `User.roleId` FK exist from day one so adding `SALES_REP` / `VIEWER` later is a data change, not a schema migration under pressure.
- Password recovery: token-based reset (hashed, single-use, time-limited token stored in DB), emailed via the same EmailProvider.
- Prospects never authenticate. Their "access" is a cryptographically random, unguessable slug (`proposals.slug`, `appointments` lookup by booking token) — effectively a capability URL. Slugs are generated server-side with `crypto.randomBytes`, never derived from guessable data (institution name, sequential ID).

## 4. AI architecture

- All AI calls happen in worker jobs, never directly from a request handler that's waiting on the prospect-facing UI, and never from the browser.
- `AIProvider.complete({ system, prompt, schema })` — every call that expects structured output passes a Zod schema and the provider parses/validates the model's JSON response before it touches the database. A failed parse is a job failure (retried, then marked `FAILED` with the raw output logged for admin review) — it is never silently coerced into a guess.
- **Hard separation of verified data from AI output** (§8) is enforced at the data layer, not just in prompts:
  - `research_observations` rows always carry `source = 'VERIFIED'` and a `source_reference` (URL + fetch timestamp) or `source = 'UNVERIFIED'` with a reason.
  - `ai_analyses` rows reference the `research_run_id` they were generated from and store each claim tagged `kind: 'STRENGTH' | 'WEAKNESS' | 'MISSING_FEATURE' | 'OPPORTUNITY' | 'RECOMMENDATION' | 'EXPECTED_BENEFIT'`. The generation prompt is instructed, and the output schema enforces, that every weakness/strength claim must cite an `observation_id` from the same research run — if the model asserts something with no backing observation id, the job rejects that item rather than storing it as fact.
  - Rendering layers (admin UI, proposal page, email) visually and textually distinguish "What we found" (verified) from "What we recommend" (AI-generated, clearly labeled, non-committal language — "could," "may," never "will" or fabricated percentages).
- Lead scoring prompt returns the five component scores (0–20 each) **and** a short explanation per component; the weighted total is computed in code (not trusted from the model), so the arithmetic is always correct and auditable.
- Cost control (§27): every AI call is logged (`activity_logs` + a lightweight `ai_usage` counter per day) with token counts from the API response. Research/analysis results are cached by `(prospect_id, content_hash)` — re-running analysis on unchanged research data returns the cached `ai_analyses` row instead of re-calling the API. A per-day usage cap (configurable in `system_settings`) blocks further AI job processing and logs a `FAILED` state with a clear reason once hit.

## 5. Research architecture

- Triggered manually by the admin per prospect (MVP) — "Start research" enqueues a `research` job.
- The fetcher:
  1. Checks `robots.txt` for the target host; if crawling the relevant paths is disallowed, the run is marked `BLOCKED` and no further pages are fetched.
  2. Fetches the homepage and a small, bounded set of likely-relevant pages (nav links matching keywords like "admission," "contact," "about," "enquiry" — max page count configurable, default 8).
  3. Applies a per-request timeout (default 10s) and an overall per-run timeout (default 90s), with capped retries (2) on transient network errors only (not on 4xx/robots-blocked).
  4. Parses HTML (readability/DOM parsing, no headless browser in MVP — add Playwright later if JS-rendered sites need it) to extract: presence/absence of enquiry form, contact info, admissions info, mobile viewport meta tag, basic performance signal (response time, page weight), nav structure, testimonials/gallery/FAQ sections, SEO basics (title/meta description presence).
  5. Every extracted fact becomes a `research_observations` row with `source = VERIFIED`, `source_reference` = the fetched URL, and a `confidence` field. Anything the fetcher could not determine (e.g., site blocked it, page required JS) is stored as `source = UNVERIFIED` with a `reason` — it is never inferred or guessed.
- Crawl status lifecycle lives on `research_runs.status`: `QUEUED → FETCHING → PARSING → COMPLETED | FAILED | BLOCKED`.
- Respecting external sites: a global politeness delay between requests to the same host, a descriptive User-Agent string identifying the tool and a contact email, and honoring `robots.txt` unconditionally. No CAPTCHA bypassing, no headless-browser fingerprint spoofing. If a site actively blocks the fetcher (403/429, or robots disallow), the run stops and is marked `BLOCKED` — the admin can still manually fill in observations.

## 6. Background-job architecture

- Queues (BullMQ, one queue per job family so retry/backoff policy can differ): `research`, `ai-analysis`, `scoring`, `demo-generation`, `email-generation`, `email-send`, `follow-up`, `analytics-rollup`.
- Every job row is mirrored in a `background_jobs` tracking concept (surfaced via each job's own status field on its owning entity — e.g. `research_runs.status`, `emails.status` — plus a generic `activity_logs` entry) so the admin UI can show progress without querying Redis directly.
- States: `QUEUED → PROCESSING → COMPLETED | FAILED | RETRYING`. BullMQ's built-in exponential backoff (e.g. 3 attempts, 30s/2m/10m) is used for transient failures (network, rate limit from the AI/email provider); non-retriable failures (robots-blocked, invalid email schema) fail immediately with a stored reason.
- The worker process is horizontally scalable (multiple instances can consume the same Redis-backed queues) but MVP runs a single instance — the architecture doesn't block scaling later.

## 7. Email architecture

```
interface EmailProvider {
  send(message: OutboundEmail): Promise<{ providerMessageId: string }>
  getStatus(providerMessageId: string): Promise<EmailStatus>
  handleWebhook(payload: unknown, headers: Headers): WebhookEvent[]
  validateConfiguration(): Promise<boolean>
}
```
- `lib/email/providers/resend.ts` implements this against Resend's API; credentials come from `RESEND_API_KEY` (server-only env var).
- Every generated email is a draft (`emails.status = DRAFT`) until an admin explicitly approves it (`APPROVED`) — only then can the `email-send` job pick it up (`SENDING → SENT | FAILED`).
- Before sending: check the prospect's email against `suppression_list` (manual unsubscribes, hard bounces) and a duplicate-send guard (don't re-send the same campaign/prospect pair).
- Rate limiting: a configurable per-day and per-hour send cap enforced via a Redis counter, independent of provider-side limits — this is a deliberate product control against "uncontrolled bulk spam" (§15), not just a quota workaround.
- Webhooks (`app/api/webhooks/email/route.ts`) receive bounce/open/click/unsubscribe events, verify the provider's signature, and write `email_events` rows; a hard bounce or unsubscribe automatically adds the address to `suppression_list`.

## 8. Appointment architecture

- Admin configures availability (simple weekly recurring windows + blackout dates, stored in `system_settings` or a small `availability_rules` table) in MVP — no external calendar sync yet.
- All timestamps stored in UTC (`timestamptz` in Postgres); the booking form captures the prospect's IANA timezone (`appointments.timezone`) and the UI renders times converted client-side — never stores "local time" ambiguously.
- Booking flow: public page reads availability (minus already-booked slots) → prospect submits → row created with `status = PENDING` → confirmation email to both admin and prospect → admin can confirm/reschedule/cancel, each transition emailing the other party and writing an `activity_logs` row.
- Designed so a future calendar integration (Google Calendar/Cal.com) only has to (a) push confirmed bookings out and (b) pull external busy/free time into the availability check — no schema change needed, just a new service behind the same booking logic.

## 9. CRM architecture

- `crm_stage_history` is append-only: every stage transition on a `deals`/prospect record inserts a new row (`from_stage`, `to_stage`, `changed_by`, `changed_at`, optional `note`). The kanban board is a view over "current stage" (latest history row per deal), never a mutable single column with no trail.
- Stage set matches §19 exactly (`NEW` through `WON`/`LOST`) and is a Postgres enum, so invalid stages are rejected at the DB layer, not just in application code.

## 10. Payment architecture

- MVP: manual bookkeeping only. `invoices` and `payments` tables record what was invoiced and what was paid, entered by the admin — no card data touches this system (§22, §26: never store raw card info).
- Architected so a future gateway (Stripe) adds a `payment_intents`-style field set and a webhook handler without changing the existing `invoices`/`payments` shape — the manual flow and a gateway flow both just produce `payments` rows.
- `subscriptions` table exists from day one (for recurring maintenance/hosting revenue, §23) even though billing itself is manual in MVP — it tracks billing cycle, amount, start/renewal/cancellation dates, and status, which is enough for the admin dashboard to show recurring revenue and upcoming renewals.

## 11. Security architecture

- **Input validation**: every route handler parses `req.json()`/query params through a Zod schema before any DB call; invalid input is a 400 with field-level errors, never passed through.
- **XSS**: React escapes by default; the one place raw HTML is relevant (demo template content) is rendered from admin-authored/AI-generated plain text inserted into fixed JSX templates — never `dangerouslySetInnerHTML` from unsanitized AI or prospect input.
- **SQL injection**: Prisma parameterizes all queries; no raw SQL string concatenation. The few raw-SQL exceptions (if any, e.g. full-text search) use Prisma's tagged-template `$queryRaw` (parameterized), never string interpolation.
- **CSRF**: mutating admin actions go through same-origin `fetch` calls from the app's own pages using Auth.js's session cookie (`SameSite=Lax` by default, `Secure` in production); state-changing route handlers also check the `Origin`/`Referer` header matches the app's own host as defense in depth. Public forms (booking, proposal request) are rate-limited and validated rather than relying on a session-bound CSRF token, since the visitor has no session.
- **Rate limiting**: Redis-backed sliding-window limiter (`lib/rate-limit.ts`) applied to public endpoints (booking, proposal view, contact) and to login attempts.
- **Secure headers**: `next.config.js` sets `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy`.
- **Secrets**: all credentials (DB URL, AI key, email key, auth secret) only in environment variables, read server-side; never exposed to client bundles (no `NEXT_PUBLIC_` prefix on anything sensitive).
- **Audit logging**: `activity_logs` table records actor, action, entity type/id, before/after values (for sensitive mutations: score overrides, email approval/send, stage/deal changes, payment records) — see §29/doc 1 data model.
- **Error handling**: a single error-boundary pattern in route handlers — catch, log full detail server-side (with request id), return a generic, safe message to the client. Stack traces and internal errors never reach the response body in production.

## 12. Deployment architecture

- **App**: Next.js app deployed to Vercel (or any Node-capable host); environment variables set in the platform's secret store, not committed.
- **Worker**: a small always-on container/process on Railway/Fly.io/Render running `node worker/index.js`, pointed at the same Postgres and Redis.
- **Database**: managed Postgres (Neon/Supabase/RDS) with automatic daily backups and point-in-time recovery enabled; migrations run via `prisma migrate deploy` as a release step, never ad hoc against production.
- **Redis**: managed Redis (Upstash), used for both BullMQ and rate limiting.
- **Domain/HTTPS**: platform-managed TLS (Vercel/host-provided certs); custom domain with DNS pointed at the hosting platform.
- **Logging/monitoring**: structured JSON logs to stdout, shipped to a log sink (Axiom/Logtail); errors captured by Sentry (server + worker); a `/api/health` endpoint checked by an uptime monitor.
- **Backups**: DB handled by the managed provider; additionally, a nightly `pg_dump` export to object storage as a second, provider-independent backup once real client data exists.
