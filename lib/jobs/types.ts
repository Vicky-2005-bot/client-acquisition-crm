export const JOB_TYPES = {
  RESEARCH: 'research',
  AI_ANALYSIS: 'ai-analysis',
  SCORING: 'scoring',
  DEMO_GENERATION: 'demo-generation',
  EMAIL_GENERATION: 'email-generation',
  EMAIL_SEND: 'email-send',
} as const

export type JobType = (typeof JOB_TYPES)[keyof typeof JOB_TYPES]

export interface ResearchJobPayload {
  researchRunId: string
  prospectId: string
}

export interface AiAnalysisJobPayload {
  aiAnalysisId: string
  prospectId: string
  researchRunId: string
}

export interface ScoringJobPayload {
  leadScoreId: string
  prospectId: string
  aiAnalysisId: string
}

export interface DemoGenerationJobPayload {
  demoId: string
  prospectId: string
}

export interface EmailGenerationJobPayload {
  emailId: string
  prospectId: string
}

export interface EmailSendJobPayload {
  emailId: string
}
