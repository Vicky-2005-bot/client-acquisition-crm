'use client'

import React, { useState } from 'react'
import { Card, Button, Badge } from '@/components/ui'

interface OutreachToolkitProps {
  prospect: {
    id: string
    institutionName: string
    city: string | null
    contactEmail: string | null
    contactPhone: string | null
    websiteUrl: string | null
    proposals?: { slug: string }[]
    demos?: { publicSlug: string }[]
    industryType?: { label: string }
  }
}

export function OutreachToolkit({ prospect }: OutreachToolkitProps) {
  const [copiedType, setCopiedType] = useState<string | null>(null)
  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://youragency.com'

  const proposalLink = prospect.proposals?.[0]
    ? `${appUrl}/proposal/${prospect.proposals[0].slug}`
    : `${appUrl}/prospects/${prospect.id}`

  const demoLink = prospect.demos?.[0]
    ? `${appUrl}/demo/${prospect.demos[0].publicSlug}`
    : proposalLink

  const phoneClean = prospect.contactPhone?.replace(/[^0-9]/g, '') || ''

  // 1. WhatsApp Script
  const whatsappMsg = `Hi ${prospect.institutionName} Team,

I came across your website (${prospect.websiteUrl || 'online'}) while researching leading ${prospect.industryType?.label || 'institutions'} in ${prospect.city || 'your area'}.

Our design team actually put together a complimentary interactive concept demo showing how a modernized, high-speed website could look for ${prospect.institutionName}:

👉 View Your Concept Prototype: ${demoLink}
📋 Full Strategic Audit: ${proposalLink}

Would you be open to a quick 10-minute chat this week to review the concept?

Best regards,
Digital Strategy Team`

  // 2. LinkedIn InMail Script
  const linkedinMsg = `Hi Team,

I recently analyzed the digital presence and admissions/enquiry funnel for ${prospect.institutionName}.

We built a live interactive prototype demonstrating a modern, mobile-first design tailored to your brand:
${demoLink}

It includes automated consultation scheduling and lightning-fast page speeds.

Would you be open to reviewing the prototype together for 10 minutes this week?`

  // 3. Cold Call Script
  const phoneScript = `INTRO:
"Hi, this is [Your Name] calling from [Your Agency]. I was hoping to speak with the director or marketing lead for ${prospect.institutionName}."

REASON:
"The reason for my call is that our engineering team just finished an online presence audit of ${prospect.institutionName}. We actually built a live interactive prototype of what a modernized website would look like for you to capture more enquiries."

VALUE HOOK:
"We noticed your current site is missing mobile enquiry capture and online scheduling. We have a private link prepared for you to test out."

CALL TO ACTION:
"Can I send you the direct interactive link via WhatsApp or email to take a 60-second look?"`

  function handleCopy(text: string, type: string) {
    navigator.clipboard.writeText(text)
    setCopiedType(type)
    setTimeout(() => setCopiedType(null), 2500)
  }

  return (
    <Card className="border-indigo-100 bg-gradient-to-b from-white to-indigo-50/20 p-4 sm:p-5 shadow-xs min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl shrink-0">⚡</span>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">Multi-Channel Client Outreach Toolkit</h3>
            <p className="text-xs text-slate-500">1-Click personalized messages to pitch this prospect across channels</p>
          </div>
        </div>
        <Badge tone="blue" className="shrink-0">High Conversion</Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3 min-w-0">
        {/* WhatsApp Pitch */}
        <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">💬 WhatsApp Pitch</span>
              {phoneClean && (
                <a
                  href={`https://wa.me/${phoneClean}?text=${encodeURIComponent(whatsappMsg)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-emerald-600 hover:underline shrink-0"
                >
                  Open Chat ↗
                </a>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-600 line-clamp-4 font-mono bg-slate-50 p-2 rounded border border-slate-100 break-words">
              {whatsappMsg}
            </p>
          </div>
          <Button
            onClick={() => handleCopy(whatsappMsg, 'whatsapp')}
            variant="secondary"
            className="mt-3 w-full text-xs py-1.5 border-emerald-300 text-emerald-800 hover:bg-emerald-50"
          >
            {copiedType === 'whatsapp' ? 'Copied to Clipboard ✓' : 'Copy WhatsApp Message'}
          </Button>
        </div>

        {/* LinkedIn Script */}
        <div className="rounded-xl border border-blue-100 bg-white p-4 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">💼 LinkedIn / InMail</span>
            <p className="mt-2 text-xs text-slate-600 line-clamp-4 font-mono bg-slate-50 p-2 rounded border border-slate-100 break-words">
              {linkedinMsg}
            </p>
          </div>
          <Button
            onClick={() => handleCopy(linkedinMsg, 'linkedin')}
            variant="secondary"
            className="mt-3 w-full text-xs py-1.5 border-blue-300 text-blue-800 hover:bg-blue-50"
          >
            {copiedType === 'linkedin' ? 'Copied to Clipboard ✓' : 'Copy LinkedIn Script'}
          </Button>
        </div>

        {/* Cold Call / Phone Script */}
        <div className="rounded-xl border border-purple-100 bg-white p-4 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700">📞 Phone Call Script</span>
            <p className="mt-2 text-xs text-slate-600 line-clamp-4 font-mono bg-slate-50 p-2 rounded border border-slate-100 break-words">
              {phoneScript}
            </p>
          </div>
          <Button
            onClick={() => handleCopy(phoneScript, 'phone')}
            variant="secondary"
            className="mt-3 w-full text-xs py-1.5 border-purple-300 text-purple-800 hover:bg-purple-50"
          >
            {copiedType === 'phone' ? 'Copied to Clipboard ✓' : 'Copy Phone Script'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
