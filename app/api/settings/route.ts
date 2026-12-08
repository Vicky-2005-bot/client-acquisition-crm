import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'

export const GET = withApiHandler(async () => {
  await requireAdmin()
  const [rawSettings, industryTypes] = await Promise.all([
    prisma.systemSetting.findMany(),
    prisma.industryType.findMany({ orderBy: { label: 'asc' } }),
  ])

  // Convert array of settings to a handy key-value dictionary with defaults
  const settingsDict: Record<string, any> = {
    manager_name: 'Vijay',
    manager_phone: '+91 7339195895',
    manager_email: 'vijayk68746@gmail.com',
    reminder_advance_minutes: 60,
    daily_ai_call_limit: 200,
    daily_email_limit: 50,
    email_signature: 'Best regards,\nVijay\nClient Acquisitions & Digital Transformation\n+91 7339195895 | vijayk68746@gmail.com',
    gemini_api_key: process.env.GEMINI_API_KEY || '',
    anthropic_api_key: process.env.ANTHROPIC_API_KEY || '',
    active_ai_provider: process.env.GEMINI_API_KEY ? 'gemini' : process.env.ANTHROPIC_API_KEY ? 'claude' : 'heuristic',
  }

  for (const s of rawSettings) {
    settingsDict[s.key] = s.value
  }

  return jsonOk({ settings: settingsDict, rawSettings, industryTypes })
})

const patchBodySchema = z.object({
  key: z.string().min(1).max(100),
  value: z.unknown(),
  description: z.string().max(500).optional(),
})

export const PATCH = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const body = patchBodySchema.parse(await req.json())
  const setting = await prisma.systemSetting.upsert({
    where: { key: body.key },
    update: { value: body.value as any, description: body.description, updatedById: user.id },
    create: { key: body.key, value: body.value as any, description: body.description, updatedById: user.id },
  })
  return jsonOk(setting)
})

const postBodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('save_batch'),
    settings: z.record(z.unknown()),
  }),
  z.object({
    action: z.literal('create_industry'),
    code: z.string().min(2).max(50),
    label: z.string().min(2).max(100),
  }),
  z.object({
    action: z.literal('delete_industry'),
    id: z.string().uuid(),
  }),
])

export const POST = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const body = postBodySchema.parse(await req.json())

  if (body.action === 'save_batch') {
    const upserts = Object.entries(body.settings).map(([key, value]) =>
      prisma.systemSetting.upsert({
        where: { key },
        update: { value: value as any, updatedById: user.id },
        create: { key, value: value as any, updatedById: user.id },
      })
    )
    await Promise.all(upserts)
    return jsonOk({ success: true, count: Object.keys(body.settings).length })
  }

  if (body.action === 'create_industry') {
    const formattedCode = body.code.toUpperCase().replace(/[^A-Z0-9_]/g, '_')
    const existing = await prisma.industryType.findFirst({
      where: { OR: [{ code: formattedCode }, { label: body.label }] },
    })
    if (existing) {
      throw new ApiError('Industry type with this code or label already exists', 409)
    }

    const created = await prisma.industryType.create({
      data: {
        code: formattedCode,
        label: body.label.trim(),
      },
    })
    return jsonOk(created, { status: 201 })
  }

  if (body.action === 'delete_industry') {
    const inUse = await prisma.prospect.count({ where: { industryTypeId: body.id } })
    if (inUse > 0) {
      throw new ApiError(`Cannot delete industry type because it is linked to ${inUse} prospect(s)`, 400)
    }
    await prisma.industryType.delete({ where: { id: body.id } })
    return jsonOk({ success: true })
  }

  throw new ApiError('Unsupported action', 400)
})
