export interface ScoreComponents {
  websiteOpportunityScore: number
  missingFeaturesScore: number
  businessOpportunityScore: number
  modernizationNeedScore: number
  contactabilityScore: number
}

export type Priority = 'HIGH' | 'MEDIUM' | 'LOW' | 'NOT_PRIORITY'

/** The weighted total is always computed here, in code — never trusted from the LLM's own arithmetic (§4/§10). */
export function computeTotalScore(c: ScoreComponents): number {
  return (
    c.websiteOpportunityScore +
    c.missingFeaturesScore +
    c.businessOpportunityScore +
    c.modernizationNeedScore +
    c.contactabilityScore
  )
}

export function scoreToPriority(score: number): Priority {
  if (score >= 80) return 'HIGH'
  if (score >= 60) return 'MEDIUM'
  if (score >= 40) return 'LOW'
  return 'NOT_PRIORITY'
}
