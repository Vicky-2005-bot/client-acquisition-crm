import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { createStripeCheckoutSession } from '@/lib/stripe'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await requireAdmin()
    const invoice = await prisma.invoice.findUnique({
      where: { id: params.id },
      include: { prospect: true },
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    const appUrl = process.env.APP_URL || 'http://localhost:3000'
    const session = await createStripeCheckoutSession({
      invoiceId: invoice.id,
      amount: Number(invoice.amount),
      currency: invoice.currency,
      customerEmail: invoice.prospect.contactEmail || undefined,
      institutionName: invoice.prospect.institutionName,
      description: `Invoice #${invoice.invoiceNumber}`,
      successUrl: `${appUrl}/invoices?paid=${invoice.id}`,
      cancelUrl: `${appUrl}/invoices?cancelled=${invoice.id}`,
    })

    return NextResponse.json({
      data: {
        checkoutUrl: session.checkoutUrl,
        sessionId: session.sessionId,
      },
    })
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: err.message || 'Failed to create checkout session' }, { status: 500 })
  }
}
