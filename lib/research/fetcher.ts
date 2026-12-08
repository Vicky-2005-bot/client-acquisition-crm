import robotsParser from 'robots-parser'

export const USER_AGENT = 'ClientAcquisitionResearchBot/1.0 (+mailto:research@yourdomain.com)'
const PAGE_TIMEOUT_MS = 3_500
const MAX_RETRIES = 1
const POLITENESS_DELAY_MS = 250

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export interface FetchResult {
  url: string
  status: number
  html: string
  elapsedMs: number
}

export class RobotsBlockedError extends Error {
  constructor(url: string) {
    super(`robots.txt disallows fetching ${url}`)
    this.name = 'RobotsBlockedError'
  }
}

export async function isAllowedByRobots(baseUrl: string, targetUrl: string): Promise<boolean> {
  try {
    const robotsUrl = new URL('/robots.txt', baseUrl).toString()
    const res = await fetchWithTimeout(robotsUrl, PAGE_TIMEOUT_MS)
    if (res.status >= 400) return true // no robots.txt => allowed
    const robots = robotsParser(robotsUrl, res.html)
    return robots.isAllowed(targetUrl, USER_AGENT) ?? true
  } catch {
    // If robots.txt itself can't be fetched, fail open on permission but the
    // page fetch below will still fail its own timeout/retry handling.
    return true
  }
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<FetchResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const started = Date.now()
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
      redirect: 'follow',
    })
    const html = res.headers.get('content-type')?.includes('text/html') ? await res.text() : ''
    return { url, status: res.status, html, elapsedMs: Date.now() - started }
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchPageWithRetry(url: string): Promise<FetchResult> {
  let lastError: unknown
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await fetchWithTimeout(url, PAGE_TIMEOUT_MS)
      if (result.status >= 500 && attempt < MAX_RETRIES) {
        await sleep(500 * (attempt + 1))
        continue
      }
      return result
    } catch (err) {
      lastError = err
      if (attempt < MAX_RETRIES) await sleep(500 * (attempt + 1))
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Fetch failed')
}

export async function politeDelay() {
  await sleep(POLITENESS_DELAY_MS)
}
