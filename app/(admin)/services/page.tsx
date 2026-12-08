import { prisma } from '@/lib/db'
import { Card } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'
import { CreateServiceForm } from '@/components/commerce/create-service-form'

export const dynamic = 'force-dynamic'

export default async function ServicesPage() {
  const services = await prisma.service.findMany({ where: { isActive: true }, orderBy: { price: 'asc' } })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Service Packages</h1>
        <p className="text-sm text-slate-500">Configurable offerings recommended on proposals.</p>
      </div>

      <CreateServiceForm />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {services.map((s) => (
          <Card key={s.id}>
            <h3 className="font-semibold text-slate-900">{s.name}</h3>
            <p className="mt-1 text-2xl font-semibold text-brand-700">{formatCurrency(Number(s.price), s.currency)}</p>
            {s.maintenanceFee && <p className="text-xs text-slate-500">+{formatCurrency(Number(s.maintenanceFee), s.currency)}/mo maintenance</p>}
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {(s.featuresJson as string[]).map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
            {s.deliveryEstimateDays && <p className="mt-2 text-xs text-slate-400">~{s.deliveryEstimateDays} days delivery</p>}
          </Card>
        ))}
      </div>
    </div>
  )
}
