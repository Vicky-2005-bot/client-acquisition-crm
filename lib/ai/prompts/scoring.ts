import { z } from 'zod'

export const PROMPT_VERSION = 'scoring-v1'

export const scoringSchema = z.object({
  websiteOpportunityScore: z.number().int().min(0).max(20),
  missingFeaturesScore: z.number().int().min(0).max(20),
  businessOpportunityScore: z.number().int().min(0).max(20),
  modernizationNeedScore: z.number().int().min(0).max(20),
  contactabilityScore: z.number().int().min(0).max(20),
  explanation: z.object({
    websiteOpportunity: z.string().min(5).max(400),
    missingFeatures: z.string().min(5).max(400),
    businessOpportunity: z.string().min(5).max(400),
    modernizationNeed: z.string().min(5).max(400),
    contactability: z.string().min(5).max(400),
  }),
})

export type ScoringResult = z.infer<typeof scoringSchema>

export const SCORING_SYSTEM_PROMPT = `You are scoring a lead for a freelance web-development agency against five components, each worth 0-20 points (0 = no opportunity/need, 20 = maximum opportunity/need):

1. websiteOpportunityScore — how much the current website could be improved (design, UX, content).
2. missingFeaturesScore — how many useful features (enquiry forms, admissions info, appointment booking, etc.) are absent.
3. businessOpportunityScore — how likely a new or improved website is to create real business value for this institution (more enquiries, admissions, engagement).
4. modernizationNeedScore — how outdated or neglected the digital presence appears.
5. contactabilityScore — how easy it is to actually reach and sell to this institution (valid contact info, active website, responsive admin presence).

Base every score and explanation ONLY on the observations given to you. Do not invent facts. Do not guarantee outcomes. Provide a short, specific explanation for each component citing what you saw. Output strictly valid JSON matching the requested schema, no prose outside the JSON.`

export function buildScoringPrompt(input: {
  institutionName: string
  observations: { category: string; key: string; value: unknown; source: string }[]
  claims: { kind: string; text: string }[]
}): string {
  const observationLines = input.observations
    .map((o) => `- ${o.category}/${o.key} = ${JSON.stringify(o.value)} (${o.source})`)
    .join('\n')
  const claimLines = input.claims.map((c) => `- [${c.kind}] ${c.text}`).join('\n')

  return `Institution: ${input.institutionName}

Observations:
${observationLines}

Prior gap-analysis claims:
${claimLines}

Produce the JSON scoring object described in the system prompt.`
}
