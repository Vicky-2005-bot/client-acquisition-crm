import { prisma } from '@/lib/db'
import type { JobType } from '@/lib/jobs/types'

/**
 * Enqueues a background job row. The web app only ever calls this — it never
 * processes jobs inline — so request handlers stay non-blocking per
 * docs/01-system-architecture.md §6. The worker process (worker/index.ts)
 * polls BackgroundJob for QUEUED rows and executes them.
 */
export async function enqueueJob(type: JobType, payload: unknown) {
  return prisma.backgroundJob.create({
    data: {
      type,
      payload: payload as any,
      status: 'QUEUED',
    },
  })
}
