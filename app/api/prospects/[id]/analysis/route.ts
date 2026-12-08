import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { enqueueJob } from '@/lib/jobs/queue'
import { JOB_TYPES } from '@/lib/jobs/types'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const latestRun = await prisma.researchRun.findFirst({
    where: { prospectId: params.id, status: 'COMPLETED' },
    orderBy: { createdAt: 'desc' },
  })
  if (!latestRun) throw new ApiError('No completed research run exists for this prospect yet', 409)

  const analysis = await prisma.aiAnalysis.create({
    data: {
      prospectId: params.id,
      researchRunId: latestRun.id,
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
      promptVersion: 'pending',
      status: 'QUEUED',
      contentHash: 'pending',
    },
  })

  await enqueueJob(JOB_TYPES.AI_ANALYSIS, {
    aiAnalysisId: analysis.id,
    prospectId: params.id,
    researchRunId: latestRun.id,
  })

  await logActivity({ userId: user.id, action: 'analysis.started', entityType: 'AiAnalysis', entityId: analysis.id })

  return jsonOk(analysis, { status: 202 })
})

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const analysis = await prisma.aiAnalysis.findFirst({
    where: { prospectId: params.id },
    orderBy: { createdAt: 'desc' },
    include: { claims: true },
  })
  return jsonOk(analysis)
})
