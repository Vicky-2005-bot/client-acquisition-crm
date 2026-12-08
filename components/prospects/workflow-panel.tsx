'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge, Button, Card, Label, Select, Textarea } from '@/components/ui'
import { priorityTone } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'
import { formatCurrency, formatDate, formatLabel } from '@/lib/utils'
import { OutreachToolkit } from './outreach-toolkit'

const IN_FLIGHT_RESEARCH = ['QUEUED', 'FETCHING', 'PARSING']
const IN_FLIGHT_JOB = ['QUEUED', 'PROCESSING', 'GENERATING', 'SENDING']

export function ProspectWorkflowPanel({ prospect, services }: { prospect: any; services: any[] }) {
  const router = useRouter()
  const latestRun = prospect.researchRuns[0]
  const latestAnalysis = prospect.aiAnalyses[0]
  const latestScore = prospect.leadScores[0]
  const latestDemo = prospect.demos[0]
  const latestProposal = prospect.proposals[0]

  const anyInFlight =
    IN_FLIGHT_RESEARCH.includes(prospect.researchStatus) ||
    (latestAnalysis && IN_FLIGHT_JOB.includes(latestAnalysis.status)) ||
    (latestDemo && IN_FLIGHT_JOB.includes(latestDemo.status)) ||
    prospect.emails.some((e: any) => IN_FLIGHT_JOB.includes(e.status))

  useEffect(() => {
    if (!anyInFlight) return
    const interval = setInterval(() => router.refresh(), 4000)
    return () => clearInterval(interval)
  }, [anyInFlight, router])

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      <Header prospect={prospect} latestScore={latestScore} onChanged={() => router.refresh()} />

      <OutreachToolkit prospect={prospect} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 min-w-0">
        <ResearchSection prospect={prospect} latestRun={latestRun} onChanged={() => router.refresh()} />
        <AnalysisSection prospect={prospect} latestRun={latestRun} latestAnalysis={latestAnalysis} onChanged={() => router.refresh()} />
        <ScoringSection prospect={prospect} latestAnalysis={latestAnalysis} latestScore={latestScore} onChanged={() => router.refresh()} />
        <DemoSection prospect={prospect} latestDemo={latestDemo} onChanged={() => router.refresh()} />
        <ProposalSection prospect={prospect} latestDemo={latestDemo} latestProposal={latestProposal} services={services} onChanged={() => router.refresh()} />
        <EmailSection prospect={prospect} onChanged={() => router.refresh()} />
        <DealsSection prospect={prospect} services={services} onChanged={() => router.refresh()} />
        <StageHistorySection prospect={prospect} />
      </div>
    </div>
  )
}

function ActionError({ error }: { error: string | null }) {
  if (!error) return null
  return <p className="mt-2 text-sm text-red-600">{error}</p>
}

