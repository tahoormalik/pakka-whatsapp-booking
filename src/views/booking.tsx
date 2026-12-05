// Public booking page + the "you're booked" page. English by default; ?lang=ur shows Urdu.
import type { Business, Service } from '../services/businesses'
import { addDays, formatDateTime, todayIn } from '../lib/time'
import { BOOKING_WINDOW_DAYS } from '../services/slots'
import { Layout, Stamp } from './layout'

export type BookingForm = { serviceId?: number; date?: string; name?: string; phone?: string }
export type Lang = 'en' | 'ur'

// Text customers see. Add a language here (and to Lang) when a client needs one.
const T = {
  en: {
    title: 'Book a time',
    intro: "You'll get a WhatsApp confirmation now and a reminder the day before.",
    service: 'What would you like to book?',
    min: 'min',
    day: 'Day',
    time: 'Time',
    showIn: 'Times shown in',
    details: 'Your details',
    name: 'Your name',
    phone: 'WhatsApp number',
    phoneHint: 'With country code. Only used for this booking.',
    submit: 'Book this time',
    pick: 'Pick a service and a day.',
    loading: 'Loading times…',
    none: 'No free times that day. Try another day.',
    failed: 'Times could not load. Refresh the page to try again.',
    noJs: 'Loading times… (this page needs JavaScript)',
    switchTo: 'اردو',
    booked: "You're booked",
    thatIs: "That's {t} business time.",
    message: 'Your WhatsApp message',
    another: 'Book another time',
  },
  ur: {
    title: 'وقت بُک کریں',
    intro: 'آپ کو ابھی واٹس ایپ پر تصدیق اور ایک دن پہلے یاد دہانی ملے گی۔',
    service: 'آپ کیا بُک کرنا چاہتے ہیں؟',
    min: 'منٹ',
    day: 'دن',
    time: 'وقت',
    showIn: 'وقت اس ٹائم زون میں',
    details: 'آپ کی معلومات',
    name: 'آپ کا نام',
    phone: 'واٹس ایپ نمبر',
    phoneHint: 'کنٹری کوڈ کے ساتھ لکھیں۔ یہ صرف اس بکنگ کے لیے استعمال ہوگا۔',
    submit: 'یہ وقت بُک کریں',
    pick: 'سروس اور دن منتخب کریں۔',
    loading: 'اوقات لوڈ ہو رہے ہیں…',
    none: 'اس دن کوئی وقت خالی نہیں۔ کوئی اور دن دیکھیں۔',
    failed: 'اوقات لوڈ نہیں ہو سکے۔ صفحہ دوبارہ کھولیں۔',
    noJs: 'اوقات لوڈ ہو رہے ہیں…',
    switchTo: 'English',
    booked: 'آپ کی بکنگ ہو گئی',
    thatIs: 'ادارے کے وقت کے مطابق {t}۔',
    message: 'آپ کا واٹس ایپ پیغام',
    another: 'ایک اور وقت بُک کریں',
  },
} satisfies Record<Lang, Record<string, string>>

// Small client script: loads free slots for the chosen service + date and shows
// them in the customer's own time zone. Its messages come from data-* attributes.
export const BOOKING_JS = `
(function(){
  var f=document.getElementById('book'); if(!f) return;
  var d=f.dataset, slug=d.slug, bizTz=d.tz, city=bizTz.split('/').pop().replace(/_/g,' ');
  var tzSel=document.getElementById('tz'), dateIn=document.getElementById('date');
  var box=document.getElementById('slots'), startIn=document.getElementById('start');
  var tzIn=document.getElementById('customer_timezone'), submit=document.getElementById('submit');
  var mine=Intl.DateTimeFormat().resolvedOptions().timeZone||bizTz;
  var zones=[]; try{zones=Intl.supportedValuesOf('timeZone')}catch(e){}
  [mine,bizTz].concat(zones).filter(function(z,i,a){return z&&a.indexOf(z)===i}).forEach(function(z){
    var o=document.createElement('option');o.value=z;o.textContent=z.replace(/_/g,' ');tzSel.appendChild(o)});
  tzSel.value=mine;
  function msg(t,cls){box.innerHTML='';var p=document.createElement('p');p.className=cls||'hint';p.textContent=t;box.appendChild(p)}
  function service(){var s=f.querySelector('input[name=service_id]:checked');return s&&s.value}
  function fmt(iso,tz,opt){return new Date(iso).toLocaleString('en-GB',Object.assign({timeZone:tz},opt))}
  function load(){
    startIn.value='';submit.disabled=true;tzIn.value=tzSel.value;
    var sv=service(), day=dateIn.value; if(!sv||!day){msg(d.pick);return}
    msg(d.loading);
    fetch('/api/'+encodeURIComponent(slug)+'/slots?date='+day+'&service='+sv).then(function(r){return r.json()}).then(function(j){
      if(!j.slots||!j.slots.length){msg(d.none);return}
      var tz=tzSel.value;
      box.innerHTML='';
      j.slots.forEach(function(s){
        var b=document.createElement('button');b.type='button';b.className='slot';
        var label=fmt(s.start,tz,{hour:'numeric',minute:'2-digit',hour12:true});
        var otherDay=fmt(s.start,tz,{day:'numeric'})!==fmt(s.start,bizTz,{day:'numeric'});
        b.innerHTML=label+(otherDay?'<small>'+fmt(s.start,tz,{weekday:'short',day:'numeric'})+'</small>':'')
          +(tz!==bizTz?'<small>'+fmt(s.start,bizTz,{hour:'numeric',minute:'2-digit',hour12:true})+' '+city+'</small>':'');
        b.setAttribute('aria-pressed','false');
        b.onclick=function(){box.querySelectorAll('.slot').forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false')});b.classList.add('on');b.setAttribute('aria-pressed','true');startIn.value=s.start;submit.disabled=false};
        box.appendChild(b)});
    }).catch(function(){msg(d.failed,'error')});
  }
  f.addEventListener('change',function(e){if(e.target===startIn)return;if(['service_id','date','tz_display'].indexOf(e.target.name)>=0)load()});
  load();
})();`

