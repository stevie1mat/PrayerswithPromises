// Integration checks for optional accounts. Runs the built Worker locally with
// a temporary D1 database and a temporary state folder, then talks to it over
// HTTP with real cookies. Google sign-in itself cannot be completed without
// real Google credentials; the OAuth start/state path is checked with dummy
// settings and stops before the token exchange.
import assert from 'node:assert/strict'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const config = join(root, 'dist', 'prayers_with_promises', 'wrangler.json')
const state = mkdtempSync(join(tmpdir(), 'pwp-account-'))
const b64 = (buffer) => buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const token = () => b64(randomBytes(32))
const hash = (value) => createHash('sha256').update(value).digest('hex')

let passed = 0
const checks = []
function check(name, fn) {
  checks.push({ name, fn })
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}


class Jar {
  constructor() {
    this.cookies = new Map()
  }
  store(response) {
    const list = response.headers.getSetCookie?.() ?? []
    for (const line of list) {
      const [pair] = line.split(';')
      const index = pair.indexOf('=')
      const name = pair.slice(0, index).trim()
      const value = pair.slice(index + 1).trim()
      const expired = /max-age=0/i.test(line)
      if (!name) continue
      if (expired || value === '') this.cookies.delete(name)
      else this.cookies.set(name, value)
    }
  }
  get(name) {
    return this.cookies.get(name)
  }
  header() {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ')
  }
}

