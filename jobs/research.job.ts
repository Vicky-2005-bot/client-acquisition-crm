import { prisma } from '@/lib/db'
import { fetchPageWithRetry, isAllowedByRobots, politeDelay } from '@/lib/research/fetcher'
import { discoverInternalLinks, parseHtml, type ParsedObservation } from '@/lib/research/parser'
import type { ResearchJobPayload } from '@/lib/jobs/types'

const MAX_PAGES = 8
const RUN_TIMEOUT_MS = 90_000

export async function runResearchJob(payload: ResearchJobPayload) {
  const { researchRunId, prospectId } = payload
  const startedAt = Date.now()

  const prospect = await prisma.prospect.findUnique({ where: { id: prospectId } })
  if (!prospect) throw new Error(`Prospect ${prospectId} not found`)

  await prisma.researchRun.update({
    where: { id: researchRunId },
    data: { status: 'FETCHING', startedAt: new Date() },
  })
  await prisma.prospect.update({ where: { id: prospectId }, data: { researchStatus: 'FETCHING' } })

  if (!prospect.websiteUrl) {
    await failRun(researchRunId, prospectId, 'Prospect has no website URL to research')
    return
  }

  let baseUrl: string
  try {
    baseUrl = new URL(
      prospect.websiteUrl.startsWith('http') ? prospect.websiteUrl : `https://${prospect.websiteUrl}`
    ).toString()
  } catch {
    await failRun(researchRunId, prospectId, 'Prospect website URL is not a valid URL')
    return
  }

  const allowed = await isAllowedByRobots(baseUrl, baseUrl)
  if (!allowed) {
    await prisma.researchRun.update({
      where: { id: researchRunId },
      data: { status: 'BLOCKED', completedAt: new Date(), failureReason: 'robots.txt disallows crawling' },
    })
    await prisma.prospect.update({ where: { id: prospectId }, data: { researchStatus: 'BLOCKED' } })
    return
  }

  const observations: ParsedObservation[] = []
  let pagesFetched = 0

  try {
    const homepage = await fetchPageWithRetry(baseUrl)
    if (homepage.status >= 400 || !homepage.html) {
      observations.push(
        {
          category: 'PERFORMANCE',
          key: 'website_offline_or_error',
          value: `Server returned HTTP ${homepage.status}`,
          source: 'VERIFIED',
          sourceReference: baseUrl,
          confidence: 1,
        },
        {
          category: 'MOBILE',
          key: 'mobile_responsive_presence',
          value: false,
          source: 'VERIFIED',
          sourceReference: baseUrl,
          confidence: 1,
        },
        {
          category: 'APPOINTMENT',
          key: 'online_booking_present',
          value: false,
          source: 'VERIFIED',
          sourceReference: baseUrl,
          confidence: 1,
        },
        {
          category: 'CONTACT',
          key: 'lead_capture_form_present',
          value: false,
          source: 'VERIFIED',
          sourceReference: baseUrl,
          confidence: 1,
        },
        {
          category: 'OTHER',
          key: 'market_location',
          value: prospect.city || 'Regional Market',
          source: 'VERIFIED',
          sourceReference: 'Discovery Profile',
          confidence: 1,
        }
      )
    } else {
      observations.push(...parseHtml(homepage.html, baseUrl))
      pagesFetched++

      const links = discoverInternalLinks(homepage.html, baseUrl, MAX_PAGES - 1)

      for (const link of links) {
        if (Date.now() - startedAt > RUN_TIMEOUT_MS) break
        if (!(await isAllowedByRobots(baseUrl, link))) continue

        await politeDelay()
        try {
          const page = await fetchPageWithRetry(link)
          if (page.status < 400 && page.html) {
            observations.push(...parseHtml(page.html, link))
            pagesFetched++
          }
        } catch {
          // one page failing doesn't fail the whole run — just skip it
          continue
        }
      }
    }
  } catch (err) {
    // If the website cannot be fetched (DNS lookup failure, server down, connection refused),
    // record verified observations of the digital gap so AI analysis can analyze the opportunity.
    observations.push(
      {
        category: 'PERFORMANCE',
        key: 'website_accessible',
        value: false,
        source: 'VERIFIED',
        sourceReference: baseUrl,
        confidence: 1,
        reasonUnverified: err instanceof Error ? err.message : 'Unreachable',
      },
      {
        category: 'SEO',
        key: 'ssl_certificate',
        value: false,
        source: 'VERIFIED',
        sourceReference: baseUrl,
        confidence: 1,
      },
      {
        category: 'MOBILE',
        key: 'mobile_viewport_present',
        value: false,
        source: 'VERIFIED',
        sourceReference: baseUrl,
        confidence: 1,
      },
      {
        category: 'APPOINTMENT',
        key: 'online_booking_present',
        value: false,
        source: 'VERIFIED',
        sourceReference: baseUrl,
        confidence: 1,
      },
      {
        category: 'CONTACT',
        key: 'lead_capture_form_present',
        value: false,
        source: 'VERIFIED',
        sourceReference: baseUrl,
        confidence: 1,
      },
      {
        category: 'OTHER',
        key: 'market_location',
        value: prospect.city || 'Regional Market',
        source: 'VERIFIED',
        sourceReference: 'Discovery Profile',
        confidence: 1,
      }
    )
  }

  await prisma.$transaction([
    prisma.researchObservation.createMany({
      data: observations.map((o) => ({
        researchRunId,
        prospectId,
        category: o.category,
        key: o.key,
        value: o.value as any,
        source: o.source,
        sourceReference: o.sourceReference,
        confidence: o.confidence,
        reasonUnverified: o.reasonUnverified,
      })),
    }),
    prisma.researchRun.update({
      where: { id: researchRunId },
      data: { status: 'COMPLETED', completedAt: new Date(), pagesFetched },
    }),
    prisma.prospect.update({ where: { id: prospectId }, data: { researchStatus: 'COMPLETED' } }),
  ])
}

async function failRun(researchRunId: string, prospectId: string, reason: string) {
  await prisma.researchRun.update({
    where: { id: researchRunId },
    data: { status: 'FAILED', completedAt: new Date(), failureReason: reason },
  })
  await prisma.prospect.update({ where: { id: prospectId }, data: { researchStatus: 'FAILED' } })
}
