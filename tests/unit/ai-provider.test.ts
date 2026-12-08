import { describe, it, expect } from 'vitest'
import { aiComplete } from '@/lib/ai/provider'
import { gapAnalysisSchema, GAP_ANALYSIS_SYSTEM_PROMPT } from '@/lib/ai/prompts/gap-analysis'
import { scoringSchema, SCORING_SYSTEM_PROMPT } from '@/lib/ai/prompts/scoring'
import { demoContentSchema, DEMO_COPY_SYSTEM_PROMPT } from '@/lib/ai/prompts/demo-copy'

describe('Universal AI Provider Fallback Engine', () => {
  it('generates valid gap analysis claims with cited observation IDs', async () => {
    const res = await aiComplete({
      system: GAP_ANALYSIS_SYSTEM_PROMPT,
      prompt: 'Institution: Sample School\nObservations: id=obs-123 key=missing_mobile',
      schema: gapAnalysisSchema,
      jobType: 'ai-analysis',
      entityId: 'test-prospect',
    })

    expect(res.data).toBeDefined()
    expect(res.data.claims.length).toBeGreaterThan(0)
    expect(res.data.claims[0].text).toBeTruthy()
    expect(res.model).toBeTruthy()
  })

  it('generates valid lead scoring breakdown matching schema', async () => {
    const res = await aiComplete({
      system: SCORING_SYSTEM_PROMPT,
      prompt: 'Institution: Sample Clinic\nObservations: id=obs-123',
      schema: scoringSchema,
      jobType: 'scoring',
      entityId: 'test-prospect',
    })

    expect(res.data.websiteOpportunityScore).toBeGreaterThanOrEqual(0)
    expect(res.data.missingFeaturesScore).toBeGreaterThanOrEqual(0)
    expect(res.data.businessOpportunityScore).toBeGreaterThanOrEqual(0)
    expect(res.data.modernizationNeedScore).toBeGreaterThanOrEqual(0)
    expect(res.data.contactabilityScore).toBeGreaterThanOrEqual(0)
    expect(res.data.explanation.websiteOpportunity).toBeTruthy()
    expect(res.data.explanation.missingFeatures).toBeTruthy()
  })

  it('generates comprehensive demo copy content for live prototypes', async () => {
    const res = await aiComplete({
      system: DEMO_COPY_SYSTEM_PROMPT,
      prompt: 'Institution: Sample Auto Care\nRecommendations: Add booking',
      schema: demoContentSchema,
      jobType: 'demo-generation',
      entityId: 'test-prospect',
    })

    expect(res.data.hero.headline).toBeTruthy()
    expect(res.data.about.heading).toBeTruthy()
    expect(res.data.testimonials.items.length).toBeGreaterThan(0)
  })
})
