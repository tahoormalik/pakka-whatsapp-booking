export type Env = {
  DB: D1Database
  // Per-IP rate limits (wrangler.jsonc "ratelimits"). Optional so tests without them still run.
  LOGIN_LIMITER?: RateLimit
  BOOKING_LIMITER?: RateLimit

  // vars (wrangler.jsonc)
  BRAND_NAME: string
  CONTACT_WHATSAPP: string
  DEMO_SLUG: string
  DEMO_DAILY_SEND_CAP: string

  // secrets (wrangler secret put / .dev.vars). All optional so the demo runs without them.
  WA_TOKEN?: string
  WA_PHONE_NUMBER_ID?: string
  WA_VERIFY_TOKEN?: string
  WA_APP_SECRET?: string
  SESSION_SECRET?: string
}

export type AppEnv = {
  Bindings: Env
  Variables: { staff?: { id: number; clinicId: number; email: string } }
}
