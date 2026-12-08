# Client Acquisition & Website Sales Platform

AI-assisted prospect research, scoring, demo/proposal generation, outreach, appointment booking, and CRM for a freelance web-development business. Architecture docs are in [docs/](docs/README.md).

## Status

MVP is implemented and runs end-to-end. Everything except AI-generated content (gap analysis, scoring rationale, demo copy, outreach emails) works without any external API key — those features require an `ANTHROPIC_API_KEY` (see below) and fail with a clear, visible status instead of crashing or faking output when it's missing.

## Prerequisites

- Node.js 20+
- Docker Desktop (for local Postgres) — or point `DATABASE_URL` at any Postgres instance you already have

## First-time setup

```bash
npm install
cp .env.example .env        # on Windows: Copy-Item .env.example .env
docker compose up -d        # starts Postgres on localhost:5433
npx prisma migrate dev      # creates all tables
npm run prisma:seed         # seeds admin user, industry types, a demo template, service packages
```

The seed creates an admin login from `.env`: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (defaults to `admin@example.com` / `ChangeMe123!` — change these in `.env` before using this anywhere but your own machine).

> **Port note:** `docker-compose.yml` maps Postgres to host port **5433**, not 5432 — this avoids colliding with any other local Postgres install. If you change it, update `DATABASE_URL` in `.env` to match.

## Running it

Two processes run side by side:

```bash
npm run dev       # the Next.js app — http://localhost:3000 (or next available port)
npm run worker    # the background job worker — required for research/AI/demo/email jobs to ever complete
```

Without `npm run worker` running, anything you queue (research, analysis, scoring, demo generation, email generation/sending) will sit at `QUEUED` forever — the web app only enqueues jobs, it never processes them inline (see [docs/01-system-architecture.md §6](docs/01-system-architecture.md)).

If port 3000 is already in use on your machine, Next.js will pick the next free port and print it — update `NEXTAUTH_URL` and `APP_URL` in `.env` to match before testing email links or OAuth callbacks, then restart `npm run dev`.

## Turning on AI features

Set in `.env`:

```
ANTHROPIC_API_KEY="sk-ant-..."
```

Then AI gap analysis, lead scoring, demo copy generation, and outreach email drafting will run for real. `DAILY_AI_CALL_LIMIT` caps API usage per day (see [docs/01 §4](docs/01-system-architecture.md) cost-control notes); usage is logged to the `AiUsageLog` table.

## Turning on real email sending

By default, `EMAIL_PROVIDER=console` just logs what would be sent — nothing leaves your machine. To send real email:

```
EMAIL_PROVIDER="resend"
RESEND_API_KEY="re_..."
EMAIL_FROM="Your Agency <no-reply@yourdomain.com>"
```

## The end-to-end flow to try

1. Log in at `/login` with the seeded admin account.
2. `/prospects/new` → create a prospect with a real `websiteUrl`.
3. Open the prospect → **Start Research** (crawls the site; works with no API key).
4. **Run Analysis** → **Run Scoring** → **Generate Demo** → **Create Proposal** → **Generate Email** → **Approve** → **Send** (the AI-dependent steps need `ANTHROPIC_API_KEY`).
5. Open the generated proposal link (shown on the prospect page) in an incognito window — it's the public, unauthenticated page a real prospect would see, with a "Book a Free Consultation" link into the public booking flow.
6. Confirm the booking in `/appointments`.
7. Move the prospect through `/crm`, create a `Deal`, mark it `Won`, create an invoice, record a payment.

## Tests

```bash
npm run typecheck   # tsc --noEmit — passes clean
npm run build       # production build — verified working
```

A unit/integration/e2e test suite is scoped in [docs/05-mvp-roadmap.md](docs/05-mvp-roadmap.md) step 18 as the next increment; none is committed yet beyond the manual verification above.

## What's deliberately not built yet

See [docs/05-mvp-roadmap.md](docs/05-mvp-roadmap.md) "Explicitly out of scope for MVP" — automated prospect discovery, payment gateway integration, calendar sync, and a client portal are Phase 2/3 per the original spec.

## One architecture deviation from the docs, and why

[docs/01-system-architecture.md](docs/01-system-architecture.md) originally specified BullMQ + Redis for background jobs. The shipped implementation uses a **Postgres-backed job queue** (`BackgroundJob` table + `worker/index.ts` polling loop) instead — same retry/backoff/status semantics, same non-blocking guarantee, but one fewer infra dependency (no Redis) to stand up before the app runs. Rate limiting is similarly in-memory rather than Redis-backed. If you ever run multiple worker instances or multiple app instances behind a load balancer, swap these for Redis-backed implementations — the interfaces (`enqueueJob`, `rateLimit`) are already isolated behind single files so that's a contained change.
