// Build the 365 daily promises from the themes below and the local KJV files.
// Every quotation is copied from public/bible/, so the site never mistypes a
// verse. `start` is the first few words we expect: it catches a wrong verse
// number before the text reaches the site.
//
// Source row: [book, chapter, from, to|null, theme, start, prayer]
// After changing scripts/promise-sources.mjs run `npm run build:promises`.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

import { sources } from './promise-sources.mjs'

const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const books = JSON.parse(readFileSync('public/bible/books.json', 'utf8'))
const bible = new Map(books.map((b) => [b.id, JSON.parse(readFileSync(`public/bible/${b.id}.json`, 'utf8'))]))

assert.equal(sources.length, 365, `Expected 365 promises, found ${sources.length}`)

const problems = []
const promises = sources.map(([book, chapter, from, to, theme, start, prayer], i) => {
  const where = `${book} ${chapter}:${from}`
  const data = bible.get(book)
  if (!data) { problems.push(`Entry ${i + 1}: unknown book ${book}`); return null }
  const verses = data.chapters[chapter - 1]
  const text = verses?.slice(from - 1, to ?? from).join(' ') ?? ''
  if (!verses?.[from - 1]) problems.push(`Entry ${i + 1}: missing verse ${where}`)
  else if (to && !verses[to - 1]) problems.push(`Entry ${i + 1}: missing verse ${book} ${chapter}:${to}`)
  else if (!clean(text).startsWith(clean(start))) problems.push(`Entry ${i + 1}: ${where} reads “${text.slice(0, 100)}”`)
  if (!theme.trim() || !prayer.trim()) problems.push(`Entry ${i + 1}: missing theme or prayer`)
  const name = books.find((b) => b.id === book).name
  const short = book === 'psalms' ? 'Psalm' : name
  return {
    theme,
    text,
    ref: `${short} ${chapter}:${from}${to && to !== from ? '–' + to : ''}`,
    href: `/bible/${book}/${chapter}`,
    prayer,
    book,
    chapter,
    from,
    ...(to && to !== from ? { to } : {}),
  }
}).filter(Boolean)
if (problems.length) throw new Error(`${problems.length} promises need a fix:\n${problems.join('\n')}`)

assert.equal(new Set(promises.map((p) => p.ref)).size, promises.length, 'Duplicate verse')
writeFileSync('src/promises.json', `[\n${promises.map((p) => '  ' + JSON.stringify(p)).join(',\n')}\n]\n`)
console.log(`Wrote ${promises.length} promises to src/promises.json`)
