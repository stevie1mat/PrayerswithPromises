#!/usr/bin/env node
/*
  Build per-book cross-reference files for the reader.

  Source: OpenBible.info cross references, CC BY 4.0.
  https://www.openbible.info/labs/cross-references  (zip: a.openbible.info/data/cross-references.zip)

  The download is a TSV with three columns — `From Verse` (OSIS, one verse),
  `To Verse` (OSIS, often a range) and `Votes` — plus a licence header line.
  This script slices it into one JSON file per book so the reader loads a
  chapter's references with the rest of the book, and nothing more.

  Usage:
    node scripts/study/build-refs.mjs /path/to/cross_references.txt [--min-votes=N]

  `--min-votes` raises the vote floor (default 0, i.e. every positive-vote
  reference). At N=3 the whole set drops from ~7.7 MB to ~5.3 MB with the
  weak, single-vote links removed.

  Output: public/study/xref/<book-id>.json
    {"book":"john","name":"John","chapters":{"3":{"16":[{"to":"Rom.5.8","votes":42}]}}}
*/

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUT_DIR = join(ROOT, 'public', 'study', 'xref')
const MAX_PER_VERSE = 12

const OSIS_TO_ID = {
  Gen: 'genesis',
  Exod: 'exodus',
  Lev: 'leviticus',
  Num: 'numbers',
  Deut: 'deuteronomy',
  Josh: 'joshua',
  Judg: 'judges',
  Ruth: 'ruth',
  '1Sam': '1-samuel',
  '2Sam': '2-samuel',
  '1Kgs': '1-kings',
  '2Kgs': '2-kings',
  '1Chr': '1-chronicles',
  '2Chr': '2-chronicles',
  Ezra: 'ezra',
  Neh: 'nehemiah',
  Esth: 'esther',
  Job: 'job',
  Ps: 'psalms',
  Prov: 'proverbs',
  Eccl: 'ecclesiastes',
  Song: 'song-of-solomon',
  Isa: 'isaiah',
  Jer: 'jeremiah',
  Lam: 'lamentations',
  Ezek: 'ezekiel',
  Dan: 'daniel',
  Hos: 'hosea',
  Joel: 'joel',
  Amos: 'amos',
  Obad: 'obadiah',
  Jonah: 'jonah',
  Mic: 'micah',
  Nah: 'nahum',
  Hab: 'habakkuk',
  Zeph: 'zephaniah',
  Hag: 'haggai',
  Zech: 'zechariah',
  Mal: 'malachi',
  Matt: 'matthew',
  Mark: 'mark',
  Luke: 'luke',
  John: 'john',
  Acts: 'acts',
  Rom: 'romans',
  '1Cor': '1-corinthians',
  '2Cor': '2-corinthians',
  Gal: 'galatians',
  Eph: 'ephesians',
  Phil: 'philippians',
  Col: 'colossians',
  '1Thess': '1-thessalonians',
  '2Thess': '2-thessalonians',
  '1Tim': '1-timothy',
  '2Tim': '2-timothy',
  Titus: 'titus',
  Phlm: 'philemon',
  Heb: 'hebrews',
  Jas: 'james',
  '1Pet': '1-peter',
  '2Pet': '2-peter',
  '1John': '1-john',
  '2John': '2-john',
  '3John': '3-john',
  Jude: 'jude',
  Rev: 'revelation',
}

function die(message) {
  console.error(`build-refs: ${message}`)
  process.exit(1)
}

const input = process.argv[2]
if (!input) die('pass the path to cross_references.txt')
const minVotes = Number.parseInt(process.argv.find((a) => a.startsWith('--min-votes='))?.split('=')[1] ?? '0', 10) || 0

const books = JSON.parse(readFileSync(join(ROOT, 'public', 'bible', 'books.json'), 'utf8'))
const byId = new Map(books.map((b) => [b.id, b]))
for (const id of Object.values(OSIS_TO_ID)) {
  if (!byId.has(id)) die(`books.json has no book with id "${id}"`)
}

/** book id -> chapter -> verse -> [{ to, votes }] */
const store = new Map(books.map((b) => [b.id, new Map()]))

const stats = {
  lines: 0,
  kept: 0,
  negativeVotes: 0,
  zeroVotes: 0,
  badFrom: 0,
  rangeFrom: 0,
  unknownBook: 0,
  chapterTooHigh: 0,
  verseTooHigh: 0,
  cappedVerses: 0,
  droppedByCap: 0,
  duplicates: 0,
  belowFloor: 0,
}

