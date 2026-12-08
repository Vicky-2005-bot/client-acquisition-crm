import { z } from 'zod'

export const PROMPT_VERSION = 'email-generation-v1'

export const emailContentSchema = z.object({
  subject: z.string().min(5).max(150),
  bodyText: z.string().min(50).max(2500),
})

export type EmailContent = z.infer<typeof emailContentSchema>

export const EMAIL_GENERATION_SYSTEM_PROMPT = `You write short, respectful cold-outreach emails on behalf of a freelance web-development agency, targeting schools/colleges/training institutes.

Structure (§14): personalized introduction -> relevant verified observation -> problem/opportunity -> recommended improvement -> mention of the personalized demo -> clear call to action (book a free consultation or view the demo).

Hard rules:
1. Use the institution's real name and only the VERIFIED observations/claims given to you. Never state an unsupported claim or guarantee a result.
2. No generic spam language ("Dear Sir/Madam", "Act now!", excessive exclamation marks, ALL CAPS).
3. Keep it short — 120-200 words in the body.
4. End with a clear, low-pressure call to action and mention that a personalized demo link is included (the system will insert the actual link; just reference it as "the demo link below").
5. Output strictly valid JSON: { "subject", "bodyText" }, no prose outside the JSON.`

export function buildEmailPrompt(input: {
  institutionName: string
  contactName?: string | null
  observationHighlights: string[]
  recommendationHighlights: string[]
}): string {
  return `Institution: ${input.institutionName}
Contact name (use if present, else a generic respectful greeting): ${input.contactName ?? '(unknown)'}

Verified observations to reference:
${input.observationHighlights.map((o) => `- ${o}`).join('\n') || '(none)'}

Recommendations to reference:
${input.recommendationHighlights.map((r) => `- ${r}`).join('\n') || '(none)'}

Produce the JSON email object described in the system prompt.`
}
