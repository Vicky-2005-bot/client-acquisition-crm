import { NextRequest } from 'next/server'
import { randomBytes } from 'crypto'
import { prisma } from '@/lib/db'
import { withApiHandler, jsonOk, ApiError } from '@/lib/api-handler'
import { bookAppointmentSchema } from '@/lib/validation/appointment'
import { getAvailableSlots, isSlotAvailable } from '@/lib/appointments/availability'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getEmailProvider } from '@/lib/email/provider'

export const POST = withApiHandler(async (req: NextRequest) => {
  const { allowed } = rateLimit(`book:${getClientIp(req)}`, 10, 60_000)
  if (!allowed) throw new ApiError('Too many requests', 429)

  const body = bookAppointmentSchema.parse(await req.json())
  const start = new Date(body.scheduledStartAt)

  const slots = await getAvailableSlots(21)
  if (!isSlotAvailable(start, slots)) {
    throw new ApiError('That slot is no longer available', 409)
  }

  let prospectId: string | undefined
  if (body.prospectSlug) {
    const proposal = await prisma.proposal.findUnique({ where: { slug: body.prospectSlug } })
    prospectId = proposal?.prospectId
  }

  const appointment = await prisma.appointment.create({
    data: {
      prospectId,
      bookingToken: randomBytes(16).toString('base64url'),
      name: body.name,
      institutionName: body.institutionName,
      email: body.email,
      phone: body.phone,
      scheduledStartAt: start,
      scheduledEndAt: new Date(start.getTime() + 30 * 60_000),
      timezone: body.timezone,
      purpose: body.purpose,
      status: 'PENDING',
    },
  })

  if (prospectId) {
    await prisma.prospect.update({ where: { id: prospectId }, data: { appointmentStatus: 'PENDING', crmStage: 'CONSULTATION_BOOKED' } })
  }

  const provider = await getEmailProvider()
  const adminEmail = 'vijayk68746@gmail.com'
  const when = start.toLocaleString('en-IN', { timeZone: body.timezone || 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' })

  // 1. Notify Vijay (Management)
  await provider.send({
    to: adminEmail,
    subject: `🚨 [NEW CONSULTATION BOOKING] ${body.name} - ${body.institutionName || 'Prospect'}`,
    html: `
      <h2>New Consultation Booking Confirmed</h2>
      <p>A new prospective client has scheduled an appointment on your platform:</p>
      <ul>
        <li><strong>Client Name:</strong> ${body.name}</li>
        <li><strong>Institution / Business:</strong> ${body.institutionName || 'Not specified'}</li>
        <li><strong>Email:</strong> <a href="mailto:${body.email}">${body.email}</a></li>
        <li><strong>Phone:</strong> ${body.phone || 'Not provided'}</li>
        <li><strong>Meeting Time:</strong> ${when} (${body.timezone || 'Asia/Kolkata'})</li>
        <li><strong>Primary Goal / Purpose:</strong> ${body.purpose || 'Website transformation and proposal review'}</li>
      </ul>
      <p>Direct WhatsApp link to client: ${body.phone ? `<a href="https://wa.me/${body.phone.replace(/[^0-9]/g, '')}">Chat on WhatsApp</a>` : 'Phone not provided'}</p>
    `,
    text: `New consultation booking from ${body.name} (${body.institutionName || ''}) for ${when}.\nEmail: ${body.email}\nPhone: ${body.phone || 'N/A'}\nPurpose: ${body.purpose}`,
  })

  // 2. Notify Client
  await provider.send({
    to: body.email,
    subject: `Consultation Confirmed: ${body.institutionName || 'Strategy Session'} with Vijay`,
    html: `
      <h2>Your Consultation Session is Confirmed!</h2>
      <p>Dear ${body.name},</p>
      <p>Thank you for scheduling a consultation with us. We have reserved your strategy session:</p>
      <p><strong>Scheduled Time:</strong> ${when} (${body.timezone || 'Asia/Kolkata'})</p>
      <p>If you need to contact Vijay directly before the meeting, feel free to reach out:</p>
      <ul>
        <li><strong>WhatsApp / Phone:</strong> <a href="tel:+917339195895">+91 7339195895</a></li>
        <li><strong>Direct Email:</strong> <a href="mailto:vijayk68746@gmail.com">vijayk68746@gmail.com</a></li>
      </ul>
      <p>We look forward to speaking with you!</p>
    `,
    text: `Thanks ${body.name}, your consultation is scheduled for ${when}.\nDirect contact: Vijay (+91 7339195895, vijayk68746@gmail.com).`,
  })

  return jsonOk({ id: appointment.id, bookingToken: appointment.bookingToken }, { status: 201 })
})
