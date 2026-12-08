import { prisma } from '@/lib/db'
import { getEmailProvider } from '@/lib/email/provider'
import type { EmailSendJobPayload } from '@/lib/jobs/types'

export async function runEmailSendJob(payload: EmailSendJobPayload) {
  const { emailId } = payload

  const email = await prisma.email.findUnique({ where: { id: emailId }, include: { prospect: true } })
  if (!email) throw new Error(`Email ${emailId} not found`)
  if (email.status !== 'APPROVED') {
    throw new Error(`Email ${emailId} is not APPROVED (status=${email.status}) — refusing to send`)
  }

  const toAddress = email.prospect.contactEmail
  if (!toAddress) {
    await prisma.email.update({ where: { id: emailId }, data: { status: 'FAILED', failureReason: 'Prospect has no contact email' } })
    return
  }

  const suppressed = await prisma.suppressionListEntry.findUnique({ where: { email: toAddress.toLowerCase() } })
  if (suppressed) {
    await prisma.email.update({ where: { id: emailId }, data: { status: 'FAILED', failureReason: `Address is suppressed (${suppressed.reason})` } })
    return
  }

  const dailyLimit = Number(process.env.DAILY_EMAIL_LIMIT || 50)
  const since = new Date()
  since.setHours(0, 0, 0, 0)
  const sentToday = await prisma.email.count({ where: { status: 'SENT', sentAt: { gte: since } } })
  if (sentToday >= dailyLimit) {
    await prisma.email.update({ where: { id: emailId }, data: { status: 'FAILED', failureReason: 'Daily send limit reached' } })
    return
  }

  const duplicateSend = await prisma.email.findFirst({
    where: { prospectId: email.prospectId, campaignId: email.campaignId, status: 'SENT', id: { not: emailId } },
  })
  if (duplicateSend) {
    await prisma.email.update({ where: { id: emailId }, data: { status: 'FAILED', failureReason: 'Already sent an email to this prospect for this campaign' } })
    return
  }

  await prisma.email.update({ where: { id: emailId }, data: { status: 'SENDING' } })

  try {
    const provider = await getEmailProvider()
    const unsubscribeUrl = `${process.env.APP_URL}/unsubscribe/${Buffer.from(toAddress).toString('base64url')}`
    const { providerMessageId } = await provider.send({
      to: toAddress,
      subject: email.subject,
      html: `${email.bodyHtml}<p style="font-size:12px;color:#888">Don't want these emails? <a href="${unsubscribeUrl}">Unsubscribe</a>.</p>`,
      text: `${email.bodyText}\n\nUnsubscribe: ${unsubscribeUrl}`,
    })

    await prisma.$transaction([
      prisma.email.update({
        where: { id: emailId },
        data: { status: 'SENT', sentAt: new Date(), providerMessageId },
      }),
      prisma.emailEvent.create({ data: { emailId, type: 'SENT', occurredAt: new Date() } }),
      prisma.prospect.update({ where: { id: email.prospectId }, data: { outreachStatus: 'EMAIL_SENT', crmStage: 'CONTACTED' } }),
    ])
  } catch (err) {
    await prisma.email.update({
      where: { id: emailId },
      data: { status: 'FAILED', failureReason: err instanceof Error ? err.message : 'Unknown send error' },
    })
    throw err
  }
}
