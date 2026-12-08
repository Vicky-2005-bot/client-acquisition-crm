import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { randomUUID } from 'crypto'
import { UnauthorizedError } from '@/lib/auth'

type Handler = (req: NextRequest, ctx: { params: Record<string, string> }) => Promise<NextResponse>

/**
 * Wraps a route handler so every failure mode in §28 (bad input, auth, unexpected
 * error) returns a consistent, safe response instead of leaking a stack trace.
 */
export function withApiHandler(handler: Handler): Handler {
  return async (req, ctx) => {
    const requestId = randomUUID()
    try {
      return await handler(req, ctx)
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      if (err instanceof ZodError) {
        return NextResponse.json(
          { error: 'Invalid input', fields: err.flatten().fieldErrors },
          { status: 400 }
        )
      }
      if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message, details: err.details }, { status: err.status })
      }
      console.error(`[api:${requestId}]`, err)
      return NextResponse.json({ error: 'Something went wrong', requestId }, { status: 500 })
    }
  }
}

export class ApiError extends Error {
  status: number
  details?: unknown
  constructor(message: string, status = 400, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

export function jsonOk(data: unknown, init?: ResponseInit) {
  return NextResponse.json({ data }, init)
}
