// Per-IP limits using Cloudflare's rate limiting binding (free on Workers).
import type { Context } from 'hono'
import type { AppEnv } from '../env'

/** True when this IP has gone over `limiter`'s limit. Without the binding (e.g. some local runs) nothing is limited. */
export async function tooManyRequests(c: Context<AppEnv>, limiter: RateLimit | undefined): Promise<boolean> {
  if (!limiter) return false
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown'
  const { success } = await limiter.limit({ key: ip })
  return !success
}
