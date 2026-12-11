import type { AppContext } from './security'

/*
  Account records: one row per saved item. Every write is authorised by the
  session user id from the cookie. A client-supplied user id is never read.

  Conflict rules are decided inside the upsert, not by reading first. Two
  requests that arrive together therefore cannot overwrite a newer value with
  an older one:

  - ordinary items: `updated_at` only moves forward, so the newest edit wins.
  - quizzes: the highest score is kept, whatever order the writes arrive in.
  - deletes are tombstones and also only move forward, so a stale device cannot
    bring back a deleted mark.

  The response returns the stored row for every key that was sent, so the
  client can reconcile with what really survived.
*/

export const KINDS = new Set(['highlights', 'notes', 'bookmarks', 'chapters', 'plans', 'quizzes', 'prefs'])

const KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/
const MAX_ITEMS = 200
const MAX_BODY_BYTES = 128 * 1024
const MAX_VALUE_BYTES = 8 * 1024
const MAX_RECORDS = 20_000
const FUTURE_SKEW = 5 * 60 * 1000
/* D1 allows at most 100 bound parameters per statement. */
const KEYS_PER_QUERY = 40

export type IncomingItem = { kind: string; key: string; value: unknown; updatedAt: number; deleted: boolean }
export type StoredItem = { kind: string; key: string; value: unknown; updatedAt: number; deleted: boolean }

export class StorageUnavailable extends Error {}

export function database(c: AppContext): D1Database {
  if (!c.env.DB) throw new StorageUnavailable('No database binding')
  return c.env.DB
}

export async function readItems(c: AppContext): Promise<IncomingItem[]> {
  const length = Number(c.req.header('content-length') ?? 0)
  if (length > MAX_BODY_BYTES) throw new PayloadError('The request is too large.')
  const text = await c.req.text()
  if (text.length > MAX_BODY_BYTES) throw new PayloadError('The request is too large.')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    throw new PayloadError('The request is not valid JSON.')
  }
  if (!body || typeof body !== 'object' || !Array.isArray((body as { items?: unknown }).items)) {
    throw new PayloadError('Expected an items list.')
  }
  const list = (body as { items: unknown[] }).items
  if (list.length > MAX_ITEMS) throw new PayloadError(`The request is too large. Send at most ${MAX_ITEMS} items at a time.`)
  const now = Date.now()
  const items: IncomingItem[] = []
  const seen = new Set<string>()
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') throw new PayloadError('Every item must be an object.')
    const item = raw as Record<string, unknown>
    const kind = item.kind
    const key = item.key
    const updatedAt = item.updatedAt
    const deleted = item.deleted === true
    if (typeof kind !== 'string' || !KINDS.has(kind)) throw new PayloadError('Unknown item kind.')
    if (typeof key !== 'string' || !KEY_RE.test(key)) throw new PayloadError('Invalid item key.')
    if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0) throw new PayloadError('Invalid item time.')
    const value = item.value ?? null
    if (!deleted) {
      const type = typeof value
      const allowed = type === 'object' ? value !== null : type === 'string' || type === 'number' || type === 'boolean'
      if (!allowed) throw new PayloadError('Each saved item needs a JSON value.')
      const serialized = JSON.stringify(value)
      if (!serialized || serialized.length > MAX_VALUE_BYTES) throw new PayloadError('A saved item is too large.')
      if (kind === 'quizzes' && !validBest(value)) throw new PayloadError('Invalid quiz score.')
    }
    const id = `${kind}\u0000${key}`
    if (seen.has(id)) continue
    seen.add(id)
    items.push({
      kind,
      key,
      value: deleted ? null : value,
      updatedAt: Math.min(updatedAt, now + FUTURE_SKEW),
      deleted,
    })
  }
  return items
}

function validBest(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const best = value as { score?: unknown; total?: unknown }
  return (
    typeof best.score === 'number' &&
    typeof best.total === 'number' &&
    Number.isInteger(best.score) &&
    Number.isInteger(best.total) &&
    best.total > 0 &&
    best.total <= 100 &&
    best.score >= 0 &&
    best.score <= best.total
  )
}

export class PayloadError extends Error {}

type Row = { kind: string; item_key: string; value: string | null; updated_at: number; deleted: number }

