'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Card, Input, Label } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'

export function CreateCampaignForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [dailySendLimit, setDailySendLimit] = useState('50')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)

  async function create() {
    setBusy(true)
    try {
      await apiFetch('/api/campaigns', { method: 'POST', body: JSON.stringify({ name, dailySendLimit: Number(dailySendLimit) }) })
      setName('')
      setOpen(false)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} variant="secondary">
        + New Campaign
      </Button>
    )
  }

  return (
    <Card className="max-w-md space-y-3">
      <div>
        <Label>Campaign name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <Label>Daily send limit</Label>
        <Input type="number" value={dailySendLimit} onChange={(e) => setDailySendLimit(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button onClick={create} disabled={busy || !name}>Create</Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </Card>
  )
}
