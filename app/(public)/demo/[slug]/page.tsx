import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { InteractiveDemoViewer } from '@/components/demo-templates/interactive-demo-viewer'

export default async function PublicDemoPage({ params }: { params: { slug: string } }) {
  const demo = await prisma.demo.findUnique({
    where: { publicSlug: params.slug },
    include: {
      prospect: {
        include: {
          industryType: true,
          proposals: { orderBy: { createdAt: 'desc' }, take: 1, select: { slug: true } },
        },
      },
      demoTemplate: true,
    },
  })
  if (!demo || !['GENERATED', 'PUBLISHED'].includes(demo.status)) notFound()

  const content = demo.content as any
  const proposalSlug = demo.prospect.proposals[0]?.slug ?? null

  return (
    <InteractiveDemoViewer
      prospect={demo.prospect}
      content={content}
      proposalSlug={proposalSlug}
    />
  )
}
