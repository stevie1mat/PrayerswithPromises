// Regression checks for the client persistence layer (`src/lib/storage.ts`).
//
// These reproduce the account bugs that were fixed:
//  1. a retry must keep unsaved edits and must not let the reloaded account
//     state overwrite them;
//  2. a save response that arrives after sign-out must change nothing;
//  3. pending edits must never move to another account;
//  4. an edit made while a save is in flight must survive the reply;
//  5. a failed sign-out must block a background re-sign-in until a retry;
//  6. a retry while a save is running must not lose either batch;
//  7. guest merges above 200 items must be split into accepted requests.
//
// It runs the real module against a fake browser storage and a scripted fetch,
// which gives full control over response order and latency.
import assert from 'node:assert/strict'

class MemoryStorage {
  constructor() {
    this.map = new Map()
  }
  // Own properties keep `Object.keys(localStorage)` working like a browser's.
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null
  }
  setItem(key, value) {
    const text = String(value)
    this.map.set(key, text)
    this[key] = text
  }
  removeItem(key) {
    this.map.delete(key)
    delete this[key]
  }
  key(index) {
    return [...this.map.keys()][index] ?? null
  }
  get length() {
    return this.map.size
  }
  reset() {
    for (const key of [...this.map.keys()]) delete this[key]
    this.map.clear()
  }
}

const local = new MemoryStorage()
globalThis.window = {
  localStorage: local,
  // No timers: the test calls flush() directly so response order is exact.
  setTimeout: () => 0,
  clearTimeout: () => {},
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
  location: { pathname: '/read/john/3', search: '' },
}
globalThis.CustomEvent = class {
  constructor(type, init) {
    this.type = type
    this.detail = init?.detail
  }
}
globalThis.Event = class {
  constructor(type) {
    this.type = type
  }
}

let handler = async () => {
  throw new Error('No fetch handler set for this test')
}
globalThis.fetch = (url, init) => handler(String(url), init ?? {})

const storage = await import(new URL('../src/lib/storage.ts', import.meta.url).href)

const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

function deferred() {
  let resolve
  const promise = new Promise((done) => {
    resolve = done
  })
  return { promise, resolve }
}

const userA = { id: 'usr_a', email: 'a@example.com', name: 'Person A', picture: null }
const userB = { id: 'usr_b', email: 'b@example.com', name: 'Person B', picture: null }

let status = { state: 'idle', error: '', pending: 0 }
storage.subscribeSaves((next) => {
  status = next
})

const checks = []
const check = (name, fn) => checks.push({ name, fn })

function fresh() {
  storage.endSession()
  storage.allowSignIn()
  local.reset()
  status = { state: 'idle', error: '', pending: 0 }
}

check('retrying the same account keeps an unsaved edit and sends it', async () => {
  fresh()
  handler = async () => reply(503, { error: 'unavailable' })
  const gen = storage.beginSession(userA, 'csrf-a')
  assert.equal(typeof gen, 'number')

  storage.write('read:prefs', { size: 21 })
  assert.equal(status.pending, 1, 'the edit was not queued')
  await storage.flush()
  assert.equal(status.state, 'error')
  assert.equal(status.pending, 1, 'a failed save dropped the edit')

  // Retry/reload of the same account: the session and state come back, and the
  // stored preference is older than the unsaved edit.
  const again = storage.beginSession(userA, 'csrf-a2')
  assert.equal(again, gen, 'the same account should keep its session generation')
  storage.hydrate(again, [{ kind: 'prefs', key: 'read:prefs', value: { size: 19 }, updatedAt: 5, deleted: false }])
  assert.deepEqual(storage.read('read:prefs', null), { size: 21 }, 'reloading replaced the unsaved edit')
  assert.equal(status.pending, 1, 'reloading dropped the unsaved edit')

  let sent = null
  handler = async (_url, init) => {
    sent = JSON.parse(init.body)
    return reply(200, { items: sent.items })
  }
  await storage.flush()
  assert.deepEqual(sent.items.map((entry) => entry.value), [{ size: 21 }], 'the kept edit was not sent')
  assert.equal(status.state, 'saved')
  assert.equal(status.pending, 0)
})

check('a save response that arrives after sign-out changes nothing', async () => {
  fresh()
  storage.beginSession(userA, 'csrf-a')
  const slow = deferred()
  handler = () => slow.promise

  storage.write('read:prefs', { size: 30 })
  const flight = storage.flush()
  assert.equal(status.state, 'saving')

  storage.endSession()
  assert.equal(storage.isAccountMode(), false)
  assert.equal(status.state, 'idle', 'sign-out did not reset the save status')

  slow.resolve(
    reply(200, {
      items: [{ kind: 'prefs', key: 'read:prefs', value: { size: 30 }, updatedAt: Date.now(), deleted: false }],
    }),
  )
  await flight

  assert.equal(status.state, 'idle', 'the late response changed the status after sign-out')
  assert.equal(status.pending, 0, 'the late response requeued an edit after sign-out')

  storage.beginSession(userB, 'csrf-b')
  assert.equal(storage.read('read:prefs', null), null, 'the late response refilled another account cache')
})

