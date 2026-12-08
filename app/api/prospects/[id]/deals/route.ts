import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { createDealSchema } from '@/lib/validation/commerce'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = createDealSchema.parse(await req.json())

  const deal = await prisma.deal.create({
    data: {
      prospectId: params.id,
      title: body.title,
      value: body.value,
      currency: body.currency,
      serviceId: body.serviceId,
      expectedCloseDate: body.expectedCloseDate ? new Date(body.expectedCloseDate) : undefined,
    },
  })

  await logActivity({ userId: user.id, action: 'deal.created', entityType: 'Deal', entityId: deal.id })
  return jsonOk(deal, { status: 201 })
})
