import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getEmailProvider } from '@/lib/email/provider'

/**
 * Receives bounce/open/click/complaint events from the configured email
 * provider (§7). A hard bounce or complaint auto-suppresses the address —
 * never require a manual step to stop emailing a bounced/complained address.
 */
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json()
    const provider = await getEmailProvider()
    const events = provider.handleWebhook(payload, req.headers)

    for (const event of events) {
      const email = await prisma.email.findFirst({ where: { providerMessageId: event.providerMessageId } })
      if (!email) continue

      await prisma.emailEvent.create({
        data: { emailId: email.id, type: event.type, occurredAt: event.occurredAt, metadata: event.metadata as any },
      })

      if (event.type === 'BOUNCED' || event.type === 'COMPLAINED') {
        const prospect = await prisma.prospect.findUnique({ where: { id: email.prospectId } })
        if (prospect?.contactEmail) {
          await prisma.suppressionListEntry.upsert({
            where: { email: prospect.contactEmail.toLowerCase() },
            update: { reason: event.type === 'BOUNCED' ? 'HARD_BOUNCE' : 'COMPLAINED' },
            create: { email: prospect.contactEmail.toLowerCase(), reason: event.type === 'BOUNCED' ? 'HARD_BOUNCE' : 'COMPLAINED' },
          })
        }
        await prisma.email.update({ where: { id: email.id }, data: { status: event.type === 'BOUNCED' ? 'BOUNCED' : email.status } })
      }

      if (event.type === 'OPENED' || event.type === 'CLICKED') {
        await prisma.prospect.updateMany({
          where: { id: email.prospectId, crmStage: { in: ['NEW', 'RESEARCHED', 'SHORTLISTED', 'CONTACTED'] } },
          data: { crmStage: 'DEMO_VIEWED' },
        })
      }
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[webhook:email]', err)
    return NextResponse.json({ ok: false }, { status: 200 }) // ack anyway to stop provider retries on our own bugs from DoS-ing us
  }
}
