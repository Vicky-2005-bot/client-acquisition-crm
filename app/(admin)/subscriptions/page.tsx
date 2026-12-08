import { prisma } from '@/lib/db'
import { Badge, Card, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'
import { CreateSubscriptionForm } from '@/components/commerce/create-subscription-form'

export const dynamic = 'force-dynamic'

export default async function SubscriptionsPage() {
  const [subscriptions, wonProspects] = await Promise.all([
    prisma.subscription.findMany({ orderBy: { renewalDate: 'asc' }, include: { prospect: { select: { institutionName: true } } } }),
    prisma.prospect.findMany({ where: { crmStage: 'WON' }, select: { id: true, institutionName: true } }),
  ])

  const mrr = subscriptions
    .filter((s) => s.status === 'ACTIVE')
    .reduce((sum, s) => sum + Number(s.amount) / (s.billingCycle === 'YEARLY' ? 12 : s.billingCycle === 'QUARTERLY' ? 3 : 1), 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Recurring Revenue</h1>
          <p className="text-sm text-slate-500">Maintenance, hosting, SEO, and support subscriptions.</p>
        </div>
        <Card className="!p-4 text-right">
          <p className="text-xs text-slate-500">Monthly recurring revenue</p>
          <p className="text-xl font-semibold text-brand-700">{formatCurrency(mrr)}</p>
        </Card>
      </div>

      <CreateSubscriptionForm prospects={JSON.parse(JSON.stringify(wonProspects))} />

      {subscriptions.length === 0 ? (
        <EmptyState title="No subscriptions yet" />
      ) : (
        <Card className="!p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Cycle</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Renewal</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">{s.prospect.institutionName}</td>
                  <td className="px-4 py-3">{s.serviceName}</td>
                  <td className="px-4 py-3">{formatCurrency(Number(s.amount), s.currency)}</td>
                  <td className="px-4 py-3">{s.billingCycle}</td>
                  <td className="px-4 py-3"><Badge tone={s.status === 'ACTIVE' ? 'green' : 'slate'}>{s.status}</Badge></td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(s.renewalDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
