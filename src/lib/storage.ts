import { useCallback, useEffect, useState } from 'react'

/*
  One persistence layer for both kinds of visitor.

  - Guest: localStorage under `lampstand:<key>`, exactly as before, so progress
    already on this device is kept.
  - Account: the same logical keys, stored in D1 as one row per saved thing
    (a verse highlight, a note, a plan day, a quiz score, a preference).
    Account data is held in memory only and is cleared on logout, so it never
    leaks into guest storage or into another person's sign-in.

  `read`/`write`/`useStored` keep their old signatures, so every existing page
  uses the new layer without a rewrite.

  Every asynchronous step carries a session generation. A response that arrives
  after a sign-out or after a switch to another account is ignored: it cannot
  refill the cache, requeue an edit, change save status or touch the new
  account. Pending and in-flight edits for the same account survive a retry or
  a reload of that account.
*/

const NS = 'lampstand:'
const STORAGE_EVENT = 'lampstand:storage'
const SESSION_MARKER = 'lampstand-account:session'
export const CROSS_TAB_EVENT = 'lampstand:cross-tab'

export type AccountUser = { id: string; email: string; name: string | null; picture: string | null }
export type SaveState = 'idle' | 'saving' | 'saved' | 'error'
export type StoredItem = { kind: string; key: string; value: unknown; updatedAt: number; deleted: boolean }
export type SaveStatus = { state: SaveState; error: string; pending: number }
export type SignOutResult = { ok: boolean; error: string }
export type MergeResult = { ok: boolean; stale?: boolean; signedOut?: boolean; error?: string }

/* ------------------------------------------------------------------ */
/* Guest storage                                                       */
/* ------------------------------------------------------------------ */

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(NS + key)
    return raw == null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(NS + key, JSON.stringify(value))
  } catch {
    /* storage unavailable: keep the in-memory value */
  }
}

