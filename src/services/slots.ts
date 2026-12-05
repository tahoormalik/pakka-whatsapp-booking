// Free-slot calculation for one business, one service, one local day.
import type { Business, Service } from './businesses'
import { addDays, fromMinutes, localToUtc, todayIn, toMinutes, weekdayOf } from '../lib/time'

/** How far ahead customers can book. */
export const BOOKING_WINDOW_DAYS = 30
/** No bookings closer than this to now. */
const MIN_NOTICE_MS = 30 * 60_000

export type Slot = { start: string; local: string } // start = UTC ISO, local = "HH:MM" business time

type AvailabilityRow = { start_time: string; end_time: string; slot_min: number }
type BusyRow = { starts_at: string; duration_min: number | null }

/** Is `ymd` a date customers may book (today … today + window, in the business's zone)? */
export function isBookableDate(business: Business, ymd: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false
  const today = todayIn(business.timezone, now)
  return ymd >= today && ymd <= addDays(today, BOOKING_WINDOW_DAYS)
}

export async function freeSlots(
  db: D1Database,
  business: Business,
  service: Service,
  ymd: string,
  now = new Date(),
): Promise<Slot[]> {
  if (!isBookableDate(business, ymd, now)) return []

  const { results: hours } = await db
    .prepare('SELECT start_time, end_time, slot_min FROM availability WHERE clinic_id = ? AND weekday = ?')
    .bind(business.id, weekdayOf(ymd))
    .all<AvailabilityRow>()
  if (hours.length === 0) return []

  // Every slot that fits the service inside opening hours.
  const candidates: Slot[] = []
  for (const h of hours) {
    const end = toMinutes(h.end_time)
    for (let m = toMinutes(h.start_time); m + service.duration_min <= end; m += h.slot_min) {
      const local = fromMinutes(m)
      candidates.push({ start: localToUtc(ymd, local, business.timezone).toISOString(), local })
    }
  }
  if (candidates.length === 0) return []

  // Existing bookings that could overlap (a day of margin either side covers any duration).
  const windowFrom = new Date(Date.parse(candidates[0].start) - 86_400_000).toISOString()
  const windowTo = new Date(Date.parse(candidates[candidates.length - 1].start) + 86_400_000).toISOString()
  const { results: busy } = await db
    .prepare(
      `SELECT a.starts_at, s.duration_min
         FROM appointments a LEFT JOIN services s ON s.id = a.service_id
        WHERE a.clinic_id = ? AND a.status IN ('booked','confirmed') AND a.starts_at BETWEEN ? AND ?`,
    )
    .bind(business.id, windowFrom, windowTo)
    .all<BusyRow>()
  const busyRanges = busy.map((b) => {
    const s = Date.parse(b.starts_at)
    return [s, s + (b.duration_min ?? 30) * 60_000] as const
  })

  const earliest = now.getTime() + MIN_NOTICE_MS
  return candidates.filter((c) => {
    const s = Date.parse(c.start)
    const e = s + service.duration_min * 60_000
    if (s < earliest) return false
    return !busyRanges.some(([bs, be]) => s < be && e > bs)
  })
}
