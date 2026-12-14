// Real Worker + isolated in-memory D1. Synthetic requests only; no account tests.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
const key = 'local-test-moderator-key-not-a-real-secret-123456'
const runtime = new Miniflare(convertV4MiniflareOptions({
  modules: true, scriptPath: resolve('dist/prayers_with_promises/index.js'),
  compatibilityDate: '2026-09-29', compatibilityFlags: ['nodejs_compat'],
  d1Databases: ['DB'], bindings: { PRAYER_MODERATOR_TOKEN: key },
  assets: { directory: resolve('dist/client'), binding: 'ASSETS', run_worker_first: true, routerConfig: { has_user_worker: true }, assetConfig: { html_handling: 'drop-trailing-slash', not_found_handling: '404-page' } },
}))
let passed = 0
const check = (condition, label) => { assert(condition, label); passed++; console.log(`PASS ${label}`) }
try {
  await runtime.ready
  const db = await runtime.getD1Database('DB')
  for (const statement of readFileSync('migrations/0004_prayer_requests.sql', 'utf8').split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(statement).run()
  const call = async (path, data, extra = {}) => {
    const response = await runtime.dispatchFetch('http://localhost' + path, { method: data ? 'POST' : 'GET', headers: { origin: 'http://localhost', 'Content-Type': 'application/json', ...extra }, ...(data ? { body: JSON.stringify(data) } : {}) })
    return { status: response.status, headers: response.headers, body: await response.json() }
  }
  const review = (action, id) => call('/api/prayer-requests/review', { action, id }, { authorization: `Bearer ${key}` })
  const submission = { text: 'Synthetic request: please pray for patience and kindness at home.', category: 'family', consent: true, displayName: '' }
  const initial = await call('/api/prayer-requests')
  check(initial.status === 200 && initial.body.requests.length === 0, 'Honest empty public wall')
  check((await call('/api/prayer-requests', submission, { origin: 'https://untrusted.invalid' })).status === 403, 'Cross-origin submission rejected')
  check((await call('/api/prayer-requests', { ...submission, consent: false })).status === 400, 'Public consent required')
  check((await call('/api/prayer-requests', { ...submission, text: 'Contact test@example.test with a prayer request' })).status === 400, 'Contact details rejected')
  check((await call('/api/prayer-requests', { ...submission, text: 'a'.repeat(9000) })).status === 400, 'Oversized body rejected')
  const created = await call('/api/prayer-requests', submission)
  check(created.status === 201 && created.body.removalCode.length === 43, 'Anonymous request persisted with private removal code')
  check((await call('/api/prayer-requests')).body.requests.length === 0, 'Pending text never public')
  check((await call('/api/prayer-requests/review', { action: 'list' })).status === 401, 'Unauthenticated review denied')
  const queue = await review('list')
  check(queue.body.requests.length === 1 && queue.body.requests[0].displayName === 'Anonymous', 'Authorized reviewer sees pending request')
  check(!JSON.stringify(queue.body).includes('removal_hash'), 'Review does not expose removal credential')
  const id = queue.body.requests[0].id
  check((await review('approve', id)).status === 200, 'Moderator approval succeeds')
  const visible = await call('/api/prayer-requests')
  check(visible.body.requests.length === 1 && visible.body.requests[0].text === submission.text, 'Only approved request appears on wall')
  check(!JSON.stringify(visible.body).includes(created.body.removalCode) && !JSON.stringify(visible.body).includes('removal_hash'), 'Public API excludes removal secrets')
  check(visible.headers.get('cache-control').includes('no-store') && visible.headers.get('x-robots-tag').includes('noindex'), 'API not cached or indexed')
  check((await review('approve', id)).status === 409, 'Repeated approval cannot extend publication')
  check((await call('/api/prayer-requests/withdraw', { code: 'x'.repeat(43) })).status === 404, 'Invalid removal credential rejected')
  check((await call('/api/prayer-requests/withdraw', { code: created.body.removalCode })).status === 200, 'Submitter withdrawal deletes request')
  check((await call('/api/prayer-requests')).body.requests.length === 0, 'Withdrawn request no longer public')
  await call('/api/prayer-requests', { ...submission, text: 'Synthetic request: please pray for someone starting a new job.' })
  const second = (await review('list')).body.requests[0]
  check((await review('reject', second.id)).status === 200 && (await review('list')).body.requests.length === 0, 'Rejection deletes pending content')
  await call('/api/prayer-requests', { ...submission, text: '<script>alert(1)</script> Synthetic text is plain text, never rendered as HTML.' })
  const third = (await review('list')).body.requests[0]
  check(third.text.startsWith('<script>'), 'Content stored as text rather than silently reinterpreted')
  await review('approve', third.id)
  await db.prepare('UPDATE prayer_requests SET expires_at=? WHERE id=?').bind(Date.now() - 1000, third.id).run()
  check((await call('/api/prayer-requests')).body.requests.length === 0, 'Expired request excluded before cleanup')
  check((await call('/api/prayer-requests', submission)).status === 429, 'Persistent per-visitor submission quota enforced')
  // Independent runtime with storage but no moderator key must not collect requests.
  check((await db.prepare('SELECT removal_hash FROM prayer_requests LIMIT 1').first()).removal_hash.length === 64, 'Only hashed removal code stored')
  const reviewPage = await runtime.dispatchFetch('http://localhost/prayer-review')
  check(reviewPage.headers.get('x-robots-tag').includes('noindex'), 'Moderator route has server noindex header')
  console.log(`${passed} prayer-request runtime checks passed; synthetic isolated D1 only.`)
} finally { await runtime.dispose() }
