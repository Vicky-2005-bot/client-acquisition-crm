import { NextRequest } from 'next/server'
import { withApiHandler, jsonOk } from '@/lib/api-handler'
import { availabilityQuerySchema } from '@/lib/validation/appointment'
import { getAvailableSlots } from '@/lib/appointments/availability'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { ApiError } from '@/lib/api-handler'

export const GET = withApiHandler(async (req: NextRequest) => {
  const { allowed } = rateLimit(`availability:${getClientIp(req)}`, 60, 60_000)
  if (!allowed) throw new ApiError('Too many requests', 429)

  const query = availabilityQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams))
  const slots = await getAvailableSlots(query.days)
  return jsonOk(slots)
})
