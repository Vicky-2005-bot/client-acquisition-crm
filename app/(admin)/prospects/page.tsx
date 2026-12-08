import Link from 'next/link'
import { prisma } from '@/lib/db'
import { Button, Card, EmptyState } from '@/components/ui'
import { ProspectsTable } from '@/components/prospects/prospects-table'
import type { Prisma } from '@prisma/client'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 25

export default async function ProspectsPage({
  searchParams,
}: {
  searchParams: { q?: string; crmStage?: string; researchStatus?: string; industry?: string; page?: string }
}) {
  const page = Number(searchParams.page || 1)
  const where: Prisma.ProspectWhereInput = { isArchived: false }
  if (searchParams.q) {
    where.OR = [
      { institutionName: { contains: searchParams.q, mode: 'insensitive' } },
      { city: { contains: searchParams.q, mode: 'insensitive' } },
    ]
  }
  if (searchParams.industry) where.industryTypeId = searchParams.industry
  if (searchParams.crmStage) where.crmStage = searchParams.crmStage as any
  if (searchParams.researchStatus) where.researchStatus = searchParams.researchStatus as any

  const [total, prospects, industries] = await Promise.all([
    prisma.prospect.count({ where }),
    prisma.prospect.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        industryType: true,
        leadScores: { orderBy: { createdAt: 'desc' }, take: 1 },
        proposals: { orderBy: { createdAt: 'desc' }, take: 1 },
        aiAnalyses: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }),
    prisma.industryType.findMany(),
  ])

  return (
    <div className="w-full min-w-0 max-w-full space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Prospects</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">{total} active businesses in your pipeline</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/prospects/discover">
            <Button className="bg-indigo-600 font-medium text-white hover:bg-indigo-700 text-xs sm:text-sm shadow-xs">
              Auto-Discover Leads
            </Button>
          </Link>
          <Link href="/prospects/import">
            <Button variant="secondary" className="text-xs sm:text-sm">
              Import CSV
            </Button>
          </Link>
          <Link href="/prospects/new">
            <Button variant="secondary" className="text-xs sm:text-sm">
              New Prospect
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Card */}
      <Card className="!p-3.5 sm:!p-4 min-w-0 border-slate-200/80 shadow-xs">
        <form className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm" method="GET">
          <input
            name="q"
            defaultValue={searchParams.q}
            placeholder="Search institution or city…"
            className="w-full sm:w-60 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
          />
          <select
            name="industry"
            defaultValue={searchParams.industry}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All industries</option>
            {industries.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
          <select
            name="crmStage"
            defaultValue={searchParams.crmStage}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All stages</option>
            {['NEW', 'RESEARCHED', 'SHORTLISTED', 'CONTACTED', 'DEMO_VIEWED', 'REPLIED', 'CONSULTATION_BOOKED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST'].map(
              (s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              )
            )}
          </select>
          <select
            name="researchStatus"
            defaultValue={searchParams.researchStatus}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm shadow-2xs focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All research statuses</option>
            {['NOT_STARTED', 'QUEUED', 'FETCHING', 'PARSING', 'COMPLETED', 'FAILED', 'BLOCKED'].map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <Button type="submit" variant="secondary" className="text-xs sm:text-sm py-1.5">
            Filter
          </Button>
        </form>
      </Card>

      {prospects.length === 0 ? (
        <EmptyState title="No prospects yet" description="Create one manually or import a CSV to get started." />
      ) : (
        <>
          <div className="flex items-center justify-between rounded-lg bg-slate-100/70 px-4 py-2.5 border border-slate-200/70 text-xs text-slate-600">
            <span>
              Tip: Click <strong>AI Analysis</strong> on any row to run the strategic gap analysis and prototype demo. Use checkboxes or the <strong>Delete</strong> action to remove unwanted entries from history.
            </span>
          </div>

          <ProspectsTable initialProspects={JSON.parse(JSON.stringify(prospects))} />
        </>
      )}

      {total > PAGE_SIZE && (
        <div className="flex justify-center gap-1.5 text-xs sm:text-sm pt-2">
          {Array.from({ length: Math.ceil(total / PAGE_SIZE) }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`?${new URLSearchParams({ ...searchParams, page: String(p) }).toString()}`}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                p === page ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
