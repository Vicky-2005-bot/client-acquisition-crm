import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { createCampaignSchema } from '@/lib/validation/email'

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const campaigns = await prisma.campaign.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { prospects: true, emails: true } } },
  })
  return jsonOk(campaigns)
})

export const POST = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const body = createCampaignSchema.parse(await req.json())
  const campaign = await prisma.campaign.create({ data: { ...body, createdById: user.id } })
  return jsonOk(campaign, { status: 201 })
})
