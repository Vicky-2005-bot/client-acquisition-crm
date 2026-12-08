import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

export const GET = withApiHandler(async (req: NextRequest) => {
  await requireAdmin()
  const status = req.nextUrl.searchParams.get('status')
  const campaignId = req.nextUrl.searchParams.get('campaignId')
  const prospectId = req.nextUrl.searchParams.get('prospectId')

  const emails = await prisma.email.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...(campaignId ? { campaignId } : {}),
      ...(prospectId ? { prospectId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { prospect: { select: { institutionName: true } } },
  })
  return jsonOk(emails)
})
