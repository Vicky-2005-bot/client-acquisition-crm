import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const campaign = await prisma.campaign.update({ where: { id: params.id }, data: { status: 'PAUSED' } })
  return jsonOk(campaign)
})
