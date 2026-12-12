import { deleteCookie } from 'hono/cookie'
import { registerSessionCookie } from './auth'
import { type AppContext, CSRF_COOKIE, DAY_MS, SESSION_COOKIE, csrfValid, hmac, noStore, randomToken, sameOrigin, secureCookies, sha256Hex, siteOrigin, tooMany } from './security'
import { checkPassword, hashPassword, validPassword } from './passwords'
import { registrationNotification, scheduleRegistrationNotifications } from './notifications'

export function emailConfigured(env: AppContext['env']): boolean {
  return Boolean(env.DB && env.SESSION_SECRET && env.RESEND_API_KEY && env.EMAIL_FROM)
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  return email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/.test(email) ? email : null
}

// D1 enforces these windows across Worker instances. Identifiers are HMACs,
// so this table retains neither raw IP addresses nor raw email addresses.
async function limit(c: AppContext, kind: string, identifier: string, max: number, ms: number): Promise<boolean> {
  const bucket = Math.floor(Date.now() / ms)
  const id = `${kind}:${bucket}:${await hmac(c.env.SESSION_SECRET!, identifier)}`
  const row = await c.env.DB!.prepare('INSERT INTO auth_limits (id, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count')
    .bind(id, (bucket + 1) * ms, max).first<{ count: number }>()
  return Boolean(row)
}

async function guard(c: AppContext) {
  noStore(c)
  if (!sameOrigin(c) || !csrfValid(c)) return c.json({ error: 'Refresh the page and try again.' }, 403)
  if (!c.env.DB || !c.env.SESSION_SECRET) return c.json({ error: 'Account sign-in is temporarily unavailable.' }, 503)
  const ip = c.req.header('cf-connecting-ip') || 'local'
  if (!await limit(c, 'auth-ip', ip, 40, 15 * 60_000)) return tooMany(c)
  if (!c.req.header('content-type')?.includes('application/json')) return c.json({ error: 'Expected JSON.' }, 415)
  return null
}

async function body(c: AppContext): Promise<Record<string, unknown> | null> {
  // Bounded stream read also covers chunked requests without Content-Length.
  const reader = c.req.raw.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 4096) { await reader.cancel(); return null }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
  try {
    const value = JSON.parse(new TextDecoder().decode(bytes))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch { return null }
}

