/*
  Easton's Bible Dictionary (1897, public domain) for term lookups.

    node scripts/study/build-dict.mjs

  Writes public/study/dict/<a-z>.json (one file per first letter) and
  public/study/dict/index.json, which maps a lowercased headword or alias to
  its letter file. Each entry is plain text with markup stripped:

    {"Aaron":{"term":"Aaron","body":"The eldest son of Amram and Jochebed…"}}
*/
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const SOURCE = 'https://dictionaries.getbible.net/v1/easton.json'
const CACHE = path.join(os.tmpdir(), 'yourbible-study', 'easton.json')
const OUT = path.join(process.cwd(), 'public', 'study', 'dict')
const LIMIT = 1200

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
  console.log('downloading Easton…')
  const res = await fetch(SOURCE)
  if (!res.ok) throw new Error(`getBible returned ${res.status}`)
  const text = await res.text()
  await mkdir(path.dirname(CACHE), { recursive: true })
  await writeFile(CACHE, text)
  return text
}

function clean(text, term) {
  let body = String(text)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&[a-z]+;/gi, ' ')
  body = body.replace(/\s+/g, ' ').trim()
  // The source repeats the headword as its first line ("A A").
  const head = term.toLowerCase()
  const firstWord = body.split(' ')[0]?.toLowerCase() ?? ''
  if (firstWord === head) {
    body = body.slice(firstWord.length).trim()
    if (body.toLowerCase().startsWith(head)) body = body.slice(head.length).trim()
  }
  if (body.length > LIMIT) {
    const cut = body.slice(0, LIMIT)
    body = `${cut.slice(0, Math.max(cut.lastIndexOf(' '), LIMIT - 80))}…`
  }
  return body
}

const doc = JSON.parse(await source())
const entries = doc.entries ?? []
const letters = new Map()
const index = {}

/** Easton's headwords are ALL CAPS; give them readable title case. */
function displayTerm(raw) {
  return raw
    .toLowerCase()
    .replace(/(^|[\s(\-])([a-z])/g, (_, lead, letter) => lead + letter.toUpperCase())
    .replace(/\b(Of|The|And|In|To|A|An)\b/g, (word) => word.toLowerCase())
    .replace(/^[a-z]/, (c) => c.toUpperCase())
}

for (const entry of entries) {
  const rawTerm = String(entry.key ?? '').trim()
  if (!rawTerm) continue
  const term = displayTerm(rawTerm)
  const body = clean(entry.text ?? '', rawTerm)
  if (!body) continue
  const letter = /^[a-z]/i.test(term) ? term[0].toLowerCase() : 'misc'
  if (!letters.has(letter)) letters.set(letter, {})
  letters.get(letter)[term] = { term, body }
  index[term.toLowerCase()] = letter
  for (const alias of entry.aliases ?? []) {
    const key = String(alias).trim().toLowerCase()
    if (key && !index[key]) index[key] = letter
  }
}

await mkdir(OUT, { recursive: true })
let bytes = 0
for (const [letter, map] of letters) {
  const json = JSON.stringify(map)
  await writeFile(path.join(OUT, `${letter}.json`), json)
  bytes += Buffer.byteLength(json)
}
await writeFile(path.join(OUT, 'index.json'), JSON.stringify(index))
bytes += Buffer.byteLength(JSON.stringify(index))

const a = letters.get('a')
console.log(`entries: ${entries.length}, kept ${Object.keys(index).length} lookups`)
console.log(`files: ${letters.size} letter files + index, ${(bytes / 1024 / 1024).toFixed(2)} MB`)
console.log('dict/a.json has Aaron:', Boolean(a?.Aaron))
console.log('Aaron body:', a?.Aaron?.body.slice(0, 90))
