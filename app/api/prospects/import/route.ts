import { NextRequest } from 'next/server'
import Papa from 'papaparse'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { buildDedupeKey, extractDomain, findDuplicateCandidates } from '@/lib/dedupe/prospect-dedupe'
import { logActivity } from '@/lib/activity-log'

interface CsvRow {
  institutionName?: string
  industryTypeCode?: string
  addressLine?: string
  city?: string
  state?: string
  country?: string
  postalCode?: string
  websiteUrl?: string
  contactEmail?: string
  contactPhone?: string
}

/**
 * CSV import per spec §5 MVP scope. Every row is deduped (exact website-domain
 * match blocks the row; fuzzy name match flags it for review) rather than
 * silently created or silently merged — see docs/02-database-schema.md.
 */
export const POST = withApiHandler(async (req: NextRequest) => {
  const user = await requireAdmin()
  const form = await req.formData()
  const file = form.get('file')
  if (!(file instanceof File)) throw new ApiError('A CSV file is required (field name "file")', 400)

  const text = await file.text()
  const parsed = Papa.parse<CsvRow>(text, { header: true, skipEmptyLines: true })
  if (parsed.errors.length > 0) {
    throw new ApiError('Could not parse CSV', 400, { errors: parsed.errors.slice(0, 10) })
  }

  const industries = await prisma.industryType.findMany()
  const industryByCode = new Map(industries.map((i) => [i.code.toUpperCase(), i]))
  const defaultIndustry = industryByCode.get('SCHOOL') ?? industries[0]

  const result = { created: 0, skipped: [] as { row: number; reason: string }[], flaggedDuplicates: [] as { row: number; candidates: unknown }[] }

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i]
    const rowNum = i + 2 // account for header row, 1-indexed

    if (!row.institutionName?.trim()) {
      result.skipped.push({ row: rowNum, reason: 'Missing institutionName' })
      continue
    }

    const industry = row.industryTypeCode
      ? industryByCode.get(row.industryTypeCode.toUpperCase())
      : defaultIndustry
    if (!industry) {
      result.skipped.push({ row: rowNum, reason: `Unknown industryTypeCode "${row.industryTypeCode}"` })
      continue
    }

    const candidates = await findDuplicateCandidates({
      institutionName: row.institutionName,
      city: row.city,
      websiteUrl: row.websiteUrl,
    })
    const exactDuplicate = candidates.find((c) => c.matchedOn === 'website')
    if (exactDuplicate) {
      result.skipped.push({ row: rowNum, reason: `Duplicate website domain of existing prospect ${exactDuplicate.id}` })
      continue
    }
    if (candidates.length > 0) {
      result.flaggedDuplicates.push({ row: rowNum, candidates })
    }

    const prospect = await prisma.prospect.create({
      data: {
        institutionName: row.institutionName.trim(),
        industryTypeId: industry.id,
        addressLine: row.addressLine?.trim() || null,
        city: row.city?.trim() || null,
        state: row.state?.trim() || null,
        country: row.country?.trim() || null,
        postalCode: row.postalCode?.trim() || null,
        websiteUrl: row.websiteUrl?.trim() || null,
        websiteDomain: extractDomain(row.websiteUrl),
        dedupeKey: buildDedupeKey(row.institutionName, row.city),
        contactEmail: row.contactEmail?.trim() || null,
        contactPhone: row.contactPhone?.trim() || null,
        createdById: user.id,
        sources: {
          create: {
            sourceType: 'CSV_IMPORT',
            sourceName: file.name,
            sourceReference: `row ${rowNum}`,
            rawData: row as any,
          },
        },
        stageHistory: { create: { toStage: 'NEW', changedById: user.id, note: 'Imported via CSV' } },
      },
    })
    result.created++
    void prospect
  }

  await logActivity({
    userId: user.id,
    action: 'prospect.csv_imported',
    entityType: 'ProspectImport',
    entityId: file.name,
    newValue: result,
  })

  return jsonOk(result)
})
