import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const proposal = await prisma.proposal.findUnique({
    where: { id: params.id },
    include: { prospect: true, demo: { include: { demoTemplate: true } }, recommendedService: true },
  })
  if (!proposal) throw new ApiError('Proposal not found', 404)
  return jsonOk(proposal)
})

const updateSchema = z.object({ recommendedServiceId: z.string().uuid().nullable().optional() })

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  await requireAdmin()
  const body = updateSchema.parse(await req.json())
  const updated = await prisma.proposal.update({ where: { id: params.id }, data: body })
  return jsonOk(updated)
})