const css = `
.book{padding-top:28px;padding-bottom:56px}
.book .head{margin:8px 0 24px}
.book h1{font-size:clamp(34px,7vw,52px);line-height:1.02}
html[lang=ur] .book h1{font-size:clamp(30px,6vw,44px);line-height:1.6}
.book .head .for{font:700 16px var(--display);color:var(--teal-deep);margin:0 0 6px}
html[lang=ur] .book .head .for{font-family:var(--urdu)}
.book .head p{color:var(--muted);margin:10px 0 0;max-width:40ch}
.tzline{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:14px;color:var(--muted)}
.tzline select{width:auto;max-width:62%;min-height:36px;padding:4px 8px;font-size:14px}
input[type=tel]{direction:ltr;text-align:left}
.done{padding-top:28px;padding-bottom:56px}
.done h1{font-size:clamp(34px,7vw,52px);line-height:1.02;margin:8px 0 22px}
html[lang=ur] .done h1{line-height:1.6}
.done h2{font-size:20px;margin:34px 0 12px}
.next{margin-top:28px;padding:22px;border-radius:14px;background:var(--teal-deep);color:#fff}
.next h3{color:#fff}
.next p{color:#cfe5e1}
.next .btn{background:#fff;color:var(--teal-deep)}
.next .btn.ghost{background:transparent;color:#fff;box-shadow:inset 0 0 0 1.5px #fff}
`

function langLink(path: string, lang: Lang, demoAs: string): string {
  const q = new URLSearchParams()
  if (demoAs) q.set('as', demoAs)
  if (lang === 'en') q.set('lang', 'ur')
  const s = q.toString()
  return s ? `${path}?${s}` : path
}

function demoQuery(demoAs: string, lang: Lang): string {
  const q = new URLSearchParams()
  if (demoAs) q.set('as', demoAs)
  if (lang === 'ur') q.set('lang', 'ur')
  const s = q.toString()
  return s ? `?${s}` : ''
}

