import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { emailConfigured } from './email-auth'
import { registrationNotification, scheduleRegistrationNotifications } from './notifications'

import {
  CSRF_COOKIE,
  DAY_MS,
  SESSION_COOKIE,
  type AccountUser,
  type AppContext,
  base64url,
  fromBase64url,
  noStore,
  randomToken,
  rateLimit,
  sameOrigin,
  safeEqual,
  secureCookies,
  sha256Hex,
  siteOrigin,
  toBuffer,
  tooMany,
  readSignedJson,
  writeSignedJson,
} from './security'

/*
  Server-side Google OpenID Connect with the authorization-code flow.

  - state and nonce are random per attempt; PKCE (S256) protects the code.
  - the attempt (state, nonce, verifier, return path) travels in an
    HttpOnly, signed, short-lived cookie, so no extra table is needed.
  - the ID token is checked against Google's JWKS: RS256 signature, issuer,
    audience, expiry, issued-at and nonce.
  - the session token lives in an HttpOnly cookie; D1 stores only its hash.
*/

const OAUTH_COOKIE = 'pwp_oauth'
const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token'
const GOOGLE_JWKS = 'https://www.googleapis.com/oauth2/v3/certs'
const SESSION_TTL = 30 * DAY_MS
const OAUTH_TTL = 10 * 60 * 1000

export type { AccountUser }

export function accountsConfigured(env: AppContext['env']): boolean {
  return Boolean(env.SESSION_SECRET && env.DB)
}

export function googleConfigured(env: AppContext['env']): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.SESSION_SECRET && env.DB)
}

function secrets(env: AppContext['env']) {
  return {
    clientId: env.GOOGLE_CLIENT_ID!,
    clientSecret: env.GOOGLE_CLIENT_SECRET!,
    sessionSecret: env.SESSION_SECRET!,
  }
}

/** Only same-site absolute paths can be returned to after sign-in. */
function safeReturn(value: string | undefined, origin: string): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/'
  try {
    const url = new URL(value, origin)
    if (url.origin !== origin) return '/'
    if (url.pathname.startsWith('/api/')) return '/'
    return `${url.pathname}${url.search}`
  } catch {
    return '/'
  }
}

export async function registerSessionCookie(c: AppContext, userId: string, expectedPasswordHash?: string): Promise<boolean> {
  const token = randomToken(32)
  const id = await sha256Hex(token)
  const now = Date.now()
  const inserted = expectedPasswordHash
    ? await c.env.DB!.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM email_credentials WHERE user_id = ? AND password_hash = ?)')
      .bind(id, userId, now, now + SESSION_TTL, userId, expectedPasswordHash).run()
    : await c.env.DB!.prepare('INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .bind(id, userId, now, now + SESSION_TTL).run()
  if (!inserted.meta.changes) return false
  if (Math.random() < 0.05) {
    await c.env.DB!.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now).run()
  }
  const options = { httpOnly: true, secure: secureCookies(c), sameSite: 'Lax' as const, path: '/', maxAge: SESSION_TTL / 1000 }
  setCookie(c, SESSION_COOKIE, token, options)
  setCookie(c, CSRF_COOKIE, randomToken(24), { ...options, httpOnly: false })
  return true
}

export async function currentUser(c: AppContext): Promise<AccountUser | null> {
  const token = getCookie(c, SESSION_COOKIE)
  if (!token || !c.env.DB) return null
  const id = await sha256Hex(token)
  const row = await c.env.DB.prepare(
    'SELECT u.id AS id, u.email AS email, u.name AS name, u.picture AS picture, s.expires_at AS expiresAt FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?',
  )
    .bind(id)
    .first<{ id: string; email: string; name: string | null; picture: string | null; expiresAt: number }>()
  if (!row) return null
  if (Number(row.expiresAt) <= Date.now()) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run()
    return null
  }
  return { id: row.id, email: row.email, name: row.name ?? null, picture: row.picture ?? null }
}

export async function sessionInfo(c: AppContext) {
  noStore(c)
  const configured = accountsConfigured(c.env)
  let user: AccountUser | null = null
  if (configured) {
    try {
      user = await currentUser(c)
    } catch {
      return c.json({ configured: false, user: null, csrfToken: null, storage: Boolean(c.env.DB), unavailable: true })
    }
  }
  let csrf = getCookie(c, CSRF_COOKIE)
  if (!csrf) {
    csrf = randomToken(24)
    setCookie(c, CSRF_COOKIE, csrf, { httpOnly: false, secure: secureCookies(c), sameSite: 'Lax', path: '/', maxAge: SESSION_TTL / 1000 })
  }
  const identity = user ? await c.env.DB!.prepare('SELECT google_sub FROM users WHERE id = ?').bind(user.id).first<{ google_sub: string }>() : null
  const password = user ? await c.env.DB!.prepare('SELECT user_id FROM email_credentials WHERE user_id = ?').bind(user.id).first() : null
  return c.json({ configured, google: googleConfigured(c.env), email: configured, emailDelivery: emailConfigured(c.env), googleLinked: Boolean(identity && !identity.google_sub.startsWith('local:')), hasPassword: Boolean(password), user, csrfToken: csrf, storage: Boolean(c.env.DB) })
}

