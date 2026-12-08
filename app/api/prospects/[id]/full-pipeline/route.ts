import { NextRequest } from 'next/server'
import { randomBytes } from 'crypto'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { runResearchJob } from '@/jobs/research.job'
import { runAiAnalysisJob } from '@/jobs/ai-analysis.job'
import { runScoringJob } from '@/jobs/scoring.job'
import { runDemoGenerationJob } from '@/jobs/demo-generation.job'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const prospect = await prisma.prospect.findUnique({
    where: { id: params.id },
    include: {
      industryType: true,
      researchRuns: { orderBy: { createdAt: 'desc' }, take: 1, include: { observations: true } },
      aiAnalyses: { orderBy: { createdAt: 'desc' }, take: 1, include: { claims: true } },
      leadScores: { orderBy: { createdAt: 'desc' }, take: 1 },
      demos: { orderBy: { createdAt: 'desc' }, take: 1 },
      proposals: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  })

  if (!prospect) throw new ApiError('Prospect not found', 404)

  // 1. Ensure Research Run exists and is completed
  let researchRun = prospect.researchRuns[0]
  if (!researchRun || researchRun.status !== 'COMPLETED' || researchRun.observations.length === 0) {
    if (!researchRun || researchRun.status !== 'QUEUED') {
      researchRun = await prisma.researchRun.create({
        data: {
          prospectId: prospect.id,
          status: 'QUEUED',
          triggeredById: user.id,
        },
        include: { observations: true },
      })
    }
    await runResearchJob({ researchRunId: researchRun.id, prospectId: prospect.id })
    researchRun = (await prisma.researchRun.findUnique({
      where: { id: researchRun.id },
      include: { observations: true },
    }))!
  }

  // 2. Ensure AI Gap Analysis is completed
  let aiAnalysis = prospect.aiAnalyses[0]
  if (!aiAnalysis || aiAnalysis.status !== 'COMPLETED' || aiAnalysis.claims.length === 0) {
    if (!aiAnalysis || aiAnalysis.status !== 'QUEUED') {
      aiAnalysis = await prisma.aiAnalysis.create({
        data: {
          prospectId: prospect.id,
          researchRunId: researchRun.id,
          model: 'smart-heuristic-v1',
          promptVersion: '1.0',
          status: 'QUEUED',
          contentHash: 'hash_' + Date.now(),
        },
        include: { claims: true },
      })
    }
    await runAiAnalysisJob({
      aiAnalysisId: aiAnalysis.id,
      prospectId: prospect.id,
      researchRunId: researchRun.id,
    })
    aiAnalysis = (await prisma.aiAnalysis.findUnique({
      where: { id: aiAnalysis.id },
      include: { claims: true },
    }))!
  }

  // 3. Ensure Lead Score is computed
  let leadScore = prospect.leadScores[0]
  if (!leadScore || leadScore.finalScore === 0) {
    if (!leadScore) {
      leadScore = await prisma.leadScore.create({
        data: {
          prospectId: prospect.id,
          aiAnalysisId: aiAnalysis.id,
          websiteOpportunityScore: 0,
          missingFeaturesScore: 0,
          businessOpportunityScore: 0,
          modernizationNeedScore: 0,
          contactabilityScore: 0,
          aiTotalScore: 0,
          finalScore: 0,
          priority: 'MEDIUM',
          explanation: {},
        },
      })
    }
    await runScoringJob({
      leadScoreId: leadScore.id,
      prospectId: prospect.id,
      aiAnalysisId: aiAnalysis.id,
    })
    leadScore = (await prisma.leadScore.findUnique({ where: { id: leadScore.id } }))!
  }

  // 4. Ensure Personalized Demo is generated
  let demo = prospect.demos[0]
  if (!demo || demo.status !== 'GENERATED') {
    if (!demo) {
      let template = null
      if (prospect.industryType?.id) {
        template = await prisma.demoTemplate.findFirst({
          where: { isActive: true, industryTypeId: prospect.industryType.id },
        })
      }
      if (!template) {
        template = await prisma.demoTemplate.findFirst({ where: { isActive: true } })
      }
      if (!template) {
        template = await prisma.demoTemplate.findFirst()
      }
      if (!template) {
        throw new ApiError('No demo template found to generate interactive prototype', 400)
      }
      demo = await prisma.demo.create({
        data: {
          prospectId: prospect.id,
          demoTemplateId: template.id,
          status: 'GENERATING',
          publicSlug: randomBytes(12).toString('base64url'),
          content: {},
          generatedBy: 'AI',
        },
      })
    }
    await runDemoGenerationJob({
      demoId: demo.id,
      prospectId: prospect.id,
    })
    demo = (await prisma.demo.findUnique({ where: { id: demo.id } }))!
  }

  // 5. Ensure Client Proposal is created
  let proposal = prospect.proposals[0]
  if (!proposal) {
    const service = await prisma.service.findFirst({ where: { isActive: true } })
    proposal = await prisma.proposal.create({
      data: {
        prospectId: prospect.id,
        demoId: demo.id,
        slug: randomBytes(12).toString('base64url'),
        observationsSnapshot: researchRun.observations as any,
        analysisSnapshot: aiAnalysis.claims as any,
        recommendedServiceId: service?.id,
        status: 'PUBLISHED',
      },
    })
  }

  // Advance stage to RESEARCHED if still NEW
  if (prospect.crmStage === 'NEW') {
    await prisma.prospect.update({
      where: { id: prospect.id },
      data: { crmStage: 'RESEARCHED' },
    })
  }

  await logActivity({
    userId: user.id,
    action: 'FULL_PIPELINE_EXECUTED',
    entityType: 'PROSPECT',
    entityId: prospect.id,
    newValue: {
      score: leadScore.finalScore,
      priority: leadScore.priority,
      proposalSlug: proposal.slug,
      demoSlug: demo.publicSlug,
    },
  })

  return jsonOk({
    success: true,
    researchRunId: researchRun.id,
    aiAnalysisId: aiAnalysis.id,
    leadScore: { finalScore: leadScore.finalScore, priority: leadScore.priority },
    demoSlug: demo.publicSlug,
    proposalSlug: proposal.slug,
  })
})
