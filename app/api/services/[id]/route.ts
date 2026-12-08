import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateServiceSchema } from '@/lib/validation/commerce'

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  await requireAdmin()
  const body = updateServiceSchema.parse(await req.json())
  const existing = await prisma.service.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Service not found', 404)
  const updated = await prisma.service.update({ where: { id: params.id }, data: body as any })
  return jsonOk(updated)
})
