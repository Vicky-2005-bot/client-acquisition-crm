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
  'LOST',
] as const

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const prospects = await prisma.prospect.findMany({
    where: { isArchived: false },
    include: {
      leadScores: { orderBy: { createdAt: 'desc' }, take: 1 },
      deals: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  })

  const byStage = Object.fromEntries(STAGES.map((s) => [s, [] as unknown[]]))
  for (const p of prospects) {
    byStage[p.crmStage]?.push({
      id: p.id,
      institutionName: p.institutionName,
      priority: p.leadScores[0]?.priority ?? null,
      finalScore: p.leadScores[0]?.finalScore ?? null,
      dealValue: p.deals[0]?.value ?? null,
    })
  }

  return jsonOk({ stages: STAGES, byStage })
})