function toItem(row: Row): StoredItem {
  return {
    kind: row.kind,
    key: row.item_key,
    value: row.deleted ? null : row.value === null ? null : (JSON.parse(row.value) as unknown),
    updatedAt: Number(row.updated_at),
    deleted: row.deleted === 1,
  }
}

async function allRows(db: D1Database, userId: string): Promise<Row[]> {
  const result = await db
    .prepare('SELECT kind, item_key, value, updated_at, deleted FROM records WHERE user_id = ? ORDER BY updated_at DESC')
    .bind(userId)
    .all<Row>()
  return result.results ?? []
}

/** Only the rows for the keys in one request, in chunks D1 accepts. */
async function rowsFor(db: D1Database, userId: string, items: { kind: string; key: string }[]): Promise<Row[]> {
  const rows: Row[] = []
  for (let start = 0; start < items.length; start += KEYS_PER_QUERY) {
    const part = items.slice(start, start + KEYS_PER_QUERY)
    const values = part.map(() => '(?, ?)').join(', ')
    const result = await db
      .prepare(`SELECT kind, item_key, value, updated_at, deleted FROM records WHERE user_id = ? AND (kind, item_key) IN (VALUES ${values})`)
      .bind(userId, ...part.flatMap((item) => [item.kind, item.key]))
      .all<Row>()
    rows.push(...(result.results ?? []))
  }
  return rows
}

/** The whole account state, without tombstones. */
export async function accountState(c: AppContext, userId: string) {
  const rows = await allRows(database(c), userId)
  return {
    items: rows.filter((row) => row.deleted !== 1).map(toItem),
    serverTime: Date.now(),
  }
}

const ORDINARY_COLUMNS = '(user_id, kind, item_key, value, updated_at, deleted)'

/*
  The `WHERE` clause on `DO UPDATE` is the conflict rule. SQLite applies it
  while holding the row lock, so the decision and the write are one step.
*/
const ORDINARY_UPSERT = `INSERT INTO records ${ORDINARY_COLUMNS} VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT(user_id, kind, item_key) DO UPDATE SET
  value = excluded.value,
  updated_at = excluded.updated_at,
  deleted = excluded.deleted
WHERE excluded.updated_at > records.updated_at`

/* A quiz best score only ever goes up; on an equal score the newer write wins. */
const QUIZ_UPSERT = `INSERT INTO records ${ORDINARY_COLUMNS} VALUES (?, ?, ?, ?, ?, 0)
ON CONFLICT(user_id, kind, item_key) DO UPDATE SET
  value = excluded.value,
  updated_at = excluded.updated_at,
  deleted = 0
WHERE records.deleted = 1
  OR json_extract(excluded.value, '$.score') > json_extract(records.value, '$.score')
  OR (json_extract(excluded.value, '$.score') = json_extract(records.value, '$.score')
      AND excluded.updated_at > records.updated_at)`

/** Merge items into the account and return the authoritative version of each. */
export async function saveItems(c: AppContext, userId: string, items: IncomingItem[]): Promise<StoredItem[]> {
  const db = database(c)
  // Scores are never deleted: a quiz delete would only hide the best score.
  const writable = items.filter((item) => !(item.kind === 'quizzes' && item.deleted))
  if (!writable.length) return []

  const countRow = await db.prepare('SELECT COUNT(*) AS n FROM records WHERE user_id = ?').bind(userId).first<{ n: number }>()
  const total = Number(countRow?.n ?? 0)
  if (total + writable.length > MAX_RECORDS) {
    const present = new Set((await rowsFor(db, userId, writable)).map((row) => `${row.kind}\u0000${row.item_key}`))
    const additions = writable.filter((item) => !present.has(`${item.kind}\u0000${item.key}`)).length
    if (total + additions > MAX_RECORDS) throw new PayloadError('This account has reached its saved-item limit.')
  }

  const statements = writable.map((item) => {
    const value = item.deleted ? null : JSON.stringify(item.value)
    const deleted = item.deleted ? 1 : 0
    if (item.kind === 'quizzes') {
      return db.prepare(QUIZ_UPSERT).bind(userId, item.kind, item.key, value, item.updatedAt)
    }
    return db.prepare(ORDINARY_UPSERT).bind(userId, item.kind, item.key, value, item.updatedAt, deleted)
  })
  for (let i = 0; i < statements.length; i += 50) await db.batch(statements.slice(i, i + 50))

  const stored = await rowsFor(db, userId, items)
  return stored.map(toItem)
}
