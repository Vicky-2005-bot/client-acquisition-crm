# Database Schema (PostgreSQL via Prisma)

All 25 tables named in the spec (§24) are present. Five small supporting tables are added because the spec's own requirements can't be met correctly without them — each is called out with the requirement it satisfies, not added speculatively:

| Added table | Required by |
|---|---|
| `industry_types` | §5 "architecture must allow additional industries to be added later" — a lookup table instead of a hardcoded enum so new verticals are a data row, not a migration. |
| `ai_analysis_claims` | §8/§9 — every AI claim must cite the verified observation(s) it's based on; that citation needs its own row, not a blob inside `ai_analyses`. |
| `campaign_prospects` | §19/§15 — a campaign targets many prospects and a prospect can be in multiple campaigns; this is the join table with its own per-pair status. |
| `suppression_list` | §15 explicitly requires an unsubscribe/suppression mechanism. |
| `ai_usage_logs` | §27 explicitly requires tracking AI call/token usage for cost control. |

This is presented as a Prisma schema (the ORM chosen in [00-tech-stack-decisions.md](00-tech-stack-decisions.md)); it becomes `prisma/schema.prisma` in the implementation step.

## Duplicate detection strategy

Exact duplicates are prevented at the DB layer; near-duplicates are surfaced to a human, never auto-merged:
- `Prospect.websiteDomain` (normalized, e.g. `stmarysschool.edu` with protocol/www stripped) has a **unique, nullable** index — two prospect rows cannot share a real website.
- `Prospect.dedupeKey` (normalized institution name + city, lowercased, punctuation-stripped) is **indexed but not unique** — it's used to generate "possible duplicate" candidates (via Postgres `pg_trgm` trigram similarity on `institutionName`) that the admin resolves manually on prospect creation/import, since two legitimately different institutions can share a near-identical name across cities.
- CSV import runs every row through both checks before insert and reports skipped/flagged rows back to the admin rather than silently merging or silently creating duplicates.

## Prisma schema

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["fullTextSearchPostgres"]
}

// ──────────────────────────────────────────────────────────────────────────
// ENUMS
// ──────────────────────────────────────────────────────────────────────────

enum ResearchStatus {
  NOT_STARTED
  QUEUED
  FETCHING
  PARSING
  COMPLETED
  FAILED
  BLOCKED
}

enum ObservationSource {
  VERIFIED
  UNVERIFIED
}

enum ObservationCategory {
  WEBSITE_UX
  MOBILE
  SEO
  CONTACT
  ADMISSIONS
  ENQUIRY
  APPOINTMENT
  EVENTS
  NEWS
  GALLERY
  TESTIMONIALS
  FAQ
  ACCESSIBILITY
  PERFORMANCE
  OTHER
}

enum ClaimKind {
  STRENGTH
  WEAKNESS
  MISSING_FEATURE
  OPPORTUNITY
  RECOMMENDATION
  EXPECTED_BENEFIT
}

enum JobStatus {
  QUEUED
  PROCESSING
  COMPLETED
  FAILED
  RETRYING
}

enum Priority {
  HIGH
  MEDIUM
  LOW
  NOT_PRIORITY
}

enum OutreachStatus {
  NOT_CONTACTED
  EMAIL_DRAFTED
  EMAIL_APPROVED
  EMAIL_SENT
  REPLIED
  BOUNCED
  UNSUBSCRIBED
}

enum DemoStatus {
  NOT_GENERATED
  GENERATING
  GENERATED
  PUBLISHED
  FAILED
}

enum ProposalStatus {
  DRAFT
  PUBLISHED
  VIEWED
  REQUESTED_CONSULTATION
  REQUESTED_PROPOSAL
}

enum CampaignStatus {
  DRAFT
  ACTIVE
  PAUSED
  COMPLETED
}

enum EmailStatus {
  DRAFT
  PENDING_APPROVAL
  APPROVED
  SENDING
  SENT
  FAILED
  BOUNCED
}

enum EmailEventType {
  SENT
  DELIVERED
  OPENED
  CLICKED
  BOUNCED
  COMPLAINED
  UNSUBSCRIBED
}

enum SuppressionReason {
  UNSUBSCRIBED
  HARD_BOUNCE
  MANUAL
  COMPLAINED
}

enum AppointmentStatus {
  PENDING
  CONFIRMED
  RESCHEDULED
  CANCELLED
  COMPLETED
}

enum CrmStage {
  NEW
  RESEARCHED
  SHORTLISTED
  CONTACTED
  DEMO_VIEWED
  REPLIED
  CONSULTATION_BOOKED
  PROPOSAL_SENT
  NEGOTIATION
  WON
  LOST
}