export async function startGoogle(c: AppContext) {
  noStore(c)
  if (!googleConfigured(c.env)) {
    return c.json({ error: 'Google sign-in is not configured on this site yet. You can keep using the site without an account.' }, 503)
  }
  if (!rateLimit(c, 'auth-start', 20, 60_000)) return tooMany(c)

  const { clientId, sessionSecret } = secrets(c.env)
  const origin = siteOrigin(c)
  const state = randomToken(32)
  const nonce = randomToken(32)
  const verifier = randomToken(48)
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
  const returnTo = safeReturn(c.req.query('return'), origin)
  const linking = c.req.query('link') === '1' ? await currentUser(c) : null
  if (c.req.query('link') === '1' && !linking) return c.redirect('/account?auth=error&reason=state', 302)

  const attempt = await writeSignedJson(sessionSecret, { state, nonce, verifier, returnTo, linkUserId: linking?.id, exp: Date.now() + OAUTH_TTL })
  setCookie(c, OAUTH_COOKIE, attempt, {
    httpOnly: true,
    secure: secureCookies(c),
    sameSite: 'Lax',
    path: '/api/auth',
    maxAge: OAUTH_TTL / 1000,
  })

  const url = new URL(GOOGLE_AUTH)
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', `${origin}/api/auth/google/callback`)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('state', state)
  url.searchParams.set('nonce', nonce)
  url.searchParams.set('code_challenge', challenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('prompt', 'select_account')
  return c.redirect(url.toString(), 302)
}

type Claims = {
  iss?: string
  aud?: string
  exp?: number
  iat?: number
  nonce?: string
  sub?: string
  email?: string
  email_verified?: boolean | string
  name?: string
  picture?: string
}

type Jwks = { keys: JsonWebKey[] }

let jwksCache: { keys: JsonWebKey[]; at: number } | null = null

async function googleKeys(force = false): Promise<JsonWebKey[]> {
  if (!force && jwksCache && Date.now() - jwksCache.at < 60 * 60 * 1000) return jwksCache.keys
  const response = await fetch(GOOGLE_JWKS, { headers: { accept: 'application/json' } })
  if (!response.ok) {
    if (jwksCache) return jwksCache.keys
    throw new Error('Google keys unavailable')
  }
  const body = (await response.json()) as Jwks
  if (!Array.isArray(body.keys) || body.keys.length === 0) {
    if (jwksCache) return jwksCache.keys
    throw new Error('Google keys empty')
  }
  jwksCache = { keys: body.keys, at: Date.now() }
  return body.keys
}

async function verifyIdToken(idToken: string, clientId: string, nonce: string): Promise<Claims> {
  const parts = idToken.split('.')
  if (parts.length !== 3) throw new Error('Malformed token')
  const [headerPart, payloadPart, signaturePart] = parts as [string, string, string]
  const header = JSON.parse(new TextDecoder().decode(fromBase64url(headerPart))) as { alg?: string; kid?: string }
  if (header.alg !== 'RS256') throw new Error('Unsupported token algorithm')

  let keys = await googleKeys()
  let jwk = keys.find((key) => (key as { kid?: string }).kid === header.kid)
  if (!jwk) {
    keys = await googleKeys(true)
    jwk = keys.find((key) => (key as { kid?: string }).kid === header.kid)
  }
  if (!jwk) throw new Error('Signing key not found')

  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    toBuffer(fromBase64url(signaturePart)),
    toBuffer(new TextEncoder().encode(`${headerPart}.${payloadPart}`)),
  )
  if (!valid) throw new Error('Bad token signature')

  const claims = JSON.parse(new TextDecoder().decode(fromBase64url(payloadPart))) as Claims
  const now = Math.floor(Date.now() / 1000)
  if (claims.iss !== 'https://accounts.google.com' && claims.iss !== 'accounts.google.com') throw new Error('Bad issuer')
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud]
  if (!audience.includes(clientId)) throw new Error('Bad audience')
  if (typeof claims.exp !== 'number' || claims.exp + 60 < now) throw new Error('Token expired')
  if (typeof claims.iat !== 'number' || claims.iat - 300 > now) throw new Error('Token issued in the future')
  if (!claims.nonce || !safeEqual(claims.nonce, nonce)) throw new Error('Nonce mismatch')
  if (!claims.sub || claims.sub.length > 255 || claims.sub.startsWith('local:') || !claims.email) throw new Error('Missing account details')
  if (claims.email_verified !== true && claims.email_verified !== 'true') throw new Error('Email not verified')
  return claims
}

