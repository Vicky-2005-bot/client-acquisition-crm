import { createHash } from 'crypto'
import { prisma } from '@/lib/db'
import { aiComplete } from '@/lib/ai/provider'
import { buildGapAnalysisPrompt, GAP_ANALYSIS_SYSTEM_PROMPT, gapAnalysisSchema, PROMPT_VERSION } from '@/lib/ai/prompts/gap-analysis'
import type { AiAnalysisJobPayload } from '@/lib/jobs/types'

export async function runAiAnalysisJob(payload: AiAnalysisJobPayload) {
  const { aiAnalysisId, prospectId, researchRunId } = payload

  const [prospect, observations] = await Promise.all([
    prisma.prospect.findUnique({ where: { id: prospectId }, include: { industryType: true } }),
    prisma.researchObservation.findMany({ where: { researchRunId } }),
  ])
  if (!prospect) throw new Error(`Prospect ${prospectId} not found`)
  if (observations.length === 0) {
    await failAnalysis(aiAnalysisId, 'No observations found for this research run')
    return
  }

  const contentHash = createHash('sha256')
    .update(JSON.stringify(observations.map((o) => ({ k: o.key, v: o.value, s: o.source })).sort((a, b) => a.k.localeCompare(b.k))))
    .digest('hex')

  // Cache: if an earlier analysis for this prospect used the exact same observation
  // set, copy its claims instead of re-calling the AI API (§27 cost control).
  const cached = await prisma.aiAnalysis.findFirst({
    where: { prospectId, contentHash, status: 'COMPLETED', id: { not: aiAnalysisId } },
    include: { claims: true },
    orderBy: { createdAt: 'desc' },
  })

  await prisma.aiAnalysis.update({ where: { id: aiAnalysisId }, data: { contentHash, status: 'PROCESSING' } })

  if (cached) {
    await prisma.$transaction([
      prisma.aiAnalysisClaim.createMany({
        data: cached.claims.map((c) => ({
          aiAnalysisId,
          kind: c.kind,
          text: c.text,
          relatedObservationIds: c.relatedObservationIds as any,
        })),
      }),
      prisma.aiAnalysis.update({ where: { id: aiAnalysisId }, data: { status: 'COMPLETED' } }),
    ])
    return
  }

  try {
    const validObservationIds = new Set(observations.map((o) => o.id))
    const result = await aiComplete({
      system: GAP_ANALYSIS_SYSTEM_PROMPT,
      prompt: buildGapAnalysisPrompt({
        institutionName: prospect.institutionName,
        institutionType: prospect.industryType.label,
        observations: observations.map((o) => ({ id: o.id, category: o.category, key: o.key, value: o.value, source: o.source })),
      }),
      schema: gapAnalysisSchema,
      jobType: 'ai-analysis',
      entityId: prospectId,
    })

    // Enforce §8 at the data layer: strip any cited id the model invented.
    const sanitizedClaims = result.data.claims.map((c) => ({
      ...c,
      relatedObservationIds: c.relatedObservationIds.filter((id) => validObservationIds.has(id)),
    }))

    await prisma.$transaction([
      prisma.aiAnalysisClaim.createMany({
        data: sanitizedClaims.map((c) => ({
          aiAnalysisId,
          kind: c.kind,
          text: c.text,
          relatedObservationIds: c.relatedObservationIds as any,
        })),
      }),
      prisma.aiAnalysis.update({
        where: { id: aiAnalysisId },
        data: { status: 'COMPLETED', model: result.model, promptVersion: PROMPT_VERSION, rawResponse: result.raw as any },
      }),
    ])
  } catch (err) {
    await failAnalysis(aiAnalysisId, err instanceof Error ? err.message : 'Unknown AI error')
    throw err
  }
}

async function failAnalysis(aiAnalysisId: string, reason: string) {
  await prisma.aiAnalysis.update({
    where: { id: aiAnalysisId },
    data: { status: 'FAILED', rawResponse: { error: reason } as any },
  })
}