enum DealStatus {
  OPEN
  WON
  LOST
}

enum ServiceTier {
  BASIC
  PROFESSIONAL
  ADVANCED
  CUSTOM
}

enum InvoiceStatus {
  DRAFT
  SENT
  PARTIALLY_PAID
  PAID
  OVERDUE
  CANCELLED
}

enum PaymentMethod {
  BANK_TRANSFER
  CASH
  UPI
  CARD_OFFLINE
  OTHER
}

enum BillingCycle {
  MONTHLY
  QUARTERLY
  YEARLY
}

enum SubscriptionStatus {
  ACTIVE
  PAUSED
  CANCELLED
  EXPIRED
}

enum ProspectSourceType {
  MANUAL
  CSV_IMPORT
  API_DIRECTORY
  OTHER
}

// ──────────────────────────────────────────────────────────────────────────
// AUTH / USERS
// ──────────────────────────────────────────────────────────────────────────

model Role {
  id          String   @id @default(uuid())
  name        String   @unique // "ADMIN" in MVP; "SALES_REP", "VIEWER" later
  description String?
  permissions Json? // future fine-grained permission flags
  createdAt   DateTime @default(now())
  users       User[]
}

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  passwordHash  String
  name          String
  roleId        String
  role          Role      @relation(fields: [roleId], references: [id])
  isActive      Boolean   @default(true)
  lastLoginAt   DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  createdProspects   Prospect[]        @relation("ProspectCreatedBy")
  triggeredResearch  ResearchRun[]
  scoreOverrides     LeadScore[]
  approvedEmails     Email[]           @relation("EmailApprovedBy")
  recordedPayments   Payment[]
  crmChanges         CrmStageHistory[]
  activityLogs       ActivityLog[]
  settingsUpdated    SystemSetting[]
  passwordResets     PasswordResetToken[]
}

model PasswordResetToken {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash String   @unique
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime @default(now())
}

// ──────────────────────────────────────────────────────────────────────────
// PROSPECTS
// ──────────────────────────────────────────────────────────────────────────

model IndustryType {
  id        String   @id @default(uuid())
  code      String   @unique // "SCHOOL", "COLLEGE", "TRAINING_INSTITUTE", "COACHING_CENTRE"
  label     String
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  prospects Prospect[]
  demoTemplates DemoTemplate[]
}

model Prospect {
  id              String   @id @default(uuid())
  institutionName String
  industryTypeId  String
  industryType    IndustryType @relation(fields: [industryTypeId], references: [id])

  addressLine String?
  city        String?
  state       String?
  country     String?
  postalCode  String?

  websiteUrl    String?
  websiteDomain String? @unique // normalized host, nullable-unique for exact-dup prevention
  dedupeKey     String  // normalized name+city, indexed for fuzzy-duplicate candidates

  contactEmail String?
  contactPhone String?
  socialLinks  Json? // { facebook, instagram, linkedin, youtube, ... }

  researchStatus     ResearchStatus @default(NOT_STARTED)
  outreachStatus     OutreachStatus @default(NOT_CONTACTED)
  demoStatus         DemoStatus     @default(NOT_GENERATED)
  appointmentStatus  AppointmentStatus?
  crmStage           CrmStage       @default(NEW)

  notes String?

  createdById String?
  createdBy   User?    @relation("ProspectCreatedBy", fields: [createdById], references: [id])
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  contacts        ProspectContact[]
  sources         ProspectSource[]
  researchRuns    ResearchRun[]
  observations    ResearchObservation[]
  aiAnalyses      AiAnalysis[]
  leadScores      LeadScore[]
  demos           Demo[]
  proposals       Proposal[]
  campaignLinks   CampaignProspect[]
  emails          Email[]
  appointments    Appointment[]
  stageHistory    CrmStageHistory[]
  deals           Deal[]
  invoices        Invoice[]
  subscriptions   Subscription[]

  @@index([dedupeKey])
  @@index([crmStage])
  @@index([outreachStatus])
  @@index([researchStatus])
}

model ProspectContact {
  id         String   @id @default(uuid())
  prospectId String
  prospect   Prospect @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  name       String
  title      String?
  email      String?
  phone      String?
  isPrimary  Boolean  @default(false)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([prospectId])
}

model ProspectSource {
  id              String             @id @default(uuid())
  prospectId      String
  prospect        Prospect           @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  sourceType      ProspectSourceType
  sourceName      String // e.g. "CSV: schools_mumbai.csv", "Manual Entry"
  sourceReference String? // file name, row number, or future API source id
  importedById    String?
  rawData         Json? // original row/payload, for traceability
  createdAt       DateTime           @default(now())

  @@index([prospectId])
}

