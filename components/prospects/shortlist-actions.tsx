'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Badge, Button, Card } from '@/components/ui'
import { priorityTone } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'

interface Row {
  id: string
  institutionName: string
  industry: string
  crmStage: string
  priority?: string | null
  score?: number | null
}

export function ShortlistActions({ prospects }: { prospects: Row[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function bulkShortlist() {
    setBusy(true)
    try {
      await apiFetch('/api/prospects/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: Array.from(selected), action: 'shortlist' }),
      })
      setSelected(new Set())
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{selected.size} selected</p>
        <Button onClick={bulkShortlist} disabled={busy || selected.size === 0}>
          Move selected to Shortlisted
        </Button>
      </div>
      <Card className="!p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase text-slate-500">
            <tr>
              <th className="px-3 py-3"></th>
              <th className="px-3 py-3">Institution</th>
              <th className="px-3 py-3">Priority</th>
              <th className="px-3 py-3">CRM Stage</th>
            </tr>
          </thead>
          <tbody>
            {prospects.map((p) => (
              <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                <td className="px-3 py-2">
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} />
                </td>
                <td className="px-3 py-2">
                  <Link href={`/prospects/${p.id}`} className="font-medium text-brand-700 hover:underline">
                    {p.institutionName}
                  </Link>
                  <div className="text-xs text-slate-400">{p.industry}</div>
                </td>
                <td className="px-3 py-2">
                  <Badge tone={priorityTone(p.priority)}>{p.priority} ({p.score})</Badge>
                </td>
                <td className="px-3 py-2"><Badge tone="blue">{p.crmStage.replace(/_/g, ' ')}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
