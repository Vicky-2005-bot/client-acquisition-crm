import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const history = await prisma.crmStageHistory.findMany({
    where: { prospectId: params.id },
    orderBy: { changedAt: 'desc' },
    include: { changedBy: { select: { name: true } } },
  })
  return jsonOk(history)
})
