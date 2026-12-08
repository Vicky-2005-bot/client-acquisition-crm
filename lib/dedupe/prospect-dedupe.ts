import { prisma } from '@/lib/db'

export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function buildDedupeKey(institutionName: string, city?: string | null): string {
  return `${normalizeName(institutionName)}|${(city ?? '').toLowerCase().trim()}`
}

export function extractDomain(url?: string | null): string | null {
  if (!url) return null
  try {
    const u = new URL(url.startsWith('http') ? url : `https://${url}`)
    return u.hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return null
  }
}

/** Simple trigram-free similarity (Dice coefficient over bigrams) — good enough to flag likely dupes without a DB extension. */
function bigramSimilarity(a: string, b: string): number {
  const bigrams = (s: string) => {
    const out = new Set<string>()
    for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2))
    return out
  }
  const setA = bigrams(a)
  const setB = bigrams(b)
  if (setA.size === 0 || setB.size === 0) return 0
  let overlap = 0
  for (const g of setA) if (setB.has(g)) overlap++
  return (2 * overlap) / (setA.size + setB.size)
}

export interface DuplicateCandidate {
  id: string
  institutionName: string
  city: string | null
  similarity: number
  matchedOn: 'website' | 'name'
}

export async function findDuplicateCandidates(input: {
  institutionName: string
  city?: string | null
  websiteUrl?: string | null
}): Promise<DuplicateCandidate[]> {
  const domain = extractDomain(input.websiteUrl)
  const candidates: DuplicateCandidate[] = []

  if (domain) {
    const exact = await prisma.prospect.findUnique({ where: { websiteDomain: domain } })
    if (exact) {
      candidates.push({
        id: exact.id,
        institutionName: exact.institutionName,
        city: exact.city,
        similarity: 1,
        matchedOn: 'website',
      })
    }
  }

  const normalized = normalizeName(input.institutionName)
  const sameCity = await prisma.prospect.findMany({
    where: input.city ? { city: { equals: input.city, mode: 'insensitive' } } : {},
    take: 200,
    select: { id: true, institutionName: true, city: true },
  })

  for (const p of sameCity) {
    if (candidates.some((c) => c.id === p.id)) continue
    const sim = bigramSimilarity(normalized, normalizeName(p.institutionName))
    if (sim >= 0.6) {
      candidates.push({ id: p.id, institutionName: p.institutionName, city: p.city, similarity: sim, matchedOn: 'name' })
    }
  }

  return candidates.sort((a, b) => b.similarity - a.similarity)
}
