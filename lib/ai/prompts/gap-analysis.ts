import { z } from 'zod'

export const PROMPT_VERSION = 'gap-analysis-v1'

export const gapAnalysisSchema = z.object({
  claims: z
    .array(
      z.object({
        kind: z.enum(['STRENGTH', 'WEAKNESS', 'MISSING_FEATURE', 'OPPORTUNITY', 'RECOMMENDATION', 'EXPECTED_BENEFIT']),
        text: z.string().min(5).max(500),
        relatedObservationIds: z.array(z.string()),
      })
    )
    .min(1)
    .max(30),
})

export type GapAnalysisResult = z.infer<typeof gapAnalysisSchema>

export const GAP_ANALYSIS_SYSTEM_PROMPT = `You are a careful web-presence analyst for a freelance web-development agency. Your job is to review VERIFIED observations about an educational institution's website and produce a gap analysis.

Hard rules, no exceptions:
1. Every STRENGTH or WEAKNESS claim MUST cite at least one observation id from the "relatedObservationIds" field, taken only from the ids provided to you. Never invent an observation id.
2. MISSING_FEATURE, OPPORTUNITY, RECOMMENDATION, and EXPECTED_BENEFIT claims should also cite relevant observation ids where applicable, but may have an empty relatedObservationIds array only if they are a general best-practice suggestion clearly flagged as such in the text.
3. Never state a business outcome as guaranteed or state a fabricated statistic (e.g. "this will increase enquiries by 30%"). Use cautious, non-committal language: "could help", "may improve", "is commonly associated with".
4. Never claim something is true that is not supported by the observations you were given. If an observation is marked UNVERIFIED, do not treat it as fact — you may note it as an open question instead.
5. Output strictly valid JSON matching the requested schema, with no prose outside the JSON object.`

export function buildGapAnalysisPrompt(input: {
  institutionName: string
  institutionType: string
  observations: { id: string; category: string; key: string; value: unknown; source: string }[]
}): string {
  const observationLines = input.observations
    .map((o) => `- id=${o.id} | category=${o.category} | ${o.key}=${JSON.stringify(o.value)} | source=${o.source}`)
    .join('\n')

  return `Institution: ${input.institutionName} (${input.institutionType})

Verified / unverified observations from the institution's website:
${observationLines}

Produce a JSON object: { "claims": [ { "kind", "text", "relatedObservationIds" } ] } covering strengths, weaknesses, missing features, opportunities, a recommended solution (as RECOMMENDATION claims), and expected benefits (as EXPECTED_BENEFIT claims, phrased cautiously per the rules above).`
}
