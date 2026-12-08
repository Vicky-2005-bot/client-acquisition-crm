'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Card, Input, Label, Select, Textarea } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'

export function CreateServiceForm() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ name: '', tier: 'BASIC', price: '', features: '', deliveryEstimateDays: '', maintenanceFee: '' })

  async function create() {
    setBusy(true)
    try {
      await apiFetch('/api/services', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          tier: form.tier,
          price: Number(form.price),
          featuresJson: form.features.split('\n').map((f) => f.trim()).filter(Boolean),
          deliveryEstimateDays: form.deliveryEstimateDays ? Number(form.deliveryEstimateDays) : undefined,
          maintenanceFee: form.maintenanceFee ? Number(form.maintenanceFee) : undefined,
        }),
      })
      setOpen(false)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  if (!open) return <Button variant="secondary" onClick={() => setOpen(true)}>+ New Service Package</Button>

  return (
    <Card className="max-w-lg space-y-3">
      <div>
        <Label>Name</Label>
        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Tier</Label>
          <Select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
            <option value="BASIC">Basic</option>
            <option value="PROFESSIONAL">Professional</option>
            <option value="ADVANCED">Advanced</option>
            <option value="CUSTOM">Custom</option>
          </Select>
        </div>
        <div>
          <Label>Price (INR)</Label>
          <Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        </div>
      </div>
      <div>
        <Label>Features (one per line)</Label>
        <Textarea rows={4} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Delivery estimate (days)</Label>
          <Input type="number" value={form.deliveryEstimateDays} onChange={(e) => setForm({ ...form, deliveryEstimateDays: e.target.value })} />
        </div>
        <div>
          <Label>Maintenance fee (optional)</Label>
          <Input type="number" value={form.maintenanceFee} onChange={(e) => setForm({ ...form, maintenanceFee: e.target.value })} />
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={create} disabled={busy || !form.name || !form.price}>Create</Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </Card>
  )
}
