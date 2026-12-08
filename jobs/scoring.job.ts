import { prisma } from '@/lib/db'
import { aiComplete } from '@/lib/ai/provider'
import { buildScoringPrompt, SCORING_SYSTEM_PROMPT, scoringSchema, PROMPT_VERSION } from '@/lib/ai/prompts/scoring'
import { computeTotalScore, scoreToPriority } from '@/lib/scoring/calculate'
import type { ScoringJobPayload } from '@/lib/jobs/types'

export async function runScoringJob(payload: ScoringJobPayload) {
  const { leadScoreId, prospectId, aiAnalysisId } = payload

  const [prospect, analysis] = await Promise.all([
    prisma.prospect.findUnique({ where: { id: prospectId } }),
    prisma.aiAnalysis.findUnique({
      where: { id: aiAnalysisId },
      include: { claims: true, researchRun: { include: { observations: true } } },
    }),
  ])
  if (!prospect) throw new Error(`Prospect ${prospectId} not found`)
  if (!analysis || analysis.status !== 'COMPLETED') {
    throw new Error('Analysis is not completed yet; scoring requires a completed gap analysis')
  }

  const result = await aiComplete({
    system: SCORING_SYSTEM_PROMPT,
    prompt: buildScoringPrompt({
      institutionName: prospect.institutionName,
      observations: analysis.researchRun.observations.map((o) => ({ category: o.category, key: o.key, value: o.value, source: o.source })),
      claims: analysis.claims.map((c) => ({ kind: c.kind, text: c.text })),
    }),
    schema: scoringSchema,
    jobType: 'scoring',
    entityId: prospectId,
  })

  const totalScore = computeTotalScore(result.data)
  const priority = scoreToPriority(totalScore)

  await prisma.leadScore.update({
    where: { id: leadScoreId },
    data: {
      websiteOpportunityScore: result.data.websiteOpportunityScore,
      missingFeaturesScore: result.data.missingFeaturesScore,
      businessOpportunityScore: result.data.businessOpportunityScore,
      modernizationNeedScore: result.data.modernizationNeedScore,
      contactabilityScore: result.data.contactabilityScore,
      aiTotalScore: totalScore,
      finalScore: totalScore,
      priority,
      explanation: result.data.explanation as any,
    },
  })

  void PROMPT_VERSION
}
