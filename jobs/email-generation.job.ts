import { prisma } from '@/lib/db'
import { aiComplete } from '@/lib/ai/provider'
import { buildEmailPrompt, EMAIL_GENERATION_SYSTEM_PROMPT, emailContentSchema } from '@/lib/ai/prompts/email-generation'
import type { EmailGenerationJobPayload } from '@/lib/jobs/types'

export async function runEmailGenerationJob(payload: EmailGenerationJobPayload) {
  const { emailId, prospectId } = payload

  const [prospect, contacts, analysis, proposal, observations] = await Promise.all([
    prisma.prospect.findUnique({ where: { id: prospectId } }),
    prisma.prospectContact.findMany({ where: { prospectId } }),
    prisma.aiAnalysis.findFirst({ where: { prospectId, status: 'COMPLETED' }, orderBy: { createdAt: 'desc' }, include: { claims: true } }),
    prisma.proposal.findFirst({ where: { prospectId }, orderBy: { createdAt: 'desc' } }),
    prisma.researchObservation.findMany({ where: { prospectId, source: 'VERIFIED' }, take: 15 }),
  ])
  if (!prospect) throw new Error(`Prospect ${prospectId} not found`)

  const primaryContact = contacts.find((c) => c.isPrimary) ?? contacts[0]

  const observationHighlights = observations
    .filter((o) => o.value === false || o.value === 0)
    .slice(0, 6)
    .map((o) => `${o.category.toLowerCase().replace('_', ' ')}: ${o.key.replace(/_/g, ' ')} not found`)

  const recommendationHighlights = (analysis?.claims ?? [])
    .filter((c) => c.kind === 'RECOMMENDATION')
    .slice(0, 4)
    .map((c) => c.text)

  try {
    const result = await aiComplete({
      system: EMAIL_GENERATION_SYSTEM_PROMPT,
      prompt: buildEmailPrompt({
        institutionName: prospect.institutionName,
        contactName: primaryContact?.name,
        observationHighlights,
        recommendationHighlights,
      }),
      schema: emailContentSchema,
      jobType: 'email-generation',
      entityId: prospectId,
      maxTokens: 1200,
    })

    const demoLink = proposal ? `${process.env.APP_URL}/proposal/${proposal.slug}` : null
    const bodyTextWithLink = demoLink
      ? `${result.data.bodyText}\n\nView your personalized demo: ${demoLink}`
      : result.data.bodyText
    const bodyHtml = `<p>${bodyTextWithLink.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`

    await prisma.email.update({
      where: { id: emailId },
      data: {
        subject: result.data.subject,
        bodyText: bodyTextWithLink,
        bodyHtml,
        status: 'DRAFT',
        proposalId: proposal?.id,
      },
    })
    await prisma.prospect.update({ where: { id: prospectId }, data: { outreachStatus: 'EMAIL_DRAFTED' } })
  } catch (err) {
    await prisma.email.update({
      where: { id: emailId },
      data: { status: 'FAILED', failureReason: err instanceof Error ? err.message : 'Unknown error' },
    })
    throw err
  }
}
