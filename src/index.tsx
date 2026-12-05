// Routes. Handlers stay thin: they read input, call a service in src/services/,
// and render a view from src/views/.
import { Hono, type Context } from 'hono'
import { csrf } from 'hono/csrf'
import { secureHeaders } from 'hono/secure-headers'
import type { AppEnv, Env } from './env'
import { DUMMY_HASH, endSession, requireStaff, startSession, verifyPassword } from './lib/auth'
import { demoIds, rememberDemoId } from './lib/demoVisitor'
import { tooManyRequests } from './lib/rateLimit'
import { formatDateTime } from './lib/time'
import { purgeOldDemoBookings, runReminderJob } from './reminders'
import {
  STAFF_STATUSES,
  createBooking,
  listUpcoming,
  monthlyUsage,
  setStatus,
  type StaffStatus,
} from './services/appointments'
import { findBusinessById, findBusinessBySlug, findService, listServices, type Business } from './services/businesses'
import { deliver, type DeliveryStatus } from './services/messages'
import { freeSlots } from './services/slots'
import { FAVICON_SVG } from './views/logo'
import { BOOKING_JS, BookedPage, BookingPage, type Lang } from './views/booking'
import HEADING_FONT from './assets/schibsted-grotesk.woff2'
import { DashboardPage, LoginPage, UsagePage } from './views/dashboard'
import { LandingPage } from './views/landing'
import { handleWebhook, verifySignature } from './webhook'
import { previewTemplate } from './whatsapp'

const app = new Hono<AppEnv>()

// Security headers on every response. Scripts may only come from this site (no inline
// scripts), pages can't be framed, and browsers stick to HTTPS.
app.use(
  '*',
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      objectSrc: ["'none'"],
    },
    strictTransportSecurity: 'max-age=31536000; includeSubDomains',
    referrerPolicy: 'strict-origin-when-cross-origin',
    permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
  }),
)

// Rejects cross-site form posts (the webhook posts JSON, which this doesn't touch).
app.use('*', csrf())

// Logged-in and demo dashboards are never cached or indexed.
app.use('/dashboard/*', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
  c.header('X-Robots-Tag', 'noindex')
})
app.use('/demo/dashboard', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
  c.header('X-Robots-Tag', 'noindex')
})

// ── Static assets ─────────────────────────────────────────────────────────
const asset = (body: string | ArrayBuffer, type: string, maxAge = 3600) => (c: Context<AppEnv>) =>
  c.body(body, 200, { 'Content-Type': type, 'Cache-Control': `public, max-age=${maxAge}` })
app.get('/assets/booking.js', asset(BOOKING_JS, 'text/javascript; charset=utf-8'))
app.get('/assets/schibsted-grotesk.woff2', asset(HEADING_FONT, 'font/woff2', 2592000))
app.get('/favicon.svg', asset(FAVICON_SVG, 'image/svg+xml'))
app.get('/favicon.ico', (c) => c.redirect('/favicon.svg', 301))
app.get('/robots.txt', asset('User-agent: *\nDisallow: /dashboard\nDisallow: /demo/dashboard\nDisallow: /login\n', 'text/plain'))

const isDemo = (env: Env, b: Business) => b.plan === 'demo' || b.slug === env.DEMO_SLUG

