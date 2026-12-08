import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

export const GET = withApiHandler(async () => {
  await requireAdmin()

  const [
    totalProspects,
    researched,
    shortlisted,
    emailsSent,
    demoViews,
    ctaClicks,
    replied,
    appointments,
    proposalsSent,
    negotiations,
    won,
    lost,
    openDealsValue,
    recurringRevenue,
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
  ])

  return jsonOk({
    totalProspects,
    researched,
    shortlisted,
    emailsSent,
    demoViews: demoViews._sum.viewCount ?? 0,
    ctaClicks: ctaClicks._sum.ctaClicks ?? 0,
    replied,
    appointments,
    proposalsSent,
    negotiations,
    won,
    lost,
    pipelineValue: openDealsValue._sum.value ?? 0,
    monthlyRecurringRevenue: recurringRevenue._sum.amount ?? 0,
  })
})
