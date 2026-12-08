# API Architecture

All routes are Next.js Route Handlers under `app/api/**`. Conventions:

- **Auth**: `ADMIN` = requires an authenticated session with role ADMIN (checked in middleware + handler). `PUBLIC` = no auth, but validated + rate-limited. `WEBHOOK` = no user auth, verified via provider signature.
- **Validation**: every request body/query is parsed with a Zod schema (`lib/validation/*.ts`, shared with forms). Failures return `400 { error, fields }`.
- **Responses**: JSON, `{ data }` on success, `{ error }` on failure. List endpoints are paginated: `?page=1&pageSize=25` → `{ data, pagination: { page, pageSize, total } }`.
- **Errors**: unhandled exceptions are caught by a shared wrapper (`withApiHandler`), logged with a request id, and returned as `500 { error: "Something went wrong", requestId }` — never a raw stack trace.

## Prospects — `/api/prospects`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/prospects` | ADMIN | List/search/filter prospects (query: `q, industryType, city, priority, researchStatus, outreachStatus, demoStatus, crmStage, sort, page, pageSize`) |
| POST | `/api/prospects` | ADMIN | Create one prospect manually; runs duplicate-detection check, returns `409` with candidate matches if a likely duplicate exists (admin can force-create) |
| GET | `/api/prospects/:id` | ADMIN | Full prospect detail: profile, contacts, latest research, analysis, score, demo, proposal, CRM stage history |
| PATCH | `/api/prospects/:id` | ADMIN | Update profile fields, notes |
| DELETE | `/api/prospects/:id` | ADMIN | Soft-delete/archive (blocked if invoices/payments exist — returns `409`) |
| POST | `/api/prospects/import` | ADMIN | CSV import (multipart). Validates rows, runs dedupe check per row, enqueues nothing itself — returns a per-row report `{ created, skipped, flaggedDuplicates }` |
| POST | `/api/prospects/bulk` | ADMIN | Bulk action on a filtered/selected set: `{ ids[], action: 'shortlist' \| 'add-to-campaign' \| 'archive', payload }` |

