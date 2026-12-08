import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { logActivity } from '@/lib/activity-log'

const manualObservationSchema = z.object({
  value: z.unknown(),
  note: z.string().trim().max(1000).optional(),
})

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = manualObservationSchema.parse(await req.json())

  const existing = await prisma.researchObservation.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Observation not found', 404)

  const updated = await prisma.researchObservation.update({
    where: { id: params.id },
    data: {
      value: body.value as any,
      source: 'VERIFIED',
      sourceReference: 'manual-admin-entry',
      reasonUnverified: null,
    },
  })

  await logActivity({
    userId: user.id,
    action: 'research_observation.manually_corrected',
    entityType: 'ResearchObservation',
    entityId: updated.id,
    previousValue: existing,
    newValue: updated,
  })

  return jsonOk(updated)
})
