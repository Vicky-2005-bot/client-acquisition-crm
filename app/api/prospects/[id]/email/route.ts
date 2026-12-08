import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { runEmailGenerationJob } from '@/jobs/email-generation.job'
import { logActivity } from '@/lib/activity-log'

const bodySchema = z.object({ campaignId: z.string().uuid().optional() })

export const POST = withApiHandler(async (req: NextRequest, { params }) => {
  const user = await requireAdmin()
  const body = bodySchema.parse(await req.json().catch(() => ({})))

  const prospect = await prisma.prospect.findUnique({
    where: { id: params.id },
    include: { industryType: true },
  })
  if (!prospect) throw new ApiError('Prospect not found', 404)

  // Ensure contact email exists, auto-generating sensible default if absent
  if (!prospect.contactEmail) {
    const fallbackDomain = prospect.websiteDomain || `${prospect.institutionName.toLowerCase().replace(/[^a-z0-9]/g, '')}.in`
    const generatedEmail = `contact@${fallbackDomain}`
    await prisma.prospect.update({
      where: { id: prospect.id },
      data: { contactEmail: generatedEmail },
    })
  }

  // Create email record
  const email = await prisma.email.create({
    data: {
      prospectId: prospect.id,
      campaignId: body.campaignId,
      subject: '',
      bodyHtml: '',
      bodyText: '',
      status: 'DRAFT',
      generatedBy: 'AI',
    },
  })

  // Generate email copy synchronously so the user sees results immediately
  try {
    await runEmailGenerationJob({ emailId: email.id, prospectId: prospect.id })
  } catch (err) {
    console.error('Failed to run email generation synchronously:', err)
  }

  const updatedEmail = await prisma.email.findUnique({ where: { id: email.id } })

  await logActivity({
    userId: user.id,
    action: 'email.generated',
    entityType: 'Email',
    entityId: email.id,
  })

  return jsonOk(updatedEmail ?? email, { status: 200 })
})
