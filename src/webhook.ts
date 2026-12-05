// Meta WhatsApp webhook: delivery statuses and Confirm / Cancel button replies.
import type { Env } from './env'

/** Checks the X-Hub-Signature-256 header (HMAC-SHA256 of the raw body with the app secret). */
export async function verifySignature(secret: string, rawBody: string, header: string | undefined): Promise<boolean> {
  if (!header?.startsWith('sha256=')) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'verify',
  ])
  const hex = header.slice(7)
  if (!/^[0-9a-f]{64}$/i.test(hex)) return false
  const sig = new Uint8Array(hex.match(/../g)!.map((h) => parseInt(h, 16)))
  return crypto.subtle.verify('HMAC', key, sig, new TextEncoder().encode(rawBody))
}

type WaStatus = { id: string; status: string }
type WaMessage = {
  from: string
  id: string
  type: string
  context?: { id?: string }
  button?: { payload?: string; text?: string }
  interactive?: { button_reply?: { id?: string; title?: string } }
  text?: { body?: string }
}
type WaPayload = {
  entry?: { changes?: { value?: { statuses?: WaStatus[]; messages?: WaMessage[] } }[] }[]
}

export async function handleWebhook(env: Env, payload: WaPayload): Promise<void> {
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const s of change.value?.statuses ?? []) {
        await env.DB.prepare('UPDATE message_log SET status = ? WHERE wa_message_id = ?').bind(s.status, s.id).run()
      }
      for (const m of change.value?.messages ?? []) {
        await handleReply(env, m)
      }
    }
  }
}

/** Maps a Confirm / Cancel tap (or a typed "confirm"/"cancel") to the appointment it answers. */
async function handleReply(env: Env, m: WaMessage): Promise<void> {
  const answer = (m.button?.payload ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.text?.body ?? '')
    .trim()
    .toLowerCase()
  const status = answer.startsWith('confirm') ? 'confirmed' : answer.startsWith('cancel') ? 'cancelled' : null
  if (!status) return

  const phone = '+' + m.from.replace(/\D/g, '')
  type Target = { id: number; clinic_id: number }
  // Prefer the appointment whose message they replied to; otherwise their next upcoming one.
  let target: Target | null = null
  if (m.context?.id) {
    target = await env.DB.prepare(
      `SELECT a.id, a.clinic_id FROM message_log l JOIN appointments a ON a.id = l.appointment_id
        WHERE l.wa_message_id = ? AND a.patient_phone = ?`,
    )
      .bind(m.context.id, phone)
      .first<Target>()
  }
  target ??= await env.DB.prepare(
    `SELECT id, clinic_id FROM appointments
      WHERE patient_phone = ? AND status IN ('booked','confirmed') AND starts_at > ?
      ORDER BY starts_at LIMIT 1`,
  )
    .bind(phone, new Date().toISOString())
    .first<Target>()
  if (!target) return

  await env.DB.batch([
    env.DB.prepare(
      `UPDATE appointments SET status = ? WHERE id = ? AND status IN ('booked','confirmed')`,
    ).bind(status, target.id),
    env.DB.prepare(
      `INSERT INTO message_log (clinic_id, appointment_id, kind, wa_message_id, status, cost_usd)
       VALUES (?, ?, 'reply', ?, ?, 0)`,
    ).bind(target.clinic_id, target.id, m.id, status),
  ])
}
