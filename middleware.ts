import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role
    if (role !== 'ADMIN') {
      if (req.nextUrl.pathname.startsWith('/api')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      return NextResponse.redirect(new URL('/login', req.url))
    }
    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: () => true, // we do the real check above so we can tailor the response
    },
    pages: { signIn: '/login' },
  }
)

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/prospects/:path*',
    '/shortlist/:path*',
    '/campaigns/:path*',
    '/crm/:path*',
    '/deals/:path*',
    '/appointments/:path*',
    '/services/:path*',
    '/invoices/:path*',
    '/subscriptions/:path*',
    '/analytics/:path*',
    '/settings/:path*',
    '/activity-log/:path*',
    '/api/prospects/:path*',
    '/api/research-observations/:path*',
    '/api/demo-templates/:path*',
    '/api/demos/:path*',
    '/api/proposals/:path*',
    '/api/emails/:path*',
    '/api/campaigns/:path*',
    '/api/suppression-list/:path*',
    '/api/appointments/:path*',
    '/api/deals/:path*',
    '/api/crm/:path*',
    '/api/services/:path*',
    '/api/invoices/:path*',
    '/api/subscriptions/:path*',
    '/api/analytics/:path*',
    '/api/settings/:path*',
    '/api/activity-logs/:path*',
  ],
}