const text = readFileSync(input, 'utf8')
for (const raw of text.split('\n')) {
  const line = raw.trimEnd()
  if (!line) continue
  if (line.startsWith('#') || line.startsWith('From Verse')) continue
  stats.lines++

  const [from, to, votesRaw] = line.split('\t')
  if (!from || !to || votesRaw === undefined) continue

  const votes = Number.parseInt(votesRaw, 10)
  if (!Number.isFinite(votes)) continue
  if (votes === 0) {
    stats.zeroVotes++
    continue
  }
  if (votes < 0) {
    stats.negativeVotes++
    continue
  }
  if (votes <= minVotes) {
    stats.belowFloor++
    continue
  }

  if (from.includes('-')) stats.rangeFrom++
  const parts = from.split('.')
  if (parts.length !== 3) {
    stats.badFrom++
    continue
  }
  const [osis, chapterRaw, verseRaw] = parts
  const id = OSIS_TO_ID[osis]
  if (!id) {
    stats.unknownBook++
    continue
  }
  const book = byId.get(id)
  const chapter = Number(chapterRaw)
  const verse = Number(verseRaw)
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters.length) {
    stats.chapterTooHigh++
    continue
  }
  const verseCount = book.chapters[chapter - 1]
  if (!Number.isInteger(verse) || verse < 1 || (verseCount && verse > verseCount)) {
    stats.verseTooHigh++
    continue
  }

  const chapters = store.get(id)
  let verses = chapters.get(chapter)
  if (!verses) {
    verses = new Map()
    chapters.set(chapter, verses)
  }
  let list = verses.get(verse)
  if (!list) {
    list = []
    verses.set(verse, list)
  }
  list.push({ to, votes })
  stats.kept++
}

mkdirSync(OUT_DIR, { recursive: true })

const sizes = []
let totalRefs = 0
for (const book of books) {
  const chapters = store.get(book.id)
  const chapterKeys = [...chapters.keys()].sort((a, b) => a - b)
  const out = { book: book.id, name: book.name, chapters: {} }
  for (const chapter of chapterKeys) {
    const verses = chapters.get(chapter)
    const verseKeys = [...verses.keys()].sort((a, b) => a - b)
    const chapterOut = {}
    for (const verse of verseKeys) {
      // The same target can be listed twice for one verse; keep the stronger vote.
      const unique = new Map()
      for (const item of verses.get(verse)) {
        const seen = unique.get(item.to)
        if (!seen || item.votes > seen.votes) unique.set(item.to, item)
      }
      const list = [...unique.values()].sort((a, b) => b.votes - a.votes || a.to.localeCompare(b.to))
      stats.duplicates += verses.get(verse).length - list.length
      if (list.length > MAX_PER_VERSE) {
        stats.cappedVerses++
        stats.droppedByCap += list.length - MAX_PER_VERSE
        list.length = MAX_PER_VERSE
      }
      chapterOut[String(verse)] = list
      totalRefs += list.length
    }
    out.chapters[String(chapter)] = chapterOut
  }
  const json = JSON.stringify(out)
  const file = join(OUT_DIR, `${book.id}.json`)
  writeFileSync(file, json)
  sizes.push({ book: book.id, bytes: Buffer.byteLength(json) })
}

sizes.sort((a, b) => b.bytes - a.bytes)
const totalBytes = sizes.reduce((n, s) => n + s.bytes, 0)

console.log(`files:      ${sizes.length}`)
if (minVotes) console.log(`vote floor: ${minVotes} (${stats.belowFloor} rows below it dropped)`)
console.log(`refs kept:  ${totalRefs} (from ${stats.kept} rows)`)
console.log(`total size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`)
console.log(`largest:    ${sizes[0].book} ${(sizes[0].bytes / 1024).toFixed(0)} KB`)
console.log(
  `skipped:    ${stats.negativeVotes} negative votes, ${stats.zeroVotes} zero votes, ${stats.duplicates} duplicate targets, ${stats.droppedByCap} over the ${MAX_PER_VERSE}-per-verse cap`,
)
const problems =
  stats.badFrom + stats.rangeFrom + stats.unknownBook + stats.chapterTooHigh + stats.verseTooHigh
if (problems) {
  console.log(
    `problems:   ${stats.badFrom} unparsable from-refs, ${stats.rangeFrom} range from-refs, ${stats.unknownBook} unknown books, ${stats.chapterTooHigh} chapters too high, ${stats.verseTooHigh} verses too high`,
  )
} else {
  console.log('problems:   none — every from-ref mapped to a real chapter and verse')
}
