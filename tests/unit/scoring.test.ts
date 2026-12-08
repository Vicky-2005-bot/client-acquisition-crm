import { describe, it, expect } from 'vitest'
import { computeTotalScore, scoreToPriority, type ScoreComponents } from '@/lib/scoring/calculate'

describe('Lead Scoring Calculator', () => {
  it('correctly calculates total score from components', () => {
    const components: ScoreComponents = {
      websiteOpportunityScore: 18,
      missingFeaturesScore: 15,
      businessOpportunityScore: 16,
      modernizationNeedScore: 19,
      contactabilityScore: 17,
    }

    const total = computeTotalScore(components)
    expect(total).toBe(85)
  })

  it('correctly maps scores to priority tiers', () => {
    expect(scoreToPriority(85)).toBe('HIGH')
    expect(scoreToPriority(80)).toBe('HIGH')
    expect(scoreToPriority(79)).toBe('MEDIUM')
    expect(scoreToPriority(60)).toBe('MEDIUM')
    expect(scoreToPriority(59)).toBe('LOW')
    expect(scoreToPriority(40)).toBe('LOW')
    expect(scoreToPriority(39)).toBe('NOT_PRIORITY')
    expect(scoreToPriority(0)).toBe('NOT_PRIORITY')
  })

  it('handles edge cases of zero and maximum scores', () => {
    const zeroComponents: ScoreComponents = {
      websiteOpportunityScore: 0,
      missingFeaturesScore: 0,
      businessOpportunityScore: 0,
      modernizationNeedScore: 0,
      contactabilityScore: 0,
    }
    expect(computeTotalScore(zeroComponents)).toBe(0)
    expect(scoreToPriority(0)).toBe('NOT_PRIORITY')

    const maxComponents: ScoreComponents = {
      websiteOpportunityScore: 20,
      missingFeaturesScore: 20,
      businessOpportunityScore: 20,
      modernizationNeedScore: 20,
      contactabilityScore: 20,
    }
    expect(computeTotalScore(maxComponents)).toBe(100)
    expect(scoreToPriority(100)).toBe('HIGH')
  })
})
