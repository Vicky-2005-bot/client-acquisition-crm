import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

const bodySchema = z.object({ cta: z.enum(['request-consultation', 'request-proposal']) })

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  const { allowed } = rateLimit(`public-cta:${getClientIp(req)}`, 30, 60_000)
  if (!allowed) throw new ApiError('Too many requests', 429)

  const body = bodySchema.parse(await req.json())
  const proposal = await prisma.proposal.findUnique({ where: { slug: params.slug } })
  if (!proposal) throw new ApiError('Proposal not found', 404)

  const newStatus = body.cta === 'request-consultation' ? 'REQUESTED_CONSULTATION' : 'REQUESTED_PROPOSAL'

  await prisma.$transaction([
    prisma.proposal.update({ where: { id: proposal.id }, data: { ctaClicks: { increment: 1 }, status: newStatus } }),
    prisma.prospect.update({ where: { id: proposal.prospectId }, data: { crmStage: 'REPLIED' } }),
  ])

  return jsonOk({ ok: true })
})
