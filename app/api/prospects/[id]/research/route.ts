import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { enqueueJob } from '@/lib/jobs/queue'
import { JOB_TYPES } from '@/lib/jobs/types'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const prospect = await prisma.prospect.findUnique({ where: { id: params.id } })
  if (!prospect) throw new ApiError('Prospect not found', 404)
  if (!prospect.websiteUrl) throw new ApiError('Prospect has no website URL set', 400)

  const run = await prisma.researchRun.create({
    data: { prospectId: prospect.id, status: 'QUEUED', triggeredById: user.id },
  })
  await prisma.prospect.update({ where: { id: prospect.id }, data: { researchStatus: 'QUEUED' } })
  await enqueueJob(JOB_TYPES.RESEARCH, { researchRunId: run.id, prospectId: prospect.id })

  await logActivity({
    userId: user.id,
    action: 'research.started',
    entityType: 'ResearchRun',
    entityId: run.id,
  })

  return jsonOk(run, { status: 202 })
})

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const runs = await prisma.researchRun.findMany({
    where: { prospectId: params.id },
    orderBy: { createdAt: 'desc' },
    include: { observations: true },
  })
  return jsonOk(runs)
})
