import { prisma } from '@/lib/db'
import { KanbanBoard } from '@/components/crm/kanban-board'

export const dynamic = 'force-dynamic'

const STAGES = [
  'NEW', 'RESEARCHED', 'SHORTLISTED', 'CONTACTED', 'DEMO_VIEWED', 'REPLIED',
  'CONSULTATION_BOOKED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST',
] as const

export default async function CrmPage() {
  const prospects = await prisma.prospect.findMany({
    where: { isArchived: false },
    include: { leadScores: { orderBy: { createdAt: 'desc' }, take: 1 }, deals: { orderBy: { createdAt: 'desc' }, take: 1 } },
  })

  const byStage = Object.fromEntries(STAGES.map((s) => [s, [] as any[]]))
  for (const p of prospects) {
    byStage[p.crmStage]?.push({
      id: p.id,
      institutionName: p.institutionName,
      priority: p.leadScores[0]?.priority ?? null,
      score: p.leadScores[0]?.finalScore ?? null,
      dealValue: p.deals[0]?.value ?? null,
    })
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">CRM Pipeline</h1>
        <p className="text-sm text-slate-500">Move a prospect by selecting a new stage on its card.</p>
      </div>
      <KanbanBoard stages={STAGES as unknown as string[]} byStage={byStage} />
    </div>
  )
}
