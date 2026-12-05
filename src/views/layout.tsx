import type { Child } from 'hono/jsx'
import { Logo } from './logo'

// Design notes (keep the look consistent when adding pages):
// - Paper (#f3f6f1) background, deep green ink text, Pakka teal for actions.
// - One signature element: the appointment slip with a torn edge and a rani-pink
//   "پکّا / confirmed" stamp. It means "this booking is confirmed". Use it only for that.
// - Headings use Schibsted Grotesk (self-hosted, OFL); body text uses the phone's own font.
// - Urdu text uses the phone's Nastaliq/Naskh font, with more line height.
const css = `
@font-face{font-family:"Schibsted Grotesk";src:url(/assets/schibsted-grotesk.woff2) format("woff2");font-weight:400 900;font-display:swap}
:root{
  --paper:#f3f6f1;--card:#fff;--ink:#14231f;--muted:#4a5a54;--line:#d5ded7;--line-2:#e6ece7;
  --teal:#0f766e;--teal-deep:#0b4f4a;--teal-wash:#e3f1ee;
  --rani:#c81d63;--marigold:#b97700;--marigold-wash:#fdf3dc;--bad:#b42318;--bad-wash:#fdecea;
  --display:"Schibsted Grotesk",ui-sans-serif,system-ui,sans-serif;
  --body:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;
  --urdu:"Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Urdu Typesetting","Noto Naskh Arabic","Geeza Pro",serif;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;font:17px/1.55 var(--body);color:var(--ink);background:var(--paper)}
[lang=ur],html[lang=ur] body{font-family:var(--urdu);line-height:2}
html[lang=ur] .tnum,html[lang=ur] input,html[lang=ur] .slot,html[lang=ur] .choice span,html[lang=ur] .biz,[lang=en]{font-family:var(--body);line-height:1.55}
html[lang=ur] .slots{direction:ltr}
a{color:var(--teal-deep);text-underline-offset:3px}
a:hover{color:var(--teal)}
:focus-visible{outline:3px solid var(--rani);outline-offset:2px;border-radius:4px}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
.narrow{max-width:600px}
h1,h2,h3{font-family:var(--display);color:var(--ink);margin:0;letter-spacing:-.02em}
h1{font-size:clamp(40px,7.4vw,76px);line-height:.98;font-weight:800;letter-spacing:-.035em}
h2{font-size:clamp(28px,4vw,40px);line-height:1.08;font-weight:750;margin-bottom:14px}
h3{font-size:20px;line-height:1.25;font-weight:700;margin-bottom:4px}
html[lang=ur] h1,html[lang=ur] h2,html[lang=ur] h3{font-family:var(--urdu);letter-spacing:0;line-height:1.7}
p{margin:0 0 14px}
.lead{font-size:20px;line-height:1.5;color:var(--muted);max-width:34ch}
.muted{color:var(--muted)}
.small{font-size:15px}
.tiny{font-size:13px}
.tnum{font-variant-numeric:tabular-nums;white-space:nowrap}

/* Header */
header.top{border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.logo{display:inline-flex;align-items:center;gap:10px;font-family:var(--display);font-weight:800;font-size:22px;letter-spacing:-.03em;text-decoration:none;color:var(--ink)}
.logo:hover{color:var(--ink)}
.logo .mark{display:flex}
nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
nav a{padding:6px 10px;text-decoration:none;font-size:15px;font-weight:600;color:var(--ink);border-radius:8px}
nav a:hover{background:var(--line-2);color:var(--ink)}
nav a.cta{background:var(--ink);color:#fff}
nav a.cta:hover{background:var(--teal-deep);color:#fff}
nav form{margin:0}

/* Buttons */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;background:var(--teal);color:#fff;border:0;border-radius:10px;padding:12px 22px;font:600 17px/1.2 var(--body);text-decoration:none;cursor:pointer;transition:background .15s}
.btn:hover{background:var(--teal-deep);color:#fff}
.btn.ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink)}
.btn.ghost:hover{background:var(--ink);color:#fff}
.btn.wa{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
.btn.wa:hover{box-shadow:inset 0 0 0 1.5px var(--ink)}
.btn.small{min-height:36px;padding:6px 12px;font-size:14px;border-radius:8px}
.btn.block{width:100%}
.btn[disabled]{background:var(--line);color:var(--muted);cursor:not-allowed}
.linkbtn{background:none;border:0;padding:6px 8px;font:600 14px var(--body);color:var(--muted);cursor:pointer;border-radius:6px}
.linkbtn:hover{background:var(--line-2);color:var(--ink)}
.linkbtn.danger:hover{background:var(--bad-wash);color:var(--bad)}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}

/* The appointment slip + stamp (signature element) */
.slip{position:relative;background:var(--card);border-radius:14px;padding:22px 22px 20px;box-shadow:0 1px 0 var(--line),0 18px 40px -24px rgba(20,35,31,.35)}
.slip .biz{font-family:var(--display);font-weight:700;font-size:15px;color:var(--teal-deep)}
.slip .what{font-size:15px;color:var(--muted);margin:2px 0 14px}
.slip .when{font-family:var(--display);font-weight:800;font-size:30px;line-height:1.05;letter-spacing:-.03em}
.slip .tz{font-size:14px;color:var(--muted);margin-top:6px}
.tear{position:relative;border-top:2px dashed var(--line);margin:18px -22px 16px}
.tear::before,.tear::after{content:"";position:absolute;top:-12px;width:22px;height:22px;border-radius:50%;background:var(--paper)}
.tear::before{left:-11px}.tear::after{right:-11px}
.slip .who{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:64px}
.slip .who strong{display:block;font-size:17px}
.stamp{display:inline-flex;flex-direction:column;align-items:center;color:var(--rani);border:3px solid currentColor;border-radius:8px;padding:2px 12px 5px;transform:rotate(-9deg);box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3.5px currentColor;mix-blend-mode:multiply;opacity:.92;flex:none}
.stamp .ur{font-family:var(--urdu);font-size:34px;line-height:1.5;font-weight:700}
.stamp .en{font:800 11px/1 var(--display);letter-spacing:.18em;text-transform:uppercase;margin-top:-2px}
.stamp.land{animation:stamp .5s cubic-bezier(.2,1.4,.4,1) .9s both}
@keyframes stamp{from{opacity:0;transform:scale(1.9) rotate(-18deg)}to{opacity:.92;transform:scale(1) rotate(-9deg)}}
@media (prefers-reduced-motion:reduce){.stamp.land{animation:none}}

/* WhatsApp-style message preview */
.chat{background:#e9e4da;border-radius:14px;padding:16px}
.bubble{background:#dcf7d4;border-radius:12px 12px 12px 3px;padding:10px 12px;max-width:440px;font-size:15px;line-height:1.45;box-shadow:0 1px 1px rgba(0,0,0,.08)}
.bubble + .bubble{margin-top:8px}
.bubble.out{background:#fff;margin-left:auto;border-radius:12px 12px 3px 12px;width:max-content;max-width:80%}
.bubble .meta{text-align:right;font-size:11px;color:#667781;margin-top:3px}
.bubble .btns{border-top:1px solid #c3e5bb;margin-top:8px;padding-top:7px;display:flex;justify-content:space-around;color:#027eb5;font-weight:600;font-size:14px}

/* Cards, forms, messages */
.panel{background:var(--card);border-radius:14px;padding:22px;box-shadow:0 1px 0 var(--line)}
.notice{border-left:4px solid var(--marigold);background:var(--marigold-wash);border-radius:0 10px 10px 0;padding:12px 16px;margin:18px 0;font-size:15px}
.error{border-left:4px solid var(--bad);background:var(--bad-wash);color:var(--bad);border-radius:0 10px 10px 0;padding:10px 14px;margin:0 0 16px;font-weight:600}
fieldset{border:0;margin:0 0 26px;padding:0;min-width:0}
legend,.label{display:block;font:700 17px var(--display);margin:0 0 10px;padding:0}
html[lang=ur] legend,html[lang=ur] .label{font-family:var(--urdu)}
label{display:block;font-weight:600;margin:16px 0 6px}
input,select{width:100%;font:inherit;font-family:var(--body);padding:12px 14px;min-height:50px;border:1.5px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)}
input:focus,select:focus{outline:0;border-color:var(--teal);box-shadow:0 0 0 3px var(--teal-wash)}
.hint{font-size:14px;color:var(--muted);margin:6px 0 0}
.choices{display:grid;gap:8px}
.choice{display:flex;gap:12px;align-items:center;border:1.5px solid var(--line);border-radius:10px;padding:12px 14px;margin:0;cursor:pointer;background:#fff;font-weight:600}
.choice input{width:20px;height:20px;min-height:0;margin:0;accent-color:var(--teal)}
.choice .dur{margin-inline-start:auto;font-weight:500;color:var(--muted);font-size:15px}
.choice:has(input:checked){border-color:var(--teal);background:var(--teal-wash)}
.slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}
.slot{border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:11px 4px;font:600 16px var(--body);color:var(--ink);cursor:pointer;text-align:center;font-variant-numeric:tabular-nums}
.slot:hover{border-color:var(--ink)}
.slot small{display:block;color:var(--muted);font-size:11px;font-weight:500}
.slot.on{border-color:var(--ink);background:var(--ink);color:#fff}
.slot.on small{color:#cfd8d4}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{text-align:left;padding:11px 8px;border-bottom:1px solid var(--line-2);vertical-align:top}
th{font-size:13px;color:var(--muted);font-weight:600}

/* Status chips */
.chip{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;padding:3px 9px;border-radius:6px;background:var(--line-2);color:var(--muted);white-space:nowrap}
.chip::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.chip.ok{background:var(--teal-wash);color:var(--teal-deep)}
.chip.warn{background:var(--marigold-wash);color:var(--marigold)}
.chip.bad{background:var(--bad-wash);color:var(--bad)}
.chip.pakka{background:transparent;color:var(--rani);box-shadow:inset 0 0 0 1.5px currentColor;transform:rotate(-3deg)}

footer{border-top:1px solid var(--line);padding:28px 0 36px;color:var(--muted);font-size:14px}
`

