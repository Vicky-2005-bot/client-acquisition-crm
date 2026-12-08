import { z } from 'zod'

export const bookAppointmentSchema = z.object({
  name: z.string().trim().min(2).max(150),
  institutionName: z.string().trim().max(200).optional(),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).optional(),
  scheduledStartAt: z.string().datetime(),
  timezone: z.string().trim().min(1).max(100),
  purpose: z.string().trim().max(1000).optional(),
  prospectSlug: z.string().trim().max(200).optional(),
})

export const updateAppointmentSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED']).optional(),
  scheduledStartAt: z.string().datetime().optional(),
  reason: z.string().trim().max(1000).optional(),
})

export const availabilityQuerySchema = z.object({
  timezone: z.string().trim().min(1).max(100),
  days: z.coerce.number().int().min(1).max(30).optional().default(14),
})
