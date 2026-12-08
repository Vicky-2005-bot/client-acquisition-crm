import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const demo = await prisma.demo.findUnique({ where: { id: params.id } })
  if (!demo) throw new ApiError('Demo not found', 404)
  if (demo.status !== 'GENERATED') throw new ApiError('Demo must be successfully generated before publishing', 409)

  const updated = await prisma.demo.update({ where: { id: params.id }, data: { status: 'PUBLISHED' } })
  await prisma.prospect.update({ where: { id: demo.prospectId }, data: { demoStatus: 'PUBLISHED' } })

  await logActivity({ userId: user.id, action: 'demo.published', entityType: 'Demo', entityId: updated.id })
  return jsonOk(updated)
})
