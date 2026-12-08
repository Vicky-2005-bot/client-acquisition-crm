import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateDealSchema } from '@/lib/validation/commerce'
import { logActivity } from '@/lib/activity-log'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const deal = await prisma.deal.findUnique({ where: { id: params.id }, include: { prospect: true, service: true, invoices: true } })
  if (!deal) throw new ApiError('Deal not found', 404)
  return jsonOk(deal)
})

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = updateDealSchema.parse(await req.json())

  const existing = await prisma.deal.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Deal not found', 404)

  const data: Record<string, unknown> = { ...body, expectedCloseDate: body.expectedCloseDate ? new Date(body.expectedCloseDate) : undefined }
  if (body.status === 'WON') {
    data.wonAt = new Date()
    await prisma.prospect.update({ where: { id: existing.prospectId }, data: { crmStage: 'WON' } })
  }
  if (body.status === 'LOST') {
    data.lostAt = new Date()
    await prisma.prospect.update({ where: { id: existing.prospectId }, data: { crmStage: 'LOST' } })
  }

  const updated = await prisma.deal.update({ where: { id: params.id }, data })
  await logActivity({ userId: user.id, action: 'deal.updated', entityType: 'Deal', entityId: updated.id, newValue: body })
  return jsonOk(updated)
})
