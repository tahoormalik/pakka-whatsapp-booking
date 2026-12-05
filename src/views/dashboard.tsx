// Business dashboard (staff) and its public demo twin, plus login and usage pages.
import type { Business } from '../services/businesses'
import type { AppointmentRow, UsageRow } from '../services/appointments'
import { formatDay, formatTime, todayIn } from '../lib/time'
import { Layout } from './layout'

const css = `
.dash{padding-top:28px;padding-bottom:56px}
.dash-head{display:grid;gap:18px;align-items:end;margin:6px 0 26px}
.dash-head h1{font-size:clamp(30px,5vw,44px);line-height:1.05}
.dash-head .tzn{font-size:14px;color:var(--muted);margin:8px 0 0}
.counts{display:flex;gap:28px;align-items:end}
.count b{display:block;font:800 40px/1 var(--display);letter-spacing:-.03em}
.count span{font-size:14px;color:var(--muted)}
@media(min-width:760px){.dash-head{grid-template-columns:1fr auto}}
.day{margin-top:28px}
.day h2{font-size:17px;margin:0 0 10px;display:flex;gap:10px;align-items:baseline}
.day h2 .today{color:var(--rani)}
.sheet{background:var(--card);border-radius:14px;box-shadow:0 1px 0 var(--line);overflow:hidden}
.appt{display:grid;grid-template-columns:76px minmax(0,1fr);gap:4px 16px;padding:16px 18px;border-top:1px solid var(--line-2)}
.appt:first-child{border-top:0}
.appt .t{font:800 18px/1.15 var(--display);letter-spacing:-.02em;white-space:nowrap}
.appt .t small{white-space:normal}
.appt .msgs .chip{white-space:normal}
@media(min-width:760px){.appt .t{font-size:21px}}
.appt .t small{display:block;font:500 12px/1.35 var(--body);letter-spacing:0;color:var(--muted);margin-top:5px}
.appt .name{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.appt .name strong{font-size:17px}
.appt .sub{font-size:14px;color:var(--muted);margin-top:2px}
.appt .msgs{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.appt .actions{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:2px;margin:6px 0 0 -8px}
.appt .actions form{margin:0}
.appt.dim .t,.appt.dim .name strong{color:var(--muted)}
@media(min-width:760px){.appt{grid-template-columns:96px minmax(0,1fr) auto}.appt .actions{grid-column:auto;align-self:center;margin:0}}
.empty{padding:28px 22px;text-align:center}
.empty p{color:var(--muted)}
`

const STATUS_BADGE: Record<string, string> = {
  booked: '',
  confirmed: 'pakka',
  completed: 'ok',
  cancelled: 'bad',
  no_show: 'warn',
}
const STATUS_LABEL: Record<string, string> = {
  booked: 'Booked',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
}

function MessageBadge(props: { label: string; status: string | null; pending: string }) {
  const s = props.status
  if (!s) return <span class="chip">{props.label}: {props.pending}</span>
  if (s === 'sent' || s === 'delivered' || s === 'read')
    return <span class="chip ok">{props.label} {s}</span>
  if (s === 'skipped_no_credentials')
    return <span class="chip" title="WhatsApp is not connected yet, so nothing was sent">{props.label}: not sent (no WhatsApp yet)</span>
  if (s === 'skipped_demo_cap') return <span class="chip warn">{props.label}: demo daily limit reached</span>
  return <span class="chip bad">{props.label} {s}</span>
}

/** "+44 7700 900123" → "+44 •••• ••0123" on the public demo, so visitors can't read each other's numbers. */
function maskPhone(phone: string): string {
  return phone.slice(0, 3) + ' •••• ' + '••' + phone.slice(-4)
}