function Header({ prospect, latestScore, onChanged }: { prospect: any; latestScore: any; onChanged: () => void }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pipelineBusy, setPipelineBusy] = useState(false)
  const [pipelineSuccess, setPipelineSuccess] = useState<string | null>(null)
  const stages = [
    'NEW', 'RESEARCHED', 'SHORTLISTED', 'CONTACTED', 'DEMO_VIEWED', 'REPLIED',
    'CONSULTATION_BOOKED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST',
  ]

  const [deleteBusy, setDeleteBusy] = useState(false)

  async function deleteProspect() {
    const confirmed = window.confirm(
      `Delete "${prospect.institutionName}"?\n\nThis will remove this prospect entry and all associated research runs, AI analyses, lead scores, demos, and history.`
    )
    if (!confirmed) return

    setDeleteBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}`, { method: 'DELETE' })
      router.push('/prospects')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete prospect')
      setDeleteBusy(false)
    }
  }

  async function changeStage(toStage: string) {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/stage`, { method: 'POST', body: JSON.stringify({ toStage }) })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change stage')
    } finally {
      setBusy(false)
    }
  }

  async function runFullPipeline() {
    setPipelineBusy(true)
    setError(null)
    setPipelineSuccess(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/full-pipeline`, { method: 'POST' })
      setPipelineSuccess('Full AI Pipeline complete! Research, AI Analysis, Score, Demo, and Proposal ready.')
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pipeline execution failed')
    } finally {
      setPipelineBusy(false)
    }
  }

  return (
    <Card className="border-l-4 border-l-indigo-600 min-w-0 shadow-xs border-slate-200/80">
      <div className="flex flex-wrap items-start justify-between gap-4 min-w-0">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate" title={prospect.institutionName}>
            {prospect.institutionName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500">
            <span className="font-semibold text-slate-700">{prospect.industryType?.label || 'Industry'}</span>
            <span>·</span>
            <span>{prospect.city || 'Tamil Nadu'}</span>
            {prospect.websiteUrl && (
              <>
                <span>·</span>
                <a
                  href={prospect.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 hover:text-indigo-800 hover:underline break-all"
                  title={`Open website: ${prospect.websiteUrl}`}
                >
                  {prospect.websiteUrl} ↗
                </a>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {prospect.contactEmail || 'No contact email'} · {prospect.contactPhone || 'No phone'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          {latestScore && (
            <Badge tone={priorityTone(latestScore.priority)}>
              {formatLabel(latestScore.priority)} — {latestScore.finalScore}/100
            </Badge>
          )}
          <Select disabled={busy} value={prospect.crmStage} onChange={(e) => changeStage(e.target.value)} className="text-xs sm:text-sm">
            {stages.map((s) => (
              <option key={s} value={s}>
                {formatLabel(s)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
        <Button
          onClick={runFullPipeline}
          disabled={pipelineBusy}
          className="bg-indigo-600 font-medium text-white shadow-xs hover:bg-indigo-700 text-xs sm:text-sm"
        >
          {pipelineBusy ? 'Running AI Pipeline…' : '1-Click Full AI Pipeline (Research + Analysis + Score + Demo + Proposal)'}
        </Button>
        {prospect.proposals[0]?.slug && (
          <a
            href={`/proposal/${prospect.proposals[0].slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
          >
            Open Client Proposal →
          </a>
        )}
        {prospect.demos[0]?.publicSlug && (
          <a
            href={`/demo/${prospect.demos[0].publicSlug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
          >
            Preview Concept Demo →
          </a>
        )}
        <button
          type="button"
          onClick={deleteProspect}
          disabled={deleteBusy}
          title="Delete this prospect and all associated history"
          className="ml-auto inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors disabled:opacity-50"
        >
          {deleteBusy ? 'Deleting…' : 'Delete Prospect'}
        </button>
      </div>

      {pipelineSuccess && <p className="mt-2 text-xs font-medium text-emerald-700 bg-emerald-50 p-2 rounded">{pipelineSuccess}</p>}
      <ActionError error={error} />
    </Card>
  )
}

function ResearchSection({ prospect, latestRun, onChanged }: { prospect: any; latestRun: any; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/research`, { method: 'POST' })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start research')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="min-w-0">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">1. Research</h2>
        <Badge>{formatLabel(prospect.researchStatus)}</Badge>
      </div>
      <p className="mt-1 text-xs text-slate-500">Crawls the prospect&apos;s website for verifiable facts. UNVERIFIED items need manual review.</p>

      <Button className="mt-3 text-xs" onClick={start} disabled={busy || !prospect.websiteUrl || IN_FLIGHT_RESEARCH.includes(prospect.researchStatus)}>
        {busy ? 'Starting…' : 'Start Research'}
      </Button>
      {!prospect.websiteUrl && <p className="mt-1 text-xs text-amber-600">Add a website URL to this prospect first.</p>}
      <ActionError error={error} />

      {latestRun && (
        <div className="mt-4 max-h-56 overflow-y-auto overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full text-xs">
            <tbody>
              {latestRun.observations.map((o: any) => (
                <tr key={o.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-2 py-1.5 text-slate-500 whitespace-nowrap">{formatLabel(o.category)}</td>
                  <td className="px-2 py-1.5 text-slate-700 font-medium whitespace-nowrap">{o.key.replace(/_/g, ' ')}</td>
                  <td className="px-2 py-1.5 break-words max-w-xs">{typeof o.value === 'string' ? o.value : JSON.stringify(o.value)}</td>
                  <td className="px-2 py-1.5 shrink-0">
                    <Badge tone={o.source === 'VERIFIED' ? 'green' : 'amber'}>{o.source}</Badge>
                  </td>
                </tr>
              ))}
              {latestRun.observations.length === 0 && (
                <tr>
                  <td className="px-2 py-3 text-center text-slate-400" colSpan={4}>
                    {latestRun.failureReason || 'No observations yet'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function AnalysisSection({ prospect, latestRun, latestAnalysis, onChanged }: { prospect: any; latestRun: any; latestAnalysis: any; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/analysis`, { method: 'POST' })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start analysis')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">2. AI Gap Analysis</h2>
        {latestAnalysis && <Badge>{formatLabel(latestAnalysis.status)}</Badge>}
      </div>
      <p className="mt-1 text-xs text-slate-500">Every claim below cites the verified observations it is based on.</p>

      <Button className="mt-3" onClick={run} disabled={busy || latestRun?.status !== 'COMPLETED'}>
        {busy ? 'Starting…' : 'Run Analysis'}
      </Button>
      {latestRun?.status !== 'COMPLETED' && <p className="mt-1 text-xs text-amber-600">Complete research first.</p>}
      <ActionError error={error} />

      {latestAnalysis?.claims?.length > 0 && (
        <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
          {latestAnalysis.claims.map((c: any) => (
            <div key={c.id} className="rounded-md border border-slate-200 p-2 text-xs">
              <Badge tone={c.kind === 'WEAKNESS' ? 'red' : c.kind === 'STRENGTH' ? 'green' : 'blue'}>{formatLabel(c.kind)}</Badge>
              <p className="mt-1 text-slate-700">{c.text}</p>
              {c.relatedObservationIds?.length > 0 && (
                <p className="mt-0.5 text-slate-400">Based on {c.relatedObservationIds.length} observation(s)</p>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function ScoringSection({ prospect, latestAnalysis, latestScore, onChanged }: { prospect: any; latestAnalysis: any; latestScore: any; onChanged: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [overrideValue, setOverrideValue] = useState('')
  const [overrideReason, setOverrideReason] = useState('')

  async function run() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/score`, { method: 'POST' })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start scoring')
    } finally {
      setBusy(false)
    }
  }

  async function override() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/score`, {
        method: 'PATCH',
        body: JSON.stringify({ finalScore: Number(overrideValue), overrideReason }),
      })
      setOverrideValue('')
      setOverrideReason('')
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to override score')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">3. Lead Scoring</h2>
        {latestScore && <Badge tone={priorityTone(latestScore.priority)}>{latestScore.finalScore}/100</Badge>}
      </div>

      <Button className="mt-3" onClick={run} disabled={busy || latestAnalysis?.status !== 'COMPLETED'}>
        {busy ? 'Starting…' : 'Run Scoring'}
      </Button>
      {latestAnalysis?.status !== 'COMPLETED' && <p className="mt-1 text-xs text-amber-600">Complete AI analysis first.</p>}
      <ActionError error={error} />

      {latestScore && (
        <div className="mt-3 space-y-1 text-xs text-slate-600">
          <p>Website opportunity: {latestScore.websiteOpportunityScore}/20</p>
          <p>Missing features: {latestScore.missingFeaturesScore}/20</p>
          <p>Business opportunity: {latestScore.businessOpportunityScore}/20</p>
          <p>Modernization need: {latestScore.modernizationNeedScore}/20</p>
          <p>Contactability: {latestScore.contactabilityScore}/20</p>
          {latestScore.overrideReason && (
            <p className="mt-1 text-amber-700">Overridden: {latestScore.overrideReason}</p>
          )}
        </div>
      )}

      {latestScore && (
        <div className="mt-3 flex items-end gap-2">
          <div className="w-20">
            <Label>Override</Label>
            <input
              type="number"
              min={0}
              max={100}
              value={overrideValue}
              onChange={(e) => setOverrideValue(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <div className="flex-1">
            <Label>Reason</Label>
            <input
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            />
          </div>
          <Button variant="secondary" onClick={override} disabled={busy || !overrideValue || overrideReason.length < 5}>
            Save
          </Button>
        </div>
      )}
    </Card>
  )
}

function DemoSection({ prospect, latestDemo, onChanged }: { prospect: any; latestDemo: any; onChanged: () => void }) {
  const [templates, setTemplates] = useState<any[]>([])
  const [templateId, setTemplateId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<any[]>(`/api/demo-templates?industryType=${prospect.industryTypeId}`).then((t) => {
      setTemplates(t)
      if (t[0]) setTemplateId(t[0].id)
    })
  }, [prospect.industryTypeId])

  async function generate() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/demo`, { method: 'POST', body: JSON.stringify({ demoTemplateId: templateId }) })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate demo')
    } finally {
      setBusy(false)
    }
  }

  async function publish() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/demos/${latestDemo.id}/publish`, { method: 'POST' })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish demo')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">4. Demo</h2>
        {latestDemo && <Badge>{formatLabel(latestDemo.status)}</Badge>}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="max-w-xs">
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Button onClick={generate} disabled={busy || !templateId || IN_FLIGHT_JOB.includes(latestDemo?.status)}>
          {busy ? 'Generating…' : 'Generate Demo'}
        </Button>
      </div>
      <ActionError error={error} />

      {latestDemo?.status === 'GENERATED' && (
        <div className="mt-3 flex items-center gap-2">
          <a className="text-sm text-brand-700 underline" href={`/demo/${latestDemo.publicSlug}`} target="_blank" rel="noreferrer">
            Preview demo
          </a>
          <Button variant="secondary" onClick={publish} disabled={busy}>
            Publish
          </Button>
        </div>
      )}
      {latestDemo?.status === 'PUBLISHED' && (
        <a className="mt-3 inline-block text-sm text-brand-700 underline" href={`/demo/${latestDemo.publicSlug}`} target="_blank" rel="noreferrer">
          View published demo
        </a>
      )}
      {latestDemo?.status === 'FAILED' && <p className="mt-2 text-sm text-red-600">{latestDemo.failureReason}</p>}
    </Card>
  )
}

function ProposalSection({
  prospect,
  latestDemo,
  latestProposal,
  services,
  onChanged,
}: {
  prospect: any
  latestDemo: any
  latestProposal: any
  services: any[]
  onChanged: () => void
}) {
  const [serviceId, setServiceId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function create() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/proposal`, {
        method: 'POST',
        body: JSON.stringify({ recommendedServiceId: serviceId || undefined }),
      })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create proposal')
    } finally {
      setBusy(false)
    }
  }

  const demoReady = latestDemo && ['GENERATED', 'PUBLISHED'].includes(latestDemo.status)

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">5. Proposal</h2>
        {latestProposal && <Badge>{formatLabel(latestProposal.status)}</Badge>}
      </div>

      {!latestProposal ? (
        <>
          <div className="mt-3 flex items-center gap-2">
            <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="max-w-xs">
              <option value="">No recommended service</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {formatCurrency(s.price, s.currency)}
                </option>
              ))}
            </Select>
            <Button onClick={create} disabled={busy || !demoReady}>
              {busy ? 'Creating…' : 'Create Proposal'}
            </Button>
          </div>
          {!demoReady && <p className="mt-1 text-xs text-amber-600">Generate a demo first.</p>}
        </>
      ) : (
        <div className="mt-3 space-y-1 text-sm">
          <a className="text-brand-700 underline" href={`/proposal/${latestProposal.slug}`} target="_blank" rel="noreferrer">
            View proposal page
          </a>
          <p className="text-slate-500">Views: {latestProposal.viewCount} · CTA clicks: {latestProposal.ctaClicks}</p>
        </div>
      )}
      <ActionError error={error} />
    </Card>
  )
}