async function upsertUser(c: AppContext, claims: Claims, linkUserId?: string): Promise<string> {
  const db = c.env.DB!
  const now = Date.now()
  const sub = String(claims.sub)
  const email = String(claims.email).trim().toLowerCase().slice(0, 254)
  const name = claims.name ? String(claims.name).slice(0, 120) : null
  const picture = claims.picture ? String(claims.picture).slice(0, 500) : null
  const existing = await db.prepare('SELECT id FROM users WHERE google_sub = ?').bind(sub).first<{ id: string }>()
  if (linkUserId) {
    const active = await currentUser(c)
    if (!active || active.id !== linkUserId || active.email.toLowerCase() !== email || (existing && existing.id !== linkUserId)) throw new Error('link')
    const identity = await db.prepare('SELECT google_sub FROM users WHERE id = ?').bind(linkUserId).first<{ google_sub: string }>()
    if (!identity || (!identity.google_sub.startsWith('local:') && identity.google_sub !== sub)) throw new Error('link')
    await db.prepare('UPDATE users SET google_sub = ?, picture = ?, updated_at = ? WHERE id = ?').bind(sub, picture, now, linkUserId).run()
    return linkUserId
  }
  if (existing) {
    await db.prepare('UPDATE users SET email = ?, name = ?, picture = ?, updated_at = ? WHERE id = ?').bind(email, name, picture, now, existing.id).run()
    return existing.id
  }
  // Matching email alone must not silently link two authentication methods.
  const passwordAccount = await db.prepare('SELECT user_id FROM email_credentials WHERE email = ?').bind(email).first()
  if (passwordAccount) throw new Error('link')
  const id = `usr_${randomToken(16)}`
  await db.batch([
    db.prepare('INSERT INTO users (id, google_sub, email, name, picture, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, sub, email, name, picture, now, now),
    registrationNotification(db, id, 'google', now),
  ])
  return id
}

function backTo(origin: string, returnTo: string, status: 'ok' | 'error', reason?: string) {
  const url = new URL(returnTo, origin)
  url.searchParams.set('auth', status)
  if (reason) url.searchParams.set('reason', reason)
  return `${url.pathname}${url.search}`
}

export async function googleCallback(c: AppContext) {
  noStore(c)
  const origin = siteOrigin(c)
  const cookie = getCookie(c, OAUTH_COOKIE)
  deleteCookie(c, OAUTH_COOKIE, { path: '/api/auth', secure: secureCookies(c) })

  if (!googleConfigured(c.env)) return c.redirect(backTo(origin, '/', 'error', 'unconfigured'), 302)
  if (!rateLimit(c, 'auth-callback', 20, 60_000)) return tooMany(c)
  if (!cookie) return c.redirect(backTo(origin, '/', 'error', 'state'), 302)

  const { clientId, clientSecret, sessionSecret } = secrets(c.env)
  const attempt = await readSignedJson<{ state: string; nonce: string; verifier: string; returnTo: string; linkUserId?: string; exp: number }>(
    sessionSecret,
    cookie,
  )
  if (!attempt) return c.redirect(backTo(origin, '/', 'error', 'state'), 302)

  const url = new URL(c.req.url)
  const state = url.searchParams.get('state')
  if (!state || !safeEqual(state, attempt.state)) return c.redirect(backTo(origin, attempt.returnTo, 'error', 'state'), 302)
  if (url.searchParams.get('error')) return c.redirect(backTo(origin, attempt.returnTo, 'error', 'cancelled'), 302)
  const code = url.searchParams.get('code')
  if (!code) return c.redirect(backTo(origin, attempt.returnTo, 'error', 'missing'), 302)

  try {
    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${origin}/api/auth/google/callback`,
      grant_type: 'authorization_code',
      code_verifier: attempt.verifier,
    })
    const response = await fetch(GOOGLE_TOKEN, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: body.toString(),
    })
    if (!response.ok) return c.redirect(backTo(origin, attempt.returnTo, 'error', 'exchange'), 302)
    const token = (await response.json()) as { id_token?: string }
    if (!token.id_token) return c.redirect(backTo(origin, attempt.returnTo, 'error', 'exchange'), 302)

    const claims = await verifyIdToken(token.id_token, clientId, attempt.nonce)
    const userId = await upsertUser(c, claims, attempt.linkUserId)
    await registerSessionCookie(c, userId)
    scheduleRegistrationNotifications(c)
    return c.redirect(backTo(origin, attempt.returnTo, 'ok'), 302)
  } catch (error) {
    return c.redirect(backTo(origin, attempt.returnTo, 'error', error instanceof Error && error.message === 'link' ? 'link' : 'verify'), 302)
  }
}

export async function logout(c: AppContext) {
  noStore(c)
  if (!sameOrigin(c)) return c.json({ error: 'Invalid request origin.' }, 403)
  const token = getCookie(c, SESSION_COOKIE)
  if (token && c.env.DB) {
    const id = await sha256Hex(token)
    try {
      await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run()
    } catch {
      // Keep the cookies so the visitor can retry: an unrevoked token must not
      // be reported as a finished sign-out.
      return c.json({ error: 'Sign-out did not finish. Try again.' }, 503)
    }
  }
  const secure = secureCookies(c)
  deleteCookie(c, SESSION_COOKIE, { path: '/', secure })
  deleteCookie(c, CSRF_COOKIE, { path: '/', secure })
  return c.json({ ok: true })
}