// ──────────────────────────────────────────────────────────────────────────
// RESEARCH
// ──────────────────────────────────────────────────────────────────────────

model ResearchRun {
  id             String         @id @default(uuid())
  prospectId     String
  prospect       Prospect       @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  status         ResearchStatus @default(QUEUED)
  pagesFetched   Int            @default(0)
  startedAt      DateTime?
  completedAt    DateTime?
  failureReason  String?
  triggeredById  String?
  triggeredBy    User?          @relation(fields: [triggeredById], references: [id])
  createdAt      DateTime       @default(now())

  observations ResearchObservation[]
  aiAnalyses   AiAnalysis[]

  @@index([prospectId])
  @@index([status])
}

model ResearchObservation {
  id              String              @id @default(uuid())
  researchRunId   String
  researchRun     ResearchRun         @relation(fields: [researchRunId], references: [id], onDelete: Cascade)
  prospectId      String
  prospect        Prospect            @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  category        ObservationCategory
  key             String // e.g. "has_enquiry_form", "mobile_viewport_present"
  value           Json // boolean | string | number
  source          ObservationSource
  sourceReference String? // the exact URL fetched
  confidence      Float?
  reasonUnverified String? // required when source = UNVERIFIED
  createdAt       DateTime            @default(now())

  @@index([prospectId])
  @@index([researchRunId])
  @@index([category])
}

// ──────────────────────────────────────────────────────────────────────────
// AI ANALYSIS & SCORING
// ──────────────────────────────────────────────────────────────────────────

model AiAnalysis {
  id            String      @id @default(uuid())
  prospectId    String
  prospect      Prospect    @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  researchRunId String
  researchRun   ResearchRun @relation(fields: [researchRunId], references: [id])
  model         String // e.g. "claude-sonnet-5-5"
  promptVersion String
  status        JobStatus   @default(QUEUED)
  rawResponse   Json? // full model response, kept for audit/debug
  contentHash   String // hash of inputs, for cache/dedupe (§27)
  createdAt     DateTime    @default(now())

  claims     AiAnalysisClaim[]
  leadScores LeadScore[]

  @@index([prospectId])
  @@index([contentHash])
}

model AiAnalysisClaim {
  id                  String     @id @default(uuid())
  aiAnalysisId        String
  aiAnalysis          AiAnalysis @relation(fields: [aiAnalysisId], references: [id], onDelete: Cascade)
  kind                ClaimKind
  text                String
  relatedObservationIds Json // string[] of ResearchObservation.id this claim is grounded in
  createdAt           DateTime   @default(now())

  @@index([aiAnalysisId])
}

model LeadScore {
  id      String @id @default(uuid())
  prospectId String
  prospect   Prospect @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  aiAnalysisId String?
  aiAnalysis   AiAnalysis? @relation(fields: [aiAnalysisId], references: [id])

  websiteOpportunityScore Int // 0-20
  missingFeaturesScore    Int // 0-20
  businessOpportunityScore Int // 0-20
  modernizationNeedScore  Int // 0-20
  contactabilityScore     Int // 0-20
  aiTotalScore            Int // computed in code, 0-100
  explanation             Json // per-component rationale strings

  finalScore      Int // defaults to aiTotalScore; editable by admin
  priority        Priority
  overriddenById  String?
  overriddenBy    User?    @relation(fields: [overriddenById], references: [id])
  overrideReason  String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([prospectId])
  @@index([priority])
}

// ──────────────────────────────────────────────────────────────────────────
// DEMOS & PROPOSALS
// ──────────────────────────────────────────────────────────────────────────

model DemoTemplate {
  id               String        @id @default(uuid())
  name             String
  slug             String        @unique
  description      String?
  industryTypeId   String?
  industryType     IndustryType? @relation(fields: [industryTypeId], references: [id])
  sections         Json // which section components this template supports
  previewImageUrl  String?
  isActive         Boolean       @default(true)
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt

  demos Demo[]
}

model Demo {
  id             String       @id @default(uuid())
  prospectId     String
  prospect       Prospect     @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  demoTemplateId String
  demoTemplate   DemoTemplate @relation(fields: [demoTemplateId], references: [id])
  content        Json // per-section customized copy/colors/branding
  status         DemoStatus   @default(NOT_GENERATED)
  publicSlug     String       @unique
  generatedBy    String // "AI" | "ADMIN"
  failureReason  String?
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  proposals Proposal[]

  @@index([prospectId])
}