check('a late error after sign-out does not restore an old edit', async () => {
  fresh()
  storage.beginSession(userA, 'csrf-a')
  const slow = deferred()
  handler = () => slow.promise
  storage.write('read:prefs', { size: 40 })
  const flight = storage.flush()

  storage.endSession()
  slow.resolve(reply(500, {}))
  await flight

  assert.equal(status.state, 'idle')
  assert.equal(status.pending, 0, 'an old failure requeued an edit after sign-out')
  storage.beginSession(userB, 'csrf-b')
  assert.equal(status.pending, 0, 'the old failure queued an edit for the new account')
})

check('pending edits do not move from one account to another', async () => {
  fresh()
  handler = async () => reply(503, {})
  storage.beginSession(userA, 'csrf-a')
  storage.write('read:prefs', { size: 7 })
  await storage.flush()
  assert.equal(status.pending, 1)

  storage.beginSession(userB, 'csrf-b')
  assert.equal(status.pending, 0, 'pending edits moved to the next account')
  assert.equal(storage.read('read:prefs', null), null, 'the next account saw the previous account data')
})

check('an edit made while a save is in flight survives the stored reply', async () => {
  fresh()
  storage.beginSession(userA, 'csrf-a')
  const slow = deferred()
  handler = () => slow.promise

  storage.write('read:prefs', { size: 1 })
  const flight = storage.flush()
  storage.write('read:prefs', { size: 2 })
  assert.equal(status.pending, 1, 'the newer edit was not queued')

  slow.resolve(reply(200, { items: [{ kind: 'prefs', key: 'read:prefs', value: { size: 1 }, updatedAt: 100, deleted: false }] }))
  await flight

  assert.deepEqual(storage.read('read:prefs', null), { size: 2 }, 'the reply overwrote the newer edit')
  assert.equal(status.pending, 1, 'the newer edit was lost')
  assert.equal(status.state, 'saving')
})

check('a failed sign-out blocks a background re-sign-in until it is retried', async () => {
  fresh()
  storage.beginSession(userA, 'csrf-a')
  handler = async (url) => (url.includes('/api/auth/logout') ? reply(503, { error: 'nope' }) : reply(200, {}))

  const failed = await storage.signOutSession()
  assert.equal(failed.ok, false)
  assert.match(failed.error, /Sign-out did not finish/)
  assert.equal(storage.isAccountMode(), false, 'the account view was not cleared')
  assert.equal(storage.isSignInBlocked(), true)

  assert.equal(storage.beginSession(userA, 'csrf-a2'), null, 'a background check signed the user back in')
  assert.equal(storage.isAccountMode(), false)

  handler = async () => reply(200, { ok: true })
  const retried = await storage.signOutSession()
  assert.equal(retried.ok, true)
  assert.equal(storage.isSignInBlocked(), false)
  assert.equal(typeof storage.beginSession(userA, 'csrf-a3'), 'number', 'sign-in stayed blocked after a good retry')
})

check('sign-out hides the account at once and sends pending edits first', async () => {
  fresh()
  storage.beginSession(userA, 'csrf-a')
  const seen = []
  handler = async (url) => {
    seen.push(url)
    return reply(200, { ok: true })
  }
  storage.write('read:prefs', { size: 5 })

  const flight = storage.signOutSession()
  assert.equal(storage.isAccountMode(), false, 'the account view stayed visible during sign-out')
  const result = await flight

  assert.equal(result.ok, true)
  assert.equal(seen[0], '/api/account/records', 'pending edits were dropped at sign-out')
  assert.equal(seen[1], '/api/auth/logout')
})

check('retrying while a save runs does not lose either batch', async () => {
  fresh()
  storage.beginSession(userA, 'csrf-a')
  let sent = []
  const slow = deferred()
  handler = (_url, init) => {
    sent.push(JSON.parse(init.body))
    return slow.promise
  }

  storage.write('read:prefs', { size: 1 })
  const flight = storage.flush()
  storage.retrySave()
  assert.equal(sent.length, 1, 'a second request started while one was in flight')

  slow.resolve(reply(200, { items: sent[0].items }))
  await flight
  assert.equal(status.pending, 0)

  handler = async (_url, init) => {
    const body = JSON.parse(init.body)
    sent.push(body)
    return reply(200, { items: body.items })
  }
  storage.write('read:prefs', { size: 2 })
  await storage.flush()
  assert.equal(sent.length, 2)
  assert.deepEqual(sent[1].items[0].value, { size: 2 }, 'the edit after the retry was not sent')
})

