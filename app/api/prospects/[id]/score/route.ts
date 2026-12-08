import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { overrideScoreSchema } from '@/lib/validation/prospect'
import { enqueueJob } from '@/lib/jobs/queue'
import { JOB_TYPES } from '@/lib/jobs/types'
import { logActivity } from '@/lib/activity-log'
import { scoreToPriority } from '@/lib/scoring/calculate'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const analysis = await prisma.aiAnalysis.findFirst({
    where: { prospectId: params.id, status: 'COMPLETED' },
    orderBy: { createdAt: 'desc' },
  })
  if (!analysis) throw new ApiError('No completed AI analysis exists for this prospect yet', 409)

  const leadScore = await prisma.leadScore.create({
    data: {
      prospectId: params.id,
      aiAnalysisId: analysis.id,
      websiteOpportunityScore: 0,
      missingFeaturesScore: 0,
      businessOpportunityScore: 0,
      modernizationNeedScore: 0,
      contactabilityScore: 0,
      aiTotalScore: 0,
      finalScore: 0,
      priority: 'NOT_PRIORITY',
      explanation: {},
    },
  })

  await enqueueJob(JOB_TYPES.SCORING, { leadScoreId: leadScore.id, prospectId: params.id, aiAnalysisId: analysis.id })
  await logActivity({ userId: user.id, action: 'scoring.started', entityType: 'LeadScore', entityId: leadScore.id })

  return jsonOk(leadScore, { status: 202 })
})

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const score = await prisma.leadScore.findFirst({
    where: { prospectId: params.id },
    orderBy: { createdAt: 'desc' },
  })
  return jsonOk(score)
})

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = overrideScoreSchema.parse(await req.json())

  const existing = await prisma.leadScore.findFirst({
    where: { prospectId: params.id },
    orderBy: { createdAt: 'desc' },
  })
  if (!existing) throw new ApiError('No score exists for this prospect yet', 404)

  const updated = await prisma.leadScore.update({
    where: { id: existing.id },
    data: {
      finalScore: body.finalScore,
      priority: scoreToPriority(body.finalScore),
      overriddenById: user.id,
      overrideReason: body.overrideReason,
    },
  })

  await logActivity({
    userId: user.id,
    action: 'score.overridden',
    entityType: 'LeadScore',
    entityId: updated.id,
    previousValue: { finalScore: existing.finalScore },
    newValue: { finalScore: updated.finalScore, reason: body.overrideReason },
  })

  return jsonOk(updated)
})
