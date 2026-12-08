import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateStageSchema } from '@/lib/validation/prospect'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = updateStageSchema.parse(await req.json())

  const prospect = await prisma.prospect.findUnique({ where: { id: params.id } })
  if (!prospect) throw new ApiError('Prospect not found', 404)

  const [, updated] = await prisma.$transaction([
    prisma.crmStageHistory.create({
      data: {
        prospectId: prospect.id,
        fromStage: prospect.crmStage,
        toStage: body.toStage,
        changedById: user.id,
        note: body.note,
      },
    }),
    prisma.prospect.update({ where: { id: prospect.id }, data: { crmStage: body.toStage } }),
  ])

  await logActivity({
    userId: user.id,
    action: 'crm.stage_changed',
    entityType: 'Prospect',
    entityId: prospect.id,
    previousValue: { stage: prospect.crmStage },
    newValue: { stage: body.toStage },
  })

  return jsonOk(updated)
})