/** Demo only: `?as=Ali's Academy` shows a prospect's own business name on the demo (see demo-call-script). */
function demoAs(c: Context<AppEnv>, fromForm?: unknown): string {
  const raw = (typeof fromForm === 'string' ? fromForm : c.req.query('as')) ?? ''
  const s = raw.trim().replace(/\s+/g, ' ').slice(0, 40)
  return /^[\p{L}\p{N} '&.,\-]+$/u.test(s) ? s : ''
}

/** Customer-facing language: `?lang=ur` (or the hidden form field) shows Urdu, otherwise English. */
function langOf(c: Context<AppEnv>, fromForm?: unknown): Lang {
  return (typeof fromForm === 'string' ? fromForm : c.req.query('lang')) === 'ur' ? 'ur' : 'en'
}

// ── Website ───────────────────────────────────────────────────────────────
app.get('/', (c) =>
  c.html(<LandingPage brand={c.env.BRAND_NAME} whatsapp={c.env.CONTACT_WHATSAPP} demoSlug={c.env.DEMO_SLUG} />),
)
app.get('/demo', (c) => c.redirect(`/book/${c.env.DEMO_SLUG}`))

// ── Booking ───────────────────────────────────────────────────────────────
app.get('/book/:slug', async (c) => {
  const business = await findBusinessBySlug(c.env.DB, c.req.param('slug'))
  if (!business) return c.notFound()
  const demo = isDemo(c.env, business)
  const as = demo ? demoAs(c) : ''
  return c.html(
    <BookingPage
      brand={c.env.BRAND_NAME}
      business={business}
      displayName={as || business.name}
      services={await listServices(c.env.DB, business.id)}
      isDemo={demo}
      demoAs={as}
      lang={langOf(c)}
    />,
  )
})

app.get('/api/:slug/slots', async (c) => {
  const business = await findBusinessBySlug(c.env.DB, c.req.param('slug'))
  if (!business) return c.json({ error: 'not found' }, 404)
  const service = await findService(c.env.DB, business.id, Number(c.req.query('service')))
  if (!service) return c.json({ error: 'unknown service' }, 400)
  const date = c.req.query('date') ?? ''
  const slots = await freeSlots(c.env.DB, business, service, date)
  return c.json({ date, timezone: business.timezone, slots })
})

app.post('/book/:slug', async (c) => {
  if (await tooManyRequests(c, c.env.BOOKING_LIMITER)) {
    return c.text('Too many bookings from your connection. Please wait a minute and try again.', 429)
  }
  const business = await findBusinessBySlug(c.env.DB, c.req.param('slug'))
  if (!business) return c.notFound()
  const body = await c.req.parseBody()
  const demo = isDemo(c.env, business)
  const as = demo ? demoAs(c, body.as) : ''
  const lang = langOf(c, body.lang)
  const displayName = as || business.name
  const services = await listServices(c.env.DB, business.id)
  const form = {
    serviceId: Number(body.service_id),
    date: String(body.date ?? ''),
    name: String(body.name ?? ''),
    phone: String(body.phone ?? ''),
  }
  const service = services.find((s) => s.id === form.serviceId)
  const showError = (error: string) =>
    c.html(
      <BookingPage
        brand={c.env.BRAND_NAME}
        business={business}
        displayName={displayName}
        services={services}
        isDemo={demo}
        demoAs={as}
        lang={lang}
        form={form}
        error={error}
      />,
      422,
    )
  if (!service) return showError('Please choose a service.')

  const result = await createBooking(c.env.DB, business, service, {
    serviceId: service.id,
    date: form.date,
    start: String(body.start ?? ''),
    name: form.name,
    phone: form.phone,
    customerTimezone: String(body.customer_timezone ?? ''),
  })
  if (!result.ok) return showError(result.error)
  if (demo) await rememberDemoId(c, result.appointmentId)

  const name = result.name
  const params = [name, displayName, formatDateTime(result.startsAt, result.customerTimezone, true)]
  const status = await deliver(c.env, {
    businessId: business.id,
    appointmentId: result.appointmentId,
    kind: 'confirmation',
    to: result.phone,
    template: 'appointment_confirmation',
    params,
    isDemo: demo,
  })

  return c.html(
    <BookedPage
      brand={c.env.BRAND_NAME}
      business={business}
      displayName={displayName}
      serviceName={service.name}
      customerName={name}
      startsAt={result.startsAt}
      customerTimezone={result.customerTimezone}
      isDemo={demo}
      demoAs={as}
      lang={lang}
      messagePreview={previewTemplate('appointment_confirmation', params)}
      deliveryNote={deliveryNote(status, demo, lang)}
    />,
  )
})

function deliveryNote(status: DeliveryStatus, demo: boolean, lang: Lang): string {
  const ur = lang === 'ur'
  switch (status) {
    case 'sent':
      return ur
        ? 'یہ پیغام ابھی آپ کے واٹس ایپ پر بھیج دیا گیا ہے۔ ایک دن پہلے یاد دہانی بھی آئے گی۔'
        : 'Sent to your WhatsApp just now. You will also get a reminder the day before.'
    case 'skipped_no_credentials':
      if (demo) return "WhatsApp isn't connected to this demo yet, so this is a preview of the message you'd receive."
      return ur
        ? 'آپ کی بکنگ محفوظ ہو گئی ہے۔ اس ادارے کے واٹس ایپ پیغامات ابھی شروع نہیں ہوئے۔'
        : 'Your booking is saved. WhatsApp messages are not switched on for this business yet.'
    case 'skipped_demo_cap':
      return 'The demo has sent its real messages for today, so this is a preview of the message.'
    case 'failed':
      return ur
        ? 'آپ کی بکنگ محفوظ ہو گئی ہے، لیکن واٹس ایپ پیغام ابھی نہیں بھیجا جا سکا۔'
        : "Your booking is saved, but the WhatsApp message couldn't be sent right now."
  }
}

// ── Public demo dashboard (demo business only, no login, phone numbers masked) ──
async function demoBusiness(env: Env): Promise<Business | null> {
  const b = await findBusinessBySlug(env.DB, env.DEMO_SLUG)
  return b && isDemo(env, b) ? b : null
}

app.get('/demo/dashboard', async (c) => {
  const business = await demoBusiness(c.env)
  if (!business) return c.notFound()
  const as = demoAs(c)
  return c.html(
    <DashboardPage
      brand={c.env.BRAND_NAME}
      business={business}
      displayName={as || business.name}
      appointments={await listUpcoming(c.env.DB, business, { onlyIds: await demoIds(c) })}
      mode="demo"
      demoAs={as}
    />,
  )
})

app.post('/demo/dashboard/appointments/:id/status', async (c) => {
  const business = await demoBusiness(c.env)
  if (!business) return c.notFound()
  const status = String((await c.req.parseBody()).status ?? '')
  const id = Number(c.req.param('id'))
  // A visitor can only change the demo bookings they made themselves.
  if (STAFF_STATUSES.includes(status as StaffStatus) && (await demoIds(c)).includes(id)) {
    await setStatus(c.env.DB, business.id, id, status as StaffStatus)
  }
  const as = demoAs(c)
  return c.redirect(`/demo/dashboard${as ? `?as=${encodeURIComponent(as)}` : ''}`)
})

// ── Staff login ───────────────────────────────────────────────────────────
app.get('/login', (c) => c.html(<LoginPage brand={c.env.BRAND_NAME} />))

app.post('/login', async (c) => {
  if (!c.env.SESSION_SECRET) return c.text('Staff login is not set up: SESSION_SECRET is missing.', 503)
  if (await tooManyRequests(c, c.env.LOGIN_LIMITER)) {
    return c.html(
      <LoginPage brand={c.env.BRAND_NAME} error="Too many login attempts. Please wait a minute and try again." />,
      429,
    )
  }
  const body = await c.req.parseBody()
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  const user = await c.env.DB.prepare('SELECT id, password_hash FROM staff_users WHERE email = ?')
    .bind(email)
    .first<{ id: number; password_hash: string }>()
  // Unknown emails still run a hash check, so response time doesn't reveal which emails exist.
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH)
  if (!user || !ok) {
    return c.html(<LoginPage brand={c.env.BRAND_NAME} email={email} error="Wrong email or password." />, 401)
  }
  await startSession(c, user.id)
  return c.redirect('/dashboard')
})

