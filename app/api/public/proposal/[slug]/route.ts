import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export const GET = withApiHandler(async (req: NextRequest, { params }) => {
  const { allowed } = rateLimit(`public-proposal:${getClientIp(req)}`, 60, 60_000)
  if (!allowed) throw new ApiError('Too many requests', 429)

  const proposal = await prisma.proposal.findUnique({
    where: { slug: params.slug },
    include: {
      prospect: { select: { id: true, institutionName: true, industryType: true } },
      demo: true,
      recommendedService: true,
    },
  })
  if (!proposal || proposal.status === 'DRAFT') throw new ApiError('Proposal not found', 404)

  const now = new Date()
  await prisma.proposal.update({
    where: { id: proposal.id },
    data: {
      viewCount: { increment: 1 },
      firstViewedAt: proposal.firstViewedAt ?? now,
      lastViewedAt: now,
      status: proposal.status === 'PUBLISHED' ? 'VIEWED' : proposal.status,
    },
  })

  if (proposal.prospect) {
    await prisma.prospect.updateMany({
      where: { id: proposal.prospect.id, crmStage: { in: ['NEW', 'RESEARCHED', 'SHORTLISTED', 'CONTACTED'] } },
      data: { crmStage: 'DEMO_VIEWED' },
    })
  }

  return jsonOk(proposal)
})
