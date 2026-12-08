import { prisma } from '@/lib/db'
import { EmptyState } from '@/components/ui'
import { AppointmentsTable } from '@/components/appointments/appointments-table'

export const dynamic = 'force-dynamic'

export default async function AppointmentsPage() {
  const appointments = await prisma.appointment.findMany({
    orderBy: { scheduledStartAt: 'asc' },
    include: { prospect: { select: { institutionName: true } } },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Appointments</h1>
        <p className="text-sm text-slate-500">Consultation bookings from public proposal pages.</p>
      </div>
      {appointments.length === 0 ? (
        <EmptyState title="No appointments yet" />
      ) : (
        <AppointmentsTable appointments={JSON.parse(JSON.stringify(appointments))} />
      )}
    </div>
  )
}