async function main() {
  if (!readFileSync(config, 'utf8').includes('"d1_databases"')) throw new Error('Build the site first: the D1 binding is missing from the generated config.')

  console.log('Preparing migrations and synthetic data for temporary local D1…')

  const stamp = Date.now()
  const rows = []
  const people = {}
  for (const [name, expires] of [
    ['a', stamp + 86_400_000],
    ['b', stamp + 86_400_000],
    ['b', stamp - 60_000],
  ]) {
    if (!people[name]) {
      people[name] = { id: `usr_${name}`, tokens: {} }
      const sub = name === 'a' ? 'google-sub-a' : 'google-sub-b'
      rows.push(
        `INSERT INTO users (id, google_sub, email, name, picture, created_at, updated_at) VALUES ('usr_${name}', '${sub}', '${name}@example.com', 'Person ${name.toUpperCase()}', NULL, ${stamp}, ${stamp});`,
      )
    }
    const sessionToken = token()
    const label = expires > stamp ? 'valid' : 'expired'
    people[name].tokens[label] = sessionToken
    rows.push(
      `INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES ('${hash(sessionToken)}', 'usr_${name}', ${stamp}, ${expires});`,
    )
  }
  const emailTokens = { register: token(), reset: token(), expired: token(), google: token(), raceA: token(), raceB: token() }
  for (const [key, value] of Object.entries(emailTokens)) {
    const email = key === 'google' ? 'a@example.com' : key.startsWith('race') ? 'race@example.com' : 'email@example.com'
    const purpose = key === 'reset' ? 'reset' : 'register'
    rows.push(`INSERT INTO email_tokens (id, email, purpose, name, created_at, expires_at) VALUES ('${hash(value)}', '${email}', '${purpose}', 'Email Person', ${stamp}, ${key === 'expired' ? stamp - 1000 : stamp + 86400000});`)
  }

  const port = await freePort()
  const origin = `http://localhost:${port}`
  console.log(`Starting the built Worker on ${origin}…`)
  const builtConfig = JSON.parse(readFileSync(config, 'utf8'))
  const runtime = new Miniflare(convertV4MiniflareOptions({
    name: 'prayers-with-promises',
    modules: true,
    scriptPath: join(root, 'dist', 'prayers_with_promises', 'index.js'),
    compatibilityDate: builtConfig.compatibility_date,
    compatibilityFlags: ['nodejs_compat'],
    host: '127.0.0.1', port,
    d1Databases: { DB: builtConfig.d1_databases[0].database_id },
    d1Persist: join(state, 'v3', 'd1'),
    assets: { directory: join(root, 'dist', 'client'), binding: 'ASSETS', run_worker_first: true, routerConfig: { has_user_worker: true }, assetConfig: { html_handling: 'drop-trailing-slash', not_found_handling: '404-page' } },
    bindings: {
      GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
    },
  }))

  try {
    await runtime.ready
    const localDb = await runtime.getD1Database('DB')
    for (const name of ['0001_accounts.sql', '0002_email_accounts.sql', '0003_registration_notifications.sql']) {
      const sql = readFileSync(join(root, 'migrations', name), 'utf8').replace(/--[^\n]*/g, '').split(';').map(x => x.trim()).filter(Boolean)
      for (const statement of sql) await localDb.prepare(statement).run()
    }
    await localDb.batch(rows.map(row => localDb.prepare(row)))
    await waitFor(`${origin}/api/health`, 10_000, () => false)

    const jars = { a: new Jar(), b: new Jar() }
    jars.a.cookies.set('pwp_session', people.a.tokens.valid)
    jars.b.cookies.set('pwp_session', people.b.tokens.valid)
    const call = async (path, given = {}) => {
      const { jar, ...options } = given
      const cookie = options.headers?.cookie ?? (jar?.header() || undefined)
      const response = await fetch(origin + path, {
        redirect: 'manual',
        ...options,
        headers: cookie ? { ...(options.headers ?? {}), cookie } : options.headers,
      })
      if (jar) jar.store(response)
      return response
    }
    const json = async (path, options) => {
      const response = await call(path, options)
      const body = await response.json().catch(() => null)
      return { response, body }
    }
    const item = (kind, key, value, at, deleted = false) => ({ kind, key, value, updatedAt: at, deleted })
    const sessionFor = async (person) => {
      const jar = jars[person]
      const { body } = await json('/api/auth/session', { jar })
      return body
    }

    check('health and API caching headers', async () => {
      const response = await fetch(`${origin}/api/health`)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
      assert.match(response.headers.get('cache-control') ?? '', /no-store/)
    })

    check('public pages stay open and keep the security headers', async () => {
      const home = await fetch(origin + '/')
      assert.equal(home.status, 200)
      assert.match(await home.text(), /Prayers With Promises/)
      assert.match(home.headers.get('content-security-policy') ?? '', /default-src 'self'/)
      assert.match(home.headers.get('content-security-policy') ?? '', /frame-src https:\/\/www.youtube-nocookie.com/)
      const quiz = await fetch(`${origin}/quizzes`)
      assert.equal(quiz.status, 200)
      const missing = await fetch(`${origin}/saved`)
      assert.equal(missing.status, 404)
    })

    check('session endpoint reports sign-in and returns a CSRF token', async () => {
      const guestJar = new Jar()
      const guest = await json('/api/auth/session', { jar: guestJar })
      assert.equal(guest.body.configured, true)
      assert.equal(guest.body.email, true, 'Email sign-in must remain available without an email sender')
      assert.equal(guest.body.emailDelivery, false)
      assert.equal(guest.body.user, null)
      assert.ok(guest.body.csrfToken && guest.body.csrfToken.length > 10)
      const signedIn = await json('/api/auth/session', { jar: jars.a })
      assert.equal(signedIn.body.user?.id, 'usr_a')
    })

    check('account routes reject guests', async () => {
      const read = await fetch(`${origin}/api/account/state`)
      assert.equal(read.status, 401)
      const write = await fetch(`${origin}/api/account/records`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"items":[]}' })
      assert.equal(write.status, 401)
    })

    check('writes need the CSRF header and a same-origin request', async () => {
      const body = JSON.stringify({ items: [item('prefs', 'read:last', { href: '/read/john/1', label: 'John 1' }, stamp)] })
      const noCsrf = await call('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin, cookie: jars.a.header() },
        body,
      })
      assert.equal(noCsrf.status, 403)
      const wrongOrigin = await call('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin: 'https://attacker.example', 'x-csrf-token': jars.a.get('pwp_csrf'), cookie: jars.a.header() },
        body,
      })
      assert.equal(wrongOrigin.status, 403)
    })

    check('a signed-in user saves and reloads every kind of item', async () => {
      const session = await sessionFor('a')
      assert.ok(session.csrfToken)
      const now = stamp + 10
      const items = [
        item('highlights', 'john.3.16', { ref: 'John 3:16', verse: 'For God so loved…', at: now, color: 'amber' }, now),
        item('notes', 'john.3.16', { ref: 'John 3:16', verse: 'For God so loved…', at: now, note: 'Read slowly.' }, now),
        item('bookmarks', 'psalms.23.1', { ref: 'Psalm 23:1', verse: 'The LORD is my shepherd…', at: now }, now),
        item('chapters', 'john.3', now, now),
        item('plans', 'hope.day.2', true, now),
        item('quizzes', 'bible-basics', { score: 3, total: 5 }, now),
        item('prefs', 'read:prefs', { size: 21, layout: 'prose' }, now),
      ]
      const saved = await json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() },
        body: JSON.stringify({ items }),
      })
      assert.equal(saved.response.status, 200, JSON.stringify(saved.body))
      assert.equal(saved.body.items.length, items.length)
      const stateRead = await json('/api/account/state', { jar: jars.a })
      assert.equal(stateRead.body.items.length, 7)
      const byKey = new Map(stateRead.body.items.map((entry) => [`${entry.kind}:${entry.key}`, entry]))
      assert.equal(byKey.get('highlights:john.3.16').value.color, 'amber')
      assert.equal(byKey.get('notes:john.3.16').value.note, 'Read slowly.')
      assert.equal(byKey.get('chapters:john.3').value, now)
      assert.equal(byKey.get('quizzes:bible-basics').value.score, 3)
    })

    check('account data is isolated between users', async () => {
      const other = await sessionFor('b')
      const stateRead = await json('/api/account/state', { jar: jars.b })
      assert.equal(stateRead.response.status, 200)
      assert.equal(stateRead.body.items.length, 0)
      const spoofed = await json('/api/account/records', {
        method: 'POST',
        jar: jars.b,
        headers: { 'content-type': 'application/json', origin, 'x-csrf-token': other.csrfToken, cookie: jars.b.header() },
        body: JSON.stringify({ userId: 'usr_a', items: [item('prefs', 'read:last', { href: '/read/matthew/1', label: 'Matthew 1' }, stamp + 20)] }),
      })
      assert.equal(spoofed.response.status, 200)
      const aState = await json('/api/account/state', { jar: jars.a })
      assert.equal(aState.body.items.some((entry) => entry.value?.href === '/read/matthew/1'), false, 'a client-supplied user id changed another account')
    })

    check('older edits do not overwrite newer ones', async () => {
      const session = await sessionFor('a')
      const newer = stamp + 1000
      const first = await json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() },
        body: JSON.stringify({ items: [item('highlights', 'john.3.16', { ref: 'John 3:16', verse: 'For God so loved…', at: newer, color: 'sage' }, newer)] }),
      })
      assert.equal(first.body.items[0].value.color, 'sage')
      const stale = await json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() },
        body: JSON.stringify({ items: [item('highlights', 'john.3.16', { ref: 'John 3:16', verse: 'For God so loved…', at: newer - 500, color: 'rose' }, newer - 500)] }),
      })
      assert.equal(stale.body.items[0].value.color, 'sage', 'stale write won')
      const fresh = await json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() },
        body: JSON.stringify({ items: [item('highlights', 'john.3.16', { ref: 'John 3:16', verse: 'For God so loved…', at: newer + 500, color: 'rose' }, newer + 500)] }),
      })
      assert.equal(fresh.body.items[0].value.color, 'rose')
    })

    check('simultaneous writes to one key settle on the newest value', async () => {
      const session = await sessionFor('a')
      const headers = { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() }
      const send = (key, color, at) =>
        json('/api/account/records', {
          method: 'POST',
          jar: jars.a,
          headers,
          body: JSON.stringify({ items: [item('highlights', key, { ref: 'Race 1:1', verse: 'Race text', at, color }, at)] }),
        })

      for (let round = 0; round < 3; round++) {
        const key = `race.${round}.1`
        // Inside the server's accepted clock window (it clamps far-future times).
        const base = stamp + 120_000 + round * 1000
        // Four requests in flight together, in no guaranteed order.
        const results = await Promise.all([
          send(key, 'rose', base),
          send(key, 'sage', base + 1),
          send(key, 'sky', base + 2),
          send(key, 'gold', base - 1),
        ])
        for (const result of results) {
          assert.equal(result.response.status, 200, JSON.stringify(result.body))
          assert.equal(result.body.items.length, 1, 'the response did not return the stored row')
          assert.ok(['rose', 'sage', 'sky', 'gold'].includes(result.body.items[0].value.color))
        }
        const state = await json('/api/account/state', { jar: jars.a })
        const row = state.body.items.find((entry) => entry.kind === 'highlights' && entry.key === key)
        assert.equal(row?.value?.color, 'sky', `round ${round}: an older simultaneous write replaced the newest value`)
      }
    })

    check('simultaneous writes to different keys all survive', async () => {
      const session = await sessionFor('a')
      const headers = { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() }
      const at = stamp + 125_000
      const keys = ['chap.1', 'chap.2', 'chap.3', 'chap.4', 'chap.5']
      await Promise.all(
        keys.map((key) =>
          json('/api/account/records', {
            method: 'POST',
            jar: jars.a,
            headers,
            body: JSON.stringify({ items: [item('chapters', key, at + keys.indexOf(key), at + keys.indexOf(key))] }),
          }),
        ),
      )
      const state = await json('/api/account/state', { jar: jars.a })
      for (const key of keys) {
        assert.ok(state.body.items.some((entry) => entry.kind === 'chapters' && entry.key === key), `concurrent writes lost ${key}`)
      }
    })

    check('simultaneous quiz writes keep the best score', async () => {
      const session = await sessionFor('a')
      const headers = { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() }
      const send = (score, at) =>
        json('/api/account/records', {
          method: 'POST',
          jar: jars.a,
          headers,
          body: JSON.stringify({ items: [item('quizzes', 'race-quiz', { score, total: 5 }, at)] }),
        })
      await Promise.all([send(5, stamp + 130_000), send(1, stamp + 130_001), send(4, stamp + 130_002), send(3, stamp + 129_000)])
      const first = await json('/api/account/state', { jar: jars.a })
      const row = first.body.items.find((entry) => entry.kind === 'quizzes' && entry.key === 'race-quiz')
      assert.equal(row?.value?.score, 5, 'a simultaneous lower score replaced the best score')
    })

    check('a delete and a stale edit that arrive together keep the tombstone', async () => {
      const session = await sessionFor('a')
      const headers = { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() }
      const at = stamp + 140_000
      const edit = json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers,
        body: JSON.stringify({ items: [item('bookmarks', 'race.delete', { ref: 'John 1:1', verse: 'Text', at: at - 1000 }, at - 1000)] }),
      })
      const remove = json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers,
        body: JSON.stringify({ items: [item('bookmarks', 'race.delete', null, at, true)] }),
      })
      await Promise.all([edit, remove])
      const state = await json('/api/account/state', { jar: jars.a })
      assert.equal(
        state.body.items.some((entry) => entry.kind === 'bookmarks' && entry.key === 'race.delete'),
        false,
        'a stale edit brought back a deleted item',
      )
    })

    check('the best quiz score is kept, not the last one', async () => {
      const session = await sessionFor('a')
      const send = (score, at) =>
        json('/api/account/records', {
          method: 'POST',
          jar: jars.a,
          headers: { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() },
          body: JSON.stringify({ items: [item('quizzes', 'bible-basics', { score, total: 5 }, at)] }),
        })
      await send(2, stamp + 3000)
      const top = await send(5, stamp + 4000)
      assert.equal(top.body.items[0].value.score, 5)
      const lower = await send(1, stamp + 9000)
      assert.equal(lower.body.items[0].value.score, 5, 'a later lower score replaced the best score')
    })

    check('deletes are tombstones and do not come back from a stale device', async () => {
      const session = await sessionFor('a')
      const at = stamp + 20_000
      await json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() },
        body: JSON.stringify({ items: [item('notes', 'john.3.16', null, at, true)] }),
      })
      const stale = await json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers: { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() },
        body: JSON.stringify({ items: [item('notes', 'john.3.16', { ref: 'John 3:16', verse: 'For God so loved…', at: at - 60_000, note: 'Old copy' }, at - 60_000)] }),
      })
      assert.equal(stale.body.items[0].deleted, true)
      const stateRead = await json('/api/account/state', { jar: jars.a })
      assert.equal(stateRead.body.items.some((entry) => entry.kind === 'notes'), false)
    })

    check('invalid payloads are rejected without a write', async () => {
      const session = await sessionFor('a')
      const headers = { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.a.header() }
      const unknown = await json('/api/account/records', { method: 'POST', jar: jars.a, headers, body: JSON.stringify({ items: [item('passwords', 'x', { a: 1 }, stamp)] }) })
      assert.equal(unknown.response.status, 400)
      const badKey = await json('/api/account/records', { method: 'POST', jar: jars.a, headers, body: JSON.stringify({ items: [item('prefs', '../../etc', { a: 1 }, stamp)] }) })
      assert.equal(badKey.response.status, 400)
      const tooMany = await json('/api/account/records', {
        method: 'POST',
        jar: jars.a,
        headers,
        body: JSON.stringify({ items: Array.from({ length: 201 }, (_, i) => item('prefs', `spam-${i}`, { i }, stamp)) }),
      })
      assert.equal(tooMany.response.status, 413)
      const huge = await json('/api/account/records', { method: 'POST', jar: jars.a, headers, body: JSON.stringify({ items: [item('prefs', 'huge', { text: 'x'.repeat(9000) }, stamp)] }) })
      assert.equal(huge.response.status, 413)
      const broken = await json('/api/account/records', { method: 'POST', jar: jars.a, headers, body: '{oops' })
      assert.equal(broken.response.status, 400)
    })

    check('guest progress can be merged explicitly, and merging twice is safe', async () => {
      const session = await sessionFor('b')
      const guest = {
        items: [
          item('highlights', 'matthew.5.9', { ref: 'Matthew 5:9', verse: 'Blessed are the peacemakers…', at: stamp + 5000, color: 'sky' }, stamp + 5000),
          item('chapters', 'matthew.5', stamp + 5000, stamp + 5000),
          item('plans', 'psalms.day.3', true, stamp + 5000),
          item('prefs', 'reader-size', 20, stamp + 5000),
        ],
      }
      const headers = { 'content-type': 'application/json', origin, 'x-csrf-token': session.csrfToken, cookie: jars.b.header() }
      const first = await json('/api/account/merge', { method: 'POST', jar: jars.b, headers, body: JSON.stringify(guest) })
      assert.equal(first.response.status, 200, JSON.stringify(first.body))
      // Four guest items plus the preference this account saved in the isolation check.
      assert.equal(first.body.items.length, 5)
      const second = await json('/api/account/merge', { method: 'POST', jar: jars.b, headers, body: JSON.stringify(guest) })
      assert.equal(second.response.status, 200)
      assert.equal(second.body.items.length, 5, 'a repeated merge duplicated items')
      const stateRead = await json('/api/account/state', { jar: jars.b })
      assert.equal(stateRead.body.items.find((entry) => entry.kind === 'highlights').value.color, 'sky')
    })

    check('invalid and expired sessions are rejected', async () => {
      const bogus = await json('/api/account/state', { headers: { cookie: 'pwp_session=not-a-real-token' } })
      assert.equal(bogus.response.status, 401)
      const expired = await json('/api/account/state', { headers: { cookie: `pwp_session=${people.b.tokens.expired}` } })
      assert.equal(expired.response.status, 401)
    })

    check('sign-out revokes the session server-side and clears the view', async () => {
      const session = await sessionFor('a')
      const oldCookie = jars.a.header()
      const out = await json('/api/auth/logout', {
        method: 'POST',
        jar: jars.a,
        headers: { origin, 'x-csrf-token': session.csrfToken, cookie: oldCookie },
      })
      assert.equal(out.response.status, 200)
      assert.equal(jars.a.get('pwp_session'), undefined)
      const after = await json('/api/account/state', { headers: { cookie: oldCookie } })
      assert.equal(after.response.status, 401)
      const sessionAfter = await json('/api/auth/session', { jar: jars.a })
      assert.equal(sessionAfter.body.user, null)
    })

    check('Google sign-in starts with state, nonce and PKCE', async () => {
      const jar = new Jar()
      const response = await call('/api/auth/google/start?return=/read/john/3', { jar })
      assert.equal(response.status, 302)
      const location = new URL(response.headers.get('location'))
      assert.equal(location.origin, 'https://accounts.google.com')
      assert.equal(location.searchParams.get('code_challenge_method'), 'S256')
      assert.ok(location.searchParams.get('state'))
      assert.ok(location.searchParams.get('nonce'))
      assert.match(location.searchParams.get('redirect_uri'), /\/api\/auth\/google\/callback$/)
      assert.equal(location.searchParams.get('scope'), 'openid email profile')
      const cookie = jar.get('pwp_oauth')
      assert.ok(cookie)
      const setCookie = response.headers.getSetCookie().find((line) => line.startsWith('pwp_oauth='))
      assert.match(setCookie, /HttpOnly/i)
      assert.match(setCookie, /Path=\/api\/auth/i)
    })

    check('the OAuth callback rejects a wrong state and a missing code', async () => {
      const jar = new Jar()
      const start = await call('/api/auth/google/start', { jar })
      const state = new URL(start.headers.get('location')).searchParams.get('state')
      const wrong = await call(`/api/auth/google/callback?state=wrong&code=x`, { jar })
      assert.equal(wrong.status, 302)
      const wrongLocation = new URL(wrong.headers.get('location'), origin)
      assert.equal(wrongLocation.searchParams.get('auth'), 'error')
      assert.equal(wrongLocation.searchParams.get('reason'), 'state')

      const jar2 = new Jar()
      const start2 = await call('/api/auth/google/start', { jar: jar2 })
      const state2 = new URL(start2.headers.get('location')).searchParams.get('state')
      const missing = await call(`/api/auth/google/callback?state=${state2}`, { jar: jar2 })
      assert.equal(missing.status, 302)
      assert.equal(new URL(missing.headers.get('location'), origin).searchParams.get('reason'), 'missing')
      assert.ok(state && state2)
    })

    const emailJar = new Jar()
    const emailPassword = 'A long unique test passphrase 2026'
    const postEmail = async (action, data, jar = emailJar, headers = {}) => {
      await call('/api/auth/session', { jar })
      return json('/api/auth/email/' + action, { jar, method: 'POST', headers: { origin, 'content-type': 'application/json', 'x-csrf-token': jar.get('pwp_csrf'), ...headers }, body: JSON.stringify(data) })
    }
    check('email authentication requires CSRF and valid input', async () => {
      let result = await json('/api/auth/email/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
      assert.equal(result.response.status, 403)
      result = await postEmail('complete', { token: emailTokens.register, password: 'short' })
      assert.equal(result.response.status, 400)
      result = await postEmail('complete', { token: emailTokens.expired, password: emailPassword })
      assert.equal(result.response.status, 400)
      result = await postEmail('login', { email: 'email@example.com', password: emailPassword }, emailJar, { origin: 'https://attacker.invalid' })
      assert.equal(result.response.status, 403)
    })
    check('verification creates an email account and a private session only once', async () => {
      const result = await postEmail('complete', { token: emailTokens.register, password: emailPassword })
      assert.equal(result.response.status, 200, JSON.stringify(result.body))
      const session = await json('/api/auth/session', { jar: emailJar })
      assert.equal(session.body.user.email, 'email@example.com')
      assert.equal(session.body.hasPassword, true)
      assert.equal(session.body.googleLinked, false)
      const replay = await postEmail('complete', { token: emailTokens.register, password: emailPassword })
      assert.equal(replay.response.status, 400)
      assert.equal((await call('/api/account/state', { jar: emailJar })).status, 200)
    })
    check('password sign-in rejects wrong credentials and accepts normalized email', async () => {
      await call('/api/auth/logout', { jar: emailJar, method: 'POST', headers: { origin } })
      let result = await postEmail('login', { email: 'email@example.com', password: 'incorrect password' })
      assert.equal(result.response.status, 401)
      result = await postEmail('login', { email: 'nobody@example.com', password: 'incorrect password' })
      assert.equal(result.response.status, 401)
      result = await postEmail('login', { email: ' EMAIL@EXAMPLE.COM ', password: emailPassword })
      assert.equal(result.response.status, 200, JSON.stringify(result.body))
    })
    check('password recovery revokes previous sessions and requires fresh sign-in', async () => {
      const old = new Jar()
      old.cookies = new Map(emailJar.cookies)
      // Registration intentionally clears other pending links, so issue a fresh reset.
      const recovery = token()
      await localDb.prepare(`INSERT INTO email_tokens (id, email, purpose, created_at, expires_at) VALUES ('${hash(recovery)}', 'email@example.com', 'reset', ${Date.now()}, ${Date.now()+1800000})`).run()
      let result = await postEmail('complete', { token: recovery, password: 'An entirely different passphrase 2026' })
      assert.equal(result.response.status, 200, JSON.stringify(result.body))
      assert.equal(result.body.reset, true)
      assert.equal((await call('/api/account/state', { jar: old })).status, 401)
      assert.equal((await json('/api/auth/session', { jar: emailJar })).body.user, null)
      assert.equal((await postEmail('login', { email: 'email@example.com', password: emailPassword })).response.status, 401)
      assert.equal((await postEmail('login', { email: 'email@example.com', password: 'An entirely different passphrase 2026' })).response.status, 200)
      assert.equal((await postEmail('complete', { token: recovery, password: emailPassword })).response.status, 400)
    })
    check('verified password setup preserves an existing Google user and saved data', async () => {
      const linked = new Jar()
      const result = await postEmail('complete', { token: emailTokens.google, password: emailPassword }, linked)
      assert.equal(result.response.status, 200, JSON.stringify(result.body))
      const session = (await json('/api/auth/session', { jar: linked })).body
      assert.equal(session.user.id, 'usr_a')
      assert.equal(session.hasPassword, true)
      assert.equal(session.googleLinked, true)
    })
    check('two verification requests cannot consume the same link twice', async () => {
      const first = new Jar(), second = new Jar()
      await call('/api/auth/session', { jar: first }); await call('/api/auth/session', { jar: second })
      const results = await Promise.all([postEmail('complete', { token: emailTokens.raceA, password: emailPassword }, first), postEmail('complete', { token: emailTokens.raceA, password: emailPassword }, second)])
      assert.equal(results.filter(x => x.response.status === 200).length, 1)
      assert.equal(results.filter(x => x.response.status === 400).length, 1)
    })
    check('email delivery fails honestly when sender credentials are absent', async () => {
      const result = await postEmail('register', { email: 'delivery@example.com' })
      assert.equal(result.response.status, 503)
      assert.match(result.body.error, /delivery/)
    })

    check('auth helpers fail closed when Google is not configured', async () => {
      const mod = await import(pathToFileURL(join(root, 'dist', 'prayers_with_promises', 'index.js')).href)
      const app = mod.default
      const session = await app.request('/api/auth/session', {}, {})
      assert.equal(session.status, 200)
      assert.equal((await session.json()).configured, false)
      const start = await app.request('/api/auth/google/start', {}, {})
      assert.equal(start.status, 503)
      const state = await app.request('/api/account/state', {}, {})
      assert.equal(state.status, 503)
    })

    for (const { name, fn } of checks) {
      await fn()
      passed++
      console.log(`  ok  ${name}`)
    }
  } finally {
    await runtime.dispose()
    rmSync(state, { recursive: true, force: true })
  }
  console.log(`\nAccount checks passed: ${passed}/${checks.length}.`)
}

async function waitFor(url, timeout, exited) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (exited()) throw new Error('The local Worker stopped before it was ready.')
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      /* not listening yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Timed out waiting for ${url}`)
}

main().catch((error) => {
  console.error('\nAccount checks failed:', error)
  process.exit(1)
})
