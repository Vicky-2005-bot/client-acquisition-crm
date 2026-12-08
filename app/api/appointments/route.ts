import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk } from '@/lib/api-handler'

export const GET = withApiHandler(async (req: NextRequest) => {
  await requireAdmin()
  const status = req.nextUrl.searchParams.get('status')
  const appointments = await prisma.appointment.findMany({
    where: status ? { status: status as any } : {},
    orderBy: { scheduledStartAt: 'asc' },
    include: { prospect: { select: { institutionName: true } } },
  })
  return jsonOk(appointments)
})
