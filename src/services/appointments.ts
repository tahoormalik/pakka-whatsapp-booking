// Creating and listing appointments.
import type { Business, Service } from './businesses'
import { freeSlots } from './slots'
import { addDays, isValidTimeZone, localToUtc, todayIn } from '../lib/time'

export type BookingInput = {
  serviceId: number
  date: string // YYYY-MM-DD, business local
  start: string // UTC ISO of the chosen slot
  name: string
  phone: string
  customerTimezone: string
}

export type BookingResult =
  | { ok: true; appointmentId: number; startsAt: string; customerTimezone: string; name: string; phone: string }
  | { ok: false; error: string }

/** Normalises a phone number to E.164 ("+923001234567"), or null if it doesn't look valid. */
export function toE164(raw: string): string | null {
  let p = raw.trim().replace(/[\s\-().]/g, '')
  if (p.startsWith('00')) p = '+' + p.slice(2)
  return /^\+[1-9]\d{7,14}$/.test(p) ? p : null
}

export async function createBooking(
  db: D1Database,
  business: Business,
  service: Service,
  input: BookingInput,
): Promise<BookingResult> {
  const name = input.name.trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 80) return { ok: false, error: 'Please enter your name.' }

  const phone = toE164(input.phone)
  if (!phone) return { ok: false, error: 'Please enter your WhatsApp number with country code, e.g. +44 7700 900123.' }

  const customerTz = isValidTimeZone(input.customerTimezone) ? input.customerTimezone : business.timezone

  // The chosen slot must still be free (recomputed server-side).
  const slots = await freeSlots(db, business, service, input.date)
  const slot = slots.find((s) => s.start === input.start)
  if (!slot) return { ok: false, error: 'Sorry, that time was just taken. Please pick another.' }

  const startMs = Date.parse(slot.start)
  const endIso = new Date(startMs + service.duration_min * 60_000).toISOString()
  // Insert only if nothing overlapping was booked in the meantime (guards double booking).
  const res = await db
    .prepare(
      `INSERT INTO appointments (clinic_id, service_id, patient_name, patient_phone, starts_at, customer_timezone)
       SELECT ?, ?, ?, ?, ?, ?
        WHERE NOT EXISTS (
          SELECT 1 FROM appointments a LEFT JOIN services s ON s.id = a.service_id
           WHERE a.clinic_id = ? AND a.status IN ('booked','confirmed')
             AND a.starts_at < ?
             AND a.starts_at >= ?
             AND unixepoch(a.starts_at) + COALESCE(s.duration_min, 30) * 60 > unixepoch(?)
        )`,
    )
    .bind(
      business.id,
      service.id,
      name,
      phone,
      slot.start,
      customerTz,
      business.id,
      endIso,
      new Date(startMs - 86_400_000).toISOString(),
      slot.start,
    )
    .run()
  if (!res.meta.changes) return { ok: false, error: 'Sorry, that time was just taken. Please pick another.' }

  return {
    ok: true,
    appointmentId: Number(res.meta.last_row_id),
    startsAt: slot.start,
    customerTimezone: customerTz,
    name,
    phone,
  }
}

export type AppointmentRow = {
  id: number
  service_name: string | null
  patient_name: string
  patient_phone: string
  starts_at: string
  customer_timezone: string | null
  status: string
  confirmation_sent_at: string | null
  reminder_sent_at: string | null
  confirmation_status: string | null
  reminder_status: string | null
}

/** Appointments from the start of today (business time) for the next `days` days. */
/** Upcoming bookings for the next `days` days. `onlyIds` limits the list (the public demo shows a visitor only their own). */
export async function listUpcoming(
  db: D1Database,
  business: Business,
  opts: { days?: number; onlyIds?: number[] } = {},
): Promise<AppointmentRow[]> {
  const days = opts.days ?? 30
  const ids = opts.onlyIds
  if (ids && ids.length === 0) return []
  const idFilter = ids ? `AND a.id IN (${ids.map(() => '?').join(',')})` : ''
  const today = todayIn(business.timezone)
  const from = localToUtc(today, '00:00', business.timezone).toISOString()
  const to = localToUtc(addDays(today, days + 1), '00:00', business.timezone).toISOString()
  const { results } = await db
    .prepare(
      `SELECT a.id, s.name AS service_name, a.patient_name, a.patient_phone, a.starts_at, a.customer_timezone,
              a.status, a.confirmation_sent_at, a.reminder_sent_at,
              (SELECT status FROM message_log m WHERE m.appointment_id = a.id AND m.kind = 'confirmation'
                ORDER BY m.id DESC LIMIT 1) AS confirmation_status,
              (SELECT status FROM message_log m WHERE m.appointment_id = a.id AND m.kind = 'reminder'
                ORDER BY m.id DESC LIMIT 1) AS reminder_status
         FROM appointments a LEFT JOIN services s ON s.id = a.service_id
        WHERE a.clinic_id = ? AND a.starts_at >= ? AND a.starts_at < ? ${idFilter}
        ORDER BY a.starts_at
        LIMIT 300`,
    )
    .bind(business.id, from, to, ...(ids ?? []))
    .all<AppointmentRow>()
  return results
}

export const STAFF_STATUSES = ['confirmed', 'completed', 'no_show', 'cancelled'] as const
export type StaffStatus = (typeof STAFF_STATUSES)[number]

export async function setStatus(db: D1Database, businessId: number, id: number, status: StaffStatus): Promise<boolean> {
  const res = await db
    .prepare('UPDATE appointments SET status = ? WHERE id = ? AND clinic_id = ?')
    .bind(status, id, businessId)
    .run()
  return res.meta.changes > 0
}

export type UsageRow = { kind: string; status: string | null; n: number; cost: number }

/** Messages logged this calendar month (UTC), grouped by kind and status. */
export async function monthlyUsage(db: D1Database, businessId: number): Promise<UsageRow[]> {
  const { results } = await db
    .prepare(
      `SELECT kind, status, COUNT(*) AS n, ROUND(SUM(cost_usd), 4) AS cost
         FROM message_log
        WHERE clinic_id = ? AND created_at >= datetime('now', 'start of month')
        GROUP BY kind, status ORDER BY kind, status`,
    )
    .bind(businessId)
    .all<UsageRow>()
  return results
}
