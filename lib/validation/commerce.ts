import { z } from 'zod'

export const createServiceSchema = z.object({
  name: z.string().trim().min(2).max(150),
  tier: z.enum(['BASIC', 'PROFESSIONAL', 'ADVANCED', 'CUSTOM']),
  featuresJson: z.array(z.string().trim().min(1).max(300)).min(1),
  price: z.number().min(0),
  currency: z.string().trim().length(3).default('INR'),
  deliveryEstimateDays: z.number().int().min(1).max(365).optional(),
  maintenanceFee: z.number().min(0).optional(),
  notes: z.string().trim().max(2000).optional(),
})

export const updateServiceSchema = createServiceSchema.partial()

export const createDealSchema = z.object({
  title: z.string().trim().min(2).max(200),
  value: z.number().min(0),
  currency: z.string().trim().length(3).default('INR'),
  serviceId: z.string().uuid().optional(),
  expectedCloseDate: z.string().datetime().optional(),
})

export const updateDealSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  value: z.number().min(0).optional(),
  status: z.enum(['OPEN', 'WON', 'LOST']).optional(),
  lostReason: z.string().trim().max(1000).optional(),
  expectedCloseDate: z.string().datetime().optional(),
})

export const createInvoiceSchema = z.object({
  dealId: z.string().uuid().optional(),
  prospectId: z.string().uuid(),
  amount: z.number().min(0),
  currency: z.string().trim().length(3).default('INR'),
  dueAt: z.string().datetime().optional(),
  notes: z.string().trim().max(2000).optional(),
})

export const updateInvoiceSchema = z.object({
  status: z.enum(['DRAFT', 'SENT', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED']).optional(),
  dueAt: z.string().datetime().optional(),
  notes: z.string().trim().max(2000).optional(),
})

export const recordPaymentSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().trim().length(3).default('INR'),
  method: z.enum(['BANK_TRANSFER', 'CASH', 'UPI', 'CARD_OFFLINE', 'OTHER']),
  reference: z.string().trim().max(200).optional(),
  paidAt: z.string().datetime(),
})

export const createSubscriptionSchema = z.object({
  prospectId: z.string().uuid(),
  serviceName: z.string().trim().min(2).max(200),
  billingCycle: z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY']),
  amount: z.number().min(0),
  currency: z.string().trim().length(3).default('INR'),
  startDate: z.string().datetime(),
  renewalDate: z.string().datetime(),
})

export const updateSubscriptionSchema = z.object({
  status: z.enum(['ACTIVE', 'PAUSED', 'CANCELLED', 'EXPIRED']).optional(),
  renewalDate: z.string().datetime().optional(),
  amount: z.number().min(0).optional(),
})
