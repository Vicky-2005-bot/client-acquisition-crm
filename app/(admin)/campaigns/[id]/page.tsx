import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { CampaignDetail } from '@/components/campaigns/campaign-detail'

export const dynamic = 'force-dynamic'

export default async function CampaignDetailPage({ params }: { params: { id: string } }) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: params.id },
    include: {
      prospects: { include: { prospect: { select: { id: true, institutionName: true, contactEmail: true } } } },
      emails: { orderBy: { createdAt: 'desc' }, include: { prospect: { select: { institutionName: true } } } },
    },
  })
  if (!campaign) notFound()

  const eligibleProspects = await prisma.prospect.findMany({
    where: { isArchived: false, contactEmail: { not: null } },
    select: { id: true, institutionName: true },
    take: 200,
  })

  return <CampaignDetail campaign={JSON.parse(JSON.stringify(campaign))} eligibleProspects={JSON.parse(JSON.stringify(eligibleProspects))} />
}
