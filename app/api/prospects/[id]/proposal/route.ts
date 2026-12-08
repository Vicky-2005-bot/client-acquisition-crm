import { NextRequest } from 'next/server'
import { z } from 'zod'
import { randomBytes } from 'crypto'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { logActivity } from '@/lib/activity-log'

const bodySchema = z.object({ recommendedServiceId: z.string().uuid().optional() })

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = bodySchema.parse(await req.json().catch(() => ({})))

  const [prospect, demo, analysis] = await Promise.all([
    prisma.prospect.findUnique({ where: { id: params.id } }),
    prisma.demo.findFirst({ where: { prospectId: params.id, status: { in: ['GENERATED', 'PUBLISHED'] } }, orderBy: { createdAt: 'desc' } }),
    prisma.aiAnalysis.findFirst({ where: { prospectId: params.id, status: 'COMPLETED' }, orderBy: { createdAt: 'desc' }, include: { claims: true } }),
  ])
  if (!prospect) throw new ApiError('Prospect not found', 404)
  if (!demo) throw new ApiError('Generate a demo before creating a proposal', 409)

  const observations = await prisma.researchObservation.findMany({ where: { prospectId: params.id } })

  const proposal = await prisma.proposal.create({
    data: {
      prospectId: prospect.id,
      demoId: demo.id,
      slug: randomBytes(12).toString('base64url'),
      observationsSnapshot: observations as any,
      analysisSnapshot: (analysis?.claims ?? []) as any,
      recommendedServiceId: body.recommendedServiceId,
      status: 'PUBLISHED',
    },
  })

  await logActivity({ userId: user.id, action: 'proposal.created', entityType: 'Proposal', entityId: proposal.id })
  return jsonOk(proposal, { status: 201 })
})
