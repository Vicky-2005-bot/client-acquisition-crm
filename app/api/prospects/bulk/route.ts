import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { bulkActionSchema } from '@/lib/validation/prospect'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const body = bulkActionSchema.parse(await req.json())

  if (body.action === 'shortlist') {
    await prisma.prospect.updateMany({
      where: { id: { in: body.ids } },
      data: { crmStage: 'SHORTLISTED' },
    })
  } else if (body.action === 'archive' || body.action === 'delete') {
    await prisma.prospect.updateMany({
      where: { id: { in: body.ids } },
      data: { isArchived: true },
    })
  } else if (body.action === 'add-to-campaign') {
    const campaignId = body.payload?.campaignId as string | undefined
    if (!campaignId) throw new ApiError('payload.campaignId is required', 400)
    await prisma.campaignProspect.createMany({
      data: body.ids.map((prospectId) => ({ campaignId, prospectId })),
      skipDuplicates: true,
    })
  }

  await logActivity({
    userId: user.id,
    action: `prospect.bulk_${body.action}`,
    entityType: 'Prospect',
    entityId: body.ids.join(','),
    newValue: body,
  })

  return jsonOk({ affected: body.ids.length })
})
