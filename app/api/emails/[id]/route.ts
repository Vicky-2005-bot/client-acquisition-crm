import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateEmailSchema } from '@/lib/validation/email'
import { logActivity } from '@/lib/activity-log'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const email = await prisma.email.findUnique({ where: { id: params.id }, include: { events: true, prospect: true } })
  if (!email) throw new ApiError('Email not found', 404)
  return jsonOk(email)
})

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = updateEmailSchema.parse(await req.json())

  const existing = await prisma.email.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Email not found', 404)
  if (existing.status !== 'DRAFT') throw new ApiError('Only DRAFT emails can be edited', 409)

  const updated = await prisma.email.update({ where: { id: params.id }, data: body })
  await logActivity({ userId: user.id, action: 'email.edited', entityType: 'Email', entityId: updated.id })
  return jsonOk(updated)
})
