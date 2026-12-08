import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateSubscriptionSchema } from '@/lib/validation/commerce'

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  await requireAdmin()
  const body = updateSubscriptionSchema.parse(await req.json())
  const existing = await prisma.subscription.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Subscription not found', 404)

  const data: Record<string, unknown> = { ...body }
  if (body.renewalDate) data.renewalDate = new Date(body.renewalDate)
  if (body.status === 'CANCELLED') data.cancelledAt = new Date()

  const updated = await prisma.subscription.update({ where: { id: params.id }, data })
  return jsonOk(updated)
})
