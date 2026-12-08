import { prisma } from '@/lib/db'

export async function logActivity(params: {
  userId?: string | null
  action: string
  entityType: string
  entityId: string
  previousValue?: unknown
  newValue?: unknown
  ipAddress?: string | null
}) {
  await prisma.activityLog.create({
    data: {
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      previousValue: params.previousValue as any,
      newValue: params.newValue as any,
      ipAddress: params.ipAddress ?? null,
    },
  })
}