check('a guest merge above 200 items is split into accepted requests', async () => {
  fresh()
  const highlights = {}
  for (let i = 0; i < 250; i++) highlights[`psalm.${i + 1}.1`] = { ref: 'Psalm', verse: 'Text', at: 1000 + i }
  local.setItem('lampstand:read:highlights', JSON.stringify(highlights))

  storage.beginSession(userA, 'csrf-a')
  const bodies = []
  handler = async (_url, init) => {
    bodies.push(JSON.parse(init.body))
    return reply(200, { items: [] })
  }
  const result = await storage.mergeSession()
  assert.equal(result.ok, true)
  assert.equal(bodies.length, 2, 'the merge was not split')
  assert.ok(bodies.every((body) => body.items.length <= 200), 'a merge request exceeded 200 items')
  assert.equal(bodies[0].items.length + bodies[1].items.length, 250, 'the split dropped items')
})

check('merge chunks respect the byte limit too', async () => {
  fresh()
  const big = Array.from({ length: 40 }, () => ({ kind: 'prefs', key: 'big', value: { text: 'x'.repeat(8000) }, updatedAt: 1, deleted: false }))
  const chunks = storage.chunkItems(big)
  assert.equal(chunks.flat().length, 40, 'the split dropped items')
  for (const chunk of chunks) {
    assert.ok(JSON.stringify({ items: chunk }).length <= 128 * 1024, 'a merge request could exceed the body limit')
  }
})

check('hydration keeps the newest pending edit over an older in-flight edit', async () => {
  fresh()
  const gen = storage.beginSession(userA, 'csrf-a')
  const delayed = deferred()
  handler = () => delayed.promise
  storage.write('read:prefs', { size: 20 })
  const saving = storage.flush()
  storage.write('read:prefs', { size: 25 })
  storage.hydrate(gen, [])
  assert.deepEqual(storage.read('read:prefs', null), { size: 25 })
  delayed.resolve(reply(200, { items: [] }))
  await saving
})

check('retry stays saving until an in-flight request finishes', async () => {
  fresh()
  storage.beginSession(userA, 'csrf-a')
  const delayed = deferred()
  handler = () => delayed.promise
  storage.write('read:prefs', { size: 22 })
  const saving = storage.flush()
  storage.retrySave()
  assert.equal(status.state, 'saving')
  delayed.resolve(reply(200, { items: [] }))
  await saving
  assert.equal(status.state, 'saved')
})

check('a session check started before logout cannot restore the account afterward', async () => {
  fresh()
  // Execute the real provider with a minimal hook harness; control network
  // order without requiring a browser or adding a test dependency.
  const { readFileSync } = await import('node:fs')
  const { transpileModule, ModuleKind, JsxEmit } = await import('typescript')
  const effects = []
  const hooks = {
    createContext: () => ({ Provider: 'provider' }),
    useCallback: (fn) => fn,
    useContext: () => null,
    useEffect: (fn) => effects.push(fn),
    useMemo: (fn) => fn(),
    useRef: (value) => ({ current: value }),
    useState: (value) => [value, () => {}],
    createElement: (_type, props) => props,
  }
  const delayed = deferred()
  globalThis.__accountTest = { hooks, getJson: () => delayed.promise }
  const hookUrl = 'data:text/javascript,' + encodeURIComponent('export const {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,createElement}=globalThis.__accountTest.hooks')
  const apiUrl = 'data:text/javascript,' + encodeURIComponent('export const getJson=(...args)=>globalThis.__accountTest.getJson(...args)')
  let source = readFileSync(new URL('../src/lib/account.tsx', import.meta.url), 'utf8')
  source = source.replace("from 'react'", `from '${hookUrl}'`)
  source = source.replace("from './api'", `from '${apiUrl}'`)
  source = source.replace("from './storage'", `from '${new URL('../src/lib/storage.ts', import.meta.url).href}'`)
  const code = transpileModule(source, { compilerOptions: { module: ModuleKind.ESNext, jsx: JsxEmit.React, jsxFactory: 'globalThis.__accountTest.hooks.createElement' } }).outputText
  const { AccountProvider } = await import('data:text/javascript,' + encodeURIComponent(code))
  const controls = AccountProvider({ children: null }).value
  handler = async () => reply(200, { ok: true })
  const checking = controls.reload()
  await controls.signOut()
  delayed.resolve({ ok: true, data: { configured: true, user: userA, csrfToken: 'csrf-a' } })
  await checking
  assert.equal(storage.currentUser(), null, 'late session response restored a logged-out account')
  delete globalThis.__accountTest
})

let passed = 0
for (const { name, fn } of checks) {
  try {
    await fn()
  } catch (error) {
    console.error(`\n  FAIL  ${name}`)
    throw error
  }
  passed++
  console.log(`  ok  ${name}`)
}
console.log(`\nStorage checks passed: ${passed}/${checks.length}.`)