function EmailSection({ prospect, onChanged }: { prospect: any; onChanged: () => void }) {
  const latestEmail = prospect.emails[0]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [subject, setSubject] = useState(latestEmail?.subject ?? '')
  const [body, setBody] = useState(latestEmail?.bodyText ?? '')
  const dirty = useRef(false)

  useEffect(() => {
    if (!dirty.current && latestEmail) {
      setSubject(latestEmail.subject ?? '')
      setBody(latestEmail.bodyText ?? '')
    }
  }, [latestEmail?.id, latestEmail?.subject, latestEmail?.bodyText])

  async function generate() {
    setBusy(true)
    setError(null)
    try {
      const generated = await apiFetch<any>(`/api/prospects/${prospect.id}/email`, { method: 'POST' })
      if (generated?.subject) setSubject(generated.subject)
      if (generated?.bodyText) setBody(generated.bodyText)
      dirty.current = false
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate email')
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!latestEmail) return
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/emails/${latestEmail.id}`, { method: 'PATCH', body: JSON.stringify({ subject, bodyText: body, bodyHtml: `<p>${body.replace(/\n/g, '<br/>')}</p>` }) })
      dirty.current = false
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save email')
    } finally {
      setBusy(false)
    }
  }

  async function approve() {
    if (!latestEmail) return
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/emails/${latestEmail.id}/approve`, { method: 'POST' })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve email')
    } finally {
      setBusy(false)
    }
  }

  async function send() {
    if (!latestEmail) return
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/emails/${latestEmail.id}/send`, { method: 'POST' })
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to queue send')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">6. Outreach Email</h2>
        {latestEmail && <Badge>{formatLabel(latestEmail.status)}</Badge>}
      </div>

      <Button className="mt-3" onClick={generate} disabled={busy || IN_FLIGHT_JOB.includes(latestEmail?.status)}>
        {busy ? 'Generating…' : latestEmail ? 'Regenerate Email' : 'Generate Email'}
      </Button>
      {!prospect.contactEmail && <p className="mt-1 text-xs text-slate-500">No contact email? We will auto-detect a domain email address for you.</p>}
      <ActionError error={error} />

      {latestEmail && latestEmail.status !== 'QUEUED' && latestEmail.status !== 'GENERATING' && (
        <div className="mt-3 space-y-2">
          <input
            value={subject}
            onChange={(e) => { setSubject(e.target.value); dirty.current = true }}
            disabled={latestEmail.status !== 'DRAFT'}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-medium"
          />
          <Textarea
            rows={6}
            value={body}
            onChange={(e) => { setBody(e.target.value); dirty.current = true }}
            disabled={latestEmail.status !== 'DRAFT'}
          />
          <div className="flex gap-2">
            {latestEmail.status === 'DRAFT' && (
              <>
                <Button variant="secondary" onClick={save} disabled={busy}>Save edits</Button>
                <Button onClick={approve} disabled={busy}>Approve</Button>
              </>
            )}
            {latestEmail.status === 'APPROVED' && <Button onClick={send} disabled={busy}>Send</Button>}
            {latestEmail.status === 'SENT' && <Badge tone="green">Sent {formatDate(latestEmail.sentAt)}</Badge>}
            {latestEmail.status === 'FAILED' && <p className="text-sm text-red-600">{latestEmail.failureReason}</p>}
          </div>
        </div>
      )}
    </Card>
  )
}

function DealsSection({ prospect, services, onChanged }: { prospect: any; services: any[]; onChanged: () => void }) {
  const [title, setTitle] = useState('')
  const [value, setValue] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function create() {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(`/api/prospects/${prospect.id}/deals`, {
        method: 'POST',
        body: JSON.stringify({ title, value: Number(value), serviceId: serviceId || undefined }),
      })
      setTitle('')
      setValue('')
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create deal')
    } finally {
      setBusy(false)
    }
  }

  async function updateStatus(id: string, status: 'WON' | 'LOST') {
    setBusy(true)
    try {
      await apiFetch(`/api/deals/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  async function createInvoice(deal: any) {
    setBusy(true)
    try {
      await apiFetch('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({ dealId: deal.id, prospectId: prospect.id, amount: Number(deal.value), currency: deal.currency }),
      })
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <h2 className="font-semibold text-slate-900">Deals</h2>
      <div className="mt-3 space-y-2">
        {prospect.deals.map((d: any) => (
          <div key={d.id} className="flex items-center justify-between rounded-md border border-slate-200 p-2 text-sm">
            <div>
              <p className="font-medium">{d.title}</p>
              <p className="text-xs text-slate-500">{formatCurrency(d.value, d.currency)} · <Badge>{d.status}</Badge></p>
            </div>
            <div className="flex gap-1">
              {d.status === 'OPEN' && (
                <>
                  <Button variant="secondary" onClick={() => updateStatus(d.id, 'WON')} disabled={busy}>Won</Button>
                  <Button variant="danger" onClick={() => updateStatus(d.id, 'LOST')} disabled={busy}>Lost</Button>
                </>
              )}
              {d.status === 'WON' && (
                <Button variant="secondary" onClick={() => createInvoice(d)} disabled={busy}>Create Invoice</Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
        <Label>New deal</Label>
        <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        <div className="flex gap-2">
          <input placeholder="Value" type="number" value={value} onChange={(e) => setValue(e.target.value)} className="w-28 rounded-md border border-slate-300 px-3 py-2 text-sm" />
          <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            <option value="">No service</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Button onClick={create} disabled={busy || !title || !value}>Add</Button>
        </div>
      </div>
      <ActionError error={error} />
    </Card>
  )
}

function StageHistorySection({ prospect }: { prospect: any }) {
  return (
    <Card>
      <h2 className="font-semibold text-slate-900">Stage History</h2>
      <div className="mt-3 space-y-1 text-xs text-slate-600">
        {prospect.stageHistory.map((h: any) => (
          <p key={h.id}>
            {formatDate(h.changedAt)}: {h.fromStage ? formatLabel(h.fromStage) : 'start'} → {formatLabel(h.toStage)}
            {h.note ? ` — ${h.note}` : ''}
          </p>
        ))}
      </div>
    </Card>
  )
}
