import { randomUUID } from 'crypto'
import type { EmailProvider, OutboundEmail, WebhookEvent } from '@/lib/email/provider'

/** Dev-friendly default: logs the email instead of sending it. No credentials required. */
export class ConsoleEmailProvider implements EmailProvider {
  async send(message: OutboundEmail) {
    const id = `console-${randomUUID()}`
    console.log(`\n[EmailProvider:console] Would send email ${id}`)
    console.log(`  To: ${message.to}`)
    console.log(`  Subject: ${message.subject}`)
    console.log(`  --- text body ---\n${message.text}\n`)
    return { providerMessageId: id }
  }

  async getStatus() {
    return 'SENT'
  }

  handleWebhook(): WebhookEvent[] {
    return []
  }

  async validateConfiguration() {
    return true
  }
}
