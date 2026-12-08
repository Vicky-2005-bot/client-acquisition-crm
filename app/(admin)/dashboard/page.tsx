import { prisma } from '@/lib/db'
import { StatCard, Card, Badge } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const FUNNEL_STAGES = [
  'NEW',
  'RESEARCHED',
  'SHORTLISTED',
  'CONTACTED',
  'DEMO_VIEWED',
  'REPLIED',
  'CONSULTATION_BOOKED',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'WON',
] as const

export default async function DashboardPage() {
  const [
    totalProspects,
    researched,
    shortlisted,
    emailsSent,
    demoViewsAgg,
    ctaClicksAgg,
    replied,
    appointments,
    proposalsSent,
    negotiations,
    won,
    lost,
    pipelineValueAgg,
    mrrAgg,
    stageCounts,
  ] = await Promise.all([
    prisma.prospect.count({ where: { isArchived: false } }),
    prisma.prospect.count({ where: { researchStatus: 'COMPLETED' } }),
    prisma.prospect.count({ where: { crmStage: 'SHORTLISTED' } }),
    prisma.email.count({ where: { status: 'SENT' } }),
    prisma.proposal.aggregate({ _sum: { viewCount: true } }),
    prisma.proposal.aggregate({ _sum: { ctaClicks: true } }),
    prisma.prospect.count({ where: { crmStage: 'REPLIED' } }),
    prisma.appointment.count(),
    prisma.prospect.count({ where: { crmStage: 'PROPOSAL_SENT' } }),
    prisma.prospect.count({ where: { crmStage: 'NEGOTIATION' } }),
    prisma.deal.count({ where: { status: 'WON' } }),
    prisma.deal.count({ where: { status: 'LOST' } }),
    prisma.deal.aggregate({ where: { status: 'OPEN' }, _sum: { value: true } }),
    prisma.subscription.aggregate({ where: { status: 'ACTIVE' }, _sum: { amount: true } }),
    Promise.all(FUNNEL_STAGES.map((stage) => prisma.prospect.count({ where: { crmStage: stage } }))),
  ])

  const funnel = FUNNEL_STAGES.map((stage, i) => ({ stage, count: stageCounts[i] ?? 0 }))
  const maxCount = Math.max(1, ...funnel.map((f) => f.count))

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Client acquisition funnel at a glance.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 min-w-0">
        <StatCard label="Total prospects" value={totalProspects} />
        <StatCard label="Researched" value={researched} />
        <StatCard label="Shortlisted" value={shortlisted} />
        <StatCard label="Emails sent" value={emailsSent} />
        <StatCard label="Demo views" value={demoViewsAgg._sum.viewCount ?? 0} />
        <StatCard label="CTA clicks" value={ctaClicksAgg._sum.ctaClicks ?? 0} />
        <StatCard label="Replied" value={replied} />
        <StatCard label="Appointments" value={appointments} />
        <StatCard label="Proposals sent" value={proposalsSent} />
        <StatCard label="In negotiation" value={negotiations} />
        <StatCard label="Won deals" value={won} />
        <StatCard label="Lost deals" value={lost} />
        <StatCard label="Open pipeline value" value={formatCurrency(Number(pipelineValueAgg._sum.value ?? 0))} />
        <StatCard label="Monthly recurring revenue" value={formatCurrency(Number(mrrAgg._sum.amount ?? 0))} />
      </div>

      <Card className="min-w-0">
        <h2 className="text-sm font-semibold text-slate-900">Sales funnel</h2>
        <div className="mt-4 space-y-2 min-w-0">
          {funnel.map((f) => (
            <div key={f.stage} className="flex items-center gap-2 sm:gap-3 min-w-0">
              <span className="w-28 sm:w-40 shrink-0 text-xs text-slate-600 truncate">{f.stage.replace(/_/g, ' ')}</span>
              <div className="h-5 flex-1 min-w-0 rounded bg-slate-100">
                <div
                  className="h-5 rounded bg-brand-500"
                  style={{ width: `${Math.max(4, (f.count / maxCount) * 100)}%` }}
                />
              </div>
              <Badge className="shrink-0">{f.count}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
