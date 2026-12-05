// Time zone helpers. All times are stored in UTC (ISO 8601); these convert
// between a business's (or customer's) local wall-clock time and UTC using the
// built-in Intl API, so no date library is needed.

/** True if `tz` is a valid IANA time zone name such as "Europe/London". */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

type Parts = { year: number; month: number; day: number; hour: number; minute: number; second: number }

function partsIn(tz: string, date: Date): Parts {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const p: Record<string, string> = {}
  for (const { type, value } of dtf.formatToParts(date)) p[type] = value
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    second: Number(p.second),
  }
}

/** Offset of `tz` from UTC at `date`, in milliseconds (e.g. +5h for Asia/Karachi). */
function offsetMs(tz: string, date: Date): number {
  const p = partsIn(tz, date)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(date.getTime() / 1000) * 1000
}

/** Converts a local date ("2026-12-05") + time ("17:30") in `tz` to a UTC Date. Handles DST. */
export function localToUtc(ymd: string, hhmm: string, tz: string): Date {
  const [y, m, d] = ymd.split('-').map(Number)
  const [h, mi] = hhmm.split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, h, mi)
  const first = offsetMs(tz, new Date(guess))
  let utc = guess - first
  const second = offsetMs(tz, new Date(utc))
  if (second !== first) utc = guess - second
  return new Date(utc)
}

/** Today's date ("YYYY-MM-DD") in `tz`. */
export function todayIn(tz: string, now = new Date()): string {
  const p = partsIn(tz, now)
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
}

/** Adds whole days to a "YYYY-MM-DD" date. */
export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Weekday (0 = Sunday … 6 = Saturday) of a "YYYY-MM-DD" date. */
export function weekdayOf(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

/** "HH:MM" → minutes since midnight. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Minutes since midnight → "HH:MM". */
export function fromMinutes(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
}

/** "Sat 5 Dec, 5:30 pm" in `tz`; add the zone name ("GMT+5") when `withZone`. */
export function formatDateTime(isoUtc: string, tz: string, withZone = false): string {
  return new Date(isoUtc).toLocaleString('en-GB', {
    timeZone: tz,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    ...(withZone ? { timeZoneName: 'short' as const } : {}),
  })
}

/** "5:30 pm" in `tz`. */
export function formatTime(isoUtc: string, tz: string): string {
  return new Date(isoUtc).toLocaleTimeString('en-GB', {
    timeZone: tz,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

/** "Saturday 5 December" for a "YYYY-MM-DD" date. */
export function formatDay(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}
