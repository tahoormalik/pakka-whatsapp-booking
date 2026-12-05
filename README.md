# Pakka: WhatsApp booking and reminders for small businesses

*Pakka* is Urdu for "confirmed, for sure."

A reusable booking app set up per client: a public booking page, WhatsApp confirmations and reminders, and a staff dashboard. It runs on Cloudflare's free tier, so the business only pays Meta's per-message fee.

Built for small businesses abroad: tutoring academies, home-service companies and clinics.

## How it works

1. A customer picks a time on the booking page, shown in their own time zone
2. The appointment is saved to Cloudflare D1 (SQLite)
3. A WhatsApp confirmation is sent through the WhatsApp Cloud API, and every message is logged
4. A cron-triggered job sends a reminder before the visit
5. The customer taps **Confirm** or **Cancel**; the reply arrives on a Meta webhook
6. The webhook signature is verified, and the staff dashboard updates

## Features

- Server-rendered booking page, staff login and dashboard (Hono JSX)
- Reminder job on a Cloudflare cron trigger
- Meta webhook with signature checking, delivery statuses and Confirm/Cancel replies
- Customer time zones, per-country message cost table, rate limiting
- Demo mode with sample data: works locally with no WhatsApp account (messages are previewed, not sent)

## Stack

TypeScript, Hono, Cloudflare Workers, Cloudflare D1, WhatsApp Cloud API.

## Status

Built and running in demo mode. Next: deploy and test on a real phone once WhatsApp Business verification clears.

## Run locally (no accounts needed)

```bash
npm install
cp .dev.vars.example .dev.vars          # WhatsApp values can stay empty: messages are previewed, not sent
npm run db:migrate:local
npm run dev                             # http://localhost:8787
```

Try: `/` (website) → `/demo` (book) → `/demo/dashboard` (see it). Staff login: `/login`,
`owner@demo.test` / `demo1234` (demo data only).

## Deploy (needs your Cloudflare login)

```bash
npx wrangler login
npx wrangler d1 create whatsapp_booking # copy database_id into wrangler.jsonc
npx wrangler secret put SESSION_SECRET  # plus WA_TOKEN, WA_PHONE_NUMBER_ID, WA_VERIFY_TOKEN, WA_APP_SECRET when ready
npm run db:migrate:remote
npm run deploy
```

New staff login for a client: `npm run hash-password -- <business_id> <email> <password>` prints the SQL to run.

## Code map

| Path | What |
|---|---|
| `src/index.tsx` | All routes (thin handlers) + cron entry |
| `src/services/` | Business logic: businesses, slots, appointments, messages (send + log) |
| `src/views/` | Hono JSX pages: website, booking, dashboard, login, usage |
| `src/lib/` | Time zone helpers, staff auth |
| `src/whatsapp.ts` | WhatsApp Cloud API send + per-country cost table |
| `src/reminders.ts` | Reminder cron job + demo cleanup |
| `src/webhook.ts` | Meta webhook: signature check, statuses, Confirm/Cancel replies |

## What's done vs. TODO

- Done: spec build-order steps 1–7, customer time zones, demo mode. 
- TODO: step 8 (deploy + real-phone test), then recurring bookings, fee reminders and per-client WhatsApp credentials.

---

Built by [Tahoor Naveed](https://www.linkedin.com/in/tahoor-naveed-b40b4321a/). Portfolio: https://claude.ai/artifact/AsfXPJMk2cJodhZrGTpDTq
