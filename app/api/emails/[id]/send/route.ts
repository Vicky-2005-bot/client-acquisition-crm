import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { enqueueJob } from '@/lib/jobs/queue'
import { JOB_TYPES } from '@/lib/jobs/types'
import { logActivity } from '@/lib/activity-log'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const email = await prisma.email.findUnique({ where: { id: params.id }, include: { campaign: true } })
  if (!email) throw new ApiError('Email not found', 404)
  if (email.status !== 'APPROVED') throw new ApiError('Email must be APPROVED before sending', 409)
  if (email.campaign && email.campaign.status === 'PAUSED') throw new ApiError('Campaign is paused', 409)

  await enqueueJob(JOB_TYPES.EMAIL_SEND, { emailId: email.id })
  await logActivity({ userId: user.id, action: 'email.send_queued', entityType: 'Email', entityId: email.id })

  return jsonOk({ queued: true }, { status: 202 })
})