function removeLocal(key: string) {
  try {
    window.localStorage.removeItem(NS + key)
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* Logical keys -> account records                                     */
/* ------------------------------------------------------------------ */

type Shape = 'map' | 'days' | 'best' | 'value'
type Mapping = { kind: string; item: string; shape: Shape }

function mapping(key: string): Mapping {
  if (key === 'read:highlights') return { kind: 'highlights', item: '', shape: 'map' }
  if (key === 'read:notes') return { kind: 'notes', item: '', shape: 'map' }
  if (key === 'read:bookmarks') return { kind: 'bookmarks', item: '', shape: 'map' }
  if (key === 'read:chapters') return { kind: 'chapters', item: '', shape: 'map' }
  if (key.startsWith('plan-')) return { kind: 'plans', item: key.slice(5), shape: 'days' }
  if (key.startsWith('quiz-best:')) return { kind: 'quizzes', item: key.slice('quiz-best:'.length), shape: 'best' }
  return { kind: 'prefs', item: key, shape: 'value' }
}

const idOf = (kind: string, key: string) => `${kind}\u0000${key}`

type Best = { score: number; total: number }

/* ------------------------------------------------------------------ */
/* Session and account cache                                           */
/* ------------------------------------------------------------------ */

let session: { user: AccountUser; csrf: string } | null = null
let generation = 0
let signInBlocked = false
const account = new Map<string, StoredItem>()
let pending = new Map<string, StoredItem>()
let inFlight: Map<string, StoredItem> | null = null
let stamp = Date.now()
let saveState: SaveState = 'idle'
let saveError = ''
let flushTimer: number | undefined
let flushing = false
let csrfToken = ''

const saveListeners = new Set<(status: SaveStatus) => void>()
const authListeners = new Set<(user: AccountUser | null) => void>()

function status(): SaveStatus {
  return { state: saveState, error: saveError, pending: pending.size }
}

function notifySaves() {
  for (const fn of saveListeners) fn(status())
}

export function subscribeSaves(fn: (status: SaveStatus) => void) {
  saveListeners.add(fn)
  fn(status())
  return () => {
    saveListeners.delete(fn)
  }
}

export function subscribeAuth(fn: (user: AccountUser | null) => void) {
  authListeners.add(fn)
  return () => {
    authListeners.delete(fn)
  }
}

function setSaveState(state: SaveState, error = '') {
  saveState = state
  saveError = error
  notifySaves()
}

export function currentUser(): AccountUser | null {
  return session?.user ?? null
}

/** Bumped on every sign-out and account switch; used to drop stale responses. */
export function sessionGeneration(): number {
  return generation
}

export function sameGeneration(gen: number): boolean {
  return gen === generation
}

export function isSignInBlocked(): boolean {
  return signInBlocked
}

/** A background session check must not silently undo a failed sign-out. */
function blockSignIn() {
  signInBlocked = true
}

/** An explicit sign-in (or a successful sign-out) lifts the block. */
export function allowSignIn() {
  signInBlocked = false
}

export function apiHeaders(): Record<string, string> {
  return csrfToken ? { 'content-type': 'application/json', 'x-csrf-token': csrfToken } : { 'content-type': 'application/json' }
}

function announceSession() {
  // A timestamp only: no account details, so no private data reaches guest storage.
  try {
    window.localStorage.setItem(SESSION_MARKER, String(Date.now()))
  } catch {
    /* ignore */
  }
}

function clearRuntime() {
  account.clear()
  pending = new Map()
  inFlight = null
  flushing = false
  window.clearTimeout(flushTimer)
  flushTimer = undefined
}

/**
 * Start or refresh an account session. The same account keeps its pending and
 * in-flight edits, so a retry or a reload never drops unsaved work. A different
 * account starts from a clean cache and never inherits those edits.
 * Returns the generation for that session, or null when a failed sign-out is
 * still blocking background session checks.
 */
export function beginSession(user: AccountUser, csrf: string): number | null {
  if (signInBlocked) return null
  const sameUser = session?.user.id === user.id
  session = { user, csrf }
  csrfToken = csrf
  if (!sameUser) {
    generation += 1
    clearRuntime()
    setSaveState('idle')
    notify('*')
    announceSession()
  }
  for (const fn of authListeners) fn(user)
  return generation
}

export function endSession(): number {
  const wasSignedIn = session !== null
  session = null
  csrfToken = ''
  generation += 1
  clearRuntime()
  setSaveState('idle')
  notify('*')
  for (const fn of authListeners) fn(null)
  if (wasSignedIn) announceSession()
  return generation
}

/**
 * Replace the account cache with server state, but never discard an edit that
 * is still pending or in flight for this account.
 */
export function hydrate(gen: number, items: StoredItem[]): boolean {
  if (gen !== generation) return false
  const fresh = new Map<string, StoredItem>()
  for (const item of items) if (!item.deleted) fresh.set(idOf(item.kind, item.key), item)
  // In-flight edits were sent before anything currently pending. Overlay
  // pending last, including deletions, so hydration cannot roll back the UI.
  if (inFlight) {
    for (const [id, item] of inFlight) {
      if (item.deleted) fresh.delete(id)
      else fresh.set(id, item)
    }
  }
  for (const [id, item] of pending) {
    if (item.deleted) fresh.delete(id)
    else fresh.set(id, item)
  }
  account.clear()
  for (const [id, item] of fresh) account.set(id, item)
  notify('*')
  return true
}

export function isAccountMode(): boolean {
  return session !== null
}

/* ------------------------------------------------------------------ */
/* Read and write                                                      */
/* ------------------------------------------------------------------ */

export function read<T>(key: string, fallback: T): T {
  if (!session) return readLocal(key, fallback)
  return readAccount(key, fallback)
}

function readAccount<T>(key: string, fallback: T): T {
  const map = mapping(key)
  if (map.shape === 'value') {
    const record = account.get(idOf(map.kind, map.item))
    return record && !record.deleted ? (record.value as T) : fallback
  }
  if (map.shape === 'best') {
    const record = account.get(idOf(map.kind, map.item))
    return record && !record.deleted ? (record.value as T) : fallback
  }
  if (map.shape === 'map') {
    const out: Record<string, unknown> = {}
    for (const record of account.values()) {
      if (record.kind === map.kind && !record.deleted) out[record.key] = record.value
    }
    return Object.keys(out).length ? (out as T) : fallback
  }
  const prefix = `${map.item}.day.`
  const days: number[] = []
  for (const record of account.values()) {
    if (record.kind !== map.kind || record.deleted || !record.key.startsWith(prefix)) continue
    const day = Number(record.key.slice(prefix.length))
    if (Number.isInteger(day) && day > 0) days.push(day)
  }
  return days.length ? (days.sort((a, b) => a - b) as T) : fallback
}

export function write<T>(key: string, value: T) {
  if (session) writeAccount(key, value)
  else writeLocal(key, value)
  notify(key)
}

export function remove(key: string) {
  if (session) {
    const map = mapping(key)
    if (map.shape === 'value' || map.shape === 'best') {
      queue({ kind: map.kind, key: map.item, value: null, updatedAt: nextStamp(), deleted: true })
    }
  } else {
    removeLocal(key)
  }
  notify(key)
}

function nextStamp() {
  stamp = Math.max(Date.now(), stamp + 1)
  return stamp
}

function writeAccount<T>(key: string, value: T) {
  const map = mapping(key)
  if (map.shape === 'map') {
    const previous = readAccount<Record<string, unknown>>(key, {})
    const nextMap = (value ?? {}) as Record<string, unknown>
    for (const oldKey of Object.keys(previous)) {
      if (!(oldKey in nextMap)) queue({ kind: map.kind, key: oldKey, value: null, updatedAt: nextStamp(), deleted: true })
    }
    for (const [entry, entryValue] of Object.entries(nextMap)) {
      if (JSON.stringify(previous[entry]) !== JSON.stringify(entryValue)) {
        queue({ kind: map.kind, key: entry, value: entryValue, updatedAt: nextStamp(), deleted: false })
      }
    }
    return
  }
  if (map.shape === 'days') {
    const previous = new Set(readAccount<number[]>(key, []))
    const next = new Set((value as number[]).filter((day) => Number.isInteger(day)))
    for (const day of previous) {
      if (!next.has(day)) queue({ kind: map.kind, key: `${map.item}.day.${day}`, value: null, updatedAt: nextStamp(), deleted: true })
    }
    for (const day of next) {
      if (!previous.has(day)) queue({ kind: map.kind, key: `${map.item}.day.${day}`, value: true, updatedAt: nextStamp(), deleted: false })
    }
    return
  }
  if (map.shape === 'best') {
    const previous = readAccount<Best | null>(key, null)
    const next = value as Best | null
    if (!next) return
    // Best score only improves, like the server rule.
    if (!previous || next.score > previous.score || (next.score === previous.score && next.total !== previous.total)) {
      queue({ kind: map.kind, key: map.item, value: next, updatedAt: nextStamp(), deleted: false })
    }
    return
  }
  const previous = readAccount<unknown>(key, undefined)
  if (JSON.stringify(previous) !== JSON.stringify(value)) {
    queue({ kind: map.kind, key: map.item, value, updatedAt: nextStamp(), deleted: false })
  }
}

function queue(item: StoredItem) {
  // Apply immediately so the page never reads a stale value, and so a quick
  // add-then-remove in the same batch still sends the delete.
  const id = idOf(item.kind, item.key)
  if (item.deleted) account.delete(id)
  else account.set(id, item)
  pending.set(id, item)
  setSaveState('saving')
  scheduleFlush(600)
}

function scheduleFlush(ms: number) {
  window.clearTimeout(flushTimer)
  flushTimer = window.setTimeout(() => void flush(), ms)
}

/* ------------------------------------------------------------------ */
/* Sync                                                                */
/* ------------------------------------------------------------------ */

export async function flush(): Promise<void> {
  if (!session || !pending.size) return
  if (flushing) {
    scheduleFlush(300)
    return
  }
  window.clearTimeout(flushTimer)
  flushTimer = undefined
  const gen = generation
  flushing = true
  const batch = [...pending.values()]
  pending = new Map()
  inFlight = new Map(batch.map((item) => [idOf(item.kind, item.key), item]))
  setSaveState('saving')
  try {
    const response = await fetch('/api/account/records', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers: apiHeaders(),
      body: JSON.stringify({ items: batch }),
    })
    // A response from an older session must change nothing at all.
    if (!sameGeneration(gen)) return
    if (response.status === 401) {
      sessionLost()
      return
    }
    if (!response.ok) {
      requeue(batch)
      setSaveState('error', response.status === 429 ? 'Too many saves at once. Wait a moment and retry.' : 'Could not save. Check your connection and retry.')
      return
    }
    const body = (await response.json().catch(() => null)) as { items?: StoredItem[] } | null
    if (!sameGeneration(gen)) return
    if (body && Array.isArray(body.items)) applyServer(body.items)
    setSaveState(pending.size ? 'saving' : 'saved')
  } catch {
    if (!sameGeneration(gen)) return
    requeue(batch)
    setSaveState('error', 'Could not save. Check your connection and retry.')
  } finally {
    // When the session changed, endSession() already reset these for the new
    // session, so an old request must not touch them.
    if (sameGeneration(gen)) {
      flushing = false
      inFlight = null
      if (pending.size) scheduleFlush(1500)
    }
  }
}

export function retrySave() {
  if (!session) return
  if (flushing || inFlight?.size) {
    setSaveState('saving')
    return
  }
  if (!pending.size) {
    setSaveState('saved')
    return
  }
  setSaveState('saving')
  void flush()
}

function requeue(batch: StoredItem[]) {
  for (const item of batch) {
    const id = idOf(item.kind, item.key)
    const newer = pending.get(id)
    if (!newer || newer.updatedAt < item.updatedAt) pending.set(id, item)
  }
}

function applyServer(items: StoredItem[]) {
  for (const item of items) {
    const id = idOf(item.kind, item.key)
    // An edit queued after this batch was sent is newer; keep it and let the
    // next flush settle the value with the server.
    const queued = pending.get(id)
    if (queued && queued.updatedAt >= item.updatedAt) continue
    if (item.deleted) account.delete(id)
    else account.set(id, item)
  }
  notify('*')
}

function sessionLost() {
  session = null
  csrfToken = ''
  generation += 1
  clearRuntime()
  setSaveState('error', 'Your sign-in ended. Sign in again to save to your account.')
  notify('*')
  for (const fn of authListeners) fn(null)
}

/* ------------------------------------------------------------------ */
/* Sign-out                                                            */
/* ------------------------------------------------------------------ */

async function bestEffortSave(items: StoredItem[], headers: Record<string, string>) {
  // The session may be revoked at any moment, so this is one last attempt and
  // its result is never reported as a successful save.
  try {
    await fetch('/api/account/records', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers,
      body: JSON.stringify({ items }),
    })
  } catch {
    /* ignored on purpose */
  }
}

