# Architecture & Design Docs

Read in this order before any implementation code is written:

1. [00-tech-stack-decisions.md](00-tech-stack-decisions.md) — technology choices and why.
2. [01-system-architecture.md](01-system-architecture.md) — components, auth, AI, research, jobs, email, appointments, CRM, payments, security, deployment.
3. [02-database-schema.md](02-database-schema.md) — full Prisma schema for all required tables, duplicate-detection design.
4. [03-api-architecture.md](03-api-architecture.md) — every route, its auth level, and its purpose.
5. [04-folder-structure.md](04-folder-structure.md) — exact project layout.
6. [05-mvp-roadmap.md](05-mvp-roadmap.md) — 20-step build order with exit criteria, and what's deliberately out of scope for the MVP.

These five documents are the required pre-implementation deliverables. No application code has been written yet — implementation proceeds step-by-step through the roadmap in doc 6, starting with the Prisma schema and project scaffold.
