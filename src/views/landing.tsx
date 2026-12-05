// One-page website. Copy from marketing/website-copy.md; packages from docs/02-offer-and-pricing.md.
import { Layout, Stamp } from './layout'

const css = `
.hero{padding:56px 0 72px;overflow:hidden}
.hero .wrap{display:grid;gap:48px;align-items:center}
.hero h1{max-width:9ch}
.hero .lead{margin:22px 0 28px}
.hero .note{font-size:14px;color:var(--muted);margin:16px 0 0;max-width:40ch}
.scene{position:relative;max-width:420px;width:100%;justify-self:center}
.scene .slip{transform:rotate(1.5deg)}
.scene .chat{margin:-10px 18px 0 -14px;position:relative;z-index:1;transform:rotate(-1deg);box-shadow:0 16px 30px -22px rgba(20,35,31,.45)}
@media(min-width:880px){.hero .wrap{grid-template-columns:1.15fr 1fr}.hero{padding:84px 0 96px}}

.band{padding:72px 0;border-top:1px solid var(--line)}
.band.white{background:var(--card)}
.intro{max-width:36ch;margin-bottom:36px}
.intro p{color:var(--muted);font-size:18px}

.timeline{list-style:none;margin:0;padding:0;display:grid;gap:28px;position:relative}
.timeline li{position:relative;padding-inline-start:30px}
.timeline li::before{content:"";position:absolute;inset-inline-start:0;top:7px;width:13px;height:13px;border-radius:50%;background:var(--paper);box-shadow:inset 0 0 0 3px var(--teal)}
.timeline li:last-child::before{background:var(--rani);box-shadow:none}
.timeline li::after{content:"";position:absolute;inset-inline-start:6px;top:24px;bottom:-30px;width:1.5px;background:var(--line)}
.timeline li:last-child::after{display:none}
.timeline .at{font:700 15px var(--display);color:var(--teal-deep);margin-bottom:4px}
.timeline li:last-child .at{color:var(--rani)}
.timeline p{margin:0;color:var(--muted);max-width:30ch}
@media(min-width:880px){
  .timeline{grid-template-columns:repeat(3,1fr);gap:32px}
  .timeline li{padding:30px 0 0}
  .timeline li::before{top:0}
  .timeline li::after{top:6px;bottom:auto;left:22px;right:-26px;width:auto;height:1.5px}
}

.clocks{display:grid;gap:40px;align-items:center}
.clocks dl{margin:0;border-top:2px solid var(--ink)}
.clocks .r{display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:12px;padding:14px 0;border-bottom:1px solid var(--line)}
.clocks dt{font-weight:600}
.clocks dt span{display:block;font-weight:400;font-size:14px;color:var(--muted)}
.clocks dd{margin:0;font:800 clamp(26px,4vw,36px)/1 var(--display);letter-spacing:-.03em}
.clocks .r.biz dd{color:var(--teal)}
@media(min-width:880px){.clocks{grid-template-columns:1fr 1.1fr;gap:72px}}

.plans{border-top:2px solid var(--ink)}
.plan{display:grid;gap:8px 32px;padding:26px 0;border-bottom:1px solid var(--line)}
.plan .price{font:800 34px/1 var(--display);letter-spacing:-.03em}
.plan .price small{display:block;font:500 15px var(--body);color:var(--muted);margin-top:6px;letter-spacing:0}
.plan ul{margin:0;padding:0;list-style:none;columns:1}
.plan li{padding:3px 0 3px 22px;position:relative}
.plan li::before{content:"";position:absolute;left:2px;top:.62em;width:9px;height:5px;border-left:2px solid var(--teal);border-bottom:2px solid var(--teal);transform:rotate(-45deg)}
.plan.pro{box-shadow:inset 4px 0 0 var(--teal);padding-inline-start:20px;margin-inline-start:-20px}
.plan .tag{display:inline-block;margin-inline-start:10px;font:600 13px var(--body);color:var(--rani);vertical-align:middle}
@media(min-width:720px){.plan{grid-template-columns:200px 180px 1fr;align-items:start}.plan ul{columns:2;column-gap:28px}.plan ul.one{columns:1}}
.fineprint{font-size:15px;color:var(--muted);margin-top:22px;max-width:62ch}

.steps{list-style:none;margin:0;padding:0;display:grid;gap:22px}
.steps .d{font:700 15px var(--display);color:var(--teal-deep)}
.steps p{margin:2px 0 0;color:var(--muted);max-width:34ch}
@media(min-width:880px){.steps{grid-template-columns:repeat(3,1fr);gap:32px}}

.finale{background:var(--teal-deep);color:#fff;padding:72px 0}
.finale h2{color:#fff;max-width:18ch}
.finale p{color:#cfe5e1;max-width:46ch;font-size:18px}
.finale .btn{background:#fff;color:var(--teal-deep)}
.finale .btn:hover{background:var(--paper)}
.finale .btn.ghost{background:transparent;color:#fff;box-shadow:inset 0 0 0 1.5px #fff}
.finale .btn.ghost:hover{background:#fff;color:var(--teal-deep)}
`