app.post('/logout', (c) => {
  endSession(c)
  return c.redirect('/login')
})

// ── Staff dashboard ───────────────────────────────────────────────────────
app.use('/dashboard', requireStaff)
app.use('/dashboard/*', requireStaff)

async function staffBusiness(c: Context<AppEnv>): Promise<Business | null> {
  return findBusinessById(c.env.DB, c.get('staff')!.clinicId)
}

app.get('/dashboard', async (c) => {
  const business = await staffBusiness(c)
  if (!business) return c.text('Your business is not active.', 403)
  return c.html(
    <DashboardPage
      brand={c.env.BRAND_NAME}
      business={business}
      displayName={business.name}
      appointments={await listUpcoming(c.env.DB, business)}
      mode="staff"
      demoAs=""
      staffEmail={c.get('staff')!.email}
    />,
  )
})

app.post('/dashboard/appointments/:id/status', async (c) => {
  const status = String((await c.req.parseBody()).status ?? '')
  if (STAFF_STATUSES.includes(status as StaffStatus)) {
    await setStatus(c.env.DB, c.get('staff')!.clinicId, Number(c.req.param('id')), status as StaffStatus)
  }
  return c.redirect('/dashboard')
})

app.get('/dashboard/usage', async (c) => {
  const business = await staffBusiness(c)
  if (!business) return c.text('Your business is not active.', 403)
  return c.html(<UsagePage business={business} rows={await monthlyUsage(c.env.DB, business.id)} />)
})

// ── WhatsApp webhook ──────────────────────────────────────────────────────
app.get('/webhooks/wa', (c) => {
  const mode = c.req.query('hub.mode')
  const token = c.req.query('hub.verify_token')
  const challenge = c.req.query('hub.challenge')
  if (c.env.WA_VERIFY_TOKEN && mode === 'subscribe' && token === c.env.WA_VERIFY_TOKEN && challenge) {
    return c.text(challenge)
  }
  return c.text('forbidden', 403)
})

app.post('/webhooks/wa', async (c) => {
  if (!c.env.WA_APP_SECRET) return c.text('webhook not configured', 503)
  const raw = await c.req.text()
  if (!(await verifySignature(c.env.WA_APP_SECRET, raw, c.req.header('X-Hub-Signature-256')))) {
    return c.text('bad signature', 401)
  }
  await handleWebhook(c.env, JSON.parse(raw))
  return c.text('ok')
})

app.get('/health', (c) => c.json({ ok: true }))

export default {
  fetch: app.fetch,
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      (async () => {
        console.log('reminder job', await runReminderJob(env))
        // Once an hour (the first 5-minute run), tidy old demo bookings.
        if (new Date(controller.scheduledTime).getUTCMinutes() < 5) await purgeOldDemoBookings(env)
      })(),
    )
  },
} satisfies ExportedHandler<Env>
