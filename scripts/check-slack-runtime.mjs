// Execute the real delivery helper in workerd at the deployed compatibility
// date, with temporary D1 and a fake Slack transport. No real messages sent.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'

const configuration = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'))
const source = ts.transpileModule(readFileSync('src/worker/notifications.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText
const messages = []
let redirect = false
const runtime = new Miniflare(convertV4MiniflareOptions({
  modules: true,
  compatibilityDate: configuration.compatibility_date,
  script: source + '\nexport default {async fetch(request, env){await deliverRegistrationNotifications(env);return new Response("done")}}',
  d1Databases: ['DB'],
  bindings: { SLACK_REGISTRATION_WEBHOOK_URL: 'https://' + 'hooks.slack.com/services/' + ['TTEST', 'BTEST', 'LOCALTEST'].join('/') },
  outboundService: async request => {
    assert.equal(new URL(request.url).hostname, 'hooks.slack.com')
    messages.push(await request.json())
    return redirect ? new Response('', { status: 302, headers: { location: 'https://untrusted.invalid/' } }) : new Response('ok')
  },
}))
try {
  await runtime.ready
  const db = await runtime.getD1Database('DB')
  await db.prepare('CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, email TEXT NOT NULL)').run()
  for (const statement of readFileSync('migrations/0003_registration_notifications.sql', 'utf8').replace(/--[^\n]*/g, '').split(';').map(x => x.trim()).filter(Boolean)) await db.prepare(statement).run()
  await db.prepare("INSERT INTO users (id, name, email) VALUES ('test-google', '<@everyone> Test Reader', 'google@example.test'), ('test-email', NULL, 'email@example.test')").run()
  await db.prepare("INSERT INTO registration_notifications (user_id, method, registered_at) VALUES ('test-google', 'google', ?)").bind(Date.now()).run()
  await runtime.dispatchFetch('http://localhost/')
  assert.equal(messages.length, 1, 'The request must reach Slack in the deployed Worker runtime')
  assert.ok((await db.prepare("SELECT sent_at FROM registration_notifications WHERE user_id = 'test-google'").first()).sent_at)
  assert.match(messages[0].text, /Google/)
  assert.ok(!JSON.stringify(messages[0]).includes('google@example.test'))
  assert.ok(!messages[0].text.includes('<@everyone>'), 'Names must not inject Slack mentions')
  assert.ok(!JSON.stringify(messages[0]).includes('Test Reader'))
  await runtime.dispatchFetch('http://localhost/')
  assert.equal(messages.length, 1, 'Successful deliveries must not repeat')
  redirect = true
  await db.prepare("INSERT INTO registration_notifications (user_id, method, registered_at) VALUES ('test-email', 'email', ?)").bind(Date.now()).run()
  await runtime.dispatchFetch('http://localhost/')
  const failed = await db.prepare("SELECT sent_at, attempts FROM registration_notifications WHERE user_id = 'test-email'").first()
  assert.equal(failed.sent_at, null)
  assert.equal(failed.attempts, 1)
  assert.equal(messages.length, 2, 'A redirect must not reach another host')
  console.log('Slack Worker runtime checks passed: delivery, no duplicate delivery, and redirect rejection. No real message sent.')
} finally { await runtime.dispose() }
