import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateAppointmentSchema } from '@/lib/validation/appointment'
import { getEmailProvider } from '@/lib/email/provider'
import { logActivity } from '@/lib/activity-log'

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = updateAppointmentSchema.parse(await req.json())

  const existing = await prisma.appointment.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Appointment not found', 404)

  const data: Record<string, unknown> = {}
  if (body.status) data.status = body.status
  if (body.scheduledStartAt) {
    data.scheduledStartAt = new Date(body.scheduledStartAt)
    data.scheduledEndAt = new Date(new Date(body.scheduledStartAt).getTime() + 30 * 60_000)
    data.status = 'RESCHEDULED'
  }

  const updated = await prisma.appointment.update({ where: { id: params.id }, data })

  const provider = await getEmailProvider()
  const statusLabel = (data.status as string) ?? existing.status
  await provider.send({
    to: existing.email,
    subject: `Your consultation has been ${statusLabel.toLowerCase()}`,
    html: `<p>Your consultation scheduled for ${updated.scheduledStartAt.toISOString()} is now ${statusLabel}.</p>`,
    text: `Your consultation scheduled for ${updated.scheduledStartAt.toISOString()} is now ${statusLabel}.`,
  })

  await logActivity({ userId: user.id, action: 'appointment.updated', entityType: 'Appointment', entityId: updated.id, newValue: body })
  return jsonOk(updated)
})
