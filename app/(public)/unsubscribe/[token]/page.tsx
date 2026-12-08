'use client'

import { useEffect, useState } from 'react'

export default function UnsubscribePage({ params }: { params: { token: string } }) {
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading')
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/public/unsubscribe/${params.token}`, { method: 'POST' })
      .then((r) => r.json())
      .then((body) => {
        if (body.data?.unsubscribed) {
          setEmail(body.data.email)
          setStatus('done')
        } else {
          setStatus('error')
        }
      })
      .catch(() => setStatus('error'))
  }, [params.token])

  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      {status === 'loading' && <p className="text-slate-500">Processing…</p>}
      {status === 'done' && (
        <>
          <h1 className="text-xl font-semibold text-slate-900">You&apos;ve been unsubscribed</h1>
          <p className="mt-2 text-sm text-slate-600">{email} will not receive further outreach emails from us.</p>
        </>
      )}
      {status === 'error' && <p className="text-red-600">This unsubscribe link is invalid or has expired.</p>}
    </div>
  )
}
