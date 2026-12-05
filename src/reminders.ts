import type { Env } from './env'
import { formatDateTime } from './lib/time'
import { deliver } from './services/messages'

// Free plan allows 50 subrequests per invocation; keep a safety margin.
const MAX_PER_RUN = 40

type DueRow = {
  id: number
  clinic_id: number
  patient_name: string
  patient_phone: string
  starts_at: string
  customer_timezone: string | null
  clinic_name: string
  clinic_timezone: string
  clinic_plan: string
}

/** Sends reminders for appointments starting 23–25 hours from now. */
export async function runReminderJob(env: Env): Promise<Record<string, number>> {
  const now = Date.now()
  const from = new Date(now + 23 * 3600_000).toISOString()
  const to = new Date(now + 25 * 3600_000).toISOString()

  const { results } = await env.DB.prepare(
    `SELECT a.id, a.clinic_id, a.patient_name, a.patient_phone, a.starts_at, a.customer_timezone,
            c.name AS clinic_name, c.timezone AS clinic_timezone, c.plan AS clinic_plan
       FROM appointments a JOIN clinics c ON c.id = a.clinic_id
      WHERE a.status IN ('booked','confirmed')
        AND a.reminder_sent_at IS NULL
        AND a.starts_at BETWEEN ? AND ?
        AND c.active = 1
      ORDER BY a.starts_at
      LIMIT ?`,
  )
    .bind(from, to, MAX_PER_RUN)
    .all<DueRow>()

  const counts: Record<string, number> = {}
  for (const row of results) {
    // Show the time in the customer's own zone (students abroad), with the zone name.
    const when = formatDateTime(row.starts_at, row.customer_timezone ?? row.clinic_timezone, true)
    const status = await deliver(env, {
      businessId: row.clinic_id,
      appointmentId: row.id,
      kind: 'reminder',
      to: row.patient_phone,
      template: 'appointment_reminder',
      params: [row.patient_name, row.clinic_name, when],
      isDemo: row.clinic_plan === 'demo',
    })
    counts[status] = (counts[status] ?? 0) + 1
  }
  return counts
}

/** Deletes demo bookings (and their message log) older than 7 days, so the demo stays tidy. */
export async function purgeOldDemoBookings(env: Env): Promise<void> {
  const cutoff = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const demo = `SELECT a.id FROM appointments a JOIN clinics c ON c.id = a.clinic_id
                 WHERE c.plan = 'demo' AND a.starts_at < ?`
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM message_log WHERE appointment_id IN (${demo})`).bind(cutoff),
    env.DB.prepare(`DELETE FROM appointments WHERE id IN (${demo})`).bind(cutoff),
  ])
}
