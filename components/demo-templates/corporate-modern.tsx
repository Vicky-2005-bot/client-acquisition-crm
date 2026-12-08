'use client'

import React, { useState } from 'react'

export interface CorporateContent {
  theme?: { primaryColor: string; secondaryColor: string }
  hero: { headline: string; subheadline: string; ctaLabel?: string }
  about: { heading: string; body: string; stats?: { label: string; value: string }[] }
  services?: { heading: string; items: { title: string; description: string; icon?: string }[] }
  caseStudies?: { heading: string; items: { client: string; result: string; metric: string }[] }
  testimonials?: { heading: string; items: { quote: string; author: string; role?: string }[] }
  contact: { heading: string; body: string }
}

export function CorporateModernTemplate({
  institutionName,
  content,
}: {
  institutionName: string
  content: any
}) {
  const primary = content.theme?.primaryColor || '#0f172a'
  const accent = content.theme?.secondaryColor || '#2563eb'
  const [inquirySent, setInquirySent] = useState(false)

  const defaultStats = [
    { label: 'Client Retention', value: '98%' },
    { label: 'Cases / Projects Won', value: '500+' },
    { label: 'Years of Excellence', value: '15+' },
    { label: 'Advisory Experts', value: '25+' },
  ]

  const stats = content.about?.stats || defaultStats

  return (
    <div className="min-h-screen bg-slate-900 font-sans text-slate-100 selection:bg-blue-500 selection:text-white">
      {/* Modern Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg font-bold text-white shadow-lg"
              style={{ background: `linear-gradient(135deg, ${accent}, #6366f1)` }}
            >
              {institutionName.charAt(0)}
            </div>
            <span className="text-lg font-bold tracking-tight text-white">{institutionName}</span>
          </div>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            <a href="#about" className="hover:text-blue-400 transition-colors">About Us</a>
            <a href="#services" className="hover:text-blue-400 transition-colors">Practices & Services</a>
            <a href="#case-studies" className="hover:text-blue-400 transition-colors">Track Record</a>
            <a href="#contact" className="hover:text-blue-400 transition-colors">Contact</a>
          </nav>
          <a
            href="#contact"
            className="rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white shadow-md transition-all hover:scale-105"
            style={{ background: `linear-gradient(135deg, ${accent}, #4f46e5)` }}
          >
            Schedule Consultation
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 py-24 lg:py-32">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-900/30 via-slate-900/60 to-slate-950 pointer-events-none" />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-400 backdrop-blur-sm">
            <span>✨ Precision & Strategic Excellence</span>
          </div>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:leading-tight">
            {content.hero?.headline || `Strategic Excellence for ${institutionName}`}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 leading-relaxed">
            {content.hero?.subheadline ||
              'Providing industry-leading counsel, robust enterprise solutions, and dedicated results for discerning clients.'}
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#contact"
              className="rounded-xl px-8 py-3.5 text-sm font-bold text-white shadow-xl transition-all hover:scale-105"
              style={{ background: `linear-gradient(135deg, ${accent}, #3b82f6)` }}
            >
              {content.hero?.ctaLabel || 'Request an Executive Consultation'}
            </a>
            <a
              href="#services"
              className="rounded-xl border border-slate-700 bg-slate-800/80 px-8 py-3.5 text-sm font-medium text-slate-200 backdrop-blur-sm hover:bg-slate-800"
            >
              Explore Capabilities
            </a>
          </div>
        </div>
      </section>

      {/* Key Metrics Strip */}
      <section className="border-y border-slate-800/80 bg-slate-950/60 py-12">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-6 text-center md:grid-cols-4">
          {stats.map((s: any, idx: number) => (
            <div key={idx} className="space-y-1">
              <p className="text-3xl font-extrabold text-blue-400 lg:text-4xl">{s.value}</p>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="mx-auto max-w-5xl px-6 py-20">
        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-8 lg:p-12 backdrop-blur-sm">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">Institutional Heritage</span>
            <h2 className="mt-2 text-3xl font-bold text-white">{content.about?.heading || 'About Our Firm'}</h2>
            <p className="mt-4 text-slate-300 leading-relaxed">
              {content.about?.body ||
                `${institutionName} is founded on the principles of unyielding integrity, deep domain mastery, and measurable client success. We advise leadership on their most critical opportunities.`}
            </p>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section id="services" className="bg-slate-950/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">Core Disciplines</span>
            <h2 className="mt-2 text-3xl font-bold text-white">
              {content.services?.heading || content.programs?.heading || 'Comprehensive Services'}
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(content.services?.items || content.programs?.items || [
              { title: 'Strategic Advisory & Governance', description: 'Guiding corporate leadership through high-stakes regulatory and operational crossroads.' },
              { title: 'Risk Assessment & Compliance', description: 'End-to-end framework audits safeguarding continuity, security, and statutory compliance.' },
              { title: 'Transactional Representation', description: 'Structuring high-value contracts and institutional partnerships with ironclad protection.' },
            ]).map((item: any, i: number) => (
              <div
                key={i}
                className="group rounded-2xl border border-slate-800 bg-slate-900/80 p-6 transition-all hover:border-blue-500/50 hover:bg-slate-850"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 font-bold">
                  0{i + 1}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-white group-hover:text-blue-400 transition-colors">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {content.testimonials?.items && content.testimonials.items.length > 0 && (
        <section className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold text-white">Client Endorsements</h2>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {content.testimonials.items.map((t: any, idx: number) => (
              <div key={idx} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                <p className="text-slate-300 italic">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">
                    {t.author.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{t.author}</p>
                    <p className="text-xs text-slate-400">{t.role || 'Partner / Client'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Consultation & Contact Form */}
      <section id="contact" className="border-t border-slate-800 bg-slate-950 py-20">
        <div className="mx-auto max-w-xl px-6 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">Direct Engagement</span>
          <h2 className="mt-2 text-3xl font-bold text-white">{content.contact?.heading || 'Contact Leadership'}</h2>
          <p className="mt-2 text-sm text-slate-400">
            {content.contact?.body || `Connect directly with ${institutionName} for a confidential assessment.`}
          </p>

          {inquirySent ? (
            <div className="mt-8 rounded-xl border border-green-500/30 bg-green-500/10 p-6 text-green-300">
              <p className="font-semibold">Inquiry Dispatched Successfully ✓</p>
              <p className="mt-1 text-xs text-green-400">Our senior partner will respond within one business day.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setInquirySent(true)
              }}
              className="mt-8 space-y-4 text-left"
            >
              <div>
                <label className="text-xs font-medium text-slate-400">Your Full Name</label>
                <input
                  required
                  placeholder="e.g. Eleanor Vance"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400">Official Email</label>
                <input
                  required
                  type="email"
                  placeholder="name@organization.com"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400">Inquiry Brief</label>
                <textarea
                  rows={3}
                  placeholder="Outline the matter or engagement scope..."
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.01]"
                style={{ background: `linear-gradient(135deg, ${accent}, #1d4ed8)` }}
              >
                Submit Consultation Request
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} {institutionName}. All rights reserved.</p>
      </footer>
    </div>
  )
}
