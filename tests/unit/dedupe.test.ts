import { describe, it, expect } from 'vitest'
import { normalizeName, buildDedupeKey, extractDomain } from '@/lib/dedupe/prospect-dedupe'

describe('Prospect Deduplication Rules', () => {
  describe('normalizeName', () => {
    it('lowercases and removes special characters and extra spaces', () => {
      expect(normalizeName('St. Xavier\'s High School, New York!  ')).toBe('st xaviers high school new york')
      expect(normalizeName('  Apex   Dental   Clinic & Spa  ')).toBe('apex dental clinic spa')
    })
  })

  describe('buildDedupeKey', () => {
    it('builds composite dedupe key with normalized name and city', () => {
      expect(buildDedupeKey('St. Mary School', 'Chicago')).toBe('st mary school|chicago')
      expect(buildDedupeKey('St. Mary School', null)).toBe('st mary school|')
      expect(buildDedupeKey('St. Mary School', '  BOSTON  ')).toBe('st mary school|boston')
    })
  })

  describe('extractDomain', () => {
    it('extracts and cleans hostname from diverse URL formats', () => {
      expect(extractDomain('https://www.oxfordacademy.org/about')).toBe('oxfordacademy.org')
      expect(extractDomain('http://subdomain.example.com/page?query=1')).toBe('subdomain.example.com')
      expect(extractDomain('www.greenvalleyclinic.com')).toBe('greenvalleyclinic.com')
      expect(extractDomain('bayviewlaw.com/')).toBe('bayviewlaw.com')
      expect(extractDomain(null)).toBeNull()
      expect(extractDomain('')).toBeNull()
    })
  })
})
