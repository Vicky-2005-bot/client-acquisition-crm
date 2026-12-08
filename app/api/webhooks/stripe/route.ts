import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { logActivity } from '@/lib/activity-log'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const event = body

    if (event.type === 'checkout.session.completed') {
      const session = event.data?.object
      const invoiceId = session?.metadata?.invoiceId

      if (invoiceId) {
        const invoice = await prisma.invoice.findUnique({
          where: { id: invoiceId },
          include: { prospect: true },
        })

        if (invoice && invoice.status !== 'PAID') {
          await prisma.invoice.update({
            where: { id: invoiceId },
            data: {
              status: 'PAID',
            },
          })

          await prisma.payment.create({
            data: {
              invoiceId: invoice.id,
              amount: invoice.amount,
              currency: invoice.currency,
              method: 'CARD_OFFLINE',
              reference: session.payment_intent || session.id || 'Stripe Checkout',
              paidAt: new Date(),
            },
          })

          // Automatically advance CRM stage to WON
          await prisma.prospect.update({
            where: { id: invoice.prospectId },
            data: { crmStage: 'WON' },
          })

          await prisma.crmStageHistory.create({
            data: {
              prospectId: invoice.prospectId,
              fromStage: invoice.prospect.crmStage,
              toStage: 'WON',
              note: `Stripe online checkout paid #${invoice.invoiceNumber}`,
            },
          })

          await logActivity({
            action: 'STRIPE_PAYMENT_PROCESSED',
            entityType: 'INVOICE',
            entityId: invoice.id,
            newValue: { amount: invoice.amount, currency: invoice.currency },
          })
        }
      }
    }

    return NextResponse.json({ received: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Webhook failed' }, { status: 400 })
  }
}
