import { Resend } from 'resend'
import type { EmailProvider, OutboundEmail, WebhookEvent } from '@/lib/email/provider'

export class ResendEmailProvider implements EmailProvider {
  private client: Resend

  constructor() {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) throw new Error('RESEND_API_KEY is not set')
    this.client = new Resend(apiKey)
  }

  async send(message: OutboundEmail) {
    const from = process.env.EMAIL_FROM || 'no-reply@example.com'
    const result = await this.client.emails.send({
      from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      headers: message.headers,
    })
    if (result.error) throw new Error(result.error.message)
    return { providerMessageId: result.data?.id ?? 'unknown' }
  }

  async getStatus(_providerMessageId: string) {
    return 'SENT'
  }

  handleWebhook(payload: unknown): WebhookEvent[] {
    const body = payload as { type?: string; data?: { email_id?: string } }
    const typeMap: Record<string, WebhookEvent['type']> = {
      'email.delivered': 'DELIVERED',
      'email.opened': 'OPENED',
      'email.clicked': 'CLICKED',
      'email.bounced': 'BOUNCED',
      'email.complained': 'COMPLAINED',
    }
    const mapped = body.type ? typeMap[body.type] : undefined
    if (!mapped || !body.data?.email_id) return []
    return [{ providerMessageId: body.data.email_id, type: mapped, occurredAt: new Date() }]
  }

  async validateConfiguration() {
    return Boolean(process.env.RESEND_API_KEY)
  }
}
