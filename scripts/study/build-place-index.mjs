// Merges the per-book place files into one index for the Bible map:
// one row per place name, with every chapter it appears in.
// Run: node scripts/study/build-place-index.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../../', import.meta.url)
const dir = new URL('public/study/places/', root)
const books = JSON.parse(readFileSync(new URL('public/bible/books.json', root), 'utf8'))
const order = new Map(books.map((b, i) => [b.id, i]))
const nameOf = new Map(books.map((b) => [b.id, b.name]))

const places = new Map()
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const book = file.replace(/\.json$/, '')
  const data = JSON.parse(readFileSync(new URL(file, dir), 'utf8'))
  for (const [chapter, entry] of Object.entries(data.chapters)) {
    for (const place of entry.places ?? []) {
      const key = place.name
      const found = places.get(key) ?? {
        name: place.name,
        type: place.type,
        lonlat: place.lonlat,
        approximate: Boolean(place.approximate),
        refs: [],
      }
      const ref = `${book}:${chapter}`
      if (!found.refs.includes(ref)) found.refs.push(ref)
      places.set(key, found)
    }
  }
}

const list = [...places.values()]
  .map((p) => ({
    ...p,
    count: p.refs.length,
    refs: p.refs.sort((a, b) => {
      const [ab, ac] = a.split(':')
      const [bb, bc] = b.split(':')
      return (order.get(ab) ?? 99) - (order.get(bb) ?? 99) || Number(ac) - Number(bc)
    }),
  }))
  .sort((a, b) => a.name.localeCompare(b.name))

const out = { books: books.map((b) => ({ id: b.id, name: b.name })), places: list }
writeFileSync(new URL('public/geo/places.json', root), JSON.stringify(out))

const refs = list.reduce((n, p) => n + p.count, 0)
console.log(`places.json: ${list.length} places, ${refs} references, ${nameOf.size} books`)
