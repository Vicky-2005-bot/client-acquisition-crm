import { NextRequest } from 'next/server'
import { z } from 'zod'
import { randomBytes } from 'crypto'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { enqueueJob } from '@/lib/jobs/queue'
import { JOB_TYPES } from '@/lib/jobs/types'
import { logActivity } from '@/lib/activity-log'

const bodySchema = z.object({ demoTemplateId: z.string().uuid() })

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = bodySchema.parse(await req.json())

  const [prospect, template] = await Promise.all([
    prisma.prospect.findUnique({ where: { id: params.id } }),
    prisma.demoTemplate.findUnique({ where: { id: body.demoTemplateId } }),
  ])
  if (!prospect) throw new ApiError('Prospect not found', 404)
  if (!template) throw new ApiError('Demo template not found', 404)

  const demo = await prisma.demo.create({
    data: {
      prospectId: prospect.id,
      demoTemplateId: template.id,
      content: {},
      status: 'GENERATING',
      publicSlug: randomBytes(12).toString('base64url'),
      generatedBy: 'AI',
    },
  })
  await prisma.prospect.update({ where: { id: prospect.id }, data: { demoStatus: 'GENERATING' } })
  await enqueueJob(JOB_TYPES.DEMO_GENERATION, { demoId: demo.id, prospectId: prospect.id })

  await logActivity({ userId: user.id, action: 'demo.generation_started', entityType: 'Demo', entityId: demo.id })

  return jsonOk(demo, { status: 202 })
})
