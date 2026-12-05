// Public demo privacy: each browser only sees the demo bookings it made itself.
// The ids live in a signed cookie, so a visitor can't add someone else's id.
import type { Context } from 'hono'
import { getSignedCookie, setSignedCookie } from 'hono/cookie'
import type { AppEnv } from '../env'

const COOKIE = 'demo_ids'
const MAX_IDS = 20
const DAYS = 7 // demo bookings are purged after 7 days anyway

/** The demo booking ids this browser made. Empty if the cookie is missing, tampered with, or there's no secret. */
export async function demoIds(c: Context<AppEnv>): Promise<number[]> {
  if (!c.env.SESSION_SECRET) return []
  const value = await getSignedCookie(c, c.env.SESSION_SECRET, COOKIE)
  if (!value) return []
  return value
    .split('.')
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(-MAX_IDS)
}

/** Remembers a new demo booking for this browser. */
export async function rememberDemoId(c: Context<AppEnv>, id: number): Promise<void> {
  if (!c.env.SESSION_SECRET) return
  const ids = [...(await demoIds(c)).filter((n) => n !== id), id].slice(-MAX_IDS)
  await setSignedCookie(c, COOKIE, ids.join('.'), c.env.SESSION_SECRET, {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: DAYS * 86_400,
  })
}
