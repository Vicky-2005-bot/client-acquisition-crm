'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge, Button, Card, Select } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'
import { formatLabel } from '@/lib/utils'

export function CampaignDetail({ campaign, eligibleProspects }: { campaign: any; eligibleProspects: any[] }) {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState('')
  const [busy, setBusy] = useState(false)

  const alreadyInCampaign = new Set(campaign.prospects.map((cp: any) => cp.prospect.id))
  const available = eligibleProspects.filter((p) => !alreadyInCampaign.has(p.id))

  async function addProspect() {
    if (!selectedId) return
    setBusy(true)
    try {
      await apiFetch(`/api/campaigns/${campaign.id}/prospects`, { method: 'POST', body: JSON.stringify({ prospectIds: [selectedId] }) })
      setSelectedId('')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  async function togglePause() {
    setBusy(true)
    try {
      await apiFetch(`/api/campaigns/${campaign.id}/${campaign.status === 'PAUSED' ? 'resume' : 'pause'}`, { method: 'POST' })
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{campaign.name}</h1>
          <Badge tone={campaign.status === 'ACTIVE' ? 'green' : campaign.status === 'PAUSED' ? 'amber' : 'slate'}>{campaign.status}</Badge>
        </div>
        <Button variant="secondary" onClick={togglePause} disabled={busy}>
          {campaign.status === 'PAUSED' ? 'Resume' : 'Pause'}
        </Button>
      </div>

      <Card>
        <h2 className="font-semibold text-slate-900">Add prospect</h2>
        <div className="mt-2 flex gap-2">
          <Select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="max-w-sm">
            <option value="">Select a prospect…</option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>{p.institutionName}</option>
            ))}
          </Select>
          <Button onClick={addProspect} disabled={busy || !selectedId}>Add</Button>
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Prospects in this campaign</h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {campaign.prospects.map((cp: any) => (
            <li key={cp.id} className="py-2">{cp.prospect.institutionName} — {cp.prospect.contactEmail}</li>
          ))}
          {campaign.prospects.length === 0 && <li className="py-2 text-slate-400">No prospects added yet.</li>}
        </ul>
      </Card>

      <Card>
        <h2 className="font-semibold text-slate-900">Emails</h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {campaign.emails.map((e: any) => (
            <li key={e.id} className="flex items-center justify-between py-2">
              <span>{e.prospect.institutionName} — {e.subject || '(not generated yet)'}</span>
              <Badge>{formatLabel(e.status)}</Badge>
            </li>
          ))}
          {campaign.emails.length === 0 && <li className="py-2 text-slate-400">No emails yet — generate one from each prospect&apos;s page.</li>}
        </ul>
      </Card>
    </div>
  )
}
