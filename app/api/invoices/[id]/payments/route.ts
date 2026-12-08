import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { recordPaymentSchema } from '@/lib/validation/commerce'
import { logActivity } from '@/lib/activity-log'
import { Decimal } from '@prisma/client/runtime/library'

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = recordPaymentSchema.parse(await req.json())

  const invoice = await prisma.invoice.findUnique({ where: { id: params.id }, include: { payments: true } })
  if (!invoice) throw new ApiError('Invoice not found', 404)

  const payment = await prisma.payment.create({
    data: {
      invoiceId: invoice.id,
      amount: body.amount,
      currency: body.currency,
      method: body.method,
      reference: body.reference,
      paidAt: new Date(body.paidAt),
      recordedById: user.id,
    },
  })

  const totalPaid = [...invoice.payments, payment].reduce((sum, p) => sum.plus(p.amount as unknown as Decimal), new Decimal(0))
  const newStatus = totalPaid.greaterThanOrEqualTo(invoice.amount as unknown as Decimal) ? 'PAID' : 'PARTIALLY_PAID'
  await prisma.invoice.update({ where: { id: invoice.id }, data: { status: newStatus } })

  await logActivity({ userId: user.id, action: 'payment.recorded', entityType: 'Payment', entityId: payment.id })
  return jsonOk(payment, { status: 201 })
})