/**
 * Send the unsaved edits, hide the account data immediately, then ask the
 * server to revoke the session. A failed server call keeps the block on, so a
 * later background check cannot sign the visitor back in without a new choice.
 */
export async function signOutSession(): Promise<SignOutResult> {
  const active = session
  const headers = apiHeaders()
  const batch = active ? [...pending.values()] : []
  blockSignIn()
  endSession()
  if (active && batch.length) await bestEffortSave(batch, headers)
  try {
    const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', headers })
    if (!response.ok) {
      return { ok: false, error: 'Sign-out did not finish on the server. Your account data is hidden here. Retry to finish signing out.' }
    }
  } catch {
    return { ok: false, error: 'Sign-out did not finish. Check your connection and retry. Your account data is hidden here.' }
  }
  allowSignIn()
  return { ok: true, error: '' }
}

/* ------------------------------------------------------------------ */
/* Guest merge                                                         */
/* ------------------------------------------------------------------ */

/** Split a merge into requests the server accepts: at most 200 items and 128 KB. */
export function chunkItems(items: StoredItem[], maxCount = 200, maxBytes = 100_000): StoredItem[][] {
  const chunks: StoredItem[][] = []
  let current: StoredItem[] = []
  let bytes = 0
  for (const item of items) {
    const size = JSON.stringify(item).length + 1
    if (current.length && (current.length >= maxCount || bytes + size > maxBytes)) {
      chunks.push(current)
      current = []
      bytes = 0
    }
    current.push(item)
    bytes += size
  }
  if (current.length) chunks.push(current)
  return chunks
}

