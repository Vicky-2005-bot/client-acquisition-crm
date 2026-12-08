/**
 * In-memory sliding-window rate limiter. Sufficient for a single-instance MVP
 * deployment (see docs/01-system-architecture.md §11 note on Redis being
 * deferred). If the app ever scales to multiple instances, swap this module's
 * internals for a Redis-backed counter without touching call sites.
 */

const buckets = new Map<string, number[]>()

export function rateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; remaining: number } {
  const now = Date.now()
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)

  if (hits.length >= limit) {
    buckets.set(key, hits)
    return { allowed: false, remaining: 0 }
  }

  hits.push(now)
  buckets.set(key, hits)
  return { allowed: true, remaining: limit - hits.length }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() ?? 'unknown'
}
