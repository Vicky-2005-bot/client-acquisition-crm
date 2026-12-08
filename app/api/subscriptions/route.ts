import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { createSubscriptionSchema } from '@/lib/validation/commerce'

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const subscriptions = await prisma.subscription.findMany({
    orderBy: { renewalDate: 'asc' },
    include: { prospect: { select: { institutionName: true } } },
  })
  return jsonOk(subscriptions)
})

export const POST = withApiHandler(async (req: NextRequest) => {
  await requireAdmin()
  const body = createSubscriptionSchema.parse(await req.json())
  const subscription = await prisma.subscription.create({
    data: { ...body, startDate: new Date(body.startDate), renewalDate: new Date(body.renewalDate) },
  })
  return jsonOk(subscription, { status: 201 })
})
