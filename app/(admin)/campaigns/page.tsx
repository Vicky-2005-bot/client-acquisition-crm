import { prisma } from '@/lib/db'
import { Badge, Card, EmptyState } from '@/components/ui'
import Link from 'next/link'
import { CreateCampaignForm } from '@/components/campaigns/create-campaign-form'

export const dynamic = 'force-dynamic'

export default async function CampaignsPage() {
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { prospects: true, emails: true } } },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Campaigns</h1>
        <p className="text-sm text-slate-500">Group prospects for targeted outreach with daily send limits.</p>
      </div>

      <CreateCampaignForm />

      {campaigns.length === 0 ? (
        <EmptyState title="No campaigns yet" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((c) => (
            <Link key={c.id} href={`/campaigns/${c.id}`}>
              <Card className="hover:border-brand-300">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">{c.name}</h3>
                  <Badge tone={c.status === 'ACTIVE' ? 'green' : c.status === 'PAUSED' ? 'amber' : 'slate'}>{c.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-500">{c.description}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {c._count.prospects} prospects · {c._count.emails} emails · limit {c.dailySendLimit}/day
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
