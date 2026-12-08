import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { createInvoiceSchema } from '@/lib/validation/commerce'
import { logActivity } from '@/lib/activity-log'

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: 'desc' },
    include: { prospect: { select: { institutionName: true } }, payments: true },
  })
  return jsonOk(invoices)
})

export const POST = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const body = createInvoiceSchema.parse(await req.json())

  const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`
  const invoice = await prisma.invoice.create({
    data: {
      dealId: body.dealId,
      prospectId: body.prospectId,
      invoiceNumber,
      amount: body.amount,
      currency: body.currency,
      status: 'DRAFT',
      dueAt: body.dueAt ? new Date(body.dueAt) : undefined,
      notes: body.notes,
    },
  })

  await logActivity({ userId: user.id, action: 'invoice.created', entityType: 'Invoice', entityId: invoice.id })
  return jsonOk(invoice, { status: 201 })
})
