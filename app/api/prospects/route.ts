import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { createProspectSchema, listProspectsQuerySchema } from '@/lib/validation/prospect'
import { buildDedupeKey, extractDomain, findDuplicateCandidates } from '@/lib/dedupe/prospect-dedupe'
import { logActivity } from '@/lib/activity-log'
import type { Prisma } from '@prisma/client'

export const GET = withApiHandler(async (req: NextRequest) => {
  await requireAdmin()
  const query = listProspectsQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams))

  const where: Prisma.ProspectWhereInput = { isArchived: false }
  if (query.q) {
    where.OR = [
      { institutionName: { contains: query.q, mode: 'insensitive' } },
      { city: { contains: query.q, mode: 'insensitive' } },
      { contactEmail: { contains: query.q, mode: 'insensitive' } },
    ]
  }
  if (query.industryType) where.industryTypeId = query.industryType
  if (query.city) where.city = { equals: query.city, mode: 'insensitive' }
  if (query.researchStatus) where.researchStatus = query.researchStatus
  if (query.outreachStatus) where.outreachStatus = query.outreachStatus
  if (query.demoStatus) where.demoStatus = query.demoStatus
  if (query.crmStage) where.crmStage = query.crmStage
  if (query.priority) {
    where.leadScores = { some: { priority: query.priority } }
  }

  const orderBy: Prisma.ProspectOrderByWithRelationInput =
    query.sort === 'oldest'
      ? { createdAt: 'asc' }
      : query.sort === 'name_asc'
        ? { institutionName: 'asc' }
        : { createdAt: 'desc' }

  const [total, prospects] = await Promise.all([
    prisma.prospect.count({ where }),
    prisma.prospect.findMany({
      where,
      orderBy,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: {
        industryType: true,
        leadScores: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }),
  ])

  return NextResponse.json({
    data: prospects.map((p) => ({ ...p, latestScore: p.leadScores[0] ?? null, leadScores: undefined })),
    pagination: { page: query.page, pageSize: query.pageSize, total },
  })
})

export const POST = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const body = createProspectSchema.parse(await req.json())

  const domain = extractDomain(body.websiteUrl || null)
  const dedupeKey = buildDedupeKey(body.institutionName, body.city)

  if (!body.forceCreate) {
    const candidates = await findDuplicateCandidates({
      institutionName: body.institutionName,
      city: body.city,
      websiteUrl: body.websiteUrl,
    })
    if (candidates.length > 0) {
      throw new ApiError('Possible duplicate prospect(s) found', 409, { candidates })
    }
  }

  const defaultIndustry = await prisma.industryType.findFirst({ where: { id: body.industryTypeId } })
  if (!defaultIndustry) throw new ApiError('Unknown industry type', 400)

  const prospect = await prisma.prospect.create({
    data: {
      institutionName: body.institutionName,
      industryTypeId: body.industryTypeId,
      addressLine: body.addressLine || null,
      city: body.city || null,
      state: body.state || null,
      country: body.country || null,
      postalCode: body.postalCode || null,
      websiteUrl: body.websiteUrl || null,
      websiteDomain: domain,
      dedupeKey,
      contactEmail: body.contactEmail || null,
      contactPhone: body.contactPhone || null,
      notes: body.notes || null,
      createdById: user.id,
      sources: {
        create: {
          sourceType: 'MANUAL',
          sourceName: 'Manual Entry',
        },
      },
      stageHistory: {
        create: { toStage: 'NEW', changedById: user.id, note: 'Prospect created' },
      },
    },
  })

  await logActivity({
    userId: user.id,
    action: 'prospect.created',
    entityType: 'Prospect',
    entityId: prospect.id,
    newValue: prospect,
  })

  return jsonOk(prospect, { status: 201 })
})
