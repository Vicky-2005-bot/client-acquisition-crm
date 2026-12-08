import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'

export const POST = withApiHandler(async (_req: NextRequest, { params }) => {
  let email: string
  try {
    email = Buffer.from(params.token, 'base64url').toString('utf8')
  } catch {
    throw new ApiError('Invalid unsubscribe link', 400)
  }
  if (!email.includes('@')) throw new ApiError('Invalid unsubscribe link', 400)

  await prisma.suppressionListEntry.upsert({
    where: { email: email.toLowerCase() },
    update: { reason: 'UNSUBSCRIBED' },
    create: { email: email.toLowerCase(), reason: 'UNSUBSCRIBED' },
  })

  await prisma.prospect.updateMany({
    where: { contactEmail: { equals: email, mode: 'insensitive' } },
    data: { outreachStatus: 'UNSUBSCRIBED' },
  })

  return jsonOk({ unsubscribed: true, email })
})
