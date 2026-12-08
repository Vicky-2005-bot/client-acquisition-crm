import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const email = await prisma.email.findUnique({ where: { id: params.id } })
  if (!email) throw new ApiError('Email not found', 404)
  if (email.status !== 'DRAFT') throw new ApiError('Only DRAFT emails can be approved', 409)

  const updated = await prisma.email.update({
    where: { id: params.id },
    data: { status: 'APPROVED', approvedById: user.id, approvedAt: new Date() },
  })
  await prisma.prospect.update({ where: { id: email.prospectId }, data: { outreachStatus: 'EMAIL_APPROVED' } })

  await logActivity({ userId: user.id, action: 'email.approved', entityType: 'Email', entityId: updated.id })
  return jsonOk(updated)
})
