import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const run = await prisma.researchRun.findUnique({
    where: { id: params.runId },
    include: { observations: true },
  })
  if (!run || run.prospectId !== params.id) throw new ApiError('Research run not found', 404)
  return jsonOk(run)
})
