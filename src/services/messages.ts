// Sends a template message (or records why it wasn't sent) and logs it in
// message_log, stamping the appointment in the same batch so a message is
// never sent twice. Every outcome gets a log row so billing and the demo are exact.
import type { Env } from '../env'
import { isWhatsAppConfigured, sendTemplate, utilityRateUsd, type TemplateName } from '../whatsapp'

export type DeliveryStatus = 'sent' | 'failed' | 'skipped_no_credentials' | 'skipped_demo_cap'

export type Delivery = {
  businessId: number
  appointmentId: number
  kind: 'confirmation' | 'reminder'
  to: string
  template: TemplateName
  params: string[]
  isDemo: boolean
}

export async function deliver(env: Env, d: Delivery): Promise<DeliveryStatus> {
  let status: DeliveryStatus
  let waId: string | null = null
  let cost = 0

  if (!isWhatsAppConfigured(env)) {
    status = 'skipped_no_credentials'
  } else if (d.isDemo && (await demoSendsToday(env, d.businessId)) >= Number(env.DEMO_DAILY_SEND_CAP || 20)) {
    status = 'skipped_demo_cap'
  } else {
    try {
      waId = await sendTemplate(env, { to: d.to, template: d.template, bodyParams: d.params })
      status = 'sent'
      cost = utilityRateUsd(d.to)
    } catch (err) {
      console.error(`${d.kind} failed`, d.appointmentId, err)
      status = 'failed'
    }
  }

  const stampColumn = d.kind === 'confirmation' ? 'confirmation_sent_at' : 'reminder_sent_at'
  const statements = [
    env.DB.prepare(
      `INSERT INTO message_log (clinic_id, appointment_id, kind, wa_message_id, status, cost_usd)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).bind(d.businessId, d.appointmentId, d.kind, waId, status, cost),
  ]
  // A failed send is not stamped, so a reminder is retried on the next cron run.
  if (status !== 'failed') {
    statements.push(
      env.DB.prepare(`UPDATE appointments SET ${stampColumn} = datetime('now') WHERE id = ? AND ${stampColumn} IS NULL`).bind(
        d.appointmentId,
      ),
    )
  }
  await env.DB.batch(statements)
  return status
}

async function demoSendsToday(env: Env, businessId: number): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM message_log
      WHERE clinic_id = ? AND status = 'sent' AND created_at >= datetime('now', 'start of day')`,
  )
    .bind(businessId)
    .first<{ n: number }>()
  return row?.n ?? 0
}
