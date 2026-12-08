import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { logActivity } from '@/lib/activity-log'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const demo = await prisma.demo.findUnique({ where: { id: params.id }, include: { demoTemplate: true, prospect: true } })
  if (!demo) throw new ApiError('Demo not found', 404)
  return jsonOk(demo)
})

const updateSchema = z.object({ content: z.record(z.unknown()) })

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = updateSchema.parse(await req.json())
  const existing = await prisma.demo.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Demo not found', 404)

  const updated = await prisma.demo.update({
    where: { id: params.id },
    data: { content: { ...(existing.content as object), ...body.content } as any, generatedBy: 'ADMIN' },
  })

  await logActivity({ userId: user.id, action: 'demo.edited', entityType: 'Demo', entityId: updated.id })
  return jsonOk(updated)
})
