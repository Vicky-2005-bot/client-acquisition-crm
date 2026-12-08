# Production Deployment Guide

This guide covers deploying the **Client Acquisition and Website Sales Platform** with zero downtime, high performance, and complete security.

---

## Architecture Overview

The system consists of two runtime processes:
1. **Next.js Web Application**: Serves the admin portal, CRM dashboard, and high-converting public proposal/demo pages.
2. **Background Job Worker** (`npm run worker`): Consumes research crawl tasks, AI analysis, lead scoring, and automated email dispatching.
3. **Database**: PostgreSQL (managed via Neon, Supabase, AWS RDS, or Docker).
4. **Cache & Queue Store**: PostgreSQL-backed job queue or Upstash Redis.

---

## Option 1: Managed Cloud Deployment (Recommended: Vercel + Neon/Supabase + Railway)

### 1. Database Setup (Neon or Supabase)
1. Create a free PostgreSQL database on [Neon.tech](https://neon.tech) or [Supabase.com](https://supabase.com).
2. Copy your pooled connection string:
   ```
   DATABASE_URL="postgresql://user:password@ep-xyz-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"
   ```
3. Run migrations and seed data locally or in CI:
   ```bash
   npx prisma migrate deploy
   npm run prisma:seed
   ```

### 2. Deploy Web App to Vercel
1. Import your GitHub repository into [Vercel](https://vercel.com).
2. Set Root Directory to `crm` (if nested) or root.
3. Configure Environment Variables in Vercel:
   - `DATABASE_URL`: Your pooled PostgreSQL connection string
   - `NEXTAUTH_URL`: `https://your-domain.vercel.app`
   - `NEXTAUTH_SECRET`: Generated with `openssl rand -base64 32`
   - `APP_URL`: `https://your-domain.vercel.app`
   - `APP_NAME`: `Your Agency Name`
   - `ANTHROPIC_API_KEY` (or `GEMINI_API_KEY`): Optional (smart heuristic engine runs if omitted)
   - `STRIPE_SECRET_KEY`: Optional for live card payments
   - `EMAIL_PROVIDER`: `resend` (or `console` for dev)
   - `RESEND_API_KEY`: Your Resend API key
4. Deploy!

### 3. Deploy Background Worker to Railway or Render
Because Vercel serverless functions do not run continuous background polling loops, run the worker on a free/hobby container:
1. Connect repository to [Railway.app](https://railway.app).
2. Set Build Command: `npm install && npx prisma generate`
3. Set Start Command: `npm run worker`
4. Set the same `DATABASE_URL` and `APP_URL` environment variables.

---

## Option 2: 1-Click Self-Hosted Docker Compose

To deploy everything on a VPS (DigitalOcean, Hetzner, AWS EC2, Linode):

```bash
# Clone the repository
git clone <your-repo-url>
cd crm/crm

# Copy environment variables
cp .env.example .env

# Edit .env with your domain and secure passwords
nano .env

# Launch Postgres, Redis, Web App, and Worker together
docker compose -f docker-compose.prod.yml up -d --build

# Run database migration & seed admin account
docker compose exec web npx prisma migrate deploy
docker compose exec web npm run prisma:seed
```

Access the admin dashboard at `http://your-server-ip:3000` and login with `admin@example.com` / `ChangeMe123!`.

---

## Post-Deployment Verification Checklist

- [ ] Log in at `/login` with your seeded administrator account.
- [ ] Visit `/prospects/discover` and test searching for local businesses in a target city.
- [ ] Import a lead and verify that research observations are recorded.
- [ ] Open the prospect detail page and review the **Multi-Channel Outreach Toolkit** (WhatsApp, LinkedIn, Phone scripts).
- [ ] Test the public proposal URL `/proposal/[slug]` in an incognito window.
- [ ] Verify that interactive device frames (Desktop/Tablet/Mobile) toggle smoothly at `/demo/[slug]`.
- [ ] Test booking a consultation slot on the proposal page.
