/*
  Places for the reader's map, from OpenBible Bible Geocoding (CC BY 4.0).

    node scripts/study/build-places.mjs

  Downloads data/ancient.jsonl once into the OS temp dir, then writes
  public/study/places/<book>.json:

    {"book":"john","chapters":{"3":{"places":[
      {"name":"Jerusalem","type":"settlement","lonlat":"35.23,31.78","approximate":false}]}}}

  Every place keeps the coordinates of its best-scoring identification, so a
  chapter can be plotted without a geocoding service at runtime.
*/
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { loadBooks, parseRef } from './books.mjs'

const SOURCE = 'https://raw.githubusercontent.com/openbibleinfo/Bible-Geocoding-Data/main/data/ancient.jsonl'
const CACHE = path.join(os.tmpdir(), 'yourbible-study', 'ancient.jsonl')
const OUT = path.join(process.cwd(), 'public', 'study', 'places')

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
  console.log('downloading place data…')
  const res = await fetch(SOURCE)
  if (!res.ok) throw new Error(`OpenBible geocoding returned ${res.status}`)
  const text = await res.text()
  await mkdir(path.dirname(CACHE), { recursive: true })
  await writeFile(CACHE, text)
  return text
}

/** Walk a place for every candidate point, keeping the best-scoring one. */
function bestPoint(place) {
  let best = null
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) {
      node.forEach(walk)
      return
    }
    if (typeof node.lonlat === 'string' && /^-?\d+\.\d+,-?\d+\.\d+$/.test(node.lonlat)) {
      const score = Number(node.best_path_score ?? node.best_time_score ?? 0)
      if (!best || score > best.score) {
        best = {
          score,
          lonlat: node.lonlat,
          /* Every point is a representative point or centroid, so precision
             comes from the identification score: under 200 the location is
             only a reasonable guess (about one place in seven). */
          approximate: score < 200,
        }
      }
    }
    Object.values(node).forEach(walk)
  }
  walk(place)
  return best
}

function pickType(place) {
  const types = Array.isArray(place.types) ? place.types.filter(Boolean) : []
  return types.find((t) => t !== 'special') ?? types[0] ?? 'place'
}

const books = await loadBooks()
const chaptersOf = new Map(books.map((b) => [b.id, b.chapters.length]))
const data = new Map(books.map((b) => [b.id, new Map()]))

let places = 0
let skipped = 0
for (const line of (await source()).split('\n')) {
  if (!line.trim()) continue
  let place
  try {
    place = JSON.parse(line)
  } catch {
    skipped++
    continue
  }
  // "Judea 1" / "Judea 2" are disambiguated records for the same name.
  const name = String(place.friendly_id ?? '').replace(/\s+\d+$/, '')
  const point = bestPoint(place)
  if (!name || !point) {
    skipped++
    continue
  }
  const type = pickType(place)
  let used = false
  for (const ref of place.verses ?? []) {
    const start = parseRef(ref.osis)
    if (!start.book) continue
    const total = chaptersOf.get(start.book) ?? 0
    const last = start.end && Number.isFinite(Number(start.end[1])) ? Number(start.end[1]) : start.chapter
    for (let c = start.chapter; c <= Math.min(last, total); c++) {
      if (c < 1) continue
      const byChapter = data.get(start.book)
      if (!byChapter.has(c)) byChapter.set(c, new Map())
      byChapter.get(c).set(name, { name, type, lonlat: point.lonlat, approximate: point.approximate })
      used = true
    }
  }
  if (used) places++
}

await mkdir(OUT, { recursive: true })
let bytes = 0
let chaptersWithPlaces = 0
let biggest = { book: '', size: 0 }
for (const book of books) {
  const byChapter = data.get(book.id)
  const chapters = {}
  for (const chapter of [...byChapter.keys()].sort((a, b) => a - b)) {
    const list = [...byChapter.get(chapter).values()].sort((a, b) => a.name.localeCompare(b.name))
    chapters[String(chapter)] = { places: list }
    chaptersWithPlaces++
  }
  const json = JSON.stringify({ book: book.id, chapters })
  await writeFile(path.join(OUT, `${book.id}.json`), json)
  bytes += Buffer.byteLength(json)
  if (json.length > biggest.size) biggest = { book: book.id, size: json.length }
}

const john3 = data.get('john')?.get(3)
console.log(`places: ${places} used, ${skipped} skipped`)
console.log(`files: ${books.length} in public/study/places`)
console.log(`chapters with places: ${chaptersWithPlaces}, total ${(bytes / 1024 / 1024).toFixed(2)} MB`)
console.log(`largest file: ${biggest.book} ${(biggest.size / 1024).toFixed(0)} KB`)
console.log('John 3:', john3 ? [...john3.keys()].slice(0, 8).join(', ') : 'none')
