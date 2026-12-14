import type { Context } from 'hono'
import { getCookie } from 'hono/cookie'

/* Shared Worker security helpers: bindings, cookie crypto, origin/CSRF checks,
   a small per-isolate rate limiter and response headers. */

export type Env = {
  PRAYER_MODERATOR_TOKEN?: string
  ASSETS: Fetcher
  DB?: D1Database
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  SESSION_SECRET?: string
  SITE_ORIGIN?: string
  RESEND_API_KEY?: string
  EMAIL_FROM?: string
  SLACK_REGISTRATION_WEBHOOK_URL?: string
}

export type AccountUser = { id: string; email: string; name: string | null; picture: string | null }

export type AppContext = Context<{ Bindings: Env; Variables: { user: AccountUser } }>

export const SESSION_COOKIE = 'pwp_session'
export const CSRF_COOKIE = 'pwp_csrf'
export const DAY_MS = 24 * 60 * 60 * 1000

const encoder = new TextEncoder()

/** Copy bytes into a plain ArrayBuffer for WebCrypto. */
export function toBuffer(value: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(value.byteLength)
  new Uint8Array(copy).set(value)
  return copy
}

export function base64url(bytes: Uint8Array): string {
  let raw = ''
  for (const byte of bytes) raw += String.fromCharCode(byte)
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64url(value: string): Uint8Array {
  const base = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base + '='.repeat((4 - (base.length % 4)) % 4)
  const raw = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

export function randomToken(bytes = 32): string {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)))
}

export async function sha256Hex(value: string | Uint8Array): Promise<string> {
  const data = typeof value === 'string' ? encoder.encode(value) : value
  const digest = await crypto.subtle.digest('SHA-256', toBuffer(data))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const hmacKeys = new Map<string, CryptoKey>()

async function hmacKey(secret: string): Promise<CryptoKey> {
  const cached = hmacKeys.get(secret)
  if (cached) return cached
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
  hmacKeys.set(secret, key)
  return key
}

export async function hmac(secret: string, data: string): Promise<string> {
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), toBuffer(encoder.encode(data)))
  return base64url(new Uint8Array(signature))
}

/** Constant-time string compare for tokens and signatures. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export function siteOrigin(c: AppContext): string {
  const configured = c.env.SITE_ORIGIN?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return new URL(c.req.url).origin
}

export function secureCookies(c: AppContext): boolean {
  return new URL(c.req.url).protocol === 'https:'
}

export function noStore(c: AppContext) {
  c.header('Cache-Control', 'no-store, max-age=0')
  c.header('Pragma', 'no-cache')
  c.header('Expires', '0')
}

/** Same-origin check for state-changing API calls. */
export function sameOrigin(c: AppContext): boolean {
  const origin = c.req.header('origin')
  const expected = siteOrigin(c)
  if (origin && origin !== expected) return false
  const fetchSite = c.req.header('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false
  return true
}

/** Double-submit CSRF: header must equal the readable csrf cookie. */
export function csrfValid(c: AppContext): boolean {
  const header = c.req.header('x-csrf-token')
  const cookie = getCookie(c, CSRF_COOKIE)
  return Boolean(header && cookie && safeEqual(header, cookie))
}

type Window = { count: number; reset: number }
const windows = new Map<string, Window>()

/*
  A per-isolate fixed window. Cloudflare may run several isolates, so this is a
  speed bump against scripted abuse, not a global quota. Durable rate limiting
  can be added later with the Workers rate-limit binding.
*/
export function rateLimit(c: AppContext, name: string, limit: number, windowMs: number): boolean {
  const ip = c.req.header('cf-connecting-ip') ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const key = `${name}:${ip}`
  const now = Date.now()
  const current = windows.get(key)
  if (!current || current.reset <= now) {
    windows.set(key, { count: 1, reset: now + windowMs })
    pruneWindows(now)
    return true
  }
  if (current.count >= limit) return false
  current.count++
  return true
}

function pruneWindows(now: number) {
  if (windows.size < 5000) return
  for (const [key, value] of windows) if (value.reset <= now) windows.delete(key)
}

export function tooMany(c: AppContext) {
  c.header('Retry-After', '60')
  return c.json({ error: 'Too many requests. Wait a minute and try again.' }, 429)
}

export async function readSignedJson<T>(secret: string, value: string): Promise<T | null> {
  const dot = value.lastIndexOf('.')
  if (dot <= 0) return null
  const payload = value.slice(0, dot)
  const signature = value.slice(dot + 1)
  if (!safeEqual(signature, await hmac(secret, payload))) return null
  try {
    const parsed = JSON.parse(new TextDecoder().decode(fromBase64url(payload))) as T & { exp?: number }
    if (typeof parsed.exp === 'number' && parsed.exp <= Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

export async function writeSignedJson(secret: string, payload: unknown): Promise<string> {
  const encoded = base64url(encoder.encode(JSON.stringify(payload)))
  return `${encoded}.${await hmac(secret, encoded)}`
}
