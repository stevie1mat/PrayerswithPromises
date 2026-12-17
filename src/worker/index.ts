import { listPrayerRequests, submitPrayerRequest, withdrawPrayerRequest, reviewPrayerRequests, cleanPrayerRequests } from './prayer-requests'
import { Hono } from 'hono'
import site from '../site.json'
import { latestChannelShort } from './channel-shorts'
import { canonicalRedirect } from './canonical'

import { accountsConfigured, currentUser, googleCallback, logout, sessionInfo, startGoogle } from './auth'
import { completeEmail, loginEmail, requestEmail } from './email-auth'
import { deliverRegistrationNotifications } from './notifications'
import { PayloadError, StorageUnavailable, accountState, readItems, saveItems } from './records'
import { type AccountUser, type Env, csrfValid, noStore, rateLimit, sameOrigin, tooMany } from './security'

type Bindings = Env
type Variables = { user: AccountUser }

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

/*
  Prayers With Promises runs as one Cloudflare Worker: public pages come from
  the assets binding, optional account data from D1. Every public page keeps
  working when Google or D1 is not configured.
*/

app.use('*', async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.header('X-Frame-Options', 'DENY')
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  if (c.req.path.startsWith('/api/')) noStore(c)
  if (c.req.path === '/account' || c.req.path === '/prayer-review') {
    noStore(c)
    c.header('X-Robots-Tag', 'noindex, nofollow')
    c.header('Referrer-Policy', 'no-referrer')
  }
  if (c.res.headers.get('content-type')?.includes('text/html')) {
    c.header('Content-Type', 'text/html; charset=utf-8')
  }
  if (import.meta.env.PROD && c.res.headers.get('content-type')?.includes('text/html')) {
    c.header('Content-Security-Policy', [
      "default-src 'self'",
      "script-src 'self' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'", // Existing React and map layout styles.
      "img-src 'self' data: blob: https://i.ytimg.com https://lh3.googleusercontent.com",
      "font-src 'self'",
      "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
      'frame-src https://www.youtube-nocookie.com https://www.googletagmanager.com',
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join('; '))
  }
})

// All public variants use the same HTTPS origin for crawl signals and cookies.
app.use('*', async (c, next) => {
  if (import.meta.env.PROD) {
    const target = canonicalRedirect(c.req.url, site.origin, [
      'www.prayerswithpromises.com',
      'prayers-with-promises.prayers-with-promises.workers.dev',
    ])
    if (target) return c.redirect(target, 308)
  }
  await next()
})

function unavailable(c: Parameters<typeof noStore>[0], error = 'Account storage is not available yet. Your progress stays on this device.') {
  return c.json({ error }, 503)
}

/** Resolve the session user from the cookie only; never from the request body. */
app.use('/api/account/*', async (c, next) => {
  if (!accountsConfigured(c.env)) return unavailable(c)
  let user: AccountUser | null
  try {
    user = await currentUser(c)
  } catch {
    return unavailable(c)
  }
  if (!user) return c.json({ error: 'Sign in to use your account.' }, 401)
  c.set('user', user)
  await next()
})

function requireCsrf(c: Parameters<typeof noStore>[0]) {
  if (!sameOrigin(c) || !csrfValid(c)) return c.json({ error: 'Invalid request. Refresh the page and try again.' }, 403)
  return null
}

app.get('/api/prayer-requests', listPrayerRequests)
app.post('/api/prayer-requests', submitPrayerRequest)
app.post('/api/prayer-requests/withdraw', withdrawPrayerRequest)
app.post('/api/prayer-requests/review', reviewPrayerRequests)

app.get('/api/channel/latest-short', async (c) => c.json(await latestChannelShort()))

app.get('/api/health', (c) => c.json({ ok: true }))

app.get('/api/auth/session', (c) => sessionInfo(c))

app.get('/api/auth/google/start', (c) => startGoogle(c))

app.get('/api/auth/google/callback', (c) => googleCallback(c))

app.post('/api/auth/logout', (c) => logout(c))
app.post('/api/auth/email/register', (c) => requestEmail(c, 'register'))
app.post('/api/auth/email/forgot', (c) => requestEmail(c, 'reset'))
app.post('/api/auth/email/complete', (c) => completeEmail(c))
app.post('/api/auth/email/login', (c) => loginEmail(c))

app.get('/api/account/state', async (c) => {
  if (!rateLimit(c, 'account-read', 120, 60_000)) return tooMany(c)
  try {
    return c.json(await accountState(c, c.get('user').id))
  } catch (error) {
    if (error instanceof StorageUnavailable) return unavailable(c)
    return unavailable(c)
  }
})

app.post('/api/account/records', async (c) => {
  if (!rateLimit(c, 'account-write', 120, 60_000)) return tooMany(c)
  const csrf = requireCsrf(c)
  if (csrf) return csrf
  try {
    const items = await readItems(c)
    const saved = await saveItems(c, c.get('user').id, items)
    return c.json({ items: saved, serverTime: Date.now() })
  } catch (error) {
    if (error instanceof PayloadError) return c.json({ error: error.message }, error.message.includes('too large') ? 413 : 400)
    if (error instanceof StorageUnavailable) return unavailable(c)
    return unavailable(c)
  }
})

app.post('/api/account/merge', async (c) => {
  if (!rateLimit(c, 'account-merge', 10, 60_000)) return tooMany(c)
  const csrf = requireCsrf(c)
  if (csrf) return csrf
  try {
    const userId = c.get('user').id
    const items = await readItems(c)
    await saveItems(c, userId, items)
    return c.json(await accountState(c, userId))
  } catch (error) {
    if (error instanceof PayloadError) return c.json({ error: error.message }, error.message.includes('too large') ? 413 : 400)
    return unavailable(c)
  }
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

app.all('*', (c) => {
  // Vite serves the source entry at /; detail HTML exists only after a build.
  if (import.meta.env.DEV && (c.req.path === '/prayers' || c.req.path.startsWith('/prayers/') || c.req.path === '/prayer-review')) {
    const entry = new URL(c.req.url)
    entry.pathname = '/'
    return c.env.ASSETS.fetch(new Request(entry, c.req.raw))
  }
  return c.env.ASSETS.fetch(c.req.raw)
})

app.onError((error, c) => {
  console.error('worker error', error)
  if (c.req.path.startsWith('/api/')) return c.json({ error: 'Something went wrong. Try again.' }, 500)
  return c.text('Something went wrong.', 500)
})

export default Object.assign(app, {
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await Promise.all([deliverRegistrationNotifications(env), env.DB ? cleanPrayerRequests(env.DB) : Promise.resolve()])
  },
})
