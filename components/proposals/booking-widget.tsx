'use client'

import React, { useState, useEffect, useMemo } from 'react'

interface Slot {
  start: string
  end: string
}

export function ProposalBookingWidget({
  prospectId,
  institutionName,
}: {
  prospectId: string
  institutionName: string
}) {
  const [slots, setSlots] = useState<Slot[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', purpose: 'Website Redesign Proposal Review' })
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const timezone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, [])

  const defaultWhatsappMsg = encodeURIComponent(
    `Hi Vijay, I would like to schedule a consultation regarding our digital transformation proposal for ${institutionName}.`
  )
  const defaultEmailSubject = encodeURIComponent(`Consultation Booking: ${institutionName}`)
  const defaultEmailBody = encodeURIComponent(
    `Hi Vijay,\n\nI would like to schedule a consultation appointment for ${institutionName}.\n\nPreferred Date/Time: \nMy Contact Number: \n\nLooking forward to speaking.`
  )

  useEffect(() => {
    fetch(`/api/public/availability?timezone=${encodeURIComponent(timezone)}&days=7`)
      .then((r) => r.json())
      .then((body) => setSlots(body.data ?? []))
      .catch(() => setSlots([]))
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

  async function handleBook() {
    if (!selected || !form.name || !form.email) return
    setStatus('submitting')
    setError(null)
    try {
      const res = await fetch('/api/public/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          purpose: form.purpose,
          scheduledStartAt: selected,
          timezone,
          prospectSlug: prospectId,
          institutionName,
        }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to schedule appointment')
      setStatus('done')
    } catch (err: any) {
      setError(err.message || 'Booking failed')
      setStatus('error')
    }
  }

  if (status === 'done') {
    const bookedDateStr = selected ? new Date(selected).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' }) : ''
    const waConfirmationMsg = encodeURIComponent(
      `Hi Vijay, I just booked a consultation meeting for ${institutionName} on ${bookedDateStr}. My name is ${form.name} (${form.phone || form.email}).`
    )

    return (
      <div className="rounded-3xl border border-emerald-500/30 bg-emerald-950/30 p-8 text-center text-slate-100 shadow-2xl backdrop-blur-md">
        <span className="text-4xl">🎉</span>
        <h3 className="mt-3 text-xl font-bold text-white">Consultation Confirmed!</h3>
        <p className="mt-2 text-sm text-slate-300">
          We&apos;ve sent an invitation and meeting details to <strong className="text-white">{form.email}</strong>.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Scheduled for: <strong className="text-emerald-300">{bookedDateStr}</strong>
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={`https://wa.me/917339195895?text=${waConfirmationMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:bg-emerald-500"
          >
            <span>💬</span>
            <span>Notify Vijay on WhatsApp (+91 7339195895)</span>
          </a>
          <a
            href="tel:+917339195895"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white"
          >
            <span>📞</span>
            <span>Direct Call (+91 7339195895)</span>
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl backdrop-blur-md">
      {/* Direct Contact Banner */}
      <div className="mb-6 rounded-2xl border border-brand-500/30 bg-brand-950/40 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-brand-300 uppercase tracking-wider">Fast-Track Direct Connect</p>
            <p className="text-xs text-slate-300 mt-0.5">Need immediate assistance or prefer WhatsApp / direct email?</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/917339195895?text=${defaultWhatsappMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-emerald-500"
            >
              <span>💬</span> WhatsApp
            </a>
            <a
              href={`mailto:vijayk68746@gmail.com?subject=${defaultEmailSubject}&body=${defaultEmailBody}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white"
            >
              <span>✉️</span> Email Vijay
            </a>
            <a
              href="tel:+917339195895"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 hover:text-white"
            >
              <span>📞</span> Call
            </a>
          </div>
        </div>
      </div>

      <h3 className="text-lg font-bold text-white">Select a Convenient Date & Time</h3>
      <p className="text-xs text-slate-400 mt-1">Times converted to your local timezone ({timezone}).</p>

      {/* Day Slots */}
      <div className="mt-6 space-y-4">
        {Object.entries(slotsByDay).slice(0, 5).map(([day, daySlots]) => (
          <div key={day} className="border-b border-slate-800 pb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">{day}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {daySlots.slice(0, 6).map((s) => (
                <button
                  key={s.start}
                  onClick={() => setSelected(s.start)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                    selected === s.start
                      ? 'border-brand-500 bg-brand-600 text-white shadow-md'
                      : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-brand-400 hover:text-white'
                  }`}
                >
                  {new Date(s.start).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                </button>
              ))}
            </div>
          </div>
        ))}

        {slots.length === 0 && (
          <p className="text-xs text-slate-400 italic py-4">Checking available calendar windows…</p>
        )}
      </div>

      {/* Booking Form Details */}
      {selected && (
        <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950 p-5 space-y-3">
          <p className="text-xs font-semibold text-brand-400">
            Selected Slot: {new Date(selected).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Your Full Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
            />
            <input
              required
              type="email"
              placeholder="Work Email Address *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="tel"
              placeholder="Phone (Optional)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
            />
            <input
              placeholder="Primary Goal / Note"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            onClick={handleBook}
            disabled={status === 'submitting' || !form.name || !form.email}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-xs font-bold text-white shadow-lg hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 transition-all"
          >
            {status === 'submitting' ? 'Confirming Reservation…' : 'Lock In Appointment ✓'}
          </button>
        </div>
      )}
    </div>
  )
}
