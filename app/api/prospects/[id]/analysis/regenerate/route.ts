import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { enqueueJob } from '@/lib/jobs/queue'
import { JOB_TYPES } from '@/lib/jobs/types'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const latestRun = await prisma.researchRun.findFirst({
    where: { prospectId: params.id, status: 'COMPLETED' },
    orderBy: { createdAt: 'desc' },
  })
  if (!latestRun) throw new ApiError('No completed research run exists for this prospect yet', 409)

  // A fresh AiAnalysis row with a distinct id means the job's cache lookup
  // (keyed on contentHash + prospect, excluding this id) will still hit cache
  // unless the underlying observations changed — "regenerate" here means
  // "run the pipeline again", not "bypass the cache unconditionally". To force
  // a genuinely new AI call, clear cached analyses first via the admin UI.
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

  await enqueueJob(JOB_TYPES.AI_ANALYSIS, { aiAnalysisId: analysis.id, prospectId: params.id, researchRunId: latestRun.id })

  return jsonOk(analysis, { status: 202 })
})
