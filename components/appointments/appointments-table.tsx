'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge, Button, Card } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'
import { formatDate } from '@/lib/utils'

const toneFor: Record<string, 'slate' | 'green' | 'amber' | 'red' | 'blue'> = {
  PENDING: 'amber',
  CONFIRMED: 'green',
  RESCHEDULED: 'blue',
  CANCELLED: 'red',
  COMPLETED: 'slate',
}

export function AppointmentsTable({ appointments }: { appointments: any[] }) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)

  async function updateStatus(id: string, status: string) {
    setBusyId(id)
    try {
      await apiFetch(`/api/appointments/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card className="!p-0 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">When</th>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Prospect</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((a) => (
            <tr key={a.id} className="border-b border-slate-100 last:border-0">
              <td className="px-4 py-3">{formatDate(a.scheduledStartAt)}</td>
              <td className="px-4 py-3">{a.name} <div className="text-xs text-slate-400">{a.email}</div></td>
              <td className="px-4 py-3">{a.prospect?.institutionName || a.institutionName || '—'}</td>
              <td className="px-4 py-3"><Badge tone={toneFor[a.status]}>{a.status}</Badge></td>
              <td className="px-4 py-3">
                {a.status === 'PENDING' && (
                  <Button variant="secondary" disabled={busyId === a.id} onClick={() => updateStatus(a.id, 'CONFIRMED')}>
                    Confirm
                  </Button>
                )}
                {['PENDING', 'CONFIRMED'].includes(a.status) && (
                  <Button variant="danger" className="ml-2" disabled={busyId === a.id} onClick={() => updateStatus(a.id, 'CANCELLED')}>
                    Cancel
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