model Proposal {
  id                   String         @id @default(uuid())
  prospectId           String
  prospect             Prospect       @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  demoId               String
  demo                 Demo           @relation(fields: [demoId], references: [id])
  slug                 String         @unique
  observationsSnapshot Json // frozen copy of observations shown, for audit even if data later changes
  analysisSnapshot     Json // frozen copy of AI claims shown
  recommendedServiceId String?
  recommendedService   Service?       @relation(fields: [recommendedServiceId], references: [id])
  status               ProposalStatus @default(DRAFT)
  viewCount            Int            @default(0)
  ctaClicks            Int            @default(0)
  firstViewedAt        DateTime?
  lastViewedAt         DateTime?
  createdAt            DateTime       @default(now())
  updatedAt            DateTime       @updatedAt

  emails Email[]

  @@index([prospectId])
}

// ──────────────────────────────────────────────────────────────────────────
// CAMPAIGNS & EMAIL
// ──────────────────────────────────────────────────────────────────────────

model Campaign {
  id              String         @id @default(uuid())
  name            String
  description     String?
  status          CampaignStatus @default(DRAFT)
  dailySendLimit  Int            @default(50)
  createdById     String?
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt

  prospects CampaignProspect[]
  emails    Email[]
}

model CampaignProspect {
  id         String   @id @default(uuid())
  campaignId String
  campaign   Campaign @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  prospectId String
  prospect   Prospect @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  addedAt    DateTime @default(now())

  @@unique([campaignId, prospectId])
}

model Email {
  id                String      @id @default(uuid())
  prospectId        String
  prospect          Prospect    @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  campaignId        String?
  campaign          Campaign?   @relation(fields: [campaignId], references: [id])
  proposalId        String?
  proposal          Proposal?   @relation(fields: [proposalId], references: [id])

  subject     String
  bodyHtml    String
  bodyText    String
  status      EmailStatus @default(DRAFT)
  generatedBy String // "AI" | "ADMIN"

  approvedById String?
  approvedBy   User?    @relation("EmailApprovedBy", fields: [approvedById], references: [id])
  approvedAt   DateTime?

  sentAt            DateTime?
  providerMessageId String?
  failureReason     String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  events EmailEvent[]

  @@index([prospectId])
  @@index([status])
}

model EmailEvent {
  id         String         @id @default(uuid())
  emailId    String
  email      Email          @relation(fields: [emailId], references: [id], onDelete: Cascade)
  type       EmailEventType
  occurredAt DateTime
  metadata   Json?
  createdAt  DateTime       @default(now())

  @@index([emailId])
}

model SuppressionListEntry {
  id        String            @id @default(uuid())
  email     String            @unique
  reason    SuppressionReason
  createdAt DateTime          @default(now())
}

// ──────────────────────────────────────────────────────────────────────────
// APPOINTMENTS
// ──────────────────────────────────────────────────────────────────────────

model Appointment {
  id               String            @id @default(uuid())
  prospectId       String?
  prospect         Prospect?         @relation(fields: [prospectId], references: [id])
  bookingToken     String            @unique

  name     String
  institutionName String?
  email    String
  phone    String?

  scheduledStartAt DateTime // stored UTC
  scheduledEndAt   DateTime
  timezone         String   // IANA tz of the booker, e.g. "Asia/Kolkata"
  purpose          String?

  status    AppointmentStatus @default(PENDING)
  createdAt DateTime          @default(now())
  updatedAt DateTime          @updatedAt

  @@index([prospectId])
  @@index([scheduledStartAt])
}

// ──────────────────────────────────────────────────────────────────────────
// CRM / DEALS
// ──────────────────────────────────────────────────────────────────────────

model CrmStageHistory {
  id          String    @id @default(uuid())
  prospectId  String
  prospect    Prospect  @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  fromStage   CrmStage?
  toStage     CrmStage
  changedById String?
  changedBy   User?     @relation(fields: [changedById], references: [id])
  note        String?
  changedAt   DateTime  @default(now())

  @@index([prospectId])
}

model Deal {
  id                String     @id @default(uuid())
  prospectId        String
  prospect          Prospect   @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  serviceId         String?
  service           Service?   @relation(fields: [serviceId], references: [id])
  title             String
  value             Decimal    @db.Decimal(12, 2)
  currency          String     @default("INR")
  status            DealStatus @default(OPEN)
  expectedCloseDate DateTime?
  wonAt             DateTime?
  lostAt            DateTime?
  lostReason        String?
  createdAt         DateTime   @default(now())
  updatedAt         DateTime   @updatedAt

  invoices Invoice[]

  @@index([prospectId])
  @@index([status])
}

