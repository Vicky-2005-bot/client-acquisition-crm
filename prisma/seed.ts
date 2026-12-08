import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN', description: 'Full platform access' },
  })

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@example.com').toLowerCase()
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!'
  const passwordHash = await bcrypt.hash(adminPassword, 10)

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash, name: 'Admin', roleId: adminRole.id },
  })
  console.log(`Seeded admin user: ${adminEmail}`)

  const industries = [
    { code: 'SCHOOL', label: 'School' },
    { code: 'COLLEGE', label: 'College' },
    { code: 'TRAINING_INSTITUTE', label: 'Training Institute' },
    { code: 'COACHING_CENTRE', label: 'Coaching Centre' },
  ]
  for (const industry of industries) {
    await prisma.industryType.upsert({ where: { code: industry.code }, update: {}, create: industry })
  }
  console.log(`Seeded ${industries.length} industry types`)

  const schoolIndustry = await prisma.industryType.findUniqueOrThrow({ where: { code: 'SCHOOL' } })
  await prisma.demoTemplate.upsert({
    where: { slug: 'education-standard' },
    update: {},
    create: {
      name: 'Education — Standard',
      slug: 'education-standard',
      description: 'Reusable one-page concept template for schools, colleges, and training institutes.',
      industryTypeId: schoolIndustry.id,
      sections: ['hero', 'about', 'programs', 'admissions', 'enquiry', 'events', 'testimonials', 'faq', 'contact'],
      isActive: true,
    },
  })
  console.log('Seeded demo template: education-standard')

  const services = [
    {
      name: 'Basic Website Redesign',
      tier: 'BASIC' as const,
      featuresJson: ['Modern responsive redesign', 'Up to 5 pages', 'Basic SEO setup'],
      price: 25000,
      currency: 'INR',
      deliveryEstimateDays: 14,
    },
    {
      name: 'Professional — Website + Enquiry/Appointments',
      tier: 'PROFESSIONAL' as const,
      featuresJson: ['Everything in Basic', 'Enquiry form with email notifications', 'Appointment booking', 'Admissions page'],
      price: 55000,
      currency: 'INR',
      deliveryEstimateDays: 21,
      maintenanceFee: 2500,
    },
    {
      name: 'Advanced — Website + CRM + Automation',
      tier: 'ADVANCED' as const,
      featuresJson: ['Everything in Professional', 'Lead CRM integration', 'Automated follow-ups', 'Analytics dashboard'],
      price: 95000,
      currency: 'INR',
      deliveryEstimateDays: 30,
      maintenanceFee: 4000,
    },
  ]
  for (const service of services) {
    const existing = await prisma.service.findFirst({ where: { name: service.name } })
    if (!existing) await prisma.service.create({ data: service })
  }
  console.log(`Seeded ${services.length} service packages`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
