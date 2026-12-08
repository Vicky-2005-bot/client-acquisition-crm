import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { addProspectsToCampaignSchema } from '@/lib/validation/email'

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  await requireAdmin()
  const body = addProspectsToCampaignSchema.parse(await req.json())
  await prisma.campaignProspect.createMany({
    data: body.prospectIds.map((prospectId) => ({ campaignId: params.id, prospectId })),
    skipDuplicates: true,
  })
  return jsonOk({ added: body.prospectIds.length })
})
