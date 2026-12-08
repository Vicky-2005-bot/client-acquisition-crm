import { prisma } from '@/lib/db'
import { Card, StatCard, Badge } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  const [
    totalProspects,
    researchedCount,
    scores,
    proposals,
    prospects,
    services,
    observations,
  ] = await Promise.all([
    prisma.prospect.count({ where: { isArchived: false } }),
    prisma.prospect.count({ where: { researchStatus: 'COMPLETED' } }),
    prisma.leadScore.findMany({ select: { finalScore: true, priority: true } }),
    prisma.proposal.findMany({ select: { viewCount: true, ctaClicks: true, status: true } }),
    prisma.prospect.findMany({
      where: { isArchived: false },
      select: { city: true, crmStage: true, industryType: { select: { label: true } } },
    }),
    prisma.service.findMany({ where: { isActive: true } }),
    prisma.researchObservation.findMany({ select: { category: true, key: true, value: true } }),
  ])

  // 1. Priority Breakdown
  const priorityCounts = { HIGH: 0, MEDIUM: 0, LOW: 0, NOT_PRIORITY: 0 }
  let avgScore = 0
  if (scores.length > 0) {
    const total = scores.reduce((sum, s) => {
      priorityCounts[s.priority] = (priorityCounts[s.priority] || 0) + 1
      return sum + s.finalScore
    }, 0)
    avgScore = Math.round(total / scores.length)
  }

  // 2. City Breakdown
  const cityCounts: Record<string, number> = {}
  for (const p of prospects) {
    const c = p.city ? p.city.trim() : 'Unknown'
    const normalized = c.charAt(0).toUpperCase() + c.slice(1).toLowerCase()
    cityCounts[normalized] = (cityCounts[normalized] || 0) + 1
  }
  const topCities = Object.entries(cityCounts).sort((a, b) => b[1] - a[1])

  // 3. Industry Breakdown
  const industryCounts: Record<string, number> = {}
  for (const p of prospects) {
    const ind = p.industryType?.label || 'General'
    industryCounts[ind] = (industryCounts[ind] || 0) + 1
  }
  const topIndustries = Object.entries(industryCounts).sort((a, b) => b[1] - a[1])

  // 4. Digital Gaps Identified
  const gapCounts: Record<string, number> = {
    'No Mobile Viewport': 0,
    'No Online Appointment / Booking': 0,
    'No Lead Capture Form': 0,
    'Missing SSL / Security': 0,
    'Site Offline or Unreachable': 0,
  }
  for (const o of observations) {
    if (o.key === 'mobile_viewport_present' && o.value === false) gapCounts['No Mobile Viewport']++
    if (o.key === 'online_booking_present' && o.value === false) gapCounts['No Online Appointment / Booking']++
    if (o.key === 'lead_capture_form_present' && o.value === false) gapCounts['No Lead Capture Form']++
    if (o.key === 'ssl_certificate' && o.value === false) gapCounts['Missing SSL / Security']++
    if (o.key === 'website_accessible' && o.value === false) gapCounts['Site Offline or Unreachable']++
  }

  // 5. Proposal & Engagement Metrics
  const totalViews = proposals.reduce((acc, p) => acc + p.viewCount, 0)
  const totalCta = proposals.reduce((acc, p) => acc + p.ctaClicks, 0)
  const conversionRate = totalViews > 0 ? ((totalCta / totalViews) * 100).toFixed(1) : '0'

  // 6. Revenue Projection
  const avgPackagePrice = services.length > 0 ? Number(services[1]?.price || services[0]?.price || 50000) : 50000
  const highPriorityPotential = priorityCounts.HIGH * avgPackagePrice

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Analytics & Intelligence</h1>
        <p className="text-sm text-slate-500">
          In-depth breakdown of prospect intelligence, digital gaps, and sales opportunity velocity.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Total Prospects" value={totalProspects} />
        <StatCard label="Average Lead Score" value={`${avgScore}/100`} />
        <StatCard label="High Priority Opportunities" value={priorityCounts.HIGH} />
        <StatCard label="Estimated Pipeline Value" value={formatCurrency(highPriorityPotential)} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Priority & Qualification Breakdown */}
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-semibold text-slate-900">AI Priority Distribution</h2>
            <Badge tone="blue">{scores.length} Scored</Badge>
          </div>
          <div className="mt-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>HIGH Priority (Score 75–100)</span>
                <span className="text-emerald-600 font-semibold">{priorityCounts.HIGH} leads</span>
              </div>
              <div className="mt-1 h-3 w-full rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-emerald-500"
                  style={{ width: `${scores.length ? (priorityCounts.HIGH / scores.length) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>MEDIUM Priority (Score 50–74)</span>
                <span className="text-amber-600 font-semibold">{priorityCounts.MEDIUM} leads</span>
              </div>
              <div className="mt-1 h-3 w-full rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-amber-500"
                  style={{ width: `${scores.length ? (priorityCounts.MEDIUM / scores.length) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>LOW / Unqualified</span>
                <span className="text-slate-500 font-semibold">{priorityCounts.LOW + priorityCounts.NOT_PRIORITY} leads</span>
              </div>
              <div className="mt-1 h-3 w-full rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-slate-400"
                  style={{ width: `${scores.length ? ((priorityCounts.LOW + priorityCounts.NOT_PRIORITY) / scores.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Top Digital Gaps */}
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-semibold text-slate-900">Most Frequent Website Gaps</h2>
            <span className="text-xs text-slate-400">Audited across all leads</span>
          </div>
          <div className="mt-4 space-y-3">
            {Object.entries(gapCounts).map(([label, count]) => (
              <div key={label} className="flex items-center justify-between rounded-md bg-slate-50 p-2 text-xs">
                <span className="font-medium text-slate-700">{label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">{count} occurrences</span>
                  <Badge tone={count > 0 ? 'red' : 'green'}>{count > 0 ? 'Critical Gap' : 'Optimal'}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Industry Concentration */}
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-semibold text-slate-900">Industry Representation</h2>
            <span className="text-xs text-slate-400">Target sectors</span>
          </div>
          <div className="mt-4 space-y-3">
            {topIndustries.map(([ind, count]) => (
              <div key={ind} className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{ind}</span>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-28 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-brand-600"
                      style={{ width: `${(count / totalProspects) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-semibold text-slate-900">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Geographic Distribution */}
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-semibold text-slate-900">Geographic Hotspots</h2>
            <span className="text-xs text-slate-400">Active regional hubs</span>
          </div>
          <div className="mt-4 space-y-3">
            {topCities.map(([city, count]) => (
              <div key={city} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-base">📍</span>
                  <span className="font-semibold text-slate-800">{city}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="blue">{count} prospects</Badge>
                  <span className="text-slate-400 font-medium">({Math.round((count / totalProspects) * 100)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Engagement & Proposal Funnel */}
      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-semibold text-slate-900">Proposal & Live Demo Engagement</h2>
            <p className="text-xs text-slate-500">Tracking client visits and booking clicks on public proposal links</p>
          </div>
          <Badge tone="green">{conversionRate}% CTA Click Rate</Badge>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-indigo-50/60 p-4 border border-indigo-100 text-center">
            <p className="text-xs font-medium text-indigo-700 uppercase tracking-wider">Total Proposals Created</p>
            <p className="mt-1 text-2xl font-bold text-indigo-900">{proposals.length}</p>
          </div>
          <div className="rounded-lg bg-emerald-50/60 p-4 border border-emerald-100 text-center">
            <p className="text-xs font-medium text-emerald-700 uppercase tracking-wider">Total Proposal Views</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">{totalViews}</p>
          </div>
          <div className="rounded-lg bg-purple-50/60 p-4 border border-purple-100 text-center">
            <p className="text-xs font-medium text-purple-700 uppercase tracking-wider">Consultation Requests</p>
            <p className="mt-1 text-2xl font-bold text-purple-900">{totalCta}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
