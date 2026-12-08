import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { updateProspectSchema } from '@/lib/validation/prospect'
import { extractDomain, buildDedupeKey } from '@/lib/dedupe/prospect-dedupe'
import { logActivity } from '@/lib/activity-log'

export const GET = withApiHandler(async (_req: NextRequest, { params }) => {
  await requireAdmin()
  const prospect = await prisma.prospect.findUnique({
    where: { id: params.id },
    include: {
      industryType: true,
      contacts: true,
      sources: true,
      researchRuns: { orderBy: { createdAt: 'desc' }, take: 5 },
      aiAnalyses: { orderBy: { createdAt: 'desc' }, take: 1, include: { claims: true } },
      leadScores: { orderBy: { createdAt: 'desc' }, take: 1 },
      demos: { orderBy: { createdAt: 'desc' }, take: 1 },
      proposals: { orderBy: { createdAt: 'desc' }, take: 1 },
      emails: { orderBy: { createdAt: 'desc' }, take: 10 },
      appointments: { orderBy: { scheduledStartAt: 'desc' } },
      stageHistory: { orderBy: { changedAt: 'desc' } },
      deals: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!prospect) throw new ApiError('Prospect not found', 404)
  return jsonOk(prospect)
})

export const PATCH = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = updateProspectSchema.parse(await req.json())

  const existing = await prisma.prospect.findUnique({ where: { id: params.id } })
  if (!existing) throw new ApiError('Prospect not found', 404)

  const data: Record<string, unknown> = { ...body }
  if (body.websiteUrl !== undefined) data.websiteDomain = extractDomain(body.websiteUrl || null)
  if (body.institutionName || body.city) {
    data.dedupeKey = buildDedupeKey(body.institutionName ?? existing.institutionName, body.city ?? existing.city)
  }

  const updated = await prisma.prospect.update({ where: { id: params.id }, data })

  await logActivity({
    userId: user.id,
    action: 'prospect.updated',
    entityType: 'Prospect',
    entityId: updated.id,
    previousValue: existing,
    newValue: updated,
  })

  return jsonOk(updated)
})

export const DELETE = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const existing = await prisma.prospect.findUnique({
    where: { id: params.id },
    include: { invoices: true },
  })
  if (!existing) throw new ApiError('Prospect not found', 404)

  if (existing.invoices.length === 0) {
    try {
      await prisma.$transaction([
        prisma.appointment.deleteMany({ where: { prospectId: params.id } }),
        prisma.prospect.delete({ where: { id: params.id } }),
      ])
      await logActivity({
        userId: user.id,
        action: 'prospect.deleted',
        entityType: 'Prospect',
        entityId: params.id,
      })
      return jsonOk({ deleted: true })
    } catch {
      // Fallback to archive if foreign constraints exist
    }
  }

  const archived = await prisma.prospect.update({
    where: { id: params.id },
    data: { isArchived: true },
  })

  await logActivity({
    userId: user.id,
    action: 'prospect.archived',
    entityType: 'Prospect',
    entityId: archived.id,
  })

  return jsonOk({ deleted: true, archived: true })
})