export function LandingPage(props: { brand: string; whatsapp: string; demoSlug: string }) {
  const waLink = props.whatsapp
    ? `https://wa.me/${props.whatsapp}?text=${encodeURIComponent('Hi, I saw Pakka and have a question about booking reminders.')}`
    : ''
  const demo = `/book/${props.demoSlug}`
  return (
    <Layout
      title={`${props.brand}: WhatsApp bookings and reminders, set up for you`}
      description="A booking link, WhatsApp confirmations and reminders in each customer's own time zone, and a simple dashboard. Set up for you within 7 days."
      brand={props.brand}
      css={css}
      nav={
        <>
          <a href="#how">How it works</a>
          <a href="#packages">Packages</a>
          <a class="cta" href={demo}>
            Try the demo
          </a>
        </>
      }
    >
      <main>
        <section class="hero">
          <div class="wrap">
            <div>
              <h1>Bookings that stay confirmed.</h1>
              <p class="lead">
                Customers book from a link, get a WhatsApp confirmation straight away and a reminder the day before. Fewer
                no-shows, no chasing.
              </p>
              <div class="row">
                <a class="btn" href={demo}>
                  Try the demo
                </a>
                {waLink && (
                  <a class="btn wa" href={waLink} target="_blank" rel="noopener">
                    Message me on WhatsApp
                  </a>
                )}
              </div>
              <p class="note">
                The demo takes about a minute. Your test bookings are only visible in your own browser.
              </p>
            </div>

            <div class="scene" aria-label="Example: a class booking confirmed on WhatsApp">
              <div class="slip">
                <div class="biz">Bright Path Academy</div>
                <div class="what">Quran class, 30 minutes</div>
                <div class="when">Sun 6 Dec, 5:00 pm</div>
                <div class="tz">London time. The teacher sees 10:00 pm in Karachi.</div>
                <div class="tear" />
                <div class="who">
                  <div>
                    <strong>Sara Khan</strong>
                    <span class="tiny muted tnum">+44 •••• ••0123</span>
                  </div>
                  <Stamp land />
                </div>
              </div>
              <div class="chat">
                <div class="bubble">
                  Reminder: Sara, your appointment at Bright Path Academy is tomorrow at 5:00 pm. Please confirm.
                  <div class="meta">17:00</div>
                  <div class="btns">
                    <span>Confirm</span>
                    <span>Cancel</span>
                  </div>
                </div>
                <div class="bubble out">
                  Confirm
                  <div class="meta">17:02 ✓✓</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="band white" id="how">
          <div class="wrap">
            <div class="intro">
              <h2>What happens after someone books</h2>
              <p>Every message goes from your own WhatsApp Business number, so customers know it's you.</p>
            </div>
            <ol class="timeline">
              <li>
                <div class="at">Straight away</div>
                <h3>Confirmation</h3>
                <p>The customer gets the day and time on WhatsApp, in their own time zone.</p>
              </li>
              <li>
                <div class="at">24 hours before</div>
                <h3>Reminder</h3>
                <p>One message with Confirm and Cancel buttons. Nothing else, so your message bill stays small.</p>
              </li>
              <li>
                <div class="at">When they tap Confirm</div>
                <h3>You know who's coming</h3>
                <p>Your dashboard marks the booking as confirmed. A cancel frees the slot for someone else.</p>
              </li>
            </ol>
          </div>
        </section>

        <section class="band">
          <div class="wrap clocks">
            <div>
              <h2>One booking, everyone's own clock</h2>
              <p class="muted" style="font-size:18px;max-width:40ch">
                Students in Manchester, a teacher in Lahore, a parent in Dubai. Each person sees the class time in their own
                time zone, so nobody turns up an hour early.
              </p>
            </div>
            <dl aria-label="The same class in four time zones">
              <div class="r">
                <dt>
                  London<span>Student</span>
                </dt>
                <dd>5:00 pm</dd>
              </div>
              <div class="r">
                <dt>
                  Toronto<span>Another student, same class</span>
                </dt>
                <dd>12:00 pm</dd>
              </div>
              <div class="r">
                <dt>
                  Dubai<span>Parent</span>
                </dt>
                <dd>9:00 pm</dd>
              </div>
              <div class="r biz">
                <dt>
                  Karachi<span>Teacher, on the dashboard</span>
                </dt>
                <dd>10:00 pm</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="band white" id="packages">
          <div class="wrap">
            <div class="intro">
              <h2>Packages</h2>
              <p>A one-time setup fee, then a small monthly fee for hosting, fixes and changes.</p>
            </div>
            <div class="plans">
              <div class="plan">
                <h3>Starter</h3>
                <div class="price">
                  $150<small>setup, then $20 a month</small>
                </div>
                <ul>
                  <li>Booking page</li>
                  <li>WhatsApp confirmation and reminder</li>
                  <li>Simple dashboard</li>
                  <li>Live within 7 days</li>
                </ul>
              </div>
              <div class="plan pro">
                <h3>
                  Pro
                </h3>
                <div class="price">
                  $300<small>setup, then $40 a month</small>
                </div>
                <ul>
                  <li>Everything in Starter</li>
                  <li>Rescheduling</li>
                  <li>Fee reminders</li>
                  <li>Follow-up after each visit</li>
                  <li>Monthly report</li>
                </ul>
              </div>
              <div class="plan">
                <h3>Custom</h3>
                <div class="price">
                  Quoted<small>per job</small>
                </div>
                <ul class="one">
                  <li>Connect to your calendar, CRM or website</li>
                </ul>
              </div>
            </div>
            <p class="fineprint">
              WhatsApp message fees are billed by Meta directly to your own account, at cost. Rates depend on your
              customers' country.
            </p>
          </div>
        </section>

        <section class="band">
          <div class="wrap">
            <div class="intro">
              <h2>Live within a week</h2>
            </div>
            <ol class="steps">
              <li>
                <div class="d">Day 1</div>
                <h3>A 15-minute call</h3>
                <p>You tell me how bookings work today: services, hours and time zone.</p>
              </li>
              <li>
                <div class="d">Days 2 to 6</div>
                <h3>I set it up</h3>
                <p>On your own WhatsApp Business account. You own the number and the customer list.</p>
              </li>
              <li>
                <div class="d">By day 7</div>
                <h3>You share your link</h3>
                <p>Put it in your WhatsApp bio, Instagram and Google profile. I stay on for support.</p>
              </li>
            </ol>
          </div>
        </section>

        <section class="finale">
          <div class="wrap">
            <h2>See it on your own phone</h2>
            <p>Book a class at the demo academy, then open its dashboard and watch the booking arrive.</p>
            <div class="row">
              <a class="btn" href={demo}>
                Try the demo
              </a>
              {waLink && (
                <a class="btn ghost" href={waLink} target="_blank" rel="noopener">
                  Message me on WhatsApp
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div class="wrap">
          © {new Date().getUTCFullYear()} {props.brand}. WhatsApp is a trademark of Meta. {props.brand} is independent of
          Meta.
        </div>
      </footer>
    </Layout>
  )
}
