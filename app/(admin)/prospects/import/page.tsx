'use client'

import { useState } from 'react'
import { Button, Card } from '@/components/ui'

interface ImportResult {
  created: number
  skipped: { row: number; reason: string }[]
  flaggedDuplicates: { row: number; candidates: unknown }[]
}

export default function ImportProspectsPage() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return
    setSubmitting(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/prospects/import', { method: 'POST', body: formData })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Import failed')
      setResult(body.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Import Prospects (CSV)</h1>
      <Card className="space-y-4">
        <p className="text-sm text-slate-500">
          Expected columns: <code>institutionName, industryTypeCode, addressLine, city, state, country, postalCode, websiteUrl, contactEmail, contactPhone</code>.
          Rows with a duplicate website domain are skipped; near-duplicate names are flagged for your review but still created.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <Button type="submit" disabled={!file || submitting}>
            {submitting ? 'Importing…' : 'Import'}
          </Button>
        </form>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {result && (
          <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="font-medium text-green-700">{result.created} prospect(s) created.</p>
            {result.flaggedDuplicates.length > 0 && (
              <p className="text-amber-700">{result.flaggedDuplicates.length} row(s) created but flagged as possible duplicates — review in the prospects list.</p>
            )}
            {result.skipped.length > 0 && (
              <div>
                <p className="font-medium text-red-700">{result.skipped.length} row(s) skipped:</p>
                <ul className="list-disc pl-5 text-slate-600">
                  {result.skipped.slice(0, 20).map((s, i) => (
                    <li key={i}>
                      Row {s.row}: {s.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}
