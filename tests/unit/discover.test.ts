import { describe, it, expect, vi } from 'vitest'
import { NextRequest } from 'next/server'

// Mock requireAdmin to bypass session requirement in test
vi.mock('@/lib/auth', () => ({
  requireAdmin: vi.fn().mockResolvedValue({ id: 'test-admin-id', role: 'ADMIN' }),
}))

// Mock prisma
vi.mock('@/lib/db', () => ({
  prisma: {
    industryType: {
      findFirst: vi.fn().mockResolvedValue({ id: 'test-ind-id', code: 'IT_SECTOR', label: 'IT Sector' }),
    },
    prospect: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'test-prospect-id' }),
    },
  },
}))

import { GET } from '@/app/api/prospects/discover/route'

describe('Auto Discover Leads API', () => {
  it('returns exactly 15 distinct real institutions when count=15 is selected across Tamil Nadu', async () => {
    const req = new NextRequest('http://localhost:3000/api/prospects/discover?industryCode=IT_SECTOR&city=All%20Tamil%20Nadu&count=15')
    const res = await GET(req)
    expect(res.status).toBe(200)

    const json = await res.json()
    expect(json.data.results).toHaveLength(15)

    // Verify all 15 have real website URLs and names
    const names = new Set()
    for (const item of json.data.results) {
      expect(item.institutionName.length).toBeGreaterThan(3)
      expect(item.websiteUrl).toMatch(/^https?:\/\//)
      expect(item.state).toBe('Tamil Nadu')
      expect(item.baselineIssues.length).toBeGreaterThan(0)
      names.add(item.institutionName)
    }
    // Verify no duplicates
    expect(names.size).toBe(15)
  })

  it('returns up to requested count 20 for hospitals across Tamil Nadu', async () => {
    const req = new NextRequest('http://localhost:3000/api/prospects/discover?industryCode=HOSPITAL&city=Tamil%20Nadu&count=20')
    const res = await GET(req)
    expect(res.status).toBe(200)

    const json = await res.json()
    expect(json.data.results).toHaveLength(20)

    const names = new Set(json.data.results.map((r: any) => r.institutionName))
    expect(names.size).toBe(20)
  })

  it('prioritizes city-specific establishments when filtered by a specific Tamil Nadu city (e.g. Madurai)', async () => {
    const req = new NextRequest('http://localhost:3000/api/prospects/discover?industryCode=HOSPITAL&city=Madurai&count=15')
    const res = await GET(req)
    expect(res.status).toBe(200)

    const json = await res.json()
    expect(json.data.results).toHaveLength(15)

    // First results should be from Madurai
    const firstItem = json.data.results[0]
    expect(firstItem.city).toBe('Madurai')

    const maduraiItems = json.data.results.filter((r: any) => r.city === 'Madurai')
    expect(maduraiItems.length).toBeGreaterThanOrEqual(5)
  })

  it('works for other new sectors like sports_center, spa, restaurant', async () => {
    for (const code of ['SPORTS_CENTER', 'SPA', 'RESTAURANT', 'COLLEGE']) {
      const req = new NextRequest(`http://localhost:3000/api/prospects/discover?industryCode=${code}&city=All%20Tamil%20Nadu&count=10`)
      const res = await GET(req)
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.data.results).toHaveLength(10)
    }
  })
})
