import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

export const GET = withApiHandler(async (req: NextRequest) => {
  await requireAdmin()
  const industryType = req.nextUrl.searchParams.get('industryType')
  const templates = await prisma.demoTemplate.findMany({
    where: { isActive: true, ...(industryType ? { OR: [{ industryTypeId: industryType }, { industryTypeId: null }] } : {}) },
    orderBy: { createdAt: 'asc' },
  })
  return jsonOk(templates)
})
