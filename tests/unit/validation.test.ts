import { describe, it, expect } from 'vitest'
import { createProspectSchema } from '@/lib/validation/prospect'
import { createServiceSchema, createDealSchema } from '@/lib/validation/commerce'

describe('Zod Validation Schemas', () => {
  describe('createProspectSchema', () => {
    it('validates a valid prospect input', () => {
      const valid = {
        institutionName: 'Horizon International School',
        industryTypeId: '550e8400-e29b-41d4-a716-446655440000',
        websiteUrl: 'https://horizon.edu',
        contactEmail: 'contact@horizon.edu',
        city: 'Seattle',
      }
      const res = createProspectSchema.safeParse(valid)
      expect(res.success).toBe(true)
    })

    it('rejects short or empty institution names', () => {
      const invalid = {
        institutionName: 'A',
        industryTypeId: '550e8400-e29b-41d4-a716-446655440000',
      }
      const res = createProspectSchema.safeParse(invalid)
      expect(res.success).toBe(false)
    })
  })

  describe('createServiceSchema', () => {
    it('validates service package creation', () => {
      const valid = {
        name: 'Custom Web Redesign & CMS',
        tier: 'PROFESSIONAL' as const,
        featuresJson: ['Responsive Next.js UI', 'Online Admissions Form', 'SEO Optimization'],
        price: 49999,
        currency: 'INR',
      }
      const res = createServiceSchema.safeParse(valid)
      expect(res.success).toBe(true)
    })
  })

  describe('createDealSchema', () => {
    it('validates deal creation with positive value', () => {
      const valid = {
        title: 'Full Website Redesign Deal',
        value: 120000,
        currency: 'INR',
      }
      const res = createDealSchema.safeParse(valid)
      expect(res.success).toBe(true)
    })
  })
})
