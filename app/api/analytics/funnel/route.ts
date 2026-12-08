import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

const STAGES = [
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

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const counts = await Promise.all(STAGES.map((stage) => prisma.prospect.count({ where: { crmStage: stage } })))
  const funnel = STAGES.map((stage, i) => ({ stage, count: counts[i] }))
  const first = funnel[0]?.count || 1
  return jsonOk(funnel.map((f) => ({ ...f, conversionFromStart: Number(((f.count / first) * 100).toFixed(1)) })))
})
