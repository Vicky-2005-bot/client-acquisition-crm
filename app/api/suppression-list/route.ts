import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { suppressionEntrySchema } from '@/lib/validation/email'
import { logActivity } from '@/lib/activity-log'

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const entries = await prisma.suppressionListEntry.findMany({ orderBy: { createdAt: 'desc' } })
  return jsonOk(entries)
})

export const POST = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const body = suppressionEntrySchema.parse(await req.json())
  const entry = await prisma.suppressionListEntry.upsert({
    where: { email: body.email.toLowerCase() },
    update: { reason: body.reason },
    create: { email: body.email.toLowerCase(), reason: body.reason },
  })
  await logActivity({ userId: user.id, action: 'suppression.added', entityType: 'SuppressionListEntry', entityId: entry.id })
  return jsonOk(entry, { status: 201 })
})
