# Project Folder Structure

```
crm/
├── docs/                              # this architecture set
│
├── prisma/
│   ├── schema.prisma                  # from 02-database-schema.md
│   ├── migrations/
│   └── seed.ts                        # seeds roles, industry types, demo templates, default admin
│
├── app/
│   ├── (admin)/                       # authenticated admin surface, protected by middleware
│   │   ├── layout.tsx                 # sidebar nav, session check
│   │   ├── dashboard/page.tsx
│   │   ├── prospects/
│   │   │   ├── page.tsx               # list/search/filter
│   │   │   ├── new/page.tsx           # manual create
│   │   │   ├── import/page.tsx        # CSV import
│   │   │   └── [id]/
│   │   │       ├── page.tsx           # prospect detail (profile, contacts)
│   │   │       ├── research/page.tsx
│   │   │       ├── analysis/page.tsx
│   │   │       ├── score/page.tsx
│   │   │       ├── demo/page.tsx
│   │   │       ├── proposal/page.tsx
│   │   │       └── email/page.tsx
│   │   ├── shortlist/page.tsx
│   │   ├── campaigns/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── crm/page.tsx               # kanban board
│   │   ├── deals/[id]/page.tsx
│   │   ├── appointments/page.tsx
│   │   ├── services/page.tsx
│   │   ├── invoices/page.tsx
│   │   ├── subscriptions/page.tsx
│   │   ├── analytics/page.tsx
│   │   ├── settings/page.tsx
│   │   └── activity-log/page.tsx
│   │
│   ├── (public)/                      # unauthenticated, prospect-facing
│   │   ├── demo/[slug]/page.tsx
│   │   ├── proposal/[slug]/page.tsx
│   │   ├── book/[slug]/page.tsx       # consultation booking
│   │   └── unsubscribe/[token]/page.tsx
│   │
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── reset-password/page.tsx
│   │
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── auth/forgot-password/route.ts
│   │   ├── auth/reset-password/route.ts
│   │   ├── prospects/route.ts
│   │   ├── prospects/import/route.ts
│   │   ├── prospects/bulk/route.ts
│   │   ├── prospects/[id]/route.ts
│   │   ├── prospects/[id]/research/route.ts
│   │   ├── prospects/[id]/research/[runId]/route.ts
│   │   ├── prospects/[id]/analysis/route.ts
│   │   ├── prospects/[id]/analysis/regenerate/route.ts
│   │   ├── prospects/[id]/score/route.ts
│   │   ├── prospects/[id]/demo/route.ts
│   │   ├── prospects/[id]/proposal/route.ts
│   │   ├── prospects/[id]/email/route.ts
│   │   ├── prospects/[id]/deals/route.ts
│   │   ├── prospects/[id]/stage/route.ts
│   │   ├── prospects/[id]/stage-history/route.ts
│   │   ├── research-observations/[id]/route.ts
│   │   ├── demo-templates/route.ts
│   │   ├── demos/[id]/route.ts
│   │   ├── demos/[id]/publish/route.ts
│   │   ├── proposals/[id]/route.ts
│   │   ├── emails/route.ts
│   │   ├── emails/[id]/route.ts
│   │   ├── emails/[id]/approve/route.ts
│   │   ├── emails/[id]/send/route.ts
│   │   ├── campaigns/route.ts
│   │   ├── campaigns/[id]/prospects/route.ts
│   │   ├── campaigns/[id]/pause/route.ts
│   │   ├── campaigns/[id]/resume/route.ts
│   │   ├── suppression-list/route.ts
│   │   ├── appointments/route.ts
│   │   ├── appointments/[id]/route.ts
│   │   ├── deals/[id]/route.ts
│   │   ├── crm/pipeline/route.ts
│   │   ├── services/route.ts
│   │   ├── services/[id]/route.ts
│   │   ├── invoices/route.ts
│   │   ├── invoices/[id]/route.ts
│   │   ├── invoices/[id]/payments/route.ts
│   │   ├── subscriptions/route.ts
│   │   ├── subscriptions/[id]/route.ts
│   │   ├── analytics/overview/route.ts
│   │   ├── analytics/funnel/route.ts
│   │   ├── settings/route.ts
│   │   ├── activity-logs/route.ts
│   │   ├── health/route.ts
│   │   ├── public/
│   │   │   ├── demo/[slug]/route.ts
│   │   │   ├── proposal/[slug]/route.ts
│   │   │   ├── proposal/[slug]/cta/route.ts
│   │   │   ├── availability/route.ts
│   │   │   ├── appointments/route.ts
│   │   │   ├── appointments/[token]/route.ts
│   │   │   └── unsubscribe/[token]/route.ts
│   │   └── webhooks/
│   │       └── email/route.ts
│   │
│   ├── layout.tsx
│   └── globals.css
│
├── components/
│   ├── ui/                            # buttons, inputs, badges, cards, tables (Tailwind primitives)
│   ├── dashboard/                     # stat cards, charts
│   ├── prospects/                     # table, filters, detail panels
│   ├── crm/                           # kanban board + card
│   ├── demo-templates/                # section components: Hero, About, Programs, Admissions,
│   │                                   # Enquiry, Events, Testimonials, Gallery, FAQ, Contact, AppointmentCta
│   └── forms/
│
├── lib/
│   ├── db.ts                          # Prisma client singleton
│   ├── auth.ts                        # Auth.js config
│   ├── rate-limit.ts
│   ├── validation/                    # Zod schemas (prospect.ts, email.ts, appointment.ts, ...)
│   ├── research/
│   │   ├── fetcher.ts                 # robots.txt check, fetch, timeout/retry
│   │   ├── parser.ts                  # HTML → observations
│   │   └── rules.ts                   # what counts as "has enquiry form" etc.
│   ├── ai/
│   │   ├── provider.ts                # AIProvider interface + Claude implementation
│   │   └── prompts/
│   │       ├── gap-analysis.ts
│   │       ├── scoring.ts
│   │       └── email-generation.ts
│   ├── email/
│   │   ├── provider.ts                # EmailProvider interface
│   │   └── providers/resend.ts
│   ├── scoring/
│   │   └── calculate.ts               # weighted-score math (not trusted from the LLM)
│   ├── dedupe/
│   │   └── prospect-dedupe.ts
│   └── activity-log.ts                # helper to write audit entries consistently
│
├── jobs/
│   ├── queues.ts                      # BullMQ queue definitions
│   ├── research.job.ts
│   ├── ai-analysis.job.ts
│   ├── scoring.job.ts
│   ├── demo-generation.job.ts
│   ├── email-generation.job.ts
│   ├── email-send.job.ts
│   ├── follow-up.job.ts
│   └── analytics-rollup.job.ts
│
├── worker/
│   └── index.ts                       # separate process entrypoint, registers all job workers
│
├── emails/                            # transactional email templates (react-email or simple HTML)
│   ├── appointment-confirmation.tsx
│   ├── appointment-admin-notice.tsx
│   └── password-reset.tsx
│
├── middleware.ts                      # route protection
│
├── tests/
│   ├── unit/                          # validation, scoring math, dedupe rules
│   ├── integration/                   # API routes against a test DB
│   └── e2e/                           # Playwright: full prospect→client flow
│
├── .env.example
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

Route groups `(admin)`, `(public)`, `(auth)` share nothing in their URL path — they exist purely to apply different layouts/middleware while keeping the public demo/proposal/booking pages visually distinct from the admin shell.