export function BookingPage(props: {
  brand: string
  business: Business
  displayName: string
  services: Service[]
  isDemo: boolean
  demoAs: string
  lang: Lang
  form?: BookingForm
  error?: string
}) {
  const { business, services, form = {}, lang } = props
  const t = T[lang]
  const today = todayIn(business.timezone)
  const selectedService = form.serviceId ?? services[0]?.id
  const path = `/book/${business.slug}`
  return (
    <Layout
      title={`${t.title}: ${props.displayName}`}
      brand={props.isDemo ? props.brand : props.displayName}
      lang={lang}
      css={css}
      nav={
        <>
          {props.isDemo && <a href={`/demo/dashboard${demoQuery(props.demoAs, 'en')}`}>Dashboard</a>}
          <a href={langLink(path, lang, props.demoAs)} lang={lang === 'en' ? 'ur' : 'en'}>
            {t.switchTo}
          </a>
        </>
      }
    >
      <main class="wrap narrow book">
        {props.isDemo && (
          <div class="notice" lang="en" dir="ltr">
            <strong>This is a demo academy.</strong> Book any time with your own WhatsApp number, then{' '}
            <a href={`/demo/dashboard${demoQuery(props.demoAs, 'en')}`}>open its dashboard</a> to see the booking arrive.
            Only you can see your test bookings.
          </div>
        )}
        <div class="head">
          <p class="for">{props.displayName}</p>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>

        <form
          id="book"
          method="post"
          action={path}
          class="panel"
          data-slug={business.slug}
          data-tz={business.timezone}
          data-pick={t.pick}
          data-loading={t.loading}
          data-none={t.none}
          data-failed={t.failed}
        >
          {props.error && <div class="error">{props.error}</div>}
          {props.demoAs && <input type="hidden" name="as" value={props.demoAs} />}
          {lang !== 'en' && <input type="hidden" name="lang" value={lang} />}
          <input type="hidden" id="start" name="start" value="" />
          <input type="hidden" id="customer_timezone" name="customer_timezone" value={business.timezone} />

          <fieldset>
            <legend>{t.service}</legend>
            <div class="choices">
              {services.map((s) => (
                <label class="choice">
                  <input type="radio" name="service_id" value={String(s.id)} checked={s.id === selectedService} />
                  <span>{s.name}</span>
                  <span class="dur tnum">
                    {s.duration_min} {t.min}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <label class="label" for="date">
              {t.day}
            </label>
            <input
              type="date"
              id="date"
              name="date"
              required
              min={today}
              max={addDays(today, BOOKING_WINDOW_DAYS)}
              value={form.date ?? addDays(today, 1)}
            />
          </fieldset>

          <fieldset>
            <legend>{t.time}</legend>
            <div class="tzline">
              <label for="tz" style="margin:0;font-weight:500">
                {t.showIn}
              </label>
              <select id="tz" name="tz_display" dir="ltr"></select>
            </div>
            <div id="slots" class="slots" aria-live="polite">
              <p class="hint">{t.noJs}</p>
            </div>
          </fieldset>

          <fieldset style="margin-bottom:0">
            <legend>{t.details}</legend>
            <label for="name" style="margin-top:0">
              {t.name}
            </label>
            <input id="name" name="name" required maxlength={80} autocomplete="name" value={form.name ?? ''} />
            <label for="phone">{t.phone}</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              inputmode="tel"
              autocomplete="tel"
              placeholder="+44 7700 900123"
              value={form.phone ?? ''}
            />
            <p class="hint">{t.phoneHint}</p>
          </fieldset>

          <button id="submit" class="btn block" type="submit" style="margin-top:24px" disabled>
            {t.submit}
          </button>
        </form>
      </main>
      <script src="/assets/booking.js" defer></script>
    </Layout>
  )
}

export function BookedPage(props: {
  brand: string
  business: Business
  displayName: string
  serviceName: string
  customerName: string
  startsAt: string
  customerTimezone: string
  isDemo: boolean
  demoAs: string
  lang: Lang
  messagePreview: string
  deliveryNote: string
}) {
  const t = T[props.lang]
  const when = formatDateTime(props.startsAt, props.customerTimezone, true)
  const q = demoQuery(props.demoAs, props.lang)
  const otherTz = props.customerTimezone !== props.business.timezone
  return (
    <Layout title={t.booked} brand={props.isDemo ? props.brand : props.displayName} lang={props.lang} css={css}>
      <main class="wrap narrow done">
        <h1>{t.booked}</h1>
        <div class="slip">
          <div class="biz">{props.displayName}</div>
          <div class="what">{props.serviceName}</div>
          <div class="when" dir="ltr">
            {when}
          </div>
          {otherTz && (
            <div class="tz">
              {t.thatIs.replace('{t}', formatDateTime(props.startsAt, props.business.timezone, true))}
            </div>
          )}
          <div class="tear" />
          <div class="who">
            <strong>{props.customerName}</strong>
            <Stamp land label="booked" />
          </div>
        </div>

        <h2>{t.message}</h2>
        <div class="chat" dir="ltr" lang="en">
          <div class="bubble">
            {props.messagePreview}
            <div class="meta">now</div>
          </div>
        </div>
        <p class="hint">{props.deliveryNote}</p>

        {props.isDemo ? (
          <div class="next" lang="en" dir="ltr">
            <h3>Now see what the business sees</h3>
            <p>Your booking is already on the academy's dashboard.</p>
            <div class="row">
              <a class="btn" href={`/demo/dashboard${demoQuery(props.demoAs, 'en')}`}>
                Open the dashboard
              </a>
              <a class="btn ghost" href={`/book/${props.business.slug}${q}`}>
                Book another time
              </a>
            </div>
          </div>
        ) : (
          <p style="margin-top:24px">
            <a href={`/book/${props.business.slug}${q}`}>{t.another}</a>
          </p>
        )}
      </main>
    </Layout>
  )
}
