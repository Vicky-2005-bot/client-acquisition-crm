export interface OutboundEmail {
  to: string
  subject: string
  html: string
  text: string
  headers?: Record<string, string>
}

export interface WebhookEvent {
  providerMessageId: string
  type: 'DELIVERED' | 'OPENED' | 'CLICKED' | 'BOUNCED' | 'COMPLAINED' | 'UNSUBSCRIBED'
  occurredAt: Date
  metadata?: Record<string, unknown>
}

export interface EmailProvider {
  send(message: OutboundEmail): Promise<{ providerMessageId: string }>
  getStatus(providerMessageId: string): Promise<string>
  handleWebhook(payload: unknown, headers: Headers): WebhookEvent[]
  validateConfiguration(): Promise<boolean>
}

export async function getEmailProvider(): Promise<EmailProvider> {
  const providerName = process.env.EMAIL_PROVIDER || 'console'
  if (providerName === 'resend' && process.env.RESEND_API_KEY) {
    const { ResendEmailProvider } = await import('@/lib/email/providers/resend')
    return new ResendEmailProvider()
  }
  const { ConsoleEmailProvider } = await import('@/lib/email/providers/console')
  return new ConsoleEmailProvider()
}
