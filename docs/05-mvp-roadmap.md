# MVP Development Roadmap

Follows the mandated implementation order (§42). Each step lists what gets built, which doc it implements against, and the exit criteria that must pass before the next step starts — no stage is "done" without a working, tested slice.

| # | Step | Builds on | Exit criteria |
|---|---|---|---|
| 1 | System architecture | this doc set | Reviewed and agreed — done. |
| 2 | Database schema | [02-database-schema.md](02-database-schema.md) | `prisma/schema.prisma` written, matches the doc exactly. |
| 3 | Folder structure | [04-folder-structure.md](04-folder-structure.md) | Repo scaffolded with the structure above, `package.json` scripts stubbed. |
| 4 | Environment configuration | — | `.env.example` complete (DB URL, AI key, email key, auth secret, app URL); app boots locally with placeholder values. |
| 5 | Authentication | [01-system-architecture.md §3](01-system-architecture.md) | Admin can log in, session persists, `middleware.ts` blocks `(admin)`/API routes when logged out; verified with an integration test. |
| 6 | Database & migrations | step 2 | `prisma migrate dev` runs clean; `seed.ts` creates roles, default admin, industry types, one demo template. |
| 7 | Admin dashboard (shell) | [04](04-folder-structure.md) | Logged-in admin sees dashboard layout + nav; counters show zero/empty states correctly. |
| 8 | Prospect management | [03-api-architecture.md §Prospects](03-api-architecture.md) | Create, list, search/filter, edit, CSV import, duplicate detection all work; unit tests on dedupe logic pass. |
| 9 | Research system | [01 §5](01-system-architecture.md), [03 §Research](03-api-architecture.md) | "Start research" on a real prospect produces `research_observations` rows correctly tagged VERIFIED/UNVERIFIED; blocked/failed sites handled without crashing; job visible as QUEUED→COMPLETED in UI. |
| 10 | AI gap analysis | [01 §4](01-system-architecture.md) | Analysis generates strengths/weaknesses/opportunities/recommendations, every claim traceable to an observation id; caching by content hash verified (second run doesn't re-call the API). |
| 11 | Lead scoring | spec §10 | Score + five component breakdown + explanation displayed; admin override saves reason and logs to `activity_logs`. |
| 12 | Demo / proposal system | [03 §Demos/Proposals](03-api-architecture.md) | One working demo template renders with real prospect content; public proposal page loads at `/proposal/[slug]`, view count increments, "Concept / Proposal Demo — Not the Official Website" banner present. |
| 13 | Email generation | [01 §4](01-system-architecture.md) | Draft email reflects actual research/analysis for that prospect, editable in admin UI. |
| 14 | Email approval & sending | [01 §7](01-system-architecture.md) | Email stays `DRAFT` until explicit approval; send only works post-approval; suppression list and daily limit enforced; webhook updates `email_events`. |
| 15 | Appointment booking | [01 §8](01-system-architecture.md) | Public booking page shows real availability, books a slot, sends confirmations; reschedule/cancel work; times verified correct across two different timezones. |
| 16 | CRM | [01 §9](01-system-architecture.md) | Kanban board reflects `crmStage`; drag/stage-change writes `crm_stage_history`; deals can be created/won/lost. |
| 17 | Analytics | [03 §Dashboard](03-api-architecture.md) | Dashboard shows real counts from the 100-prospect test batch; funnel conversion numbers match manual spot-checks. |
| 18 | Testing | spec §38 | Unit (validation/scoring/dedupe), integration (API+DB+AI+email+appointments), and one full e2e run (create→research→analyze→score→demo→email→approve→send→book→CRM update) all green. |
| 19 | Security review | [01 §11](01-system-architecture.md) | Checklist pass: no secrets in client bundle, all admin routes 401 when logged out, rate limits active on public endpoints, headers present (verified via browser devtools / `curl -I`), audit log populated for sensitive actions. |
| 20 | Deployment | [01 §12](01-system-architecture.md) | App + worker deployed, pointed at managed Postgres + Redis, custom domain with HTTPS, `/api/health` monitored, migrations applied via `prisma migrate deploy`. |

## Definition of MVP-done

All 20 items in §34 of the spec are implemented and demonstrably working against the 100-prospect test batch described in §37:

100 prospects loaded → researched → AI-analyzed → scored → human-reviewed/overridden where needed → shortlisted → demos generated → emails drafted, approved, sent → at least a handful of demo views, replies, and bookings observed → CRM stages advancing → at least one deal reaches `WON` or `LOST` with an invoice/payment recorded.

No step in Phase 2 (compliant automated discovery, automated research triggers, email tracking automation, calendar integration, proposal automation) or Phase 3 (AI sales/follow-up assistant, automated proposals, payment gateway, subscriptions billing automation, client portal) starts before this bar is cleared, per spec §34.

## Explicitly out of scope for MVP (and why)

- **Automated prospect discovery** (directories/maps APIs) — spec marks this Phase 2 and requires compliance review of each provider's terms before wiring it in; building it now would mean inventing an integration ahead of that review.
- **Online payments / subscriptions billing** — spec marks this Phase 3; MVP uses manual invoice/payment recording only, per §22.
- **Calendar sync** — MVP uses an internal availability model; the appointment architecture is built so this can be added later without a schema change.
- **Multiple demo templates per industry** — MVP ships with one solid, reusable template for schools/colleges; more templates and industries are a Phase 2 content task, not an architecture change (industries are already a lookup table, not an enum).
