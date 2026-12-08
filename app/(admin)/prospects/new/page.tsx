'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Card, Input, Label, Select } from '@/components/ui'
import { apiFetch, ApiClientError } from '@/lib/api-client'

interface IndustryType {
  id: string
  label: string
}

export default function NewProspectPage() {
  const router = useRouter()
  const [industries, setIndustries] = useState<IndustryType[]>([])
  const [form, setForm] = useState({
    institutionName: '',
    industryTypeId: '',
    city: '',
    state: '',
    country: '',
    websiteUrl: '',
    contactEmail: '',
    contactPhone: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [duplicates, setDuplicates] = useState<any[] | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    apiFetch<{ industryTypes: IndustryType[] }>('/api/settings').then((data) => setIndustries(data.industryTypes))
  }, [])

  async function submit(forceCreate = false) {
    setSubmitting(true)
    setError(null)
    try {
      const prospect = await apiFetch<{ id: string }>('/api/prospects', {
        method: 'POST',
        body: JSON.stringify({ ...form, forceCreate }),
      })
      router.push(`/prospects/${prospect.id}`)
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        setDuplicates((err.details as any)?.candidates ?? [])
      } else {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">New Prospect</h1>

      <Card className="space-y-4">
        <div>
          <Label>Institution name *</Label>
          <Input value={form.institutionName} onChange={(e) => setForm({ ...form, institutionName: e.target.value })} required />
        </div>
        <div>
          <Label>Industry type *</Label>
          <Select value={form.industryTypeId} onChange={(e) => setForm({ ...form, industryTypeId: e.target.value })}>
            <option value="">Select…</option>
            {industries.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>City</Label>
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <Label>State</Label>
            <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
        </div>
        <div>
          <Label>Website URL</Label>
          <Input value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Contact email</Label>
            <Input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
          </div>
          <div>
            <Label>Contact phone</Label>
            <Input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {duplicates && duplicates.length > 0 && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
            <p className="font-medium text-amber-800">Possible duplicate(s) found:</p>
            <ul className="mt-1 list-disc pl-5 text-amber-700">
              {duplicates.map((d) => (
                <li key={d.id}>
                  {d.institutionName} {d.city ? `(${d.city})` : ''} — {Math.round(d.similarity * 100)}% match
                </li>
              ))}
            </ul>
            <Button variant="secondary" className="mt-2" onClick={() => submit(true)} disabled={submitting}>
              Create anyway
            </Button>
          </div>
        )}

        <Button
          onClick={() => submit(false)}
          disabled={submitting || !form.institutionName || !form.industryTypeId}
        >
          {submitting ? 'Creating…' : 'Create Prospect'}
        </Button>
      </Card>
    </div>
  )
}
