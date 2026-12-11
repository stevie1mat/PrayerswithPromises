/*
  People for the reader's study rail, from STEPBible TIPNR
  (Translators Individualised Proper Names, CC BY 4.0).

    node scripts/study/build-people.mjs

  Downloads the TSV once into the OS temp dir and writes
  public/study/people/<book>.json:

    {"book":"john","chapters":{"3":{"people":[
      {"name":"Nicodemus","id":"Nicodemus@John.3.1",
       "description":"A Pharisee who came to Jesus by night.",
       "refs":["John.3.1","John.3.2"]}]}}}

  TIPNR is a spreadsheet dump: `$====` section markers, one header line per
  individual (`Aaron@Exo.4.14-Heb=H0175`), `–` continuation lines carrying the
  name forms and references, and `@Brief=` / `@Short=` annotations.
*/
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { bookIdFor, loadBooks } from './books.mjs'

const SOURCE =
  'https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master/Proper%20Nouns/TIPNR%20-%20Translators%20Individualised%20Proper%20Names%20with%20all%20References%20-%20STEPBible.org%20CC%20BY.txt'
const CACHE = path.join(os.tmpdir(), 'yourbible-study', 'tipnr.txt')
const OUT = path.join(process.cwd(), 'public', 'study', 'people')

const HEADER = /^[A-Z][^@\t]{0,40}@[0-9]?[A-Za-z]{2,5}\.\d{1,3}\.\d{1,3}(?:-[A-Za-z0-9()]*)?(?:[═=][HG]\d{3,4}[A-Za-z]?)?$/
const VERSE = /^([1-3]?[A-Za-z]{2,6})\.(\d{1,3})\.(\d{1,3})/

async function exists(file) {
  try {
    await stat(file)
    return true
  } catch {
    return false
  }
}

async function source() {
  if (await exists(CACHE)) return readFile(CACHE, 'utf8')
  console.log('downloading TIPNR…')
  const res = await fetch(SOURCE)
  if (!res.ok) throw new Error(`STEPBible returned ${res.status}`)
  const text = await res.text()
  await mkdir(path.dirname(CACHE), { recursive: true })
  await writeFile(CACHE, text)
  return text
}

const books = await loadBooks()
const nameOf = new Map(books.map((b) => [b.id, b.name]))
const chaptersOf = new Map(books.map((b) => [b.id, b.chapters.length]))
const byBook = new Map(books.map((b) => [b.id, new Map()]))

let section = ''
let current = null
const records = []

for (const line of (await source()).split('\n')) {
  const cells = line.split('\t')
  const first = (cells[0] ?? '').replace(/^\uFEFF/, '').trim()
  if (first.startsWith('$==========')) {
    section = first.split('==').pop().trim()
    current = null
    continue
  }
  if (!first) continue
  if (first.startsWith('@')) {
    if (current) current.notes.push(first)
    continue
  }
  if (first.startsWith('–')) {
    if (current && cells[4]) current.rawRefs.push(cells[4])
    continue
  }
  if (section.startsWith('PERSON') && HEADER.test(first) && cells.length > 5) {
    current = {
      id: first.split(/[=═]/)[0].replace(/-$/, ''),
      role: (cells[1] ?? '').trim(),
      notes: [],
      rawRefs: [],
    }
    records.push(current)
  }
}

const describe = (rec) => {
  const brief = rec.notes.find((n) => n.startsWith('@Brief='))
  if (brief) return capitalize(brief.slice('@Brief='.length).trim())
  const short = rec.notes.find((n) => n.startsWith('@Short='))
  if (short) return capitalize(short.slice('@Short='.length).trim())
  return capitalize(rec.role || 'A person named in Scripture.')
}

function capitalize(text) {
  const t = text.replace(/\s+/g, ' ').trim()
  if (!t) return ''
  const first = t[0].toUpperCase() + t.slice(1)
  return first.length > 160 ? `${first.slice(0, 157).trimEnd()}…` : first
}

let placed = 0
for (const rec of records) {
  const name = rec.id.split('@')[0]
  const description = describe(rec)
  if (!name || !description) continue
  const hits = new Map() // "book|chapter" -> Set("Book.c.v")
  for (const raw of rec.rawRefs) {
    for (const token of raw.split(';')) {
      const match = VERSE.exec(token.trim())
      if (!match) continue
      const bookId = bookIdFor(match[1])
      if (!bookId) continue
      const chapter = Number(match[2])
      const total = chaptersOf.get(bookId) ?? 0
      if (!Number.isInteger(chapter) || chapter < 1 || chapter > total) continue
      const key = `${bookId}|${chapter}`
      if (!hits.has(key)) hits.set(key, new Set())
      hits.get(key).add(`${nameOf.get(bookId)}.${chapter}.${Number(match[3])}`)
    }
  }
  let touched = false
  for (const [key, refs] of hits) {
    const [bookId, chapter] = key.split('|')
    const byChapter = byBook.get(bookId)
    if (!byChapter.has(Number(chapter))) byChapter.set(Number(chapter), new Map())
    byChapter.get(Number(chapter)).set(name, {
      name,
      id: rec.id,
      description,
      refs: [...refs].slice(0, 4),
    })
    touched = true
  }
  if (touched) placed++
}

await mkdir(OUT, { recursive: true })
let bytes = 0
let chaptersWithPeople = 0
for (const book of books) {
  const byChapter = byBook.get(book.id)
  const chapters = {}
  for (const chapter of [...byChapter.keys()].sort((a, b) => a - b)) {
    const list = [...byChapter.get(chapter).values()]
      .sort((a, b) => b.refs.length - a.refs.length || a.name.localeCompare(b.name))
      .slice(0, 40)
      .sort((a, b) => a.name.localeCompare(b.name))
    chapters[String(chapter)] = { people: list }
    chaptersWithPeople++
  }
  const json = JSON.stringify({ book: book.id, chapters })
  await writeFile(path.join(OUT, `${book.id}.json`), json)
  bytes += Buffer.byteLength(json)
}

const john3 = byBook.get('john')?.get(3)
console.log(`records: ${records.length}, placed ${placed}`)
console.log(`files: ${books.length} in public/study/people`)
console.log(`chapters with people: ${chaptersWithPeople}, total ${(bytes / 1024 / 1024).toFixed(2)} MB`)
console.log('John 3:', john3 ? [...john3.keys()].slice(0, 6).join(', ') : 'none')
