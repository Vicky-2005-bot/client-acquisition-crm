'use client'

import React, { useState, useEffect } from 'react'
import { Card, Button, Input, Label, Badge } from '@/components/ui'
import { apiFetch } from '@/lib/api-client'

interface IndustryType {
  id: string
  code: string
  label: string
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // System form state
  const [form, setForm] = useState({
    manager_name: 'Vijay',
    manager_phone: '+91 7339195895',
    manager_email: 'vijayk68746@gmail.com',
    reminder_advance_minutes: 60,
    daily_ai_call_limit: 200,
    daily_email_limit: 50,
    email_signature: 'Best regards,\nVijay\nClient Acquisitions & Digital Transformation\n+91 7339195895 | vijayk68746@gmail.com',
    gemini_api_key: '',
    anthropic_api_key: '',
    active_ai_provider: 'heuristic',
  })

  // Industries list state
  const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
  const [newIndustryLabel, setNewIndustryLabel] = useState('')
  const [newIndustryCode, setNewIndustryCode] = useState('')
  const [addingIndustry, setAddingIndustry] = useState(false)

  async function loadSettings() {
    try {
      setLoading(true)
      const data = await apiFetch<{ settings: Record<string, any>; industryTypes: IndustryType[] }>('/api/settings')
      if (data.settings) {
        setForm((prev) => ({ ...prev, ...data.settings }))
      }
      if (data.industryTypes) {
        setIndustryTypes(data.industryTypes)
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Failed to load settings' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  async function handleSaveSettings(e?: React.FormEvent) {
    if (e) e.preventDefault()
    setSaving(true)
    setNotification(null)
    try {
      await apiFetch('/api/settings', {
        method: 'POST',
        body: JSON.stringify({
          action: 'save_batch',
          settings: form,
        }),
      })
      setNotification({ type: 'success', message: 'Settings saved successfully! All parameters updated.' })
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Failed to save settings' })
    } finally {
      setSaving(false)
    }
  }

  async function handleAddIndustry(e: React.FormEvent) {
    e.preventDefault()
    if (!newIndustryLabel.trim() || !newIndustryCode.trim()) return

    setAddingIndustry(true)
    setNotification(null)
    try {
      const created = await apiFetch<IndustryType>('/api/settings', {
        method: 'POST',
        body: JSON.stringify({
          action: 'create_industry',
          code: newIndustryCode.trim(),
          label: newIndustryLabel.trim(),
        }),
      })
      setIndustryTypes((prev) => [...prev, created].sort((a, b) => a.label.localeCompare(b.label)))
      setNewIndustryLabel('')
      setNewIndustryCode('')
      setNotification({ type: 'success', message: `Industry sector "${created.label}" added successfully!` })
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Failed to add industry sector' })
    } finally {
      setAddingIndustry(false)
    }
  }

  async function handleDeleteIndustry(id: string, label: string) {
    if (!confirm(`Are you sure you want to remove the industry sector "${label}"?`)) return

    try {
      await apiFetch('/api/settings', {
        method: 'POST',
        body: JSON.stringify({ action: 'delete_industry', id }),
      })
      setIndustryTypes((prev) => prev.filter((i) => i.id !== id))
      setNotification({ type: 'success', message: `Industry sector "${label}" removed.` })
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Cannot remove industry sector in use.' })
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm text-slate-500 animate-pulse">Loading system settings…</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Control Center & System Settings</h1>
          <p className="text-sm text-slate-500">Configure management contact routing, advance meeting reminders, AI engines, and industry sectors.</p>
        </div>
        <Button onClick={handleSaveSettings} disabled={saving} className="shadow-md">
          {saving ? 'Saving Changes…' : 'Save All Settings ✓'}
        </Button>
      </div>

      {notification && (
        <div
          className={`rounded-xl p-4 text-sm font-medium transition-all ${
            notification.type === 'success'
              ? 'border border-green-200 bg-green-50 text-green-800'
              : 'border border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* 1. Management Contact & Booking Dispatch */}
      <Card className="space-y-4 border-slate-200 shadow-sm">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">1. Direct Contact & Booking Notifications</h2>
          <p className="text-xs text-slate-500">Where appointment notifications, client WhatsApp inquiries, and direct emails are routed.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Management Name</Label>
            <Input
              value={form.manager_name}
              onChange={(e) => setForm({ ...form, manager_name: e.target.value })}
              placeholder="e.g. Vijay"
              className="mt-1"
            />
          </div>
          <div>
            <Label>WhatsApp / Contact Phone</Label>
            <Input
              value={form.manager_phone}
              onChange={(e) => setForm({ ...form, manager_phone: e.target.value })}
              placeholder="e.g. +91 7339195895"
              className="mt-1"
            />
            <p className="mt-1 text-[11px] text-slate-400">Used for direct WhatsApp chat links and customer call buttons.</p>
          </div>
          <div>
            <Label>Notification Email Address</Label>
            <Input
              type="email"
              value={form.manager_email}
              onChange={(e) => setForm({ ...form, manager_email: e.target.value })}
              placeholder="e.g. vijayk68746@gmail.com"
              className="mt-1"
            />
            <p className="mt-1 text-[11px] text-slate-400">Receives instant booking alerts when clients schedule a consultation.</p>
          </div>
          <div>
            <Label>Advance Meeting Reminder Window (Minutes)</Label>
            <Input
              type="number"
              min={15}
              max={180}
              value={form.reminder_advance_minutes}
              onChange={(e) => setForm({ ...form, reminder_advance_minutes: Number(e.target.value) })}
              placeholder="60"
              className="mt-1"
            />
            <p className="mt-1 text-[11px] text-slate-400">Default: 60 minutes (notifies client & management 1 hour before meeting).</p>
          </div>
        </div>
      </Card>

      {/* 2. AI Intelligence Engine & Providers */}
      <Card className="space-y-4 border-slate-200 shadow-sm">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">2. AI Engine & API Keys</h2>
          <p className="text-xs text-slate-500">Choose your active intelligence model for gap analysis, scoring, and cold emails.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>Active AI Intelligence Engine</Label>
            <select
              value={form.active_ai_provider}
              onChange={(e) => setForm({ ...form, active_ai_provider: e.target.value })}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none"
            >
              <option value="heuristic">Smart Dynamic Sector Engine (Zero-Cost Local Heuristic)</option>
              <option value="gemini">Google Gemini 1.5 Flash (via Gemini API Key)</option>
              <option value="claude">Anthropic Claude Sonnet 3.5 (via Anthropic API Key)</option>
            </select>
          </div>

          <div>
            <Label>Google Gemini API Key</Label>
            <Input
              type="password"
              value={form.gemini_api_key}
              onChange={(e) => setForm({ ...form, gemini_api_key: e.target.value })}
              placeholder="AIzaSy..."
              className="mt-1"
            />
          </div>

          <div>
            <Label>Daily AI Call Limit</Label>
            <Input
              type="number"
              value={form.daily_ai_call_limit}
              onChange={(e) => setForm({ ...form, daily_ai_call_limit: Number(e.target.value) })}
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      {/* 3. Industry Sectors & Custom Verticals */}
      <Card className="space-y-4 border-slate-200 shadow-sm">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">3. Target Industry Sectors</h2>
          <p className="text-xs text-slate-500">Active industry categories for prospect discovery, research, and interactive demos.</p>
        </div>

        {/* List of active sectors */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {industryTypes.map((ind) => (
            <div key={ind.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 text-xs">
              <div>
                <p className="font-semibold text-slate-800">{ind.label}</p>
                <code className="text-[10px] text-slate-400">{ind.code}</code>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteIndustry(ind.id, ind.label)}
                className="text-slate-400 hover:text-red-600 transition-colors"
                title="Delete sector"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {/* Add new sector form */}
        <form onSubmit={handleAddIndustry} className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-4">
          <p className="text-xs font-semibold text-slate-700">Add New Industry Sector</p>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <Input
                placeholder="Sector Name (e.g. Boutique Resort)"
                value={newIndustryLabel}
                onChange={(e) => setNewIndustryLabel(e.target.value)}
                className="text-xs"
              />
            </div>
            <div>
              <Input
                placeholder="Code (e.g. BOUTIQUE_RESORT)"
                value={newIndustryCode}
                onChange={(e) => setNewIndustryCode(e.target.value.toUpperCase())}
                className="text-xs uppercase"
              />
            </div>
            <div>
              <Button type="submit" disabled={addingIndustry || !newIndustryLabel.trim() || !newIndustryCode.trim()} className="w-full text-xs">
                {addingIndustry ? 'Adding…' : '+ Add Industry'}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* 4. Outreach Email Signature & Sending */}
      <Card className="space-y-4 border-slate-200 shadow-sm">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900">4. Outreach Email Defaults</h2>
          <p className="text-xs text-slate-500">Default signature and sending quotas for generated cold outreach campaigns.</p>
        </div>

        <div className="space-y-3">
          <div>
            <Label>Daily Email Sending Limit</Label>
            <Input
              type="number"
              value={form.daily_email_limit}
              onChange={(e) => setForm({ ...form, daily_email_limit: Number(e.target.value) })}
              className="mt-1 max-w-xs"
            />
          </div>

          <div>
            <Label>Default Outreach Email Signature</Label>
            <textarea
              rows={4}
              value={form.email_signature}
              onChange={(e) => setForm({ ...form, email_signature: e.target.value })}
              className="mt-1 w-full rounded-md border border-slate-300 p-3 text-xs font-mono focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {/* Bottom Save Bar */}
      <div className="flex justify-end pt-2">
        <Button onClick={handleSaveSettings} disabled={saving} className="px-6 py-2.5 shadow-lg">
          {saving ? 'Saving Changes…' : 'Save All Settings ✓'}
        </Button>
      </div>
    </div>
  )
}
