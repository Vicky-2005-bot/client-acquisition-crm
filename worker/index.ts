import 'dotenv/config'
import { prisma } from '@/lib/db'
import { JOB_TYPES } from '@/lib/jobs/types'
import { runResearchJob } from '@/jobs/research.job'
import { runAiAnalysisJob } from '@/jobs/ai-analysis.job'
import { runScoringJob } from '@/jobs/scoring.job'
import { runDemoGenerationJob } from '@/jobs/demo-generation.job'
import { runEmailGenerationJob } from '@/jobs/email-generation.job'
import { runEmailSendJob } from '@/jobs/email-send.job'

const POLL_INTERVAL_MS = 3000
const BACKOFF_SCHEDULE_MS = [30_000, 120_000, 600_000] // 30s, 2m, 10m — matches docs/01 §6

// Permanent/config errors (missing API key, usage cap, robots.txt disallow) will
// fail identically on every retry — retrying them just delays the FAILED status
// the admin needs to see. Everything else (network blips, 5xx) is retried.
const NON_RETRIABLE_ERROR_NAMES = new Set(['AiNotConfiguredError', 'AiUsageLimitError', 'RobotsBlockedError'])

const handlers: Record<string, (payload: any) => Promise<void>> = {
  [JOB_TYPES.RESEARCH]: runResearchJob,
  [JOB_TYPES.AI_ANALYSIS]: runAiAnalysisJob,
  [JOB_TYPES.SCORING]: runScoringJob,
  [JOB_TYPES.DEMO_GENERATION]: runDemoGenerationJob,
  [JOB_TYPES.EMAIL_GENERATION]: runEmailGenerationJob,
  [JOB_TYPES.EMAIL_SEND]: runEmailSendJob,
}

let running = true
process.on('SIGINT', () => { running = false })
process.on('SIGTERM', () => { running = false })

async function claimNextJob() {
  // Postgres advisory-free claim: atomically grab one QUEUED/RETRYING job whose
  // runAfter has passed, and mark it PROCESSING, so multiple worker instances
  // never double-process the same row.
  const candidates = await prisma.backgroundJob.findMany({
    where: { status: { in: ['QUEUED', 'RETRYING'] }, runAfter: { lte: new Date() } },
    orderBy: { createdAt: 'asc' },
    take: 5,
  })

  for (const job of candidates) {
    const claimed = await prisma.backgroundJob.updateMany({
      where: { id: job.id, status: job.status },
      data: { status: 'PROCESSING', attempts: { increment: 1 } },
    })
    if (claimed.count === 1) {
      return prisma.backgroundJob.findUnique({ where: { id: job.id } })
    }
  }
  return null
}

async function processJob(job: NonNullable<Awaited<ReturnType<typeof claimNextJob>>>) {
  const handler = handlers[job.type]
  if (!handler) {
    await prisma.backgroundJob.update({
      where: { id: job.id },
      data: { status: 'FAILED', lastError: `No handler registered for job type "${job.type}"` },
    })
    return
  }

  try {
    console.log(`[worker] processing ${job.type} (${job.id}), attempt ${job.attempts}`)
    await handler(job.payload)
    await prisma.backgroundJob.update({ where: { id: job.id }, data: { status: 'COMPLETED' } })
    console.log(`[worker] completed ${job.type} (${job.id})`)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    const nonRetriable = err instanceof Error && NON_RETRIABLE_ERROR_NAMES.has(err.name)
    console.error(`[worker] failed ${job.type} (${job.id}): ${message}`)

    if (nonRetriable || job.attempts >= job.maxAttempts) {
      await prisma.backgroundJob.update({ where: { id: job.id }, data: { status: 'FAILED', lastError: message } })
    } else {
      const delay = BACKOFF_SCHEDULE_MS[Math.min(job.attempts - 1, BACKOFF_SCHEDULE_MS.length - 1)]
      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: { status: 'RETRYING', lastError: message, runAfter: new Date(Date.now() + delay) },
      })
    }
  }
}

let lastReminderCheck = 0

