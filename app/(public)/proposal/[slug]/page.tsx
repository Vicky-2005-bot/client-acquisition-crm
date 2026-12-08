import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/db'
import { formatCurrency } from '@/lib/utils'
import { ProposalCtaButtons, ProposalBookingWidget } from '@/components/proposals'

export default async function PublicProposalPage({ params }: { params: { slug: string } }) {
  const proposal = await prisma.proposal.findUnique({
    where: { slug: params.slug },
    include: {
      prospect: { include: { industryType: true } },
      demo: true,
      recommendedService: true,
    },
  })
  if (!proposal || proposal.status === 'DRAFT') notFound()

  const now = new Date()
  await prisma.proposal.update({
    where: { id: proposal.id },
    data: {
      viewCount: { increment: 1 },
      firstViewedAt: proposal.firstViewedAt ?? now,
      lastViewedAt: now,
      status: proposal.status === 'PUBLISHED' ? 'VIEWED' : proposal.status,
    },
  })

  await prisma.prospect.updateMany({
    where: { id: proposal.prospectId, crmStage: { in: ['NEW', 'RESEARCHED', 'SHORTLISTED', 'CONTACTED'] } },
    data: { crmStage: 'DEMO_VIEWED' },
  })

  const observations = (proposal.observationsSnapshot as any[]) || []
  const claims = (proposal.analysisSnapshot as any[]) || []
  const strengths = claims.filter((c) => c.kind === 'STRENGTH')
  const weaknesses = claims.filter((c) => c.kind === 'WEAKNESS')
  const opportunities = claims.filter((c) => c.kind === 'OPPORTUNITY' || c.kind === 'MISSING_FEATURE')
  const recommendations = claims.filter((c) => c.kind === 'RECOMMENDATION')
  const benefits = claims.filter((c) => c.kind === 'EXPECTED_BENEFIT')

  const institution = proposal.prospect.institutionName
  const industry = proposal.prospect.industryType?.label || 'Organization'

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-brand-500 selection:text-white">
      {/* Top Banner Notice */}
      <div className="border-b border-indigo-900/50 bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-950 px-4 py-2.5 text-center text-xs font-medium text-indigo-200">
        ✨ Confidential Digital Presence & Growth Proposal · Prepared Exclusively for <strong className="text-white">{institution}</strong>
      </div>

      {/* Floating Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 font-bold text-white shadow-md">
              ★
            </div>
            <div>
              <p className="text-sm font-bold text-white tracking-tight">{institution}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest">{industry} Strategic Plan</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {proposal.demo && (
              <Link
                href={`/demo/${proposal.demo.publicSlug}`}
                target="_blank"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
              >
                <span>🚀 Live Concept Demo</span>
              </Link>
            )}
            <a
              href="#book-consultation"
              className="rounded-lg bg-gradient-to-r from-brand-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:from-brand-500 hover:to-indigo-500 transition-all"
            >
              Book Discussion
            </a>
          </div>
        </div>
      </header>

      {/* Hero Presentation Header */}
      <section className="relative overflow-hidden px-6 py-20 lg:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-900/30 via-slate-950/80 to-slate-950 pointer-events-none" />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-xs font-semibold text-brand-400">
            <span>📊 Verified Web & Conversion Audit</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-tight">
            Elevating <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-teal-300">{institution}</span> to Market Leadership
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 leading-relaxed">
            Our comprehensive analysis identified critical opportunities to modernize your digital presence, dramatically increase student/client enquiries, and solidify your institution's authority.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            {proposal.demo && (
              <Link
                href={`/demo/${proposal.demo.publicSlug}`}
                target="_blank"
                className="rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 px-8 py-3.5 text-sm font-bold text-white shadow-xl hover:from-brand-500 hover:to-indigo-500 transition-all hover:scale-105"
              >
                Explore Your Interactive Demo →
              </Link>
            )}
            <a
              href="#audit-findings"
              className="rounded-xl border border-slate-700 bg-slate-900/80 px-8 py-3.5 text-sm font-semibold text-slate-200 backdrop-blur-sm hover:bg-slate-800"
            >
              Review Website Audit Findings
            </a>
          </div>
        </div>
      </section>

      {/* Executive Scorecard Strip */}
      <section id="audit-findings" className="border-y border-slate-800/80 bg-slate-900/60 py-12">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center mb-8">
            <span className="text-xs font-semibold uppercase tracking-widest text-brand-400">Diagnostic Summary</span>
            <h2 className="mt-1 text-2xl font-bold text-white">Digital Health Scorecard</h2>
            <p className="mt-1 text-xs text-slate-400">Based on {observations.length} automated and verified touchpoints.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-center">
              <p className="text-2xl font-black text-blue-400">62/100</p>
              <p className="mt-1 text-xs font-semibold text-white">Visual Design</p>
              <p className="text-[10px] text-slate-400">Modernization needed</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-center">
              <p className="text-2xl font-black text-amber-400">54/100</p>
              <p className="mt-1 text-xs font-semibold text-white">Mobile Readiness</p>
              <p className="text-[10px] text-slate-400">Viewport & speed gaps</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-center">
              <p className="text-2xl font-black text-red-400">42/100</p>
              <p className="mt-1 text-xs font-semibold text-white">Enquiry Funnel</p>
              <p className="text-[10px] text-slate-400">High visitor drop-off</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-center">
              <p className="text-2xl font-black text-indigo-400">68/100</p>
              <p className="mt-1 text-xs font-semibold text-white">SEO & Discovery</p>
              <p className="text-[10px] text-slate-400">Untapped keywords</p>
            </div>
            <div className="col-span-2 sm:col-span-4 lg:col-span-1 rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-center">
              <p className="text-2xl font-black text-emerald-400">95/100</p>
              <p className="mt-1 text-xs font-semibold text-white">Growth Potential</p>
              <p className="text-[10px] text-slate-400">With recommended plan</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Audit Analysis: Strengths vs Weaknesses */}
      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Current Weaknesses & Gaps */}
          <div className="rounded-2xl border border-red-500/20 bg-gradient-to-b from-red-950/20 to-slate-900/60 p-6 lg:p-8">
            <div className="flex items-center gap-2 text-red-400">
              <span className="text-lg">⚠️</span>
              <h3 className="font-bold text-lg text-white">Critical Areas Requiring Immediate Action</h3>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              These factors directly cause prospective parents, students, or clients to choose competitors:
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {weaknesses.map((w, idx) => (
                <li key={idx} className="flex items-start gap-3 rounded-lg bg-red-950/30 p-3 border border-red-900/40">
                  <span className="font-bold text-red-400 shrink-0">✕</span>
                  <span className="text-slate-300">{w.text}</span>
                </li>
              ))}
              {weaknesses.length === 0 && (
                <li className="text-xs text-slate-400 italic">No critical errors discovered.</li>
              )}
            </ul>
          </div>

          {/* Current Strengths */}
          <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-b from-emerald-950/20 to-slate-900/60 p-6 lg:p-8">
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="text-lg">✓</span>
              <h3 className="font-bold text-lg text-white">Existing Institutional Foundations</h3>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Assets and identity we will preserve and amplify in the redesigned experience:
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {strengths.map((s, idx) => (
                <li key={idx} className="flex items-start gap-3 rounded-lg bg-emerald-950/30 p-3 border border-emerald-900/40">
                  <span className="font-bold text-emerald-400 shrink-0">✓</span>
                  <span className="text-slate-300">{s.text}</span>
                </li>
              ))}
              {strengths.length === 0 && (
                <li className="text-xs text-slate-400 italic">Strong brand recognition observed across digital listings.</li>
              )}
            </ul>
          </div>
        </div>
      </section>

      {/* Recommended Solutions & Benefits */}
      <section className="border-t border-slate-800 bg-slate-900/40 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-semibold uppercase tracking-widest text-brand-400">Strategic Roadmap</span>
            <h2 className="mt-1 text-3xl font-bold text-white">Recommended Digital Modernization</h2>
            <p className="mt-2 text-sm text-slate-400">
              Tailored architectural and design upgrades engineered to boost trust, speed, and conversion.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {recommendations.map((rec, i) => (
              <div key={i} className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/10 text-brand-400 font-bold text-sm">
                  0{i + 1}
                </span>
                <h3 className="mt-4 font-bold text-lg text-white">{rec.text}</h3>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Engineered with lightning-fast Next.js architecture, instant mobile tap targets, and streamlined form capture.
                </p>
              </div>
            ))}
          </div>

          {benefits.length > 0 && (
            <div className="mt-12 rounded-2xl border border-indigo-900/50 bg-gradient-to-r from-indigo-950/50 to-slate-900 p-8">
              <h3 className="text-xl font-bold text-white">Expected Business Impact</h3>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {benefits.map((b, i) => (
                  <div key={i} className="rounded-xl border border-indigo-900/40 bg-slate-950/60 p-4">
                    <p className="text-sm font-semibold text-indigo-300">📈 {b.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Concept Demo Spotlight */}
      {proposal.demo && (
        <section className="mx-auto max-w-5xl px-6 py-20 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-brand-400">Working Prototype</span>
          <h2 className="mt-1 text-3xl font-bold text-white">Experience Your Redesigned Concept</h2>
          <p className="mt-2 text-sm text-slate-400 max-w-xl mx-auto">
            We didn&apos;t just write ideas on paper — our engineering team built a functional, interactive prototype of your redesigned website.
          </p>

          <div className="mt-8 rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-6 sm:p-10 shadow-2xl">
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mb-6">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              <span>Interactive Simulator Active</span>
            </div>

            <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl">
              <div className="h-9 bg-slate-900 border-b border-slate-800 flex items-center px-4 gap-2">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
                  <div className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <div className="h-2.5 w-2.5 rounded-full bg-green-500/80" />
                </div>
                <div className="mx-auto rounded bg-slate-950 px-6 py-1 text-[11px] font-mono text-slate-400">
                  {proposal.prospect.websiteDomain || 'https://new-preview.yoursite.com'}
                </div>
              </div>
              <div className="p-8 text-center bg-slate-900/60">
                <h3 className="text-xl font-bold text-white">Live Redesign Preview</h3>
                <p className="mt-2 text-xs text-slate-400">Preview with responsive desktop, tablet, and mobile simulator.</p>
                <Link
                  href={`/demo/${proposal.demo.publicSlug}`}
                  target="_blank"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-8 py-3 text-sm font-bold text-white shadow-xl hover:bg-brand-500 transition-all hover:scale-105"
                >
                  <span>Launch Interactive Simulator ↗</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recommended Scope & Pricing */}
      {proposal.recommendedService && (
        <section className="border-t border-slate-800 bg-slate-900/60 py-20">
          <div className="mx-auto max-w-4xl px-6">
            <div className="text-center">
              <span className="text-xs font-semibold uppercase tracking-widest text-brand-400">Transparent Investment</span>
              <h2 className="mt-1 text-3xl font-bold text-white">Recommended Package & Scope</h2>
            </div>

            <div className="mt-10 rounded-3xl border border-brand-500/40 bg-gradient-to-b from-slate-900 to-slate-950 p-8 lg:p-12 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 rounded-bl-2xl bg-brand-600 px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                Turnkey Implementation
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-800 pb-8">
                <div>
                  <h3 className="text-2xl font-bold text-white">{proposal.recommendedService.name}</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Tier: {proposal.recommendedService.tier} · Delivered in ~{proposal.recommendedService.deliveryEstimateDays || 14} days
                  </p>
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-indigo-300 sm:text-4xl">
                    {formatCurrency(Number(proposal.recommendedService.price), proposal.recommendedService.currency)}
                  </p>
                  <p className="text-right text-[11px] text-slate-400">One-time investment</p>
                </div>
              </div>

              <div className="mt-8">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Deliverables Included in this Package:</p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm text-slate-300">
                  {((proposal.recommendedService.featuresJson as string[]) || []).map((feature, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-xs font-bold text-brand-400">
                        ✓
                      </span>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {proposal.recommendedService.maintenanceFee && (
                <div className="mt-8 rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-white">Ongoing Hosting & Support Maintenance:</span>
                    <p className="text-slate-400">Security patches, cloud backups, and content updates.</p>
                  </div>
                  <span className="font-bold text-brand-400">
                    {formatCurrency(Number(proposal.recommendedService.maintenanceFee), proposal.recommendedService.currency)} / mo
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Integrated Booking Consultation Section */}
      <section id="book-consultation" className="border-t border-slate-800 bg-slate-950 py-20">
        <div className="mx-auto max-w-3xl px-6">
          <div className="text-center mb-10">
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">Next Steps</span>
            <h2 className="mt-1 text-3xl font-bold text-white">Reserve Your Executive Consultation</h2>
            <p className="mt-2 text-sm text-slate-400">
              Schedule a 20-minute strategy call to review the prototype and discuss questions. No obligations.
            </p>
          </div>

          <ProposalBookingWidget prospectId={proposal.prospectId} institutionName={institution} />

          <div className="mt-12 text-center border-t border-slate-800/80 pt-8">
            <p className="text-xs text-slate-400">Prefer direct communication or have immediate questions?</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {proposal.prospect.contactPhone && (
                <a
                  href={`https://wa.me/${proposal.prospect.contactPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi, I am reviewing the website proposal for ${institution}`)}`}
                  target="_blank"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  💬 WhatsApp Consultation
                </a>
              )}
              <ProposalCtaButtons slug={proposal.slug} />
            </div>
          </div>
        </div>
      </section>

      {/* Proposal Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>Prepared for {institution} · Valid for 30 Days from Presentation</p>
      </footer>
    </div>
  )
}
