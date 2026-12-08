'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input, Select } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'

export function RecordPaymentButton({ invoiceId, currency, remaining }: { invoiceId: string; currency: string; remaining: number }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState(String(remaining))
  const [method, setMethod] = useState('BANK_TRANSFER')
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    try {
      await apiFetch(`/api/invoices/${invoiceId}/payments`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(amount), currency, method, reference, paidAt: new Date().toISOString() }),
      })
      setOpen(false)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  if (!open) return <Button variant="secondary" onClick={() => setOpen(true)}>Record payment</Button>

  return (
    <div className="flex items-center gap-1">
      <Input className="w-24" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <Select className="w-32" value={method} onChange={(e) => setMethod(e.target.value)}>
        <option value="BANK_TRANSFER">Bank transfer</option>
        <option value="UPI">UPI</option>
        <option value="CASH">Cash</option>
        <option value="CARD_OFFLINE">Card</option>
        <option value="OTHER">Other</option>
      </Select>
      <Input className="w-28" placeholder="Ref" value={reference} onChange={(e) => setReference(e.target.value)} />
      <Button onClick={submit} disabled={busy || !amount}>Save</Button>
    </div>
  )
}
