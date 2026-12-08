'use client'

import React, { useState } from 'react'

export function HealthcareClinicTemplate({
  institutionName,
  content,
}: {
  institutionName: string
  content: any
}) {
  const [booked, setBooked] = useState(false)
  const primary = content.theme?.primaryColor || '#0d9488' // Teal
  const secondary = content.theme?.secondaryColor || '#0f766e'

  const treatments = content.programs?.items || [
    { title: 'Comprehensive Dental & Oral Care', description: 'Preventative care, digital diagnostics, and painless laser treatments.' },
    { title: 'Cosmetic & Aesthetic Procedures', description: 'Porcelain veneers, Invisalign, and rapid smile makeovers.' },
    { title: 'Implantology & Restorative Care', description: 'Titanium precision implants and full-mouth rehabilitation.' },
    { title: 'Emergency Care Hotline', description: 'Immediate appointment triage for urgent toothache and trauma.' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Top Banner & Emergency Bar */}
      <div className="bg-teal-900 px-6 py-2.5 text-center text-xs font-medium text-teal-100 flex items-center justify-between mx-auto max-w-7xl">
        <span>📍 Serving the Greater Community · Accepting New Patients Today</span>
        <span className="hidden sm:inline">📞 Emergency Call: (555) 019-2834</span>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-20 border-b border-teal-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 font-bold text-white shadow-md">
              ✚
            </div>
            <div>
              <span className="text-lg font-bold text-slate-900">{institutionName}</span>
              <p className="text-[10px] font-medium text-teal-700 uppercase tracking-widest">Medical & Dental Excellence</p>
            </div>
          </div>
          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#about" className="hover:text-teal-600 transition-colors">About Us</a>
            <a href="#treatments" className="hover:text-teal-600 transition-colors">Specialties</a>
            <a href="#patient-reviews" className="hover:text-teal-600 transition-colors">Patient Stories</a>
            <a href="#book" className="hover:text-teal-600 transition-colors">Hours & Location</a>
          </nav>
          <a
            href="#book"
            className="rounded-full bg-teal-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-teal-700 transition-all"
          >
            Book Appointment
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/70 via-white to-slate-50 px-6 py-20 lg:py-28">
        <div className="mx-auto max-w-5xl text-center">
          <span className="inline-block rounded-full bg-teal-100 px-4 py-1 text-xs font-bold text-teal-800">
            ⭐ Rated 4.9/5 by over 1,200+ local patients
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            {content.hero?.headline || `Advanced, Gentle Healthcare at ${institutionName}`}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 leading-relaxed">
            {content.hero?.subheadline ||
              'Experience compassionate clinical care, cutting-edge diagnostic technology, and a dedicated team focused on your lasting comfort.'}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#book"
              className="rounded-xl bg-teal-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-teal-700 transition-transform hover:scale-105"
            >
              Book an Online Appointment
            </a>
            <a
              href="#treatments"
              className="rounded-xl border border-slate-300 bg-white px-8 py-3.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Explore Specialties
            </a>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="border-y border-teal-100 bg-white py-10">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 text-center md:grid-cols-4">
          <div className="p-3">
            <p className="text-2xl font-bold text-teal-700">100%</p>
            <p className="text-xs text-slate-500 font-medium">Digital X-Ray / Low Radiation</p>
          </div>
          <div className="p-3">
            <p className="text-2xl font-bold text-teal-700">Zero Wait</p>
            <p className="text-xs text-slate-500 font-medium">Dedicated Slot Scheduling</p>
          </div>
          <div className="p-3">
            <p className="text-2xl font-bold text-teal-700">Same Day</p>
            <p className="text-xs text-slate-500 font-medium">Emergency Care Availability</p>
          </div>
          <div className="p-3">
            <p className="text-2xl font-bold text-teal-700">All Insurances</p>
            <p className="text-xs text-slate-500 font-medium">Major Plans Direct Billed</p>
          </div>
        </div>
      </section>

      {/* Specialties & Treatments */}
      <section id="treatments" className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">Specialized Services</span>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
            {content.programs?.heading || 'Clinical Procedures & Care'}
          </h2>
          <p className="mt-2 text-sm text-slate-500">Every treatment is delivered with comfort-first protocols.</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {treatments.map((item: any, i: number) => (
            <div key={i} className="rounded-2xl border border-teal-100/80 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 font-bold">
                0{i + 1}
              </div>
              <h3 className="mt-4 font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Booking Form Card */}
      <section id="book" className="bg-teal-900 px-6 py-20 text-white">
        <div className="mx-auto max-w-2xl rounded-3xl bg-white p-8 text-slate-900 shadow-2xl lg:p-12">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">Convenient Scheduling</span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Reserve Your Consultation</h2>
            <p className="mt-2 text-xs text-slate-500">Fast online booking with automated SMS/email reminders.</p>
          </div>

          {booked ? (
            <div className="mt-8 rounded-xl bg-teal-50 border border-teal-200 p-6 text-center text-teal-800">
              <span className="text-3xl">🎉</span>
              <h3 className="mt-2 font-bold">Your Appointment Request Is Confirmed!</h3>
              <p className="mt-1 text-xs text-teal-600">Our receptionist will verify your preferred time slot shortly.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setBooked(true)
              }}
              className="mt-8 space-y-4 text-left"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Patient Full Name</label>
                  <input required placeholder="Jane Doe" className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Phone Number (for SMS)</label>
                  <input required type="tel" placeholder="(555) 000-0000" className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Preferred Date</label>
                  <input required type="date" className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Department / Reason</label>
                  <select className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none">
                    <option>General Checkup / Consultation</option>
                    <option>Cleaning & Prevention</option>
                    <option>Toothache / Urgent Issue</option>
                    <option>Cosmetic Consultation</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-teal-600 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-teal-700 transition-transform hover:scale-[1.01]"
              >
                Confirm Appointment Request
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} {institutionName}. Clinical demo concept.</p>
      </footer>
    </div>
  )
}