export function DashboardPage(props: {
  brand: string
  business: Business
  displayName: string
  appointments: AppointmentRow[]
  mode: 'staff' | 'demo'
  demoAs: string
  staffEmail?: string
  flash?: string
}) {
  const { business, mode } = props
  const tz = business.timezone
  const base = mode === 'demo' ? '/demo/dashboard' : '/dashboard'
  const asQuery = props.demoAs ? `?as=${encodeURIComponent(props.demoAs)}` : ''
  const today = todayIn(tz)

  // Group by local day.
  const days = new Map<string, AppointmentRow[]>()
  for (const a of props.appointments) {
    const day = todayIn(tz, new Date(a.starts_at))
    if (!days.has(day)) days.set(day, [])
    days.get(day)!.push(a)
  }
  const todayCount = (days.get(today) ?? []).filter((a) => a.status !== 'cancelled').length
  const upcomingCount = props.appointments.filter((a) => a.status === 'booked' || a.status === 'confirmed').length

  return (
    <Layout
      title={`Dashboard: ${props.displayName}`}
      brand={mode === 'demo' ? props.brand : props.displayName}
      css={css}
      nav={
        mode === 'staff' ? (
          <>
            <a href="/dashboard">Bookings</a>
            <a href="/dashboard/usage">Usage</a>
            <form method="post" action="/logout">
              <button class="linkbtn" type="submit">
                Log out
              </button>
            </form>
          </>
        ) : (
          <a class="cta" href={`/book/${business.slug}${asQuery}`}>
            Booking page
          </a>
        )
      }
    >
      <main class="wrap dash">
        {mode === 'demo' && (
          <div class="notice">
            <strong>This is the demo dashboard</strong>, what the business sees. To keep the demo private, it only shows
            bookings made from this browser. Real clients get a password-protected dashboard with all their bookings.
          </div>
        )}
        {props.flash && <div class="notice">{props.flash}</div>}
        <div class="dash-head">
          <div>
            <h1>{props.displayName}</h1>
            <p class="tzn">
              Times are in business time, {tz.replace(/_/g, ' ')}.{' '}
              <a href={`${base}${asQuery}`}>Refresh</a>
            </p>
          </div>
          <div class="counts">
            <div class="count">
              <b>{todayCount}</b>
              <span>today</span>
            </div>
            <div class="count">
              <b>{upcomingCount}</b>
              <span>coming up</span>
            </div>
          </div>
        </div>

        {props.appointments.length === 0 && (
          <div class="sheet empty">
            <h3>{mode === 'demo' ? 'No bookings from this browser yet' : 'No bookings yet'}</h3>
            <p>Make a booking and it shows up here straight away.</p>
            <a class="btn" href={`/book/${business.slug}${asQuery}`}>
              Open the booking page
            </a>
          </div>
        )}

        {[...days.entries()].map(([day, rows]) => (
          <section class="day">
            <h2>
              {day === today && <span class="today">Today</span>}
              {formatDay(day)}
            </h2>
            <div class="sheet">
              {rows.map((a) => {
                const custTz = a.customer_timezone && a.customer_timezone !== tz ? a.customer_timezone : null
                const active = a.status === 'booked' || a.status === 'confirmed'
                return (
                  <div class={`appt${active ? '' : ' dim'}`}>
                    <div class="t">
                      {formatTime(a.starts_at, tz)}
                      {custTz && (
                        <small>
                          {formatTime(a.starts_at, custTz)} for the customer ({custTz.split('/').pop()!.replace(/_/g, ' ')})
                        </small>
                      )}
                    </div>
                    <div>
                      <div class="name">
                        <strong>{a.patient_name}</strong>
                        <span class={`chip ${STATUS_BADGE[a.status] ?? ''}`}>{STATUS_LABEL[a.status] ?? a.status}</span>
                      </div>
                      <div class="sub">
                        {a.service_name ?? 'Service'}, <span class="tnum">{mode === 'demo' ? maskPhone(a.patient_phone) : a.patient_phone}</span>
                      </div>
                      <div class="msgs">
                        <MessageBadge label="Confirmation" status={a.confirmation_status} pending="pending" />
                        <MessageBadge label="Reminder" status={a.reminder_status} pending="goes 24h before" />
                      </div>
                    </div>
                    {active && (
                      <div class="actions">
                        {(
                          [
                            ['completed', 'Mark completed', ''],
                            ['no_show', 'No-show', ''],
                            ['cancelled', 'Cancel', ' danger'],
                          ] as const
                        ).map(([value, label, cls]) => (
                          <form method="post" action={`${base}/appointments/${a.id}/status${asQuery}`}>
                            <input type="hidden" name="status" value={value} />
                            <button class={`linkbtn${cls}`} type="submit">
                              {label}
                            </button>
                          </form>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </main>
    </Layout>
  )
}

export function LoginPage(props: { brand: string; error?: string; email?: string }) {
  return (
    <Layout title="Staff login" brand={props.brand}>
      <main class="wrap" style="max-width:440px;padding-top:48px;padding-bottom:56px">
        <h1 style="font-size:40px;margin-bottom:6px">Log in</h1>
        <p class="muted">For businesses using {props.brand}. Your customers don't need an account.</p>
        <form method="post" action="/login" class="panel">
          {props.error && <div class="error">{props.error}</div>}
          <label for="email">Email</label>
          <input id="email" name="email" type="email" required autocomplete="username" value={props.email ?? ''} />
          <label for="password">Password</label>
          <input id="password" name="password" type="password" required autocomplete="current-password" />
          <button class="btn block" type="submit" style="margin-top:22px">
            Log in
          </button>
        </form>
      </main>
    </Layout>
  )
}

const KIND_LABEL: Record<string, string> = { confirmation: 'Confirmations', reminder: 'Reminders', reply: 'Replies' }

export function UsagePage(props: { business: Business; rows: UsageRow[] }) {
  const sent = props.rows.filter((r) => r.status !== 'skipped_no_credentials' && r.status !== 'skipped_demo_cap')
  const total = sent.reduce((sum, r) => sum + (r.cost ?? 0), 0)
  return (
    <Layout
      title={`Usage: ${props.business.name}`}
      brand={props.business.name}
      nav={
        <>
          <a href="/dashboard">Bookings</a>
          <a href="/dashboard/usage">Usage</a>
          <form method="post" action="/logout">
            <button class="linkbtn" type="submit">
              Log out
            </button>
          </form>
        </>
      }
    >
      <main class="wrap narrow" style="padding-top:32px;padding-bottom:56px">
        <h1 style="font-size:clamp(30px,5vw,40px);line-height:1.08;margin-bottom:18px">WhatsApp messages this month</h1>
        <div class="panel">
          {props.rows.length === 0 ? (
            <p class="muted" style="margin:0">No messages yet this month.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Count</th>
                  <th>Est. cost (USD)</th>
                </tr>
              </thead>
              <tbody>
                {props.rows.map((r) => (
                  <tr>
                    <td>{KIND_LABEL[r.kind] ?? r.kind}</td>
                    <td>{r.status ?? '—'}</td>
                    <td>{r.n}</td>
                    <td>${(r.cost ?? 0).toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p style="margin:18px 0 4px;font:800 28px var(--display);letter-spacing:-.02em" class="tnum">
            ${total.toFixed(2)} <span class="small muted" style="font:500 15px var(--body)">estimated total</span>
          </p>
          <p class="small muted">Meta bills these to your WhatsApp Business account directly. Rates vary by country.</p>
        </div>
      </main>
    </Layout>
  )
}
