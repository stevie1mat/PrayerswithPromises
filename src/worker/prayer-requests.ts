import type { AppContext } from './security'
import { hmac, randomToken, safeEqual, sha256Hex, siteOrigin } from './security'
import topics from '../prayerTopics.json'

const DAY = 86_400_000
const unavailable = (c: AppContext) => c.json({ error: 'Prayer requests are unavailable right now. Please try again later.' }, 503)
const configured = (c: AppContext) => Boolean(c.env.DB && c.env.PRAYER_MODERATOR_TOKEN && c.env.PRAYER_MODERATOR_TOKEN.length >= 32)
const validOrigin = (c: AppContext) => c.req.header('origin') === siteOrigin(c) && (!c.req.header('sec-fetch-site') || c.req.header('sec-fetch-site') === 'same-origin')
async function body(c: AppContext): Promise<Record<string, unknown> | null> {
  if (!c.req.header('content-type')?.toLowerCase().startsWith('application/json')) return null
  const reader = c.req.raw.body?.getReader()
  if (!reader) return null
  let size = 0; const parts: Uint8Array[] = []
  try {
    while (true) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength; if (size > 8192) { await reader.cancel(); return null }; parts.push(part.value) }
    const all = new Uint8Array(size); let offset = 0
    for (const part of parts) { all.set(part, offset); offset += part.length }
    const value = JSON.parse(new TextDecoder().decode(all))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch { return null }
}
async function quota(c: AppContext, action: string, max: number) {
  const now = Date.now(); const window = Math.floor(now / 3_600_000)
  // Cloudflare supplies this header; untrusted forwarded headers are not used.
  const ip = c.req.header('cf-connecting-ip') || 'local'
  const hash = await hmac(c.env.PRAYER_MODERATOR_TOKEN!, `${action}:${ip}:${window}`)
  const key = `${action}:${hash}`
  const row = await c.env.DB!.prepare('INSERT INTO prayer_request_limits(key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count < ? RETURNING count').bind(key, (window + 1) * 3_600_000, max).first()
  return Boolean(row)
}
async function globalQuota(c: AppContext) {
  const window = Math.floor(Date.now() / 3_600_000)
  return Boolean(await c.env.DB!.prepare('INSERT INTO prayer_request_limits(key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count < 500 RETURNING count').bind(`global:${window}`, (window + 1) * 3_600_000).first())
}
export async function cleanPrayerRequests(db: D1Database) {
  const now = Date.now()
  await db.batch([db.prepare('DELETE FROM prayer_requests WHERE expires_at <= ?').bind(now), db.prepare('DELETE FROM prayer_request_limits WHERE reset_at <= ?').bind(now)])
}
function denied(c: AppContext) { c.header('Retry-After', '3600'); return c.json({ error: 'Too many requests. Please try again in an hour.' }, 429) }
function publicRow(row: Record<string, unknown>) { return { id: row.id, displayName: row.display_name, category: row.category, text: row.request_text, createdAt: row.created_at, status: row.status } }
export async function listPrayerRequests(c: AppContext) {
  c.header('X-Robots-Tag', 'noindex, nofollow')
  if (!configured(c)) return unavailable(c)
  try {
    const result = await c.env.DB!.prepare("SELECT id,display_name,category,request_text,created_at FROM prayer_requests WHERE status='approved' AND expires_at > ? ORDER BY approved_at DESC,id LIMIT 30").bind(Date.now()).all()
    return c.json({ requests: result.results.map(publicRow) })
  } catch { return unavailable(c) }
}
export async function submitPrayerRequest(c: AppContext) {
  if (!validOrigin(c)) return c.json({ error: 'Please send your request from this website.' }, 403)
  if (!configured(c)) return unavailable(c)
  const data = await body(c)
  if (!data) return c.json({ error: 'Send a valid request under 8 KB.' }, 400)
  if (typeof data.website === 'string' && data.website) return c.json({ error: 'Please leave the website field empty.' }, 400)
  const text = typeof data.text === 'string' ? data.text.trim() : ''
  const displayName = typeof data.displayName === 'string' ? data.displayName.trim() || 'Anonymous' : 'Anonymous'
  if (data.consent !== true || text.length < 20 || text.length > 600 || displayName.length > 40 || !topics.some(t => t.slug === data.category) || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text + displayName)) return c.json({ error: 'Choose a topic, use 20–600 characters, a name of up to 40 characters, and agree to public display.' }, 400)
  if (/(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\d ().-]*){9,})/i.test(text + ' ' + displayName)) return c.json({ error: 'Please remove links, email addresses and phone numbers before submitting.' }, 400)
  try {
    if (!await quota(c, 'submit', 3) || !await globalQuota(c)) return denied(c)
    const id = crypto.randomUUID(); const token = randomToken(); const now = Date.now()
    await c.env.DB!.prepare('INSERT INTO prayer_requests(id,display_name,category,request_text,status,created_at,expires_at,removal_hash) VALUES (?,?,?,?,\'pending\',?,?,?)').bind(id, displayName, data.category, text, now, now + 30 * DAY, await sha256Hex(token)).run()
    return c.json({ received: true, removalCode: token }, 201)
  } catch { return unavailable(c) }
}
export async function withdrawPrayerRequest(c: AppContext) {
  if (!validOrigin(c)) return c.json({ error: 'Invalid request origin.' }, 403)
  if (!configured(c)) return unavailable(c)
  const data = await body(c)
  if (!data || typeof data.code !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(data.code)) return c.json({ error: 'Enter your complete private removal code.' }, 400)
  try {
    if (!await quota(c, 'withdraw', 15)) return denied(c)
    const result = await c.env.DB!.prepare('DELETE FROM prayer_requests WHERE removal_hash=?').bind(await sha256Hex(data.code)).run()
    if (!result.meta.changes) return c.json({ error: 'The code was not found, or the request has already been removed or expired.' }, 404)
    return c.json({ removed: true })
  } catch { return unavailable(c) }
}
export async function reviewPrayerRequests(c: AppContext) {
  if (!validOrigin(c)) return c.json({ error: 'Invalid request origin.' }, 403)
  if (!configured(c)) return unavailable(c)
  const authorization = c.req.header('authorization') || ''
  if (!authorization.startsWith('Bearer ') || !safeEqual(authorization.slice(7), c.env.PRAYER_MODERATOR_TOKEN!)) return c.json({ error: 'Moderator access required.' }, 401)
  const data = await body(c)
  if (!data) return c.json({ error: 'Invalid review request.' }, 400)
  try {
    if (!await quota(c, 'review', 240)) return denied(c)
    if (data.action === 'list') {
      const result = await c.env.DB!.prepare("SELECT id,display_name,category,request_text,status,created_at FROM prayer_requests WHERE expires_at > ? ORDER BY CASE WHEN status='pending' THEN 0 ELSE 1 END,created_at ASC,id LIMIT 100").bind(Date.now()).all()
      return c.json({ requests: result.results.map(publicRow) })
    }
    if (typeof data.id !== 'string' || !/^[a-f0-9-]{36}$/.test(data.id)) return c.json({ error: 'Invalid request identifier.' }, 400)
    let result
    if (data.action === 'approve') result = await c.env.DB!.prepare("UPDATE prayer_requests SET status='approved',approved_at=?,expires_at=? WHERE id=? AND status='pending' AND expires_at>?").bind(Date.now(), Date.now() + 30 * DAY, data.id, Date.now()).run()
    else if (data.action === 'reject' || data.action === 'remove') result = await c.env.DB!.prepare('DELETE FROM prayer_requests WHERE id=?').bind(data.id).run()
    else return c.json({ error: 'Unknown review action.' }, 400)
    if (!result.meta.changes) return c.json({ error: 'Request not found, expired, or already reviewed.' }, 409)
    return c.json({ updated: true })
  } catch { return unavailable(c) }
}
