'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, Button, Badge } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'

interface DiscoveredLead {
  institutionName: string
  websiteUrl: string
  websiteDomain: string
  city: string
  state: string
  country: string
  contactEmail: string
  contactPhone: string
  addressLine: string
  baselineIssues: string[]
  estimatedDealValue: number
  opportunityScore: number
}

export default function DiscoverProspectsPage() {
  const router = useRouter()
  const [city, setCity] = useState('All Tamil Nadu')
  const [industryCode, setIndustryCode] = useState('IT_SECTOR')
  const [count, setCount] = useState(15)
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [results, setResults] = useState<DiscoveredLead[]>([])
  const [industryTypeId, setIndustryTypeId] = useState<string>('')
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set())
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const industries = [
    { code: 'IT_SECTOR', label: 'IT Sector & Software Companies' },
    { code: 'STARTUP', label: 'Start-Up Companies & Tech Ventures' },
    { code: 'HOSPITAL', label: 'Hospitals & Healthcare' },
    { code: 'RESTAURANT', label: 'Restaurants & Fine Dining' },
    { code: 'HOTEL', label: 'Hotels & Hospitality' },
    { code: 'SPA', label: 'Spa, Salon & Wellness' },
    { code: 'SPORTS_CENTER', label: 'Sports & Athletic Training Centers' },
    { code: 'SCHOOL', label: 'Schools & K-12 Institutions' },
    { code: 'COLLEGE', label: 'Colleges & Universities' },
    { code: 'TRAINING_INSTITUTE', label: 'Training Institutes' },
    { code: 'COACHING_CENTRE', label: 'Coaching Centres' },
  ]

  const tamilNaduDistricts = [
    'All Tamil Nadu',
    'Chennai',
    'Coimbatore',
    'Madurai',
    'Trichy',
    'Salem',
    'Tirunelveli',
    'Erode',
    'Vellore',
    'Thanjavur',
    'Dindigul',
    'Tiruppur',
    'Kanchipuram',
    'Thoothukudi',
    'Nagercoil',
    'Hosur',
    'Karur',
    'Cuddalore',
    'Kumbakonam',
    'Sivakasi',
    'Theni',
    'Ramanathapuram',
    'Namakkal',
    'Ooty',
  ]

  async function handleSearch(
    e?: React.FormEvent,
    overrideIndustry?: string,
    overrideCity?: string,
    overrideCount?: number
  ) {
    if (e) e.preventDefault()
    const targetCity = overrideCity !== undefined ? overrideCity : city
    const targetIndustry = overrideIndustry !== undefined ? overrideIndustry : industryCode
    const targetCount = overrideCount !== undefined ? overrideCount : count

    if (!targetCity.trim()) return

    setLoading(true)
    setNotification(null)
    try {
      const res = await fetch(
        `/api/prospects/discover?industryCode=${encodeURIComponent(targetIndustry)}&city=${encodeURIComponent(targetCity)}&count=${targetCount}`
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to discover leads')

      setResults(data.data.results)
      setIndustryTypeId(data.data.industryTypeId)
      // By default select all discovered leads
      setSelectedIndices(new Set(data.data.results.map((_: any, i: number) => i)))
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Discovery search failed' })
    } finally {
      setLoading(false)
    }
  }

  // Run initial search on mount
  useEffect(() => {
    handleSearch(undefined, 'IT_SECTOR', 'All Tamil Nadu', 15)
  }, [])

  function toggleSelect(index: number) {
    const next = new Set(selectedIndices)
    if (next.has(index)) next.delete(index)
    else next.add(index)
    setSelectedIndices(next)
  }

  function toggleSelectAll() {
    if (selectedIndices.size === results.length) {
      setSelectedIndices(new Set())
    } else {
      setSelectedIndices(new Set(results.map((_, i) => i)))
    }
  }

  async function handleImport() {
    if (selectedIndices.size === 0) return
    setImporting(true)
    setNotification(null)

    const selectedProspects = Array.from(selectedIndices).map((idx) => {
      const item = results[idx]
      return {
        institutionName: item.institutionName,
        industryTypeId: industryTypeId,
        city: item.city,
        state: item.state,
        country: item.country,
        addressLine: item.addressLine,
        websiteUrl: item.websiteUrl,
        contactEmail: item.contactEmail,
        contactPhone: item.contactPhone,
      }
    })

    try {
      const res = await fetch('/api/prospects/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospects: selectedProspects,
          autoEnqueueResearch: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')

      setNotification({
        type: 'success',
        message: `Successfully added ${data.data.importedCount} new prospect(s) to CRM & enqueued AI research crawler!`,
      })

      setTimeout(() => {
        router.push('/prospects')
      }, 1500)
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Import failed' })
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs">
            <Link href="/prospects" className="font-medium text-slate-500 hover:text-slate-800 transition-colors">
              ← Prospects
            </Link>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-brand-600">AI Lead Discovery</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Automated Prospect Discovery</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 max-w-3xl">
            Discover real active institutions across Tamil Nadu, inspect verified digital gaps, and import qualified leads to your CRM in 1 click.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/prospects">
            <Button variant="secondary" className="text-xs">View CRM Pipeline</Button>
          </Link>
        </div>
      </div>

      {notification && (
        <div
          className={`rounded-lg p-3.5 text-xs sm:text-sm font-medium ${
            notification.type === 'success'
              ? 'border border-green-200 bg-green-50 text-green-800'
              : 'border border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* Industry Selection Tabs - Clean without icons */}
      <div className="w-full min-w-0 max-w-full space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Target Industry Sectors (Tamil Nadu)
          </label>
          <span className="text-[11px] text-slate-400">Click any tab to switch sector</span>
        </div>
        <div className="flex w-full min-w-0 max-w-full items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
          {industries.map((ind) => {
            const isSelected = industryCode === ind.code
            return (
              <button
                key={ind.code}
                type="button"
                onClick={() => {
                  setIndustryCode(ind.code)
                  handleSearch(undefined, ind.code, city, count)
                }}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-all shrink-0 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>{ind.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Discovery Query Card */}
      <Card className="border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
        <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 items-end">
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Target Industry</label>
            <select
              value={industryCode}
              onChange={(e) => {
                const nextCode = e.target.value
                setIndustryCode(nextCode)
                handleSearch(undefined, nextCode, city, count)
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm shadow-2xs focus:border-indigo-500 focus:outline-none transition-colors"
            >
              {industries.map((ind) => (
                <option key={ind.code} value={ind.code}>
                  {ind.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1 lg:col-span-4">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Tamil Nadu Region / City
              </label>
              <span className="text-[10px] text-slate-400">All districts supported</span>
            </div>
            <input
              type="text"
              list="tamilnadu-districts"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. All Tamil Nadu, Madurai, Erode..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm shadow-2xs focus:border-indigo-500 focus:outline-none transition-colors"
            />
            <datalist id="tamilnadu-districts">
              {tamilNaduDistricts.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
            <div className="mt-1 flex flex-wrap gap-1">
              {['All Tamil Nadu', 'Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem', 'Tirunelveli', 'Erode', 'Vellore'].map((c) => {
                const isActive = city.toLowerCase() === c.toLowerCase()
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCity(c)
                      handleSearch(undefined, industryCode, c, count)
                    }}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {c}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Batch Size</label>
            <select
              value={count}
              onChange={(e) => {
                const nextCount = Number(e.target.value)
                setCount(nextCount)
                handleSearch(undefined, industryCode, city, nextCount)
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm shadow-2xs focus:border-indigo-500 focus:outline-none transition-colors"
            >
              <option value={4}>4 Prospects</option>
              <option value={6}>6 Prospects</option>
              <option value={10}>10 Prospects</option>
              <option value={15}>15 Prospects</option>
              <option value={20}>20 Prospects</option>
              <option value={25}>25 Prospects</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-[38px] bg-indigo-600 hover:bg-indigo-700 font-medium text-white shadow-xs text-xs sm:text-sm"
            >
              {loading ? 'Scanning…' : 'Scan & Discover'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Discovery Results Controls */}
      {results.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={selectedIndices.size === results.length && results.length > 0}
                onChange={toggleSelectAll}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>Select All ({results.length} Discovered)</span>
            </label>
            <span className="text-xs text-slate-400">|</span>
            <span className="text-xs text-slate-600">
              <strong>{selectedIndices.size}</strong> selected
            </span>
          </div>

          <Button
            onClick={handleImport}
            disabled={importing || selectedIndices.size === 0}
            className="bg-emerald-600 hover:bg-emerald-700 text-xs sm:text-sm font-semibold shadow-xs"
          >
            {importing ? 'Importing & Queuing AI Research…' : `Import ${selectedIndices.size} Lead(s) to CRM`}
          </Button>
        </div>
      )}

      {/* Discovered Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3 min-w-0">
        {results.map((lead, idx) => {
          const isSelected = selectedIndices.has(idx)
          return (
            <div
              key={idx}
              onClick={() => toggleSelect(idx)}
              className={`group relative flex flex-col justify-between rounded-xl border p-4 sm:p-5 transition-all duration-200 shadow-xs min-w-0 overflow-hidden ${
                isSelected
                  ? 'border-indigo-500 bg-white ring-2 ring-indigo-200/60 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="min-w-0">
                {/* Card top bar */}
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(idx)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
                    />
                    <h3
                      className="font-semibold text-slate-900 group-hover:text-indigo-600 truncate text-sm sm:text-base transition-colors"
                      title={lead.institutionName}
                    >
                      {lead.institutionName}
                    </h3>
                  </div>
                  <Badge tone={lead.opportunityScore >= 80 ? 'green' : 'amber'} className="shrink-0 text-[11px]">
                    {lead.opportunityScore}/100 Opp
                  </Badge>
                </div>

                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 truncate" title={`${lead.city}, ${lead.state} · ${lead.addressLine}`}>
                  <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shrink-0">
                    {lead.city}
                  </span>
                  <span className="truncate">{lead.addressLine}</span>
                </div>

                {/* Badges / Webpage Link */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <a
                    href={lead.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="group/link inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 max-w-full"
                    title={`Open official webpage: ${lead.websiteUrl} (opens in new tab)`}
                  >
                    <span className="truncate underline decoration-slate-300 underline-offset-2 group-hover/link:decoration-indigo-400 max-w-[150px] sm:max-w-[190px]">
                      {lead.websiteDomain}
                    </span>
                    <span className="text-[10px] opacity-60 group-hover/link:opacity-100 shrink-0">↗</span>
                  </a>
                  <span className="rounded-md border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 text-[11px] shrink-0">
                    Est. Value: {formatCurrency(lead.estimatedDealValue)}
                  </span>
                </div>

                {/* Detected Gaps */}
                <div className="mt-3.5 border-t border-slate-100 pt-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Detected Digital Gaps:
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                    {lead.baselineIssues.map((issue, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                        <span className="line-clamp-2 leading-tight">{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Contact Preview & Action */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                <div className="flex items-center gap-2 text-slate-500 min-w-0 flex-1">
                  <span className="truncate max-w-[120px] sm:max-w-[150px]" title={lead.contactEmail}>
                    {lead.contactEmail}
                  </span>
                  <span className="shrink-0 text-slate-300">·</span>
                  <span className="shrink-0" title={lead.contactPhone}>
                    {lead.contactPhone.length > 12 ? lead.contactPhone.slice(0, 11) + '…' : lead.contactPhone}
                  </span>
                </div>
                <a
                  href={lead.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800 hover:underline shrink-0 text-xs"
                >
                  Visit Webpage ↗
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
