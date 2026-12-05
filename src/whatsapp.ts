import type { Env } from './env'

// Meta charges per delivered template message, by the RECIPIENT's country, and the
// client pays Meta directly. These rates only estimate cost in message_log so each
// client's usage report is right. Fill in the countries you serve from Meta's current
// rate card (developers.facebook.com/docs/whatsapp/pricing) — rates change.
const UTILITY_RATE_USD_BY_PREFIX: [prefix: string, usd: number][] = [
  ['+92', 0.015], // Pakistan — verify on Meta's rate card
]
const DEFAULT_UTILITY_RATE_USD = 0.015 // placeholder until the country is listed above

/** Estimated cost of one utility template message to `phone` (E.164). */
export function utilityRateUsd(phone: string): number {
  const hit = UTILITY_RATE_USD_BY_PREFIX.find(([prefix]) => phone.startsWith(prefix))
  return hit ? hit[1] : DEFAULT_UTILITY_RATE_USD
}

/** True once WA_TOKEN and WA_PHONE_NUMBER_ID are set. Without them nothing is sent. */
export function isWhatsAppConfigured(env: Env): boolean {
  return Boolean(env.WA_TOKEN && env.WA_PHONE_NUMBER_ID)
}

export type TemplateName = 'appointment_confirmation' | 'appointment_reminder'

export type TemplateParams = {
  to: string // E.164, e.g. +923001234567
  template: TemplateName
  language?: 'en' | 'ur'
  bodyParams: string[]
}

/** Sends a WhatsApp template message. Returns the WhatsApp message id. */
export async function sendTemplate(env: Env, p: TemplateParams): Promise<string> {
  if (!isWhatsAppConfigured(env)) throw new Error('WhatsApp is not configured')
  const res = await fetch(`https://graph.facebook.com/v25.0/${env.WA_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.WA_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: p.to.replace('+', ''),
      type: 'template',
      template: {
        name: p.template,
        language: { code: p.language ?? 'en' },
        components: [
          {
            type: 'body',
            parameters: p.bodyParams.map((text) => ({ type: 'text', text })),
          },
        ],
      },
    }),
  })
  if (!res.ok) {
    throw new Error(`WhatsApp send failed: ${res.status} ${await res.text()}`)
  }
  const data = (await res.json()) as { messages?: { id: string }[] }
  return data.messages?.[0]?.id ?? ''
}

/** The text a template shows, for previews on the site. Keep in sync with docs/03-tech-spec.md. */
export function previewTemplate(template: TemplateName, params: string[]): string {
  const text =
    template === 'appointment_confirmation'
      ? 'Assalam o Alaikum {{1}}, your appointment at {{2}} is booked for {{3}}. Reply or tap below to cancel.'
      : 'Reminder: {{1}}, your appointment at {{2}} is tomorrow at {{3}}. Please confirm.'
  return text.replace(/\{\{(\d)\}\}/g, (_, n: string) => params[Number(n) - 1] ?? '')
}
