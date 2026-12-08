import { z } from 'zod'

export const createProspectSchema = z.object({
  institutionName: z.string().trim().min(2).max(200),
  industryTypeId: z.string().uuid(),
  addressLine: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  websiteUrl: z.string().trim().url().optional().or(z.literal('')),
  contactEmail: z.string().trim().email().optional().or(z.literal('')),
  contactPhone: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(5000).optional(),
  forceCreate: z.boolean().optional(),
})

export const updateProspectSchema = createProspectSchema.partial().omit({ forceCreate: true })

export const listProspectsQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  industryType: z.string().uuid().optional(),
  city: z.string().trim().max(100).optional(),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW', 'NOT_PRIORITY']).optional(),
  researchStatus: z
    .enum(['NOT_STARTED', 'QUEUED', 'FETCHING', 'PARSING', 'COMPLETED', 'FAILED', 'BLOCKED'])
    .optional(),
  outreachStatus: z
    .enum(['NOT_CONTACTED', 'EMAIL_DRAFTED', 'EMAIL_APPROVED', 'EMAIL_SENT', 'REPLIED', 'BOUNCED', 'UNSUBSCRIBED'])
    .optional(),
  demoStatus: z.enum(['NOT_GENERATED', 'GENERATING', 'GENERATED', 'PUBLISHED', 'FAILED']).optional(),
  crmStage: z
    .enum([
      'NEW',
      'RESEARCHED',
      'SHORTLISTED',
      'CONTACTED',
      'DEMO_VIEWED',
      'REPLIED',
      'CONSULTATION_BOOKED',
      'PROPOSAL_SENT',
      'NEGOTIATION',
      'WON',
      'LOST',
    ])
    .optional(),
  sort: z.enum(['newest', 'oldest', 'score_desc', 'score_asc', 'name_asc']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
})

export const overrideScoreSchema = z.object({
  finalScore: z.number().int().min(0).max(100),
  overrideReason: z.string().trim().min(5).max(2000),
})

export const updateStageSchema = z.object({
  toStage: z.enum([
    'NEW',
    'RESEARCHED',
    'SHORTLISTED',
    'CONTACTED',
    'DEMO_VIEWED',
    'REPLIED',
    'CONSULTATION_BOOKED',
    'PROPOSAL_SENT',
    'NEGOTIATION',
    'WON',
    'LOST',
  ]),
  note: z.string().trim().max(1000).optional(),
})

export const bulkActionSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(500),
  action: z.enum(['shortlist', 'add-to-campaign', 'archive', 'delete']),
  payload: z.record(z.unknown()).optional(),
})
