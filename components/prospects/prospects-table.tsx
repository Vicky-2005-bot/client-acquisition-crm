'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Badge, Button } from '@/components/ui'
import { priorityTone } from '@/components/ui'

interface ProspectItem {
  id: string
  institutionName: string
  city: string | null
  websiteUrl: string | null
  researchStatus: string
  crmStage: string
  industryType: { id: string; label: string }
  leadScores: Array<{ priority: string; finalScore: number }>
  proposals: Array<{ slug: string }>
}

interface ProspectsTableProps {
  initialProspects: ProspectItem[]
}

export function ProspectsTable({ initialProspects }: ProspectsTableProps) {
  const router = useRouter()
  const [prospects, setProspects] = useState<ProspectItem[]>(initialProspects)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [busyId, setBusyId] = useState<string | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  function showToast(message: string, type: 'success' | 'error' = 'success') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  function toggleSelect(id: string) {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  function toggleSelectAll() {
    if (selectedIds.size === prospects.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(prospects.map((p) => p.id)))
    }
  }

  async function handleDeleteSingle(prospect: ProspectItem) {
    const confirmed = window.confirm(
      `Delete "${prospect.institutionName}"?\n\nThis will remove the prospect and all its AI research, gap analysis, and history.`
    )
    if (!confirmed) return

    setBusyId(prospect.id)
    try {
      const res = await fetch(`/api/prospects/${prospect.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to delete prospect')
      }

      setProspects((prev) => prev.filter((p) => p.id !== prospect.id))
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(prospect.id)
        return next
      })
      showToast(`Deleted "${prospect.institutionName}" and its history successfully.`)
      router.refresh()
    } catch (err: any) {
      showToast(err.message || 'Failed to delete prospect', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function handleBulkDelete() {
    const count = selectedIds.size
    if (count === 0) return

    const confirmed = window.confirm(
      `Delete ${count} selected prospect(s)?\n\nAll associated history and research records will be permanently removed.`
    )
    if (!confirmed) return

    setBulkBusy(true)
    try {
      const res = await fetch('/api/prospects/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: Array.from(selectedIds),
          action: 'delete',
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Bulk delete failed')
      }

      setProspects((prev) => prev.filter((p) => !selectedIds.has(p.id)))
      setSelectedIds(new Set())
      showToast(`Successfully deleted ${count} unwanted prospect(s).`)
      router.refresh()
    } catch (err: any) {
      showToast(err.message || 'Failed to delete selected prospects', 'error')
    } finally {
      setBulkBusy(false)
    }
  }

  if (prospects.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-xs">
        <h3 className="text-base font-semibold text-slate-800">No prospects in this view</h3>
        <p className="mt-1 text-sm text-slate-500">
          Auto-discover local businesses, create one manually, or import from CSV.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/prospects/discover">
            <Button className="bg-indigo-600 text-white hover:bg-indigo-700 text-xs">
              Auto-Discover Leads
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3 min-w-0">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`flex items-center justify-between rounded-lg p-3 text-xs sm:text-sm font-medium shadow-xs transition-all ${
            toast.type === 'success'
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-600 text-xs font-semibold ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Bulk Action Bar (Visible when items selected) */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 text-xs text-indigo-900 shadow-2xs">
          <div className="flex items-center gap-2 font-medium">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
              {selectedIds.size}
            </span>
            <span>prospect(s) selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds(new Set())}
              className="rounded px-2.5 py-1 font-medium text-slate-600 hover:text-slate-800 hover:bg-white/60 transition-colors"
            >
              Clear
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={bulkBusy}
              className="flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-1 font-semibold text-rose-700 hover:bg-rose-100 hover:border-rose-300 transition-all shadow-2xs disabled:opacity-50"
            >
              {bulkBusy ? 'Deleting…' : `Delete Selected (${selectedIds.size})`}
            </button>
          </div>
        </div>
      )}

      {/* Modern Eye-Soothing Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto min-w-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === prospects.length && prospects.length > 0}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </th>
                <th className="px-4 py-3">Institution & Website</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Research</th>
                <th className="px-4 py-3">Priority Score</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {prospects.map((p) => {
                const isSelected = selectedIds.has(p.id)
                const isBusy = busyId === p.id

                return (
                  <tr
                    key={p.id}
                    className={`transition-colors duration-100 ${
                      isSelected ? 'bg-indigo-50/30' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(p.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <Link
                        href={`/prospects/${p.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1"
                        title={p.institutionName}
                      >
                        {p.institutionName}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-medium text-slate-600">{p.industryType.label}</span>
                        {p.websiteUrl && (
                          <>
                            <span>·</span>
                            <a
                              href={p.websiteUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-slate-400 hover:text-indigo-600 hover:underline transition-colors truncate max-w-[150px]"
                              title={p.websiteUrl}
                            >
                              {p.websiteUrl.replace(/^https?:\/\/(www\.)?/, '')} ↗
                            </a>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {p.city || '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border ${
                          p.researchStatus === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : p.researchStatus === 'QUEUED' || p.researchStatus === 'FETCHING' || p.researchStatus === 'PARSING'
                            ? 'bg-sky-50 text-sky-700 border-sky-200/80'
                            : p.researchStatus === 'FAILED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {p.researchStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {p.leadScores[0] ? (
                        <Badge tone={priorityTone(p.leadScores[0].priority)} className="text-xs">
                          {p.leadScores[0].priority.replace(/_/g, ' ')} ({p.leadScores[0].finalScore}/100)
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-400">Unscored</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {p.crmStage.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {p.proposals[0]?.slug && (
                          <a
                            href={`/proposal/${p.proposals[0].slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
                          >
                            Proposal
                          </a>
                        )}
                        <Link
                          href={`/prospects/${p.id}`}
                          className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                        >
                          AI Analysis
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteSingle(p)}
                          disabled={isBusy}
                          title="Delete unwanted prospect and its history"
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors disabled:opacity-50"
                        >
                          {isBusy ? '…' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