export function Layout(props: {
  title: string
  brand: string
  nav?: Child
  children: Child
  description?: string
  lang?: 'en' | 'ur'
  /** Page-specific CSS, added after the shared styles. */
  css?: string
}) {
  const ur = props.lang === 'ur'
  return (
    <html lang={ur ? 'ur' : 'en'} dir={ur ? 'rtl' : 'ltr'}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>{props.title}</title>
        {props.description && <meta name="description" content={props.description} />}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="preload" href="/assets/schibsted-grotesk.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
        <meta name="theme-color" content="#f3f6f1" />
        <style dangerouslySetInnerHTML={{ __html: css + (props.css ?? '') }} />
      </head>
      <body>
        <header class="top">
          <div class="wrap">
            <Logo brand={props.brand} />
            <nav>{props.nav}</nav>
          </div>
        </header>
        {props.children}
      </body>
    </html>
  )
}

/** The signature "پکّا / confirmed" stamp (label: "confirmed" or "booked"). `land` plays the one-time stamp animation. */
export function Stamp(props: { land?: boolean; label?: string }) {
  const label = props.label ?? 'confirmed'
  return (
    <span class={`stamp${props.land ? ' land' : ''}`} role="img" aria-label={label}>
      <span class="ur" lang="ur" aria-hidden="true">
        پکّا
      </span>
      <span class="en" aria-hidden="true">
        {label}
      </span>
    </span>
  )
}