export async function mergeSession(): Promise<MergeResult> {
  const active = session
  if (!active) return { ok: false, signedOut: true, error: 'Sign in to merge this device’s progress.' }
  const gen = generation
  const items = guestItems()
  if (!items.length) return { ok: true }
  let last: StoredItem[] | null = null
  for (const chunk of chunkItems(items)) {
    let response: Response
    try {
      response = await fetch('/api/account/merge', {
        method: 'POST',
        credentials: 'same-origin',
        headers: apiHeaders(),
        body: JSON.stringify({ items: chunk }),
      })
    } catch {
      if (!sameGeneration(gen)) return { ok: false, stale: true }
      return { ok: false, error: 'Could not merge. Check your connection and try again.' }
    }
    if (!sameGeneration(gen)) return { ok: false, stale: true }
    if (response.status === 401) {
      sessionLost()
      return { ok: false, signedOut: true, error: 'Your sign-in ended. Sign in again to merge.' }
    }
    if (!response.ok) {
      return {
        ok: false,
        error:
          response.status === 413
            ? 'This device has too much guest progress to merge at once.'
            : 'Could not merge. Check your connection and try again.',
      }
    }
    const body = (await response.json().catch(() => null)) as { items?: StoredItem[] } | null
    if (!sameGeneration(gen)) return { ok: false, stale: true }
    if (body && Array.isArray(body.items)) last = body.items
  }
  if (last) hydrate(gen, last)
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* Guest data for an explicit merge                                    */
/* ------------------------------------------------------------------ */

export function guestItems(): StoredItem[] {
  const now = Date.now()
  const items: StoredItem[] = []
  let keys: string[] = []
  try {
    keys = Object.keys(window.localStorage).filter((key) => key.startsWith(NS))
  } catch {
    return items
  }
  for (const rawKey of keys) {
    const key = rawKey.slice(NS.length)
    let value: unknown
    try {
      const raw = window.localStorage.getItem(rawKey)
      if (raw == null) continue
      value = JSON.parse(raw)
    } catch {
      continue
    }
    const map = mapping(key)
    if (map.shape === 'map' && value && typeof value === 'object') {
      for (const [entry, entryValue] of Object.entries(value as Record<string, unknown>)) {
        const at = Number((entryValue as { at?: unknown } | null)?.at)
        items.push({ kind: map.kind, key: entry, value: entryValue, updatedAt: Number.isFinite(at) && at > 0 ? at : now, deleted: false })
      }
      continue
    }
    if (map.shape === 'days' && Array.isArray(value)) {
      for (const day of value) {
        if (Number.isInteger(day) && day > 0) {
          items.push({ kind: map.kind, key: `${map.item}.day.${day}`, value: true, updatedAt: now, deleted: false })
        }
      }
      continue
    }
    if (map.shape === 'best' && value && typeof value === 'object') {
      items.push({ kind: map.kind, key: map.item, value, updatedAt: now, deleted: false })
      continue
    }
    if (map.shape === 'value' && value != null) {
      items.push({ kind: map.kind, key: map.item, value, updatedAt: now, deleted: false })
    }
  }
  return items
}

export function guestHasData(): boolean {
  return guestItems().length > 0
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

function notify(key: string) {
  window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: key }))
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    // Another tab signed in or out: this tab re-checks the shared cookie.
    if (event.key === SESSION_MARKER) {
      window.dispatchEvent(new Event(CROSS_TAB_EVENT))
      return
    }
    if (!event.key?.startsWith(NS) || isAccountMode()) return
    notify(event.key.slice(NS.length))
  })
}

/** useState that survives a reload or follows the account, kept in sync. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, fallback))
  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail
      if (detail === key || detail === '*') setValue(read(key, fallback))
    }
    window.addEventListener(STORAGE_EVENT, sync)
    return () => window.removeEventListener(STORAGE_EVENT, sync)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        write(key, resolved)
        return resolved
      })
    },
    [key],
  )
  return [value, set] as const
}
