import { prisma } from '@/lib/db'

const SLOT_MINUTES = 30
const WORK_START_HOUR_UTC = 4 // configurable; default corresponds to ~9:30am IST
const WORK_END_HOUR_UTC = 10 // ~3:30pm IST
const WORKING_WEEKDAYS = [1, 2, 3, 4, 5] // Mon-Fri, UTC-day based

export interface Slot {
  start: Date
  end: Date
}

/**
 * Simple recurring weekly availability (no external calendar integration in
 * MVP — see docs/01-system-architecture.md §8). Times are generated and
 * stored in UTC; the client converts for display using the viewer's timezone.
 */
export async function getAvailableSlots(days: number): Promise<Slot[]> {
  const now = new Date()
  const rangeEnd = new Date(now)
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + days)

  const existing = await prisma.appointment.findMany({
    where: {
      scheduledStartAt: { gte: now, lte: rangeEnd },
      status: { in: ['PENDING', 'CONFIRMED', 'RESCHEDULED'] },
    },
    select: { scheduledStartAt: true },
  })
  const booked = new Set(existing.map((a) => a.scheduledStartAt.toISOString()))

  const slots: Slot[] = []
  const cursor = new Date(now)
  cursor.setUTCMinutes(0, 0, 0)

  for (let d = 0; d < days; d++) {
    const day = new Date(now)
    day.setUTCDate(day.getUTCDate() + d)
    if (!WORKING_WEEKDAYS.includes(day.getUTCDay())) continue

    for (let hour = WORK_START_HOUR_UTC; hour < WORK_END_HOUR_UTC; hour++) {
      for (let min = 0; min < 60; min += SLOT_MINUTES) {
        const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour, min, 0, 0))
        if (start <= now) continue
        if (booked.has(start.toISOString())) continue
        const end = new Date(start.getTime() + SLOT_MINUTES * 60_000)
        slots.push({ start, end })
      }
    }
  }

  return slots
}

export function isSlotAvailable(start: Date, slots: Slot[]): boolean {
  return slots.some((s) => s.start.getTime() === start.getTime())
}
