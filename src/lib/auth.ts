// Staff login: PBKDF2 password hashes and a signed session cookie.
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie'
import type { AppEnv } from '../env'

const COOKIE = 'sid'
const SESSION_DAYS = 14
// Workers caps PBKDF2 at 100k iterations; 50k keeps a login well inside the
// Free plan's 10 ms CPU budget. Must match scripts/hash-password.mjs.
const ITERATIONS = 50_000

const b64 = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const unb64 = (s: string) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0))

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
}

/** A valid hash of a random password. Login checks unknown emails against it so timing reveals nothing. */
export const DUMMY_HASH = 'pbkdf2$50000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='

/** Hash format: pbkdf2$<iterations>$<salt b64>$<hash b64> */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(await pbkdf2(password, salt, ITERATIONS))}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split('$')
  if (scheme !== 'pbkdf2' || !iter || !salt || !hash) return false
  const actual = new Uint8Array(await pbkdf2(password, unb64(salt), Number(iter)))
  const expected = unb64(hash)
  if (actual.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i]
  return diff === 0
}

export async function startSession(c: Context<AppEnv>, staffId: number): Promise<void> {
  const expires = Date.now() + SESSION_DAYS * 86_400_000
  await setSignedCookie(c, COOKIE, `${staffId}.${expires}`, c.env.SESSION_SECRET!, {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_DAYS * 86_400,
  })
}

export function endSession(c: Context<AppEnv>): void {
  deleteCookie(c, COOKIE, { path: '/', secure: true })
}

/** Loads the logged-in staff user into c.var.staff, or redirects to /login. */
export const requireStaff: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.env.SESSION_SECRET) return c.text('Staff login is not set up: SESSION_SECRET is missing.', 503)
  const value = await getSignedCookie(c, c.env.SESSION_SECRET, COOKIE)
  const [id, expires] = (value || '').split('.').map(Number)
  if (!id || !expires || expires < Date.now()) return c.redirect('/login')
  const staff = await c.env.DB.prepare('SELECT id, clinic_id, email FROM staff_users WHERE id = ?')
    .bind(id)
    .first<{ id: number; clinic_id: number; email: string }>()
  if (!staff) return c.redirect('/login')
  c.set('staff', { id: staff.id, clinicId: staff.clinic_id, email: staff.email })
  await next()
}
