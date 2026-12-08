import { prisma } from '@/lib/db'
import { EmptyState } from '@/components/ui'
import { ShortlistActions } from '@/components/prospects/shortlist-actions'

export const dynamic = 'force-dynamic'

export default async function ShortlistPage() {
  const candidates = await prisma.prospect.findMany({
    where: { isArchived: false, leadScores: { some: { priority: { in: ['HIGH', 'MEDIUM'] } } } },
    include: { leadScores: { orderBy: { createdAt: 'desc' }, take: 1 }, industryType: true },
    orderBy: { createdAt: 'desc' },
  })

  const sorted = candidates.sort((a, b) => (b.leadScores[0]?.finalScore ?? 0) - (a.leadScores[0]?.finalScore ?? 0))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Shortlist</h1>
        <p className="text-sm text-slate-500">High and medium priority prospects, ranked by score.</p>
      </div>

      {sorted.length === 0 ? (
        <EmptyState title="No qualified prospects yet" description="Score some prospects to see them appear here." />
      ) : (
        <ShortlistActions
          prospects={sorted.map((p) => ({
            id: p.id,
            institutionName: p.institutionName,
            industry: p.industryType.label,
            crmStage: p.crmStage,
            priority: p.leadScores[0]?.priority,
            score: p.leadScores[0]?.finalScore,
          }))}
        />
      )}
    </div>
  )
}
