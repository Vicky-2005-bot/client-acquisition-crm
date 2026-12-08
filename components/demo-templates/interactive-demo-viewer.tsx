'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { EducationStandardTemplate } from './education-standard'
import { CorporateModernTemplate } from './corporate-modern'
import { HealthcareClinicTemplate } from './healthcare-clinic'
import { LocalServicesTemplate } from './local-services'

type Viewport = 'desktop' | 'tablet' | 'mobile'

export function InteractiveDemoViewer({
  prospect,
  content,
  proposalSlug,
}: {
  prospect: any
  content: any
  proposalSlug?: string | null
}) {
  const [viewport, setViewport] = useState<Viewport>('desktop')
  const industryCode = prospect.industryType?.code?.toLowerCase() || 'education'

  function renderTemplate() {
    if (industryCode.includes('health') || industryCode.includes('clinic') || industryCode.includes('dental') || industryCode.includes('hospital')) {
      return <HealthcareClinicTemplate institutionName={prospect.institutionName} content={content} />
    }
    if (
      industryCode.includes('legal') ||
      industryCode.includes('corporate') ||
      industryCode.includes('consult') ||
      industryCode.includes('it_') ||
      industryCode.includes('software') ||
      industryCode.includes('tech') ||
      industryCode.includes('startup') ||
      industryCode.includes('saas')
    ) {
      return <CorporateModernTemplate institutionName={prospect.institutionName} content={content} />
    }
    if (
      industryCode.includes('local') ||
      industryCode.includes('service') ||
      industryCode.includes('contract') ||
      industryCode.includes('rest') ||
      industryCode.includes('dine') ||
      industryCode.includes('hotel') ||
      industryCode.includes('spa') ||
      industryCode.includes('sport') ||
      industryCode.includes('fitness')
    ) {
      return <LocalServicesTemplate institutionName={prospect.institutionName} content={content} />
    }
    return <EducationStandardTemplate institutionName={prospect.institutionName} content={content} />
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Floating Control Bar */}
      <div className="sticky top-0 z-50 border-b border-slate-800 bg-slate-900/95 px-4 py-3 shadow-lg backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <div>
              <p className="text-xs font-bold text-white">Live Concept Demo</p>
              <p className="text-[10px] text-slate-400">Specially prepared for {prospect.institutionName}</p>
            </div>
          </div>

          {/* Viewport Toggles */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-950 p-1 text-xs">
            <button
              onClick={() => setViewport('desktop')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-all ${
                viewport === 'desktop' ? 'bg-brand-600 font-semibold text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>💻</span> <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              onClick={() => setViewport('tablet')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-all ${
                viewport === 'tablet' ? 'bg-brand-600 font-semibold text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>📱</span> <span className="hidden sm:inline">Tablet</span>
            </button>
            <button
              onClick={() => setViewport('mobile')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-all ${
                viewport === 'mobile' ? 'bg-brand-600 font-semibold text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>📲</span> <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2">
            {proposalSlug && (
              <Link
                href={`/proposal/${proposalSlug}`}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
              >
                ← Back to Proposal
              </Link>
            )}
            <Link
              href={`/book/${prospect.id}`}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-md hover:bg-emerald-500 transition-all"
            >
              Book Discussion
            </Link>
          </div>
        </div>
      </div>

      {/* Main Viewport Container */}
      <div className="flex-1 overflow-x-auto bg-slate-900/50 p-2 sm:p-6 flex justify-center items-start">
        {viewport === 'desktop' && (
          <div className="w-full bg-white shadow-2xl rounded-b-xl overflow-hidden text-slate-900 transition-all">
            {renderTemplate()}
          </div>
        )}

        {viewport === 'tablet' && (
          <div className="my-4 w-[768px] max-w-full rounded-[36px] border-[12px] border-slate-800 bg-slate-800 shadow-2xl overflow-hidden transition-all">
            <div className="h-6 bg-slate-800 flex items-center justify-center">
              <div className="h-2 w-12 rounded-full bg-slate-700" />
            </div>
            <div className="max-h-[85vh] overflow-y-auto bg-white text-slate-900">
              {renderTemplate()}
            </div>
          </div>
        )}

        {viewport === 'mobile' && (
          <div className="my-4 w-[390px] max-w-full rounded-[48px] border-[14px] border-slate-800 bg-slate-800 shadow-2xl overflow-hidden transition-all">
            <div className="h-7 bg-slate-800 flex items-center justify-center">
              <div className="h-3 w-24 rounded-full bg-slate-900" />
            </div>
            <div className="max-h-[80vh] overflow-y-auto bg-white text-slate-900">
              {renderTemplate()}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
