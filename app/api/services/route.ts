import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { createServiceSchema } from '@/lib/validation/commerce'

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const services = await prisma.service.findMany({ where: { isActive: true }, orderBy: { price: 'asc' } })
  return jsonOk(services)
})

export const POST = withApiHandler(async (req: NextRequest) => {
  await requireAdmin()
  const body = createServiceSchema.parse(await req.json())
  const service = await prisma.service.create({ data: body as any })
  return jsonOk(service, { status: 201 })
})
