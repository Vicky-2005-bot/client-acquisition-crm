'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface NavItem {
  href: string
  label: string
}

interface NavSection {
  title: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Acquisition',
    items: [
      { href: '/dashboard', label: 'Dashboard' },
      { href: '/prospects', label: 'Prospects' },
      { href: '/prospects/discover', label: 'Auto-Discover' },
      { href: '/shortlist', label: 'Shortlist' },
      { href: '/campaigns', label: 'Campaigns' },
      { href: '/crm', label: 'CRM Pipeline' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { href: '/appointments', label: 'Appointments' },
      { href: '/services', label: 'Services' },
      { href: '/invoices', label: 'Invoices' },
      { href: '/subscriptions', label: 'Subscriptions' },
    ],
  },
  {
    title: 'System',
    items: [
      { href: '/analytics', label: 'Analytics' },
      { href: '/activity-log', label: 'Activity Log' },
      { href: '/settings', label: 'Settings' },
    ],
  },
]

export function AdminNav() {
  const pathname = usePathname()

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin">
      {NAV_SECTIONS.map((section) => (
        <div key={section.title} className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400/90">
            {section.title}
          </p>
          <div className="space-y-0.5 pt-1">
            {section.items.map((item) => {
              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center justify-between rounded-md px-3 py-2 text-xs lg:text-[13px] transition-all duration-150 ${
                    isActive
                      ? 'bg-indigo-50/70 font-semibold text-indigo-700 border-l-2 border-indigo-600 shadow-2xs'
                      : 'font-medium text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 shrink-0" />
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}
