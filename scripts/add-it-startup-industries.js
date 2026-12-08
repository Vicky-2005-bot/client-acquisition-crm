const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const it = await prisma.industryType.upsert({
    where: { code: 'IT_SECTOR' },
    update: { label: 'IT & Software Companies' },
    create: { code: 'IT_SECTOR', label: 'IT & Software Companies' },
  });

  const startup = await prisma.industryType.upsert({
    where: { code: 'STARTUP' },
    update: { label: 'Start-Up Companies & Tech Ventures' },
    create: { code: 'STARTUP', label: 'Start-Up Companies & Tech Ventures' },
  });

  await prisma.demoTemplate.upsert({
    where: { slug: 'saas-tech-platform' },
    update: { name: 'SaaS & Enterprise Tech Platform', industryTypeId: it.id },
    create: {
      name: 'SaaS & Enterprise Tech Platform',
      slug: 'saas-tech-platform',
      industryTypeId: it.id,
      sections: ['hero', 'about', 'products', 'pricing', 'faq', 'contact'],
      description: 'Modern B2B enterprise software layout with feature showcases, API docs, and lead capture',
    },
  });

  await prisma.demoTemplate.upsert({
    where: { slug: 'startup-launchpad' },
    update: { name: 'High-Growth Tech Startup', industryTypeId: startup.id },
    create: {
      name: 'High-Growth Tech Startup',
      slug: 'startup-launchpad',
      industryTypeId: startup.id,
      sections: ['hero', 'about', 'features', 'traction', 'faq', 'contact'],
      description: 'Modern, vibrant conversion-focused landing page for fast-growing startup ventures',
    },
  });

  console.log('Successfully registered IT_SECTOR and STARTUP industries & demo templates in database.');
  const all = await prisma.industryType.findMany({ orderBy: { label: 'asc' } });
  console.log('Industries in DB:', all.map(a => `${a.code} (${a.label})`));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