export async function requestEmail(c: AppContext, purpose: 'register' | 'reset') {
  const denied = await guard(c)
  if (denied) return denied
  if (!emailConfigured(c.env)) return c.json({ error: 'Email delivery is temporarily unavailable. Please try Google sign-in.' }, 503)
  const data = await body(c)
  const email = normalizeEmail(data?.email)
  if (!email) return c.json({ error: 'Enter a valid email address.' }, 400)
  const name = typeof data?.name === 'string' ? data.name.trim().slice(0, 120) : ''
  if (!await limit(c, 'email-request', email, 3, 15 * 60_000)) return tooMany(c)
  const credential = await c.env.DB!.prepare('SELECT user_id FROM email_credentials WHERE email = ?').bind(email).first()
  const message = purpose === 'register'
    ? 'If this address can be registered, we’ll email a link to verify it and choose a password. Already registered? Sign in or reset your password.'
    : 'If this address has an email/password account, we’ll send a password-reset link. If you use Google, you can continue with Google.'
  if ((purpose === 'register' && credential) || (purpose === 'reset' && !credential)) return c.json({ ok: true, message })
  // Keep headroom within Resend's free-plan daily quota, shared by both flows.
  if (!await limit(c, 'email-daily', 'all', 90, DAY_MS)) return c.json({ error: 'Email delivery has reached today’s limit. Please try again tomorrow or continue with Google.' }, 503)
  const token = randomToken(32)
  const id = await sha256Hex(token)
  const now = Date.now()
  const ttl = purpose === 'register' ? DAY_MS : 30 * 60_000
  await c.env.DB!.batch([
    c.env.DB!.prepare('DELETE FROM email_tokens WHERE expires_at < ?').bind(now),
    c.env.DB!.prepare('DELETE FROM auth_limits WHERE expires_at < ?').bind(now),
    c.env.DB!.prepare('INSERT INTO email_tokens (id, email, purpose, name, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, email, purpose, name, now, now + ttl),
  ])
  // Fragment tokens never reach HTTP logs or Referer headers. GETs never
  // consume a token; password submission is an explicit POST with CSRF.
  const link = `${siteOrigin(c)}/account#action=${purpose}&token=${token}`
  const subject = purpose === 'register' ? 'Verify your email — Prayers With Promises' : 'Reset your password — Prayers With Promises'
  const text = purpose === 'register'
    ? `Verify your email address and choose a password for Prayers With Promises:\n\n${link}\n\nThis link expires in 24 hours. If you already use Google with this email, this adds a password to that account. If you did not request this, ignore this email. No account is created or changed until you choose a password.`
    : `Reset your Prayers With Promises password:\n\n${link}\n\nThis link expires in 30 minutes and can be used once. Resetting signs out your existing sessions. If you did not request this, ignore this email; your password will not change.`
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${c.env.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': `pwp-${id}` },
      body: JSON.stringify({ from: c.env.EMAIL_FROM, to: [email], subject, text }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) throw new Error('delivery')
  } catch {
    await c.env.DB!.prepare('DELETE FROM email_tokens WHERE id = ?').bind(id).run()
    return c.json({ error: 'The email could not be sent. Please try again later.' }, 503)
  }
  return c.json({ ok: true, message })
}

type Token = { email: string; purpose: 'register' | 'reset'; name: string | null }

export async function completeEmail(c: AppContext) {
  const denied = await guard(c)
  if (denied) return denied
  const data = await body(c)
  if (!validPassword(data?.password)) return c.json({ error: 'Use 15–128 characters for your password. Spaces and passphrases are welcome.' }, 400)
  if (typeof data?.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(data.token)) return c.json({ error: 'This link is invalid or expired. Request a new one.' }, 400)
  const id = await sha256Hex(data.token)
  const token = await c.env.DB!.prepare('SELECT email, purpose, name FROM email_tokens WHERE id = ? AND expires_at > ?').bind(id, Date.now()).first<Token>()
  if (!token) return c.json({ error: 'This link is invalid or expired. Request a new one.' }, 400)
  if (!await limit(c, 'email-complete', token.email, 6, 15 * 60_000)) return tooMany(c)
  const passwordHash = await hashPassword(data.password)
  // DELETE RETURNING is an atomic single-use claim, including simultaneous POSTs.
  const claimed = await c.env.DB!.prepare('DELETE FROM email_tokens WHERE id = ? AND expires_at > ? RETURNING email').bind(id, Date.now()).first()
  if (!claimed) return c.json({ error: 'This link has already been used. Request a new one.' }, 400)
  const now = Date.now()
  const db = c.env.DB!
  const credential = await db.prepare('SELECT user_id FROM email_credentials WHERE email = ?').bind(token.email).first<{ user_id: string }>()
  let userId: string
  if (token.purpose === 'reset') {
    if (!credential) return c.json({ error: 'Request a new password-reset link.' }, 400)
    userId = credential.user_id
    await db.batch([
      db.prepare('UPDATE email_credentials SET password_hash = ?, updated_at = ? WHERE user_id = ?').bind(passwordHash, now, userId),
      db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
      db.prepare('DELETE FROM email_tokens WHERE email = ?').bind(token.email),
    ])
    // Do not sign in automatically after recovery; require the new password.
    const secure = secureCookies(c)
    deleteCookie(c, SESSION_COOKIE, { path: '/', secure })
    deleteCookie(c, CSRF_COOKIE, { path: '/', secure })
    return c.json({ ok: true, reset: true, message: 'Password updated. Sign in with your new password.' })
  }
  // A second registration link must never overwrite an already-set password.
  if (credential) return c.json({ error: 'This email is already registered. Sign in or reset your password.' }, 409)
  const matches = await db.prepare('SELECT id FROM users WHERE lower(email) = ? LIMIT 2').bind(token.email).all<{ id: string }>()
  if (matches.results.length > 1) return c.json({ error: 'Please sign in with Google and contact support to add an email password.' }, 409)
  const existing = matches.results[0]
  userId = existing?.id || `usr_${randomToken(16)}`
  const statements = []
  if (!existing) statements.push(db.prepare('INSERT INTO users (id, google_sub, email, name, picture, created_at, updated_at) VALUES (?, ?, ?, ?, NULL, ?, ?)').bind(userId, `local:${userId}`, token.email, token.name, now, now))
  if (!existing) statements.push(registrationNotification(db, userId, 'email', now))
  statements.push(
    db.prepare('INSERT INTO email_credentials (email, user_id, password_hash, verified_at, updated_at) VALUES (?, ?, ?, ?, ?)').bind(token.email, userId, passwordHash, now, now),
    db.prepare('DELETE FROM email_tokens WHERE email = ?').bind(token.email),
  )
  try { await db.batch(statements) } catch {
    return c.json({ error: 'Account setup did not finish. If already registered, sign in; otherwise request a new verification link.' }, 409)
  }
  scheduleRegistrationNotifications(c)
  if (!await registerSessionCookie(c, userId, passwordHash)) return c.json({ ok: true, message: 'Your account is ready. Sign in with your current password.' })
  return c.json({ ok: true, message: 'Email verified. Your account is ready.' })
}

export async function loginEmail(c: AppContext) {
  const denied = await guard(c)
  if (denied) return denied
  const data = await body(c)
  const email = normalizeEmail(data?.email)
  if (!email || typeof data?.password !== 'string' || [...data.password].length > 128) return c.json({ error: 'Email or password is incorrect.' }, 401)
  if (!await limit(c, 'email-login', email, 10, 15 * 60_000)) return tooMany(c)
  const credential = await c.env.DB!.prepare('SELECT user_id, password_hash FROM email_credentials WHERE email = ?').bind(email).first<{ user_id: string; password_hash: string }>()
  if (!await checkPassword(data.password, credential?.password_hash) || !credential) return c.json({ error: 'Email or password is incorrect.' }, 401)
  if (!await registerSessionCookie(c, credential.user_id, credential.password_hash)) return c.json({ error: 'Your password changed. Sign in with your current password.' }, 401)
  return c.json({ ok: true })
}
