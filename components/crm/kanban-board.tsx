'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Badge, Select } from '@/components/ui'
import { priorityTone } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'
import { formatCurrency, formatLabel } from '@/lib/utils'

interface Card {
  id: string
  institutionName: string
  priority: string | null
  score: number | null
  dealValue: number | null
}

export function KanbanBoard({ stages, byStage }: { stages: string[]; byStage: Record<string, Card[]> }) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)

  async function moveCard(id: string, toStage: string) {
    setBusyId(id)
    try {
      await apiFetch(`/api/prospects/${id}/stage`, { method: 'POST', body: JSON.stringify({ toStage }) })
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
      {stages.map((stage) => (
        <div key={stage} className="w-64 shrink-0">
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold uppercase text-slate-500">{formatLabel(stage)}</h3>
            <span className="text-xs text-slate-400">{byStage[stage]?.length ?? 0}</span>
          </div>
          <div className="space-y-2">
            {(byStage[stage] ?? []).map((card) => (
              <div key={card.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <Link href={`/prospects/${card.id}`} className="text-sm font-medium text-slate-900 hover:underline">
                  {card.institutionName}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {card.priority && <Badge tone={priorityTone(card.priority)}>{card.score}</Badge>}
                  {card.dealValue && <Badge tone="green">{formatCurrency(card.dealValue)}</Badge>}
                </div>
                <Select
                  className="mt-2 text-xs"
                  value={stage}
                  disabled={busyId === card.id}
                  onChange={(e) => moveCard(card.id, e.target.value)}
                >
                  {stages.map((s) => (
                    <option key={s} value={s}>
                      {formatLabel(s)}
                    </option>
                  ))}
                </Select>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
