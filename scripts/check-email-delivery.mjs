// End-to-end account flow with the built Hono app, real SQLite and crypto,
// and a fake Resend transport. No network requests or real emails are sent.
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const sqlite = new DatabaseSync(':memory:')
sqlite.exec('PRAGMA foreign_keys = ON;')
for (const name of ['0001_accounts.sql', '0002_email_accounts.sql', '0003_registration_notifications.sql']) sqlite.exec(readFileSync(`migrations/${name}`, 'utf8'))
const db = {
  prepare(sql) {
    let args = []
    const statement = {
      bind(...values) { args = values; return statement },
      async first() { return sqlite.prepare(sql).get(...args) || null },
      async all() { return { results: sqlite.prepare(sql).all(...args) } },
      async run() { const result = sqlite.prepare(sql).run(...args); return { success: true, meta: { changes: Number(result.changes) } } },
    }
    return statement
  },
  async batch(statements) {
    sqlite.exec('BEGIN')
    try { const results = []; for (const statement of statements) results.push(await statement.run()); sqlite.exec('COMMIT'); return results }
    catch (error) { sqlite.exec('ROLLBACK'); throw error }
  },
}
const env = { DB: db, SESSION_SECRET: 'local-email-test-secret-not-a-real-secret', RESEND_API_KEY: 'local-test-key', EMAIL_FROM: 'Prayers With Promises <noreply@auth.prayerswithpromises.com>' }
const origin = 'http://localhost'
const app = (await import(pathToFileURL(resolve('dist/prayers_with_promises/index.js')).href)).default
const cookies = new Map()
const originalFetch = globalThis.fetch
const mail = []
const slack = []
let failSlack = false
let failDelivery = false
let passed = 0
function check(name) { passed++; console.log(`  ok  ${name}`) }
const call = async (path, body, extra = {}) => {
  const csrf = cookies.get('pwp_csrf')
  const response = await app.request(origin + path, { method: body ? 'POST' : 'GET', headers: { cookie: [...cookies].map(([k,v])=>`${k}=${v}`).join('; '), ...(body ? { origin, 'content-type': 'application/json', 'x-csrf-token': csrf || '' } : {}), ...extra }, ...(body ? { body: JSON.stringify(body) } : {}) }, env)
  for (const line of response.headers.getSetCookie()) {
    const [pair] = line.split(';'), at = pair.indexOf('=')
    if (/Max-Age=0/i.test(line)) cookies.delete(pair.slice(0,at))
    else cookies.set(pair.slice(0,at),pair.slice(at+1))
  }
  return { status: response.status, body: await response.json() }
}
const tokenFrom = text => new URLSearchParams(new URL(text.match(/http:\/\/localhost\/account#[^\s]+/)[0]).hash.slice(1)).get('token')
globalThis.fetch = async (url, options) => {
  if (new URL(url).hostname === 'hooks.slack.com') {
    assert.equal(options.redirect, 'manual', 'Use the redirect mode supported by the deployed Worker compatibility date')
    slack.push(JSON.parse(options.body))
    return new Response(failSlack ? 'unavailable' : 'ok', { status: failSlack ? 503 : 200 })
  }
  assert.equal(String(url), 'https://api.resend.com/emails', 'Unexpected outgoing request')
  assert.equal(options.headers.authorization, 'Bearer local-test-key')
  if (failDelivery) return Response.json({ error: 'unavailable' }, { status: 503 })
  mail.push(JSON.parse(options.body))
  return Response.json({ id: 'local-message-id' })
}
try {
  await call('/api/auth/session')
  let result = await call('/api/auth/email/register', { email: 'reader@example.com', name: 'Reader' })
  assert.equal(result.status,200)
  assert.equal(mail.length,1)
  assert.match(mail[0].subject,/Verify/)
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM users').get().n,0)
  const registrationToken = tokenFrom(mail[0].text)
  assert.ok(registrationToken)
  assert.notEqual(sqlite.prepare('SELECT id FROM email_tokens').get().id,registrationToken)
  check('registration sends a verification link and stores only its hash; no unverified account exists')
  result = await call('/api/auth/email/complete', { token: registrationToken, password: 'A unique and memorable passphrase!' })
  assert.equal(result.status,200,JSON.stringify(result))
  let session = await call('/api/auth/session')
  assert.equal(session.body.user.email,'reader@example.com')
  assert.equal(session.body.hasPassword,true)
  assert.equal(session.body.google,false)
  assert.equal((await call('/api/account/state')).status,200)
  check('email-only accounts work without any Google credentials')
  assert.equal((await call('/api/auth/email/complete', {token:registrationToken,password:'Another unique memorable passphrase!'})).status,400)
  await call('/api/auth/logout',{})
  await call('/api/auth/session')
  result = await call('/api/auth/email/login',{email:'reader@example.com',password:'A unique and memorable passphrase!'})
  assert.equal(result.status,200)
  check('verified password signs in and verification token cannot be reused')
  const before = mail.length
  result = await call('/api/auth/email/register', { email: 'reader@example.com' })
  assert.equal(result.status,200)
  assert.equal(mail.length,before)
  result = await call('/api/auth/email/forgot', { email: 'unknown@example.com' })
  assert.equal(result.status,200)
  assert.equal(mail.length,before)
  check('duplicate registrations and unknown recovery requests return generic responses')
  result = await call('/api/auth/email/forgot', { email: 'reader@example.com' })
  assert.equal(result.status,200)
  const resetToken = tokenFrom(mail.at(-1).text)
  assert.match(mail.at(-1).subject,/Reset/)
  const oldCookie = cookies.get('pwp_session')
  result = await call('/api/auth/email/complete', {token:resetToken,password:'A different and memorable passphrase!'})
  assert.equal(result.status,200)
  assert.equal(result.body.reset,true)
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM sessions').get().n,0)
  assert.equal((await call('/api/auth/session')).body.user,null)
  assert.equal((await call('/api/auth/email/login',{email:'reader@example.com',password:'A unique and memorable passphrase!'})).status,401)
  assert.equal((await call('/api/auth/email/login',{email:'reader@example.com',password:'A different and memorable passphrase!'})).status,200)
  assert.notEqual(cookies.get('pwp_session'),oldCookie)
  check('recovery email resets password, revokes sessions and requires the new password')
  failDelivery = true
  result = await call('/api/auth/email/register', {email:'failed@example.com'})
  assert.equal(result.status,503)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM email_tokens WHERE email='failed@example.com'").get().n,0)
  check('provider failure reports failure and removes unusable verification links')
  failDelivery = false
  for(let i=0;i<4;i++) result = await call('/api/auth/email/register',{email:'limited@example.com'})
  assert.equal(result.status,429)
  assert.equal(mail.filter(x=>x.to.includes('limited@example.com')).length,3)
  check('durable per-email limits prevent unlimited verification mail')
  const count = sqlite.prepare('SELECT count(*) AS n FROM email_tokens').get().n
  result = await call('/api/auth/email/register',{email:'cross-site@example.com'},{origin:'https://attacker.invalid'})
  assert.equal(result.status,403)
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM email_tokens').get().n,count)
  check('cross-site registration requests cannot send email')
  const credential=sqlite.prepare('SELECT password_hash FROM email_credentials').get()
  assert.match(credential.password_hash,/^scrypt:16384:8:5:/)
  assert.ok(!credential.password_hash.includes('passphrase'))
  check('passwords are salted scrypt hashes, never plaintext')
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM registration_notifications').get().n, 1)
  assert.equal(sqlite.prepare('SELECT method FROM registration_notifications').get().method, 'email')
  check('only completed new registrations queue alerts; login and recovery do not')
  await app.scheduled({}, env)
  assert.equal(slack.length, 0)
  env.SLACK_REGISTRATION_WEBHOOK_URL = 'https://' + 'hooks.slack.com/services/' + ['TTEST','BTEST','LOCALTEST'].join('/')
  failSlack = true
  await app.scheduled({}, env)
  assert.equal(slack.length, 1)
  let notification = sqlite.prepare('SELECT * FROM registration_notifications').get()
  assert.equal(notification.sent_at, null)
  assert.equal(notification.attempts, 1)
  assert.ok(notification.next_attempt_at > Date.now())
  check('Slack failures remain queued with bounded retries instead of breaking registration')
  failSlack = false
  sqlite.exec('UPDATE registration_notifications SET next_attempt_at = 0')
  await Promise.all([app.scheduled({}, env), app.scheduled({}, env)])
  notification = sqlite.prepare('SELECT * FROM registration_notifications').get()
  assert.ok(notification.sent_at)
  assert.equal(slack.length, 2)
  assert.match(slack[1].text, /Email \(verified\)/)
  assert.ok(!JSON.stringify(slack[1]).includes('reader@example.com'))
  assert.ok(!JSON.stringify(slack[1]).includes('Reader'))
  assert.ok(!JSON.stringify(slack[1]).includes(registrationToken))
  await app.scheduled({}, env)
  assert.equal(slack.length, 2)
  check('concurrent workers send once, completed alerts stay sent, and messages omit personal data')
  console.log(`Email delivery checks passed: ${passed}/${passed}. No real email sent.`)
} finally { globalThis.fetch = originalFetch; sqlite.close() }
