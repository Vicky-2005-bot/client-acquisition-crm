'use client'

import { useEffect, useMemo, useState } from 'react'

interface Slot {
  start: string
  end: string
}

export default function BookingPage({ params }: { params: { slug: string } }) {
  const [slots, setSlots] = useState<Slot[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', institutionName: '', email: '', phone: '', purpose: '' })
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const timezone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, [])

  const defaultWhatsappMsg = encodeURIComponent(
    `Hi Vijay, I would like to schedule a consultation with you regarding our digital transformation proposal.`
  )
  const defaultEmailSubject = encodeURIComponent(`Consultation Booking Request`)
  const defaultEmailBody = encodeURIComponent(
    `Hi Vijay,\n\nI would like to schedule a consultation meeting.\n\nName: \nInstitution: \nPhone: \nPreferred Date/Time: \n\nLooking forward to speaking.`
  )

  useEffect(() => {
    fetch(`/api/public/availability?timezone=${encodeURIComponent(timezone)}&days=14`)
      .then((r) => r.json())
      .then((body) => setSlots(body.data ?? []))
  }, [timezone])

  const slotsByDay = useMemo(() => {
    const groups: Record<string, Slot[]> = {}
    for (const s of slots) {
      const day = new Date(s.start).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
      groups[day] = groups[day] || []
      groups[day].push(s)
    }
    return groups
  }, [slots])

  async function submit() {
    if (!selected) return
    setStatus('submitting')
    setError(null)
    try {
      const res = await fetch('/api/public/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, scheduledStartAt: selected, timezone, prospectSlug: params.slug }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Booking failed')
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed')
      setStatus('error')
    }
  }

  if (status === 'done') {
    const bookedTime = selected ? new Date(selected).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' }) : ''
    const waBookingMsg = encodeURIComponent(
      `Hi Vijay, I just scheduled a consultation meeting for ${form.institutionName || 'our team'} on ${bookedTime}. My name is ${form.name} (${form.phone || form.email}).`
    )

    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <span className="text-5xl">🎉</span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">You&apos;re booked!</h1>
        <p className="mt-2 text-slate-600">
          We&apos;ve sent a confirmation email to <strong>{form.email}</strong>.
        </p>
        <p className="mt-1 text-sm font-semibold text-brand-600">Scheduled: {bookedTime}</p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={`https://wa.me/917339195895?text=${waBookingMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-emerald-500"
          >
            <span>💬</span> Notify Vijay on WhatsApp
          </a>
          <a
            href="tel:+917339195895"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <span>📞</span> Call +91 7339195895
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-14">
      {/* Direct Contact Banner */}
      <div className="mb-8 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-indigo-50 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-brand-900">Fast-Track Direct Consultation</h2>
            <p className="text-xs text-brand-700 mt-0.5">Need immediate answers? Speak directly with Vijay.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/917339195895?text=${defaultWhatsappMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-500"
            >
              <span>💬</span> WhatsApp Vijay
            </a>
            <a
              href={`mailto:vijayk68746@gmail.com?subject=${defaultEmailSubject}&body=${defaultEmailBody}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <span>✉️</span> Email
            </a>
            <a
              href="tel:+917339195895"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <span>📞</span> Call
            </a>
          </div>
        </div>
      </div>

      <h1 className="text-2xl font-bold text-slate-900">Book a Free Consultation</h1>
      <p className="mt-1 text-sm text-slate-500">Select a date and time in your local timezone ({timezone}).</p>

      <div className="mt-6 space-y-4">
        {Object.entries(slotsByDay).slice(0, 7).map(([day, daySlots]) => (
          <div key={day}>
            <p className="text-sm font-semibold text-slate-700">{day}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {daySlots.map((s) => (
                <button
                  key={s.start}
                  onClick={() => setSelected(s.start)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-all ${
                    selected === s.start
                      ? 'border-brand-600 bg-brand-600 text-white shadow'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400'
                  }`}
                >
                  {new Date(s.start).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                </button>
              ))}
            </div>
          </div>
        ))}
        {slots.length === 0 && <p className="text-sm text-slate-400">Loading availability…</p>}
      </div>

      {selected && (
        <div className="mt-8 space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Selected Time: {new Date(selected).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
          <input
            placeholder="Your Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <input
            placeholder="Institution / Business Name"
            value={form.institutionName}
            onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <input
            placeholder="Work Email *"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <input
            placeholder="Phone Number (e.g. +91 ...)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <textarea
            placeholder="What would you like to discuss in this session?"
            value={form.purpose}
            onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            rows={3}
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            onClick={submit}
            disabled={status === 'submitting' || !form.name || !form.email}
            className="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white shadow-lg hover:bg-brand-500 disabled:opacity-50 transition-all"
          >
            {status === 'submitting' ? 'Confirming Your Slot…' : 'Confirm Consultation Booking ✓'}
          </button>
        </div>
      )}
    </div>
  )
}
