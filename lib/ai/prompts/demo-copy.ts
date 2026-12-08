import { z } from 'zod'

export const PROMPT_VERSION = 'demo-copy-v1'

export const demoContentSchema = z.object({
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  hero: z.object({ headline: z.string().max(120), subheadline: z.string().max(220) }),
  about: z.object({ heading: z.string().max(80), body: z.string().max(600) }),
  programs: z.object({
    heading: z.string().max(80),
    items: z.array(z.object({ title: z.string().max(80), description: z.string().max(240) })).min(1).max(6),
  }),
  admissions: z.object({ heading: z.string().max(80), body: z.string().max(500), ctaLabel: z.string().max(40) }),
  enquiry: z.object({ heading: z.string().max(80), body: z.string().max(300) }),
  events: z.object({
    heading: z.string().max(80),
    items: z.array(z.object({ title: z.string().max(100), description: z.string().max(200) })).max(4),
  }),
  testimonials: z.object({
    heading: z.string().max(80),
    items: z.array(z.object({ quote: z.string().max(260), author: z.string().max(80) })).max(3),
  }),
  faq: z.object({
    heading: z.string().max(80),
    items: z.array(z.object({ question: z.string().max(150), answer: z.string().max(400) })).min(1).max(6),
  }),
  contact: z.object({ heading: z.string().max(80), body: z.string().max(260) }),
})

export type DemoContent = z.infer<typeof demoContentSchema>

export const DEMO_COPY_SYSTEM_PROMPT = `You write placeholder marketing copy for CONCEPT website demos built by a freelance web agency to show prospective education-sector clients what a redesigned site could look like.

Rules:
1. This is a sales concept demo, not the institution's real website. Never claim the institution said, confirmed, or provided any of this content. Use clearly generic, plausible placeholder copy (e.g. "Programs designed around every learner" rather than inventing specific named programs, staff, dates, or statistics you were not given).
2. Do not invent specific enrollment numbers, rankings, awards, or testimonial author names tied to real people — testimonials must read as illustrative placeholders (e.g. "Parent of a Grade 8 student").
3. Keep tone professional and warm, appropriate for a school/college/training institute audience.
4. Pick a primaryColor and secondaryColor (hex) that look professional for an education brand.
5. Output strictly valid JSON matching the requested schema, no prose outside the JSON.`

export function buildDemoCopyPrompt(input: {
  institutionName: string
  institutionType: string
  recommendations: string[]
}): string {
  return `Institution: ${input.institutionName} (${input.institutionType})

Recommended features/improvements from our analysis (use these to decide what to emphasize, e.g. if "enquiry form" is recommended, make the enquiry section prominent):
${input.recommendations.map((r) => `- ${r}`).join('\n') || '(none provided — use sensible defaults for this institution type)'}

Produce the JSON demo content object described in the system prompt.`
}
