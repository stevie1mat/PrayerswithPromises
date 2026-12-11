#!/usr/bin/env node
/*
  Build the public-domain commentary dataset for /read.

  Source: HelloAO free-use Bible API (https://bible.helloao.org).
  Works (both public domain): `matthew-henry` (Complete) and
  `jamieson-fausset-brown` (1871). The API marks both CC PDM 1.0.

  Usage:
    node scripts/study/build-commentary.mjs                  # both works, all 66 books
    node scripts/study/build-commentary.mjs --source=henry   # one work
    node scripts/study/build-commentary.mjs --books=john,psalms --source=henry

  Output: public/study/commentary/<source>/<book>.json
    {"book":"john","source":"henry","chapters":{"3":[{"from":1,"to":21,"text":"<p>…</p>"}]}}

  A unit's `number` is the FIRST verse of the passage, so `to` is the next
  unit's `number` minus 1, and the final unit ends at the chapter's verse
  count (from public/bible/books.json, not the API's `numberOfVerses`, which
  counts units). Chapter introductions are kept as from/to 0.

  HTTP responses are cached in /tmp/commentary-cache so reruns are cheap.
*/

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '')
const CACHE = '/tmp/commentary-cache'
const OUT = join(ROOT, 'public/study/commentary')
const API = 'https://bible.helloao.org/api'
const INDEX_URL = `${API}/available_commentaries.json`

const SOURCES = {
  henry: { id: 'matthew-henry', label: 'Matthew Henry' },
  jfb: { id: 'jamieson-fausset-brown', label: 'Jamieson, Fausset & Brown' },
}

const USFM = {
  genesis: 'GEN', exodus: 'EXO', leviticus: 'LEV', numbers: 'NUM', deuteronomy: 'DEU',
  joshua: 'JOS', judges: 'JDG', ruth: 'RUT', '1-samuel': '1SA', '2-samuel': '2SA',
  '1-kings': '1KI', '2-kings': '2KI', '1-chronicles': '1CH', '2-chronicles': '2CH',
  ezra: 'EZR', nehemiah: 'NEH', esther: 'EST', job: 'JOB', psalms: 'PSA', proverbs: 'PRO',
  ecclesiastes: 'ECC', 'song-of-solomon': 'SNG', isaiah: 'ISA', jeremiah: 'JER',
  lamentations: 'LAM', ezekiel: 'EZK', daniel: 'DAN', hosea: 'HOS', joel: 'JOL', amos: 'AMO',
  obadiah: 'OBA', jonah: 'JON', micah: 'MIC', nahum: 'NAM', habakkuk: 'HAB', zephaniah: 'ZEP',
  haggai: 'HAG', zechariah: 'ZEC', malachi: 'MAL', matthew: 'MAT', mark: 'MRK', luke: 'LUK',
  john: 'JHN', acts: 'ACT', romans: 'ROM', '1-corinthians': '1CO', '2-corinthians': '2CO',
  galatians: 'GAL', ephesians: 'EPH', philippians: 'PHP', colossians: 'COL',
  '1-thessalonians': '1TH', '2-thessalonians': '2TH', '1-timothy': '1TI', '2-timothy': '2TI',
  titus: 'TIT', philemon: 'PHM', hebrews: 'HEB', james: 'JAS', '1-peter': '1PE', '2-peter': '2PE',
  '1-john': '1JN', '2-john': '2JN', '3-john': '3JN', jude: 'JUD', revelation: 'REV',
}

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v = ''] = a.replace(/^--/, '').split('=')
    return [k, v]
  }),
)
const wantedSources = args.source ? args.source.split(',') : Object.keys(SOURCES)
const wantedBooks = args.books ? new Set(args.books.split(',')) : null
const CONCURRENCY = Number(args.concurrency ?? 8)

/* ------------------------------------------------------------------ */
/* HTML                                                                 */
/* ------------------------------------------------------------------ */

const ALLOWED = new Set(['p', 'b', 'i', 'em', 'strong', 'br', 'blockquote'])
const OPEN = [...ALLOWED].map((t) => `${t}>`).join('|')
const CLOSE = [...ALLOWED].map((t) => `/${t}>`).join('|')
const ALLOWED_RE = new RegExp(`^<(${OPEN}|${CLOSE})$`)

/* Keep only the tags we render; drop every other tag but keep its words. */
function sanitize(input) {
  let s = String(input ?? '')
  s = s.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, (m, tag) => {
    const t = tag.toLowerCase()
    if (!ALLOWED.has(t)) return ''
    if (t === 'br') return '<br>'
    return m.startsWith('</') ? `</${t}>` : `<${t}>`
  })
  // Anything that still looks like a tag is literal text.
  s = s.replace(/<[^>]*>/g, (m) => (ALLOWED_RE.test(m) ? m : m.replace(/</g, '&lt;').replace(/>/g, '&gt;')))
  // Bare ampersands (leave real entities alone).
  s = s.replace(/&(?!(?:amp|lt|gt|quot|#39|nbsp|mdash|ndash|hellip);)/g, '&amp;')
  return s
}

/*
  The API serves plain prose with newlines. Turn blocks of lines into
  paragraphs, collapse the runs of blank lines the transcriptions carry, and
  keep the result lean (this corpus is ~20 MB).
*/
function toHtml(text) {
  let s = sanitize(text).replace(/\r/g, '')
  s = s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n')
  const hasBlocks = /<(p|blockquote)>/i.test(s)
  if (hasBlocks) return s.trim()
  const lines = s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return lines.map((l) => `<p>${l}</p>`).join('')
}

/* ------------------------------------------------------------------ */
/* HTTP with retries and a disk cache                                   */
/* ------------------------------------------------------------------ */

async function cachedFetch(url) {
  await mkdir(CACHE, { recursive: true })
  const file = join(CACHE, createHash('sha1').update(url).digest('hex') + '.json')
  try {
    const hit = await readFile(file, 'utf8')
    const parsed = JSON.parse(hit)
    if (parsed && parsed.status) return parsed
  } catch {
    /* miss */
  }
  let lastError
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'PrayersWithPromises/1.0 (+study data build)' } })
      const record = { status: res.status, body: res.ok ? await res.json() : null }
      if (res.status === 404) {
        await writeFile(file, JSON.stringify(record))
        return record
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      await writeFile(file, JSON.stringify(record))
      return record
    } catch (err) {
      lastError = err
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1) ** 2))
    }
  }
  throw new Error(`${url}: ${lastError?.message ?? 'failed'}`)
}

