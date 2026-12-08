import { randomBytes } from 'crypto'
import { prisma } from '@/lib/db'
import { aiComplete } from '@/lib/ai/provider'
import { buildDemoCopyPrompt, DEMO_COPY_SYSTEM_PROMPT, demoContentSchema } from '@/lib/ai/prompts/demo-copy'
import type { DemoGenerationJobPayload } from '@/lib/jobs/types'

export async function runDemoGenerationJob(payload: DemoGenerationJobPayload) {
  const { demoId, prospectId } = payload

  const [prospect, analysis] = await Promise.all([
    prisma.prospect.findUnique({ where: { id: prospectId }, include: { industryType: true } }),
    prisma.aiAnalysis.findFirst({
      where: { prospectId, status: 'COMPLETED' },
      orderBy: { createdAt: 'desc' },
      include: { claims: true },
    }),
  ])
  if (!prospect) throw new Error(`Prospect ${prospectId} not found`)

  await prisma.demo.update({ where: { id: demoId }, data: { status: 'GENERATING' } })

  const recommendations = (analysis?.claims ?? [])
    .filter((c) => c.kind === 'RECOMMENDATION' || c.kind === 'MISSING_FEATURE')
    .map((c) => c.text)

  try {
    const result = await aiComplete({
      system: DEMO_COPY_SYSTEM_PROMPT,
      prompt: buildDemoCopyPrompt({
        institutionName: prospect.institutionName,
        institutionType: prospect.industryType.label,
        recommendations,
      }),
      schema: demoContentSchema,
      jobType: 'demo-generation',
      entityId: prospectId,
      maxTokens: 2500,
    })

    const publicSlug = randomBytes(12).toString('base64url')

    await prisma.demo.update({
      where: { id: demoId },
      data: { content: result.data as any, status: 'GENERATED', publicSlug },
    })
    await prisma.prospect.update({ where: { id: prospectId }, data: { demoStatus: 'GENERATED' } })
  } catch (err) {
    await prisma.demo.update({
      where: { id: demoId },
      data: { status: 'FAILED', failureReason: err instanceof Error ? err.message : 'Unknown error' },
    })
    await prisma.prospect.update({ where: { id: prospectId }, data: { demoStatus: 'FAILED' } })
    throw err
  }
}
