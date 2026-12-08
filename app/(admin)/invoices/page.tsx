import { prisma } from '@/lib/db'
import { Badge, Card, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'
import { RecordPaymentButton } from '@/components/commerce/record-payment-button'

export const dynamic = 'force-dynamic'

const toneFor: Record<string, 'slate' | 'green' | 'amber' | 'red' | 'blue'> = {
  DRAFT: 'slate',
  SENT: 'blue',
  PARTIALLY_PAID: 'amber',
  PAID: 'green',
  OVERDUE: 'red',
  CANCELLED: 'slate',
}

export default async function InvoicesPage() {
  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: 'desc' },
    include: { prospect: { select: { institutionName: true } }, payments: true },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Invoices</h1>
        <p className="text-sm text-slate-500">Create invoices from a prospect&apos;s Deals section; record payments here.</p>
      </div>

      {invoices.length === 0 ? (
        <EmptyState title="No invoices yet" />
      ) : (
        <Card className="!p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Prospect</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const paid = inv.payments.reduce((sum, p) => sum + Number(p.amount), 0)
                return (
                  <tr key={inv.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 font-mono text-xs">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3">{inv.prospect.institutionName}</td>
                    <td className="px-4 py-3">{formatCurrency(Number(inv.amount), inv.currency)}</td>
                    <td className="px-4 py-3">{formatCurrency(paid, inv.currency)}</td>
                    <td className="px-4 py-3"><Badge tone={toneFor[inv.status]}>{inv.status.replace(/_/g, ' ')}</Badge></td>
                    <td className="px-4 py-3 text-slate-500">{inv.dueAt ? formatDate(inv.dueAt) : '—'}</td>
                    <td className="px-4 py-3">
                      {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
                        <RecordPaymentButton invoiceId={inv.id} currency={inv.currency} remaining={Number(inv.amount) - paid} />
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
