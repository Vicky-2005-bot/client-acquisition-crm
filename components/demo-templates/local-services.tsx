'use client'

import React, { useState } from 'react'

export function LocalServicesTemplate({
  institutionName,
  content,
}: {
  institutionName: string
  content: any
}) {
  const [quoteSent, setQuoteSent] = useState(false)
  const primary = content.theme?.primaryColor || '#ea580c' // Vibrant Amber/Orange
  const secondary = content.theme?.secondaryColor || '#c2410c'

  const services = content.programs?.items || [
    { title: 'Full Turnkey Renovation & Design', description: 'Architectural planning, premium finishes, and guaranteed on-time delivery.' },
    { title: 'Custom Cabinetry & Millwork', description: 'Bespoke precision woodwork built for durability and aesthetics.' },
    { title: 'Commercial Buildouts', description: 'Retail, restaurant, and office spaces customized to brand specifications.' },
    { title: 'Maintenance & Rapid Repairs', description: '24/7 dedicated support team for emergency repairs and preventative upkeep.' },
  ]

  return (
    <div className="min-h-screen bg-neutral-900 font-sans text-neutral-100">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-neutral-800 bg-neutral-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 font-bold text-white shadow-lg">
              🔨
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white">{institutionName}</span>
              <p className="text-[10px] uppercase tracking-wider text-orange-400">Master Craftsmen & Services</p>
            </div>
          </div>
          <a
            href="#estimate"
            className="rounded-full bg-orange-600 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-orange-500 transition-all"
          >
            Get Free Estimate
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-6 py-24 text-center lg:py-32">
        <div className="mx-auto max-w-4xl">
          <span className="inline-block rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1 text-xs font-bold text-orange-400">
            ⚡ Licensed, Bonded & Insured · 5-Star Rated
          </span>
          <h1 className="mt-6 text-4xl font-black tracking-tight text-white sm:text-6xl">
            {content.hero?.headline || `Exceptional Craftsmanship by ${institutionName}`}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-300">
            {content.hero?.subheadline ||
              'Transforming residential and commercial properties with unmatched precision, transparent pricing, and relentless attention to detail.'}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <a
              href="#estimate"
              className="rounded-xl bg-orange-600 px-8 py-3.5 text-sm font-bold text-white shadow-xl hover:bg-orange-500 transition-all hover:scale-105"
            >
              Request Fast Quote
            </a>
            <a
              href="#work"
              className="rounded-xl border border-neutral-700 bg-neutral-800 px-8 py-3.5 text-sm font-semibold text-neutral-200 hover:bg-neutral-750"
            >
              View Recent Projects
            </a>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="work" className="border-t border-neutral-800 bg-neutral-950 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">What We Do</span>
            <h2 className="mt-1 text-3xl font-black text-white">{content.programs?.heading || 'Our Core Capabilities'}</h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {services.map((item: any, i: number) => (
              <div key={i} className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 hover:border-orange-500/50 transition-colors">
                <span className="text-2xl">⭐</span>
                <h3 className="mt-3 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-neutral-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Instant Estimate Form */}
      <section id="estimate" className="border-t border-neutral-800 bg-neutral-900 py-20">
        <div className="mx-auto max-w-xl px-6 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-orange-400">Zero Pressure Guarantee</span>
          <h2 className="mt-1 text-3xl font-bold text-white">Get Your Free Cost Breakdown</h2>
          <p className="mt-2 text-sm text-neutral-400">Submit your project details and receive an itemized estimate within 24 hours.</p>

          {quoteSent ? (
            <div className="mt-8 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-6 text-orange-300">
              <h3 className="font-bold text-lg">Estimate Request Received!</h3>
              <p className="mt-1 text-xs text-orange-400">Our project estimator will review the details and reach out today.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setQuoteSent(true)
              }}
              className="mt-8 space-y-4 text-left"
            >
              <div>
                <label className="text-xs font-semibold text-neutral-300">Name</label>
                <input required placeholder="Your full name" className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none" />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-neutral-300">Phone</label>
                  <input required type="tel" placeholder="(555) 000-0000" className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300">City / Postal Code</label>
                  <input required placeholder="Zip or area" className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-300">Project Description</label>
                <textarea rows={3} placeholder="Tell us about your project or repair requirements..." className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none" />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white shadow-xl hover:bg-orange-500 transition-all"
              >
                Request Free Detailed Quote
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-800 bg-neutral-950 py-8 text-center text-xs text-neutral-500">
        <p>© {new Date().getFullYear()} {institutionName}. Digital proposal demo.</p>
      </footer>
    </div>
  )
}
