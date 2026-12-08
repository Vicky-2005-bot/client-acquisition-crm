import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth'
import { SignOutButton } from '@/components/sign-out-button'
import { AdminNav } from '@/components/admin-nav'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser()
  if (!user || user.role !== 'ADMIN') redirect('/login')

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-[#f8fafc]">
      <aside className="sticky top-0 h-screen w-56 lg:w-60 shrink-0 flex flex-col justify-between border-r border-slate-200/70 bg-white z-30 shadow-[1px_0_3px_rgba(0,0,0,0.02)]">
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand header */}
          <div className="flex h-16 shrink-0 items-center border-b border-slate-100 px-4 lg:px-5">
            <Link href="/dashboard" className="flex items-center gap-2.5 group">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white shadow-xs group-hover:bg-indigo-700 transition-colors">
                CA
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
                  Client Acquisition
                </span>
                <span className="text-[10px] font-medium text-slate-400">
                  Growth Workspace
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation - Clean, Symbol-Free */}
          <AdminNav />
        </div>

        {/* User Footer */}
        <div className="shrink-0 border-t border-slate-100 p-3 bg-slate-50/40">
          <div className="mb-2 px-2 flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[11px] font-semibold text-indigo-700 shrink-0">
              {(user.email || 'A').charAt(0).toUpperCase()}
            </div>
            <p className="truncate text-xs font-medium text-slate-600" title={user.email || undefined}>
              {user.email || 'Admin User'}
            </p>
          </div>
          <SignOutButton />
        </div>
      </aside>

      <main className="flex-1 min-w-0 max-w-full p-4 sm:p-6 lg:p-8 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto max-w-7xl w-full min-w-0">
          {children}
        </div>
      </main>
    </div>
  )
}