async function checkAndSendMeetingReminders() {
  const now = Date.now()
  if (now - lastReminderCheck < 20_000) return
  lastReminderCheck = now

  const nowDate = new Date()
  const reminderHorizon = new Date(now + 75 * 60_000)

  const upcomingAppointments = await prisma.appointment.findMany({
    where: {
      scheduledStartAt: {
        gte: nowDate,
        lte: reminderHorizon,
      },
      reminderSentAt: null,
      status: { not: 'CANCELLED' },
    },
  })

  if (upcomingAppointments.length === 0) return

  const { getEmailProvider } = await import('@/lib/email/provider')
  const emailProvider = await getEmailProvider()
  const managerEmail = 'vijayk68746@gmail.com'

  for (const appt of upcomingAppointments) {
    try {
      const timeStr = appt.scheduledStartAt.toLocaleString('en-IN', {
        timeZone: appt.timezone || 'Asia/Kolkata',
        dateStyle: 'full',
        timeStyle: 'short',
      })

      // 1. Send 1-hour advance reminder to Client
      await emailProvider.send({
        to: appt.email,
        subject: `⏰ Reminder: Your Consultation Meeting is in 1 Hour (${appt.institutionName || 'Strategy Session'})`,
        html: `
          <h2>Meeting Reminder (Starting in 1 Hour)</h2>
          <p>Dear ${appt.name},</p>
          <p>This is a quick reminder that your consultation session regarding <strong>${appt.institutionName || 'your digital proposal'}</strong> is scheduled to begin in approximately 1 hour:</p>
          <p style="font-size: 16px; color: #2563eb;"><strong>Time: ${timeStr}</strong></p>
          <p>If you need to reach Vijay directly or connect via WhatsApp prior to the meeting:</p>
          <ul>
            <li><strong>WhatsApp / Phone:</strong> <a href="tel:+917339195895">+91 7339195895</a></li>
            <li><strong>Email:</strong> <a href="mailto:vijayk68746@gmail.com">vijayk68746@gmail.com</a></li>
          </ul>
          <p>Looking forward to speaking with you shortly!</p>
        `,
        text: `Reminder: Your consultation meeting for ${appt.institutionName || 'your organization'} is in 1 hour at ${timeStr}.\nDirect contact: Vijay (+91 7339195895, vijayk68746@gmail.com).`,
      })

      // 2. Send 1-hour advance reminder to Management (Vijay)
      await emailProvider.send({
        to: managerEmail,
        subject: `⏰ [UPCOMING MEETING IN 1 HOUR] ${appt.name} (${appt.institutionName || 'Prospect'})`,
        html: `
          <h2>Upcoming Client Meeting in 1 Hour</h2>
          <p>You have a scheduled consultation meeting starting in approximately 1 hour:</p>
          <ul>
            <li><strong>Client Name:</strong> ${appt.name}</li>
            <li><strong>Institution:</strong> ${appt.institutionName || 'Not specified'}</li>
            <li><strong>Scheduled Time:</strong> ${timeStr}</li>
            <li><strong>Email:</strong> <a href="mailto:${appt.email}">${appt.email}</a></li>
            <li><strong>Phone:</strong> ${appt.phone || 'N/A'}</li>
            <li><strong>Discussion Goal:</strong> ${appt.purpose || 'Website Transformation Strategy'}</li>
          </ul>
          ${appt.phone ? `<p><a href="https://wa.me/${appt.phone.replace(/[^0-9]/g, '')}">Open WhatsApp Chat with Client</a></p>` : ''}
        `,
        text: `Upcoming meeting in 1 hour with ${appt.name} (${appt.institutionName || ''}) at ${timeStr}.\nPhone: ${appt.phone || 'N/A'}\nEmail: ${appt.email}`,
      })

      await prisma.appointment.update({
        where: { id: appt.id },
        data: { reminderSentAt: new Date() },
      })

      console.log(`[worker] 1-hour meeting advance reminder dispatched for appointment ${appt.id} (${appt.name})`)
    } catch (reminderErr) {
      console.error(`[worker] Failed to dispatch meeting reminder for ${appt.id}:`, reminderErr)
    }
  }
}

async function loop() {
  console.log('[worker] started, polling every', POLL_INTERVAL_MS, 'ms')
  while (running) {
    try {
      await checkAndSendMeetingReminders()
      const job = await claimNextJob()
      if (job) {
        await processJob(job)
        continue // immediately check for more work instead of sleeping
      }
    } catch (err) {
      console.error('[worker] poll error', err)
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
  }
  await prisma.$disconnect()
  console.log('[worker] stopped')
}

loop()