## Research — `/api/prospects/:id/research`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/prospects/:id/research` | ADMIN | Enqueue a `research` job; returns `{ researchRunId, status: 'QUEUED' }` |
| GET | `/api/prospects/:id/research/:runId` | ADMIN | Poll run status |
| GET | `/api/prospects/:id/research` | ADMIN | List research runs + observations for the prospect |
| PATCH | `/api/research-observations/:id` | ADMIN | Manually correct/add an observation (admin fills gaps the crawler couldn't verify; stored with `source = VERIFIED`, `sourceReference = "manual-admin-entry"`) |

## AI Analysis — `/api/prospects/:id/analysis`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/prospects/:id/analysis` | ADMIN | Enqueue `ai-analysis` job against the latest completed research run (`409` if no completed research run exists) |
| GET | `/api/prospects/:id/analysis` | ADMIN | Latest analysis + claims, each claim with its cited observation ids resolved |
| POST | `/api/prospects/:id/analysis/regenerate` | ADMIN | Force a fresh analysis even if a cached one exists for the same content hash |

## Scoring — `/api/prospects/:id/score`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/prospects/:id/score` | ADMIN | Enqueue `scoring` job (depends on latest analysis) |
| GET | `/api/prospects/:id/score` | ADMIN | Current score, component breakdown, explanation, override history |
| PATCH | `/api/prospects/:id/score` | ADMIN | Human override: `{ finalScore, overrideReason }` — required field, logged to `activity_logs` |

## Demos — `/api/prospects/:id/demo` and `/api/demos`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/demo-templates` | ADMIN | List available templates (filterable by industry type) |
| POST | `/api/prospects/:id/demo` | ADMIN | Enqueue `demo-generation` job against a chosen template: `{ demoTemplateId }` |
| GET | `/api/demos/:id` | ADMIN | Demo detail/editor payload |
| PATCH | `/api/demos/:id` | ADMIN | Admin edits generated content before publishing |
| POST | `/api/demos/:id/publish` | ADMIN | Flip `status` to `PUBLISHED`, finalize `publicSlug` |
| GET | `/api/public/demo/:slug` | PUBLIC | Render data for the public demo page (read-only, rate-limited) |

## Proposals — `/api/proposals`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/prospects/:id/proposal` | ADMIN | Create a proposal from the current demo + analysis + optional recommended service; snapshots observations/analysis at creation time |
| GET | `/api/proposals/:id` | ADMIN | Admin view of a proposal |
| PATCH | `/api/proposals/:id` | ADMIN | Edit proposal copy/recommended service before sharing |
| GET | `/api/public/proposal/:slug` | PUBLIC | Public proposal page data; increments `viewCount`/`firstViewedAt`/`lastViewedAt` |
| POST | `/api/public/proposal/:slug/cta` | PUBLIC | Records a CTA click (`request-consultation` \| `request-proposal`), increments `ctaClicks`, advances CRM stage to `DEMO_VIEWED`/`REPLIED` as applicable |

## Email generation & outreach — `/api/emails`, `/api/campaigns`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/prospects/:id/email` | ADMIN | Enqueue `email-generation` job (uses latest analysis + proposal); returns draft `Email` row with `status = DRAFT` |
| GET | `/api/emails/:id` | ADMIN | Draft/sent email detail + events |
| PATCH | `/api/emails/:id` | ADMIN | Admin edits subject/body |
| POST | `/api/emails/:id/approve` | ADMIN | `DRAFT → APPROVED`; requires an authenticated admin action (never auto-approved) |
| POST | `/api/emails/:id/send` | ADMIN | Enqueue `email-send` job; `409` if not `APPROVED`, suppressed, or campaign/day limit reached |
| GET | `/api/emails` | ADMIN | List/filter by status, campaign, prospect |
| GET | `/api/campaigns` | ADMIN | List campaigns |
| POST | `/api/campaigns` | ADMIN | Create campaign `{ name, dailySendLimit }` |
| POST | `/api/campaigns/:id/prospects` | ADMIN | Add prospect ids to a campaign |
| POST | `/api/campaigns/:id/pause` / `/resume` | ADMIN | Pause/resume processing of queued sends for the campaign |
| POST | `/api/suppression-list` | ADMIN | Manually add an address to the suppression list |
| GET | `/api/public/unsubscribe/:token` | PUBLIC | One-click unsubscribe link target (adds to suppression list, no auth) |
| POST | `/api/webhooks/email` | WEBHOOK | Provider delivery/bounce/open/click/complaint events → `email_events`, auto-suppression on hard bounce/complaint |

## Appointments — `/api/appointments`, `/api/public/availability`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/public/availability` | PUBLIC | Returns open slots for the next N days given a timezone query param |
| POST | `/api/public/appointments` | PUBLIC | Book a slot: `{ name, institutionName, email, phone, scheduledStartAt, timezone, purpose, prospectSlug? }` → creates `PENDING` appointment, emails admin + prospect |
| GET | `/api/appointments` | ADMIN | List appointments (filter by status/date range) |
| PATCH | `/api/appointments/:id` | ADMIN | Confirm / reschedule (`{ scheduledStartAt }`) / cancel (`{ status, reason }`) — each transition emails the other party |
| GET | `/api/public/appointments/:token` | PUBLIC | Prospect looks up/reschedules/cancels their own booking via their booking token |

## CRM — `/api/crm`

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/crm/pipeline` | ADMIN | Kanban data: prospects grouped by `crmStage`, with score/priority/value for each card |
| PATCH | `/api/prospects/:id/stage` | ADMIN | `{ toStage, note? }` — writes a `crm_stage_history` row and updates `Prospect.crmStage` in one transaction |
| GET | `/api/prospects/:id/stage-history` | ADMIN | Full stage history timeline |
| GET | `/api/deals` | ADMIN | List deals (filter by status) |
| POST | `/api/prospects/:id/deals` | ADMIN | Create a deal `{ title, value, currency, serviceId? }` |
| PATCH | `/api/deals/:id` | ADMIN | Update value/status/`lostReason`; `WON`/`LOST` transitions stamp `wonAt`/`lostAt` |

## Services, invoices, payments, subscriptions

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET/POST | `/api/services` | ADMIN | List/create service packages (name, tier, features, price, currency, delivery estimate, maintenance fee) |
| PATCH | `/api/services/:id` | ADMIN | Update pricing/features |
| GET/POST | `/api/invoices` | ADMIN | List/create invoices against a deal/prospect |
| PATCH | `/api/invoices/:id` | ADMIN | Update status (`SENT`, `OVERDUE`, `CANCELLED`) |
| POST | `/api/invoices/:id/payments` | ADMIN | Record a manual payment `{ amount, method, reference, paidAt }`; auto-updates invoice status (`PARTIALLY_PAID`/`PAID`) |
| GET/POST | `/api/subscriptions` | ADMIN | List/create recurring-revenue records |
| PATCH | `/api/subscriptions/:id` | ADMIN | Update status/renewal date/cancel |

## Dashboard & analytics

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/analytics/overview` | ADMIN | Dashboard counters: totals per stage, emails sent, demo views, CTA clicks, replies, appointments, proposals, won/lost, pipeline value, recurring revenue |
| GET | `/api/analytics/funnel` | ADMIN | Conversion rates stage-to-stage over a date range |

## Settings & auth

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/[...nextauth]` | — | Auth.js handler (login/logout/session) |
| POST | `/api/auth/forgot-password` | PUBLIC (rate-limited) | Issues reset token email if the address matches an admin |
| POST | `/api/auth/reset-password` | PUBLIC (token-validated) | Consumes reset token, sets new password |
| GET/PATCH | `/api/settings` | ADMIN | `system_settings` (AI usage cap, daily email limits, availability rules, industry types) |
| GET | `/api/activity-logs` | ADMIN | Paginated audit log, filterable by entity/user/date |
| GET | `/api/health` | PUBLIC | Liveness/readiness probe for uptime monitoring |

## Job-status polling

All "enqueue" endpoints above return a job/run id immediately; the admin UI polls the corresponding `GET` status endpoint (or the parent entity, e.g. `GET /api/prospects/:id`) rather than the client holding a request open — consistent with §17's "no blocking requests" rule.
