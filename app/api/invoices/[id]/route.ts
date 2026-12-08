import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateInvoiceSchema } from '@/lib/validation/commerce'
import { logActivity } from '@/lib/activity-log'

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = updateInvoiceSchema.parse(await req.json())
  const existing = await prisma.invoice.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Invoice not found', 404)

  const updated = await prisma.invoice.update({
    where: { id: params.id },
    data: { ...body, dueAt: body.dueAt ? new Date(body.dueAt) : undefined },
  })

  await logActivity({ userId: user.id, action: 'invoice.updated', entityType: 'Invoice', entityId: updated.id, newValue: body })
  return jsonOk(updated)
})
