import { z } from 'zod'

export const updateEmailSchema = z.object({
  subject: z.string().trim().min(3).max(300).optional(),
  bodyHtml: z.string().trim().min(10).optional(),
  bodyText: z.string().trim().min(10).optional(),
})

export const createCampaignSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional(),
  dailySendLimit: z.number().int().min(1).max(1000).optional().default(50),
})

export const addProspectsToCampaignSchema = z.object({
  prospectIds: z.array(z.string().uuid()).min(1).max(500),
})

export const suppressionEntrySchema = z.object({
  email: z.string().trim().email(),
  reason: z.enum(['UNSUBSCRIBED', 'HARD_BOUNCE', 'MANUAL', 'COMPLAINED']).default('MANUAL'),
})
