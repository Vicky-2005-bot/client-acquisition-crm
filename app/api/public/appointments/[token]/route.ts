import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { getAvailableSlots, isSlotAvailable } from '@/lib/appointments/availability'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  const appointment = await prisma.appointment.findUnique({ where: { bookingToken: params.token } })
  if (!appointment) throw new ApiError('Appointment not found', 404)
  return jsonOk(appointment)
})

const actionSchema = z.object({
  action: z.enum(['reschedule', 'cancel']),
  scheduledStartAt: z.string().datetime().optional(),
})

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const body = actionSchema.parse(await req.json())
  const appointment = await prisma.appointment.findUnique({ where: { bookingToken: params.token } })
  if (!appointment) throw new ApiError('Appointment not found', 404)

  if (body.action === 'cancel') {
    const updated = await prisma.appointment.update({ where: { id: appointment.id }, data: { status: 'CANCELLED' } })
    return jsonOk(updated)
  }

  if (!body.scheduledStartAt) throw new ApiError('scheduledStartAt is required to reschedule', 400)
  const newStart = new Date(body.scheduledStartAt)
  const slots = await getAvailableSlots(21)
  if (!isSlotAvailable(newStart, slots)) throw new ApiError('That slot is no longer available', 409)

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: { scheduledStartAt: newStart, scheduledEndAt: new Date(newStart.getTime() + 30 * 60_000), status: 'RESCHEDULED' },
  })
  return jsonOk(updated)
})
