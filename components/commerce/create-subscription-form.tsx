'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Card, Input, Label, Select } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'

export function CreateSubscriptionForm({ prospects }: { prospects: { id: string; institutionName: string }[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ prospectId: '', serviceName: 'Website Maintenance', billingCycle: 'MONTHLY', amount: '' })

  async function create() {
    setBusy(true)
    try {
      const now = new Date()
      const renewal = new Date(now)
      renewal.setMonth(renewal.getMonth() + (form.billingCycle === 'YEARLY' ? 12 : form.billingCycle === 'QUARTERLY' ? 3 : 1))
      await apiFetch('/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          prospectId: form.prospectId,
          serviceName: form.serviceName,
          billingCycle: form.billingCycle,
          amount: Number(form.amount),
          startDate: now.toISOString(),
          renewalDate: renewal.toISOString(),
        }),
      })
      setOpen(false)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  if (!open) return <Button variant="secondary" onClick={() => setOpen(true)}>+ New Subscription</Button>

  return (
    <Card className="max-w-lg space-y-3">
      <div>
        <Label>Client (won prospects)</Label>
        <Select value={form.prospectId} onChange={(e) => setForm({ ...form, prospectId: e.target.value })}>
          <option value="">Select…</option>
          {prospects.map((p) => (
            <option key={p.id} value={p.id}>{p.institutionName}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label>Service name</Label>
        <Input value={form.serviceName} onChange={(e) => setForm({ ...form, serviceName: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Billing cycle</Label>
          <Select value={form.billingCycle} onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}>
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
            <option value="YEARLY">Yearly</option>
          </Select>
        </div>
        <div>
          <Label>Amount (INR)</Label>
          <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={create} disabled={busy || !form.prospectId || !form.amount}>Create</Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </Card>
  )
}