async function pool(items, worker, concurrency) {
  const results = new Array(items.length)
  let next = 0
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await worker(items[i], i)
    }
  })
  await Promise.all(runners)
  return results
}

/* ------------------------------------------------------------------ */
/* Build                                                                */
/* ------------------------------------------------------------------ */

const books = JSON.parse(await readFile(join(ROOT, 'public/bible/books.json'), 'utf8'))
const index = await cachedFetch(INDEX_URL)
const available = new Map((index.body?.commentaries ?? []).map((c) => [c.id, c]))

console.log(`API index: ${available.size} commentaries; ${books.length} books in books.json`)

const report = {}

for (const source of wantedSources) {
  const meta = SOURCES[source]
  if (!meta) throw new Error(`Unknown source ${source}`)
  const api = available.get(meta.id)
  if (!api) throw new Error(`Commentary ${meta.id} is not in the API index`)

  await mkdir(join(OUT, source), { recursive: true })
  const missing = []
  const files = []
  const started = Date.now()

  const targets = books.filter((b) => !wantedBooks || wantedBooks.has(b.id))
  let done = 0
  await pool(
    targets,
    async (book) => {
      const usfm = USFM[book.id]
      if (!usfm) throw new Error(`No USFM code for ${book.id}`)
      const chapters = {}
      for (let ch = 1; ch <= book.chapters.length; ch++) {
        const url = `${API}/c/${meta.id}/${usfm}/${ch}.json`
        const res = await cachedFetch(url)
        if (res.status === 404) {
          missing.push(`${book.id} ${ch}`)
          continue
        }
        if (!res.body?.chapter) {
          missing.push(`${book.id} ${ch} (empty)`)
          continue
        }
        const verseCount = book.chapters[ch - 1]
        const data = res.body.chapter
        const units = []
        const intro = data.introduction ? toHtml(data.introduction) : ''
        if (intro) units.push({ from: 0, to: 0, text: intro })
        const body = (data.content ?? []).filter((u) => u && typeof u === 'object')
        const verseUnits = body.filter((u) => typeof u.number === 'number')
        // Units before the first numbered one (headings, prefaces) go first.
        for (const u of body) {
          if (typeof u.number === 'number') continue
          const text = toHtml((u.content ?? []).join('\n'))
          if (text) units.push({ from: 0, to: 0, text })
        }
        verseUnits
          .slice()
          .sort((a, b) => a.number - b.number)
          .forEach((u, i) => {
            const nextUnit = verseUnits[i + 1]
            const to = nextUnit ? nextUnit.number - 1 : verseCount
            const text = toHtml((u.content ?? []).join('\n'))
            if (!text) return
            units.push({ from: u.number, to: Math.max(u.number, Math.min(to, verseCount)), text })
          })
        if (!units.length) {
          missing.push(`${book.id} ${ch} (no text)`)
          continue
        }
        chapters[ch] = units
      }
      if (!Object.keys(chapters).length) return
      const payload = { book: book.id, source, chapters }
      const file = join(OUT, source, `${book.id}.json`)
      await writeFile(file, JSON.stringify(payload))
      const size = (await stat(file)).size
      files.push({ book: book.id, chapters: Object.keys(chapters).length, size })
      done++
      if (done % 10 === 0) console.log(`  ${source}: ${done}/${targets.length} books (${Math.round((Date.now() - started) / 1000)}s)`)
    },
    CONCURRENCY,
  )

  files.sort((a, b) => b.size - a.size)
  const total = files.reduce((n, f) => n + f.size, 0)
  const chapterTotal = files.reduce((n, f) => n + f.chapters, 0)
  console.log(
    `${source}: ${files.length} books, ${chapterTotal} chapters, ${(total / 1e6).toFixed(1)} MB, ${missing.length} missing, largest ${files[0]?.book} ${(files[0]?.size / 1e6).toFixed(2)} MB`,
  )
  report[source] = {
    apiId: meta.id,
    label: meta.label,
    license: api.licenseUrl ?? null,
    licenseNotes: api.licenseNotes ?? null,
    books: files.length,
    chapters: chapterTotal,
    bytes: total,
    missing,
    largest: files.slice(0, 5).map((f) => ({ book: f.book, mb: +(f.size / 1e6).toFixed(2) })),
  }
}

const indexPath = join(OUT, 'index.json')
let previous = {}
try {
  previous = JSON.parse(await readFile(indexPath, 'utf8'))
} catch {
  /* first build */
}
const merged = { sources: { ...(previous.sources ?? {}), ...report }, builtAt: new Date().toISOString() }
await writeFile(indexPath, JSON.stringify(merged, null, 2))

for (const [key, value] of Object.entries(report)) {
  console.log(
    `${key}: api=${value.apiId} license=${value.license} books=${value.books} chapters=${value.chapters} missing=${value.missing.length}`,
  )
}
console.log('wrote', indexPath)
