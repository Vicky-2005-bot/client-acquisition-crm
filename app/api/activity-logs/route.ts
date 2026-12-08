import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

export const GET = withApiHandler(async (req: NextRequest) => {
  await requireAdmin()
  const page = Number(req.nextUrl.searchParams.get('page') || 1)
  const pageSize = 50
  const entityType = req.nextUrl.searchParams.get('entityType')

  const where = entityType ? { entityType } : {}
  const [total, logs] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { name: true, email: true } } },
    }),
  ])

  return NextResponse.json({ data: logs, pagination: { page, pageSize, total } })
})