// ──────────────────────────────────────────────────────────────────────────
// SERVICES, INVOICING, PAYMENTS, SUBSCRIPTIONS
// ──────────────────────────────────────────────────────────────────────────

model Service {
  id                 String      @id @default(uuid())
  name               String
  tier               ServiceTier
  featuresJson       Json // string[] of feature bullet points
  price              Decimal     @db.Decimal(12, 2)
  currency           String      @default("INR")
  deliveryEstimateDays Int?
  maintenanceFee     Decimal?    @db.Decimal(12, 2)
  notes              String?
  isActive           Boolean     @default(true)
  createdAt          DateTime    @default(now())
  updatedAt          DateTime    @updatedAt

  deals     Deal[]
  proposals Proposal[]
}

model Invoice {
  id            String        @id @default(uuid())
  dealId        String?
  deal          Deal?         @relation(fields: [dealId], references: [id])
  prospectId    String
  prospect      Prospect      @relation(fields: [prospectId], references: [id])
  invoiceNumber String        @unique
  amount        Decimal       @db.Decimal(12, 2)
  currency      String        @default("INR")
  status        InvoiceStatus @default(DRAFT)
  issuedAt      DateTime?
  dueAt         DateTime?
  notes         String?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  payments Payment[]

  @@index([prospectId])
}

model Payment {
  id           String        @id @default(uuid())
  invoiceId    String
  invoice      Invoice       @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  amount       Decimal       @db.Decimal(12, 2)
  currency     String        @default("INR")
  method       PaymentMethod
  reference    String?
  paidAt       DateTime
  recordedById String?
  recordedBy   User?         @relation(fields: [recordedById], references: [id])
  createdAt    DateTime      @default(now())

  @@index([invoiceId])
}

model Subscription {
  id            String             @id @default(uuid())
  prospectId    String
  prospect      Prospect           @relation(fields: [prospectId], references: [id])
  serviceName   String // "Website Maintenance", "Hosting", "SEO Support", ...
  billingCycle  BillingCycle
  amount        Decimal            @db.Decimal(12, 2)
  currency      String             @default("INR")
  status        SubscriptionStatus @default(ACTIVE)
  startDate     DateTime
  renewalDate   DateTime
  cancelledAt   DateTime?
  createdAt     DateTime           @default(now())
  updatedAt     DateTime           @updatedAt

  @@index([prospectId])
  @@index([status])
}

// ──────────────────────────────────────────────────────────────────────────
// PLATFORM: AUDIT, SETTINGS, AI COST TRACKING
// ──────────────────────────────────────────────────────────────────────────

model ActivityLog {
  id            String   @id @default(uuid())
  userId        String?
  user          User?    @relation(fields: [userId], references: [id])
  action        String // "prospect.created", "score.overridden", "email.sent", ...
  entityType    String
  entityId      String
  previousValue Json?
  newValue      Json?
  ipAddress     String?
  createdAt     DateTime @default(now())

  @@index([entityType, entityId])
  @@index([userId])
  @@index([createdAt])
}

model SystemSetting {
  id          String   @id @default(uuid())
  key         String   @unique
  value       Json
  description String?
  updatedById String?
  updatedBy   User?    @relation(fields: [updatedById], references: [id])
  updatedAt   DateTime @updatedAt
}

model AiUsageLog {
  id           String   @id @default(uuid())
  jobType      String // "ai-analysis" | "scoring" | "email-generation"
  entityId     String // prospect/analysis id
  model        String
  inputTokens  Int
  outputTokens Int
  costEstimate Decimal  @db.Decimal(10, 4)
  createdAt    DateTime @default(now())

  @@index([createdAt])
}
```

## Indexing & constraint notes

- Every FK that's commonly filtered on (`prospectId`, `status`, `crmStage`, `priority`) has an explicit `@@index` beyond the implicit FK index, since dashboard/CRM/shortlisting queries filter and sort on these constantly (§11/§20).
- `Prospect.websiteDomain`, `DemoTemplate.slug`, `Demo.publicSlug`, `Proposal.slug`, `Appointment.bookingToken`, `Invoice.invoiceNumber`, `SystemSetting.key`, `Role.name`, `User.email` are all unique — these are the fields the system treats as identity or as unguessable public capability tokens.
- Cascading deletes are used only on genuinely dependent child records (observations under a research run, events under an email, contacts under a prospect). Financial records (`Invoice`, `Payment`) and `ActivityLog` deliberately do **not** cascade-delete from `Prospect`/`User` — a prospect or user record is never hard-deleted once it has financial or audit history; it's deactivated instead (`isActive` on `User`; a future `archivedAt` on `Prospect` if hard delete is ever needed).
