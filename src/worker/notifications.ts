import type { AppContext, Env } from './security'

type Method = 'email' | 'google'
type Notification = { user_id: string; method: Method; registered_at: number; attempts: number }

export function registrationNotification(db: D1Database, userId: string, method: Method, at: number) {
  return db.prepare('INSERT INTO registration_notifications (user_id, method, registered_at) VALUES (?, ?, ?)')
    .bind(userId, method, at)
}

export function slackWebhook(env: Env): string | null {
  try {
    const url = new URL(env.SLACK_REGISTRATION_WEBHOOK_URL || '')
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.slack.com' || url.port || url.username || url.password || url.search || url.hash) return null
    if (!/^\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/.test(url.pathname)) return null
    return url.href
  } catch { return null }
}

// Registration alerts exclude names, addresses, saved content, tokens and IDs.
export function registrationMessage(row: Pick<Notification, 'method' | 'registered_at'>) {
  return { text: `New registration — Prayers With Promises\nSign-in method: ${row.method === 'google' ? 'Google' : 'Email (verified)'}\nRegistered: ${new Date(row.registered_at).toISOString()}`, unfurl_links: false, unfurl_media: false }
}

export async function deliverRegistrationNotifications(env: Env): Promise<void> {
  const url = slackWebhook(env)
  if (!url || !env.DB) return
  const db = env.DB
  const now = Date.now()
  const pending = await db.prepare('SELECT user_id FROM registration_notifications WHERE sent_at IS NULL AND attempts < 8 AND next_attempt_at <= ? ORDER BY registered_at LIMIT 3').bind(now).all<{ user_id: string }>()
  for (const item of pending.results) {
    // Claim a lease atomically so a request and cron cannot send the same row
    // concurrently. Delivery is at-least-once if Slack accepts then DB fails.
    const row = await db.prepare('UPDATE registration_notifications SET attempts = attempts + 1, next_attempt_at = ? WHERE user_id = ? AND sent_at IS NULL AND attempts < 8 AND next_attempt_at <= ? RETURNING user_id, method, registered_at, attempts')
      .bind(Date.now() + 60_000, item.user_id, Date.now()).first<Notification>()
    if (!row) continue
    try {
      // This Worker's compatibility date predates fetch_redirect_error. Manual
      // mode is supported and response.ok rejects redirects without following.
      const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(registrationMessage(row)), signal: AbortSignal.timeout(4000), redirect: 'manual' })
      if (!response.ok || (await response.text()).trim() !== 'ok') throw new Error('delivery')
      await db.prepare('UPDATE registration_notifications SET sent_at = ? WHERE user_id = ?').bind(Date.now(), row.user_id).run()
    } catch {
      const delay = 300_000 * 2 ** Math.min(row.attempts - 1, 4)
      await db.prepare('UPDATE registration_notifications SET next_attempt_at = ? WHERE user_id = ? AND sent_at IS NULL').bind(Date.now() + delay, row.user_id).run()
      console.warn('Registration notification delivery delayed; queued for retry.')
    }
  }
}

export function scheduleRegistrationNotifications(c: AppContext): void {
  // Slack outages must never break successful registration or sign-in.
  if (!slackWebhook(c.env)) return
  c.executionCtx.waitUntil(deliverRegistrationNotifications(c.env).catch(() => {
    console.warn('Registration notification processing delayed; cron will retry.')
  }))
}
