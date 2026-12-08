import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { ProspectWorkflowPanel } from '@/components/prospects/workflow-panel'

export const dynamic = 'force-dynamic'

export default async function ProspectDetailPage({ params }: { params: { id: string } }) {
  const prospect = await prisma.prospect.findUnique({
    where: { id: params.id },
    include: {
      industryType: true,
      contacts: true,
      researchRuns: { orderBy: { createdAt: 'desc' }, take: 1, include: { observations: true } },
      aiAnalyses: { orderBy: { createdAt: 'desc' }, take: 1, include: { claims: true } },
      leadScores: { orderBy: { createdAt: 'desc' }, take: 1 },
      demos: { orderBy: { createdAt: 'desc' }, take: 1 },
      proposals: { orderBy: { createdAt: 'desc' }, take: 1 },
      emails: { orderBy: { createdAt: 'desc' }, take: 5 },
      deals: { orderBy: { createdAt: 'desc' } },
      stageHistory: { orderBy: { changedAt: 'desc' }, take: 10 },
    },
  })
  if (!prospect) notFound()

  const services = await prisma.service.findMany({ where: { isActive: true } })

  return <ProspectWorkflowPanel prospect={JSON.parse(JSON.stringify(prospect))} services={JSON.parse(JSON.stringify(services))} />
}
