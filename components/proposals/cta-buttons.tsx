'use client'

import Link from 'next/link'

export function ProposalCtaButtons({ slug, institutionName }: { slug: string; institutionName?: string }) {
  const whatsappMsg = encodeURIComponent(
    `Hi Vijay, I am reviewing the digital proposal for ${institutionName || 'our institution'} and would like to schedule a consultation with you.`
  )
  const emailSubject = encodeURIComponent(`Consultation Request: Digital Proposal for ${institutionName || 'Our Institution'}`)
  const emailBody = encodeURIComponent(
    `Hi Vijay,\n\nI reviewed your digital proposal and would like to schedule a consultation to discuss our website redesign and digital transformation.\n\nInstitution: ${institutionName || ''}\nPhone: \nPreferred Date/Time: \n\nLooking forward to speaking.`
  )

  function trackCta(action: string) {
    fetch(`/api/public/proposal/${slug}/cta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cta: action }),
    }).catch(() => {})
  }

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
      <Link
        href={`/book/${slug}`}
        onClick={() => trackCta('book-calendar')}
        className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-brand-500 hover:shadow-brand-500/30"
      >
        <span>📅</span>
        <span>Book Calendar Slot</span>
      </Link>

      <a
        href={`https://wa.me/917339195895?text=${whatsappMsg}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackCta('contact-whatsapp')}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-emerald-500 hover:shadow-emerald-500/30"
      >
        <span>💬</span>
        <span>Chat on WhatsApp (+91 7339195895)</span>
      </a>

      <a
        href={`mailto:vijayk68746@gmail.com?subject=${emailSubject}&body=${emailBody}`}
        onClick={() => trackCta('contact-email')}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-5 py-3 text-sm font-semibold text-slate-200 shadow-md transition-all hover:bg-slate-700 hover:text-white"
      >
        <span>✉️</span>
        <span>Email Vijay Directly</span>
      </a>
    </div>
  )
}
