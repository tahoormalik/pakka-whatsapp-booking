// Change (or create) a staff login's password on the LIVE database.
// The password is typed here, hidden, and never shown or saved anywhere except as a hash.
//
// Usage:  npm run set-password -- owner@demo.test
//         npm run set-password -- someone@client.com 2     (creates the login for business id 2 if missing)
import { execFileSync } from 'node:child_process'
import readline from 'node:readline'

const [emailArg, businessId] = process.argv.slice(2)
if (!emailArg) {
  console.error('Usage: npm run set-password -- <email> [business_id]')
  process.exit(1)
}
const email = emailArg.trim().toLowerCase()
if (!/^[^\s@']+@[^\s@']+$/.test(email)) {
  console.error('That does not look like an email address.')
  process.exit(1)
}

// Typed characters are not echoed. Lines are read through one iterator so
// nothing is lost between the two questions.
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
let muted = false
rl._writeToOutput = (s) => {
  if (!muted) rl.output.write(s)
}
const lines = rl[Symbol.asyncIterator]()
async function askHidden(question) {
  process.stdout.write(question)
  muted = true
  const { value } = await lines.next()
  muted = false
  process.stdout.write('\n')
  return value ?? ''
}

const pw = await askHidden('New password (hidden): ')
const again = await askHidden('Type it again: ')
rl.close()
if (pw !== again) {
  console.error('The two passwords do not match. Nothing changed.')
  process.exit(1)
}
if (pw.length < 10) {
  console.error('Use at least 10 characters. Nothing changed.')
  process.exit(1)
}

const iterations = 50000 // must match src/lib/auth.ts
const salt = crypto.getRandomValues(new Uint8Array(16))
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits'])
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
const hash = `pbkdf2$${iterations}$${Buffer.from(salt).toString('base64')}$${Buffer.from(bits).toString('base64')}`

const sql = businessId
  ? `INSERT INTO staff_users (clinic_id, email, password_hash, role) VALUES (${Number(businessId)}, '${email}', '${hash}', 'owner')
       ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash RETURNING email;`
  : `UPDATE staff_users SET password_hash = '${hash}' WHERE email = '${email}' RETURNING email;`

let out
try {
  out = execFileSync(
    'npx',
    ['wrangler', 'd1', 'execute', 'whatsapp_booking', process.env.D1_LOCAL ? '--local' : '--remote', '--json', '--command', sql],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )
} catch (err) {
  const detail = String(err.stdout || err.stderr || err.message).match(/"text":\s*"([^"]+)"/)?.[1] ?? 'see the wrangler output above'
  console.error(`Could not update the database: ${detail}. Nothing changed. (Run from the app/ folder, logged in with wrangler.)`)
  process.exit(1)
}
const changes = JSON.parse(out)?.[0]?.results?.length ?? 0
console.log(changes > 0 ? `Password set for ${email}.` : `No login found for ${email}. Nothing changed.`)
