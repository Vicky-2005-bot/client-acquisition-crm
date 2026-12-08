import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export const GET = withApiHandler(async (req: NextRequest, { params }) => {
  const { allowed } = rateLimit(`public-demo:${getClientIp(req)}`, 60, 60_000)
  if (!allowed) throw new ApiError('Too many requests', 429)

  const demo = await prisma.demo.findUnique({
    where: { publicSlug: params.slug },
    include: { prospect: { select: { institutionName: true, industryType: true } }, demoTemplate: true },
  })
  if (!demo || demo.status !== 'PUBLISHED') throw new ApiError('Demo not found', 404)

  return jsonOk(demo)
})
