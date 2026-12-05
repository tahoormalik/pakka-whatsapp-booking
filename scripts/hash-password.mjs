// Create a staff login for a business.
// Usage: npm run hash-password -- <business_id> <email> <password>
// Prints an INSERT you can run with:
//   npx wrangler d1 execute whatsapp_booking --remote --command "<the SQL>"
const [clinicId, email, password] = process.argv.slice(2)
if (!clinicId || !email || !password) {
  console.error('Usage: npm run hash-password -- <business_id> <email> <password>')
  process.exit(1)
}
const iterations = 50000 // must match src/lib/auth.ts
const salt = crypto.getRandomValues(new Uint8Array(16))
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
const hash = `pbkdf2$${iterations}$${Buffer.from(salt).toString('base64')}$${Buffer.from(bits).toString('base64')}`
const safeEmail = email.toLowerCase().replace(/'/g, "''")
console.log(
  `INSERT INTO staff_users (clinic_id, email, password_hash, role) VALUES (${Number(clinicId)}, '${safeEmail}', '${hash}', 'owner');`,
)
