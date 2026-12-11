/*
  Client for the in-house study data in `public/study/` and `public/geo/`.
  Everything is static JSON fetched on demand and memoised: cross references
  (OpenBible, CC BY 4.0), public-domain commentary (Matthew Henry, JFB),
  people (STEPBible TIPNR, CC BY 4.0), places and coordinates (OpenBible,
  CC BY 4.0), Easton's dictionary (public domain), plus our own book intros,
  timeline, harmony and chapter questions.
*/

export type StudyIntro = {
  title: string
  genre: string
  author: string
  date: string
  setting: string
  overview: string
  themes: string[]
}

export type StudyEvent = { id: string; title: string; date: string; era: string; summary: string; refs: string[] }
export type HarmonyEvent = { title: string; refs: string[] }
export type Question = { q: string; a: string }
export type Xref = { to: string; votes: number }
export type CommentaryUnit = { from: number; to: number; text: string }
export type Place = { name: string; type: string; lonlat: string; approximate: boolean }
export type Person = { name: string; id: string; description: string; refs: string[] }
export type DictEntry = { term: string; body: string }

export type CommentarySource = 'henry' | 'jfb'

export const COMMENTARY_SOURCES: { id: CommentarySource; label: string; short: string }[] = [
  { id: 'henry', label: 'Matthew Henry', short: 'Henry' },
  { id: 'jfb', label: 'Jamieson-Fausset-Brown', short: 'JFB' },
]

/* ------------------------------------------------------------------ */
/* Small JSON client                                                   */
/* ------------------------------------------------------------------ */

const cache = new Map<string, Promise<unknown>>()

function json<T>(path: string): Promise<T> {
  let hit = cache.get(path)
  if (!hit) {
    hit = fetch(path).then((res) => {
      if (!res.ok) throw new Error(`${path}: ${res.status}`)
      return res.json() as Promise<T>
    })
    cache.set(path, hit)
    hit.catch(() => cache.delete(path))
  }
  return hit as Promise<T>
}

export type Chapters<T> = { chapters: Record<string, T> }

const chaptersFallback = <T,>() => ({ chapters: {} } as Chapters<T>)

export const loadIntros = () => json<Record<string, StudyIntro>>('/study/intros.json')
export const loadEvents = () => json<StudyEvent[]>('/study/events.json')
export const loadHarmony = () => json<HarmonyEvent[]>('/study/harmony.json')
export const loadDictIndex = () => json<Record<string, string>>('/study/dict/index.json')
export const loadDictLetter = (letter: string) => json<Record<string, DictEntry>>(`/study/dict/${letter}.json`)

export const loadXrefs = (book: string) =>
  json<Chapters<Record<string, Xref[]>>>(`/study/xref/${book}.json`).catch(() => chaptersFallback<Record<string, Xref[]>>())

export const loadPlaces = (book: string) =>
  json<Chapters<{ places: Place[] }>>(`/study/places/${book}.json`).catch(() => chaptersFallback<{ places: Place[] }>())

export const loadPeople = (book: string) =>
  json<Chapters<{ people: Person[] }>>(`/study/people/${book}.json`).catch(() => chaptersFallback<{ people: Person[] }>())

export const loadQuestions = (book: string) =>
  json<Chapters<Question[]>>(`/study/questions/${book}.json`).catch(() => chaptersFallback<Question[]>())

export const loadCommentary = (source: CommentarySource, book: string, chapter: number) =>
  json<{ units: CommentaryUnit[] }>(`/study/commentary/${source}/${book}/${chapter}.json`).catch(() => ({ units: [] as CommentaryUnit[] }))

export async function lookupWord(word: string): Promise<DictEntry | null> {
  const key = word.trim().toLowerCase()
  if (key.length < 2) return null
  try {
    const index = await loadDictIndex()
    const letter = index[key]
    if (!letter) return null
    const entries = await json<Record<string, DictEntry>>(`/study/dict/${letter}.json`)
    return entries[key] ?? null
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ */
/* OSIS references                                                     */
/* ------------------------------------------------------------------ */

const OSIS: Record<string, string> = {
  Gen: 'genesis', Exod: 'exodus', Lev: 'leviticus', Num: 'numbers', Deut: 'deuteronomy',
  Josh: 'joshua', Judg: 'judges', Ruth: 'ruth', '1Sam': '1-samuel', '2Sam': '2-samuel',
  '1Kgs': '1-kings', '2Kgs': '2-kings', '1Chr': '1-chronicles', '2Chr': '2-chronicles',
  Ezra: 'ezra', Neh: 'nehemiah', Esth: 'esther', Job: 'job', Ps: 'psalms', Prov: 'proverbs',
  Eccl: 'ecclesiastes', Song: 'song-of-solomon', Isa: 'isaiah', Jer: 'jeremiah', Lam: 'lamentations',
  Ezek: 'ezekiel', Dan: 'daniel', Hos: 'hosea', Joel: 'joel', Amos: 'amos', Obad: 'obadiah',
  Jonah: 'jonah', Mic: 'micah', Nah: 'nahum', Hab: 'habakkuk', Zeph: 'zephaniah', Hag: 'haggai',
  Zech: 'zechariah', Mal: 'malachi', Matt: 'matthew', Mark: 'mark', Luke: 'luke', John: 'john',
  Acts: 'acts', Rom: 'romans', '1Cor': '1-corinthians', '2Cor': '2-corinthians', Gal: 'galatians',
  Eph: 'ephesians', Phil: 'philippians', Col: 'colossians', '1Thess': '1-thessalonians',
  '2Thess': '2-thessalonians', '1Tim': '1-timothy', '2Tim': '2-timothy', Titus: 'titus',
  Phlm: 'philemon', Heb: 'hebrews', Jas: 'james', '1Pet': '1-peter', '2Pet': '2-peter',
  '1John': '1-john', '2John': '2-john', '3John': '3-john', Jude: 'jude', Rev: 'revelation',
}

const ALIASES: Record<string, string> = {
  Psa: 'Ps', Jhn: 'John', Mat: 'Matt', Mar: 'Mark', Luk: 'Luke', Act: 'Acts', Rom: 'Rom',
  '1Co': '1Cor', '2Co': '2Cor', Php: 'Phil', Col: 'Col', '1Th': '1Thess', '2Th': '2Thess',
  '1Ti': '1Tim', '2Ti': '2Tim', Phm: 'Phlm', Heb: 'Heb', Jam: 'Jas', '1Pe': '1Pet', '2Pe': '2Pet',
  '1Jn': '1John', '2Jn': '2John', '3Jn': '3John', Jud: 'Jude', Rev: 'Rev', Isa: 'Isa', Jer: 'Jer',
}

export type Ref = { book: string; chapter: number; verse: number }

export function bookFromOsis(code: string): string | null {
  if (OSIS[code]) return OSIS[code]
  const normalised = ALIASES[code] ?? code
  return OSIS[normalised] ?? null
}

function one(text: string): Ref | null {
  const bits = text.split('.')
  if (bits.length < 2) return null
  const book = bookFromOsis(bits[0]!.trim())
  if (!book) return null
  const chapter = Number(bits[1])
  const verse = bits[2] ? Number(bits[2]) : 1
  if (!Number.isFinite(chapter) || chapter < 1) return null
  return { book, chapter, verse: Number.isFinite(verse) && verse > 0 ? verse : 1 }
}

export function parseRef(input: string): { start: Ref; end: Ref } | null {
  const [head, tail] = input.trim().split('-')
  const start = head ? one(head) : null
  if (!start) return null
  if (!tail) return { start, end: start }
  const full = one(tail)
  if (full) return { start, end: full }
  if (/^\d+$/.test(tail)) return { start, end: { ...start, verse: Number(tail) } }
  return { start, end: start }
}

/** True when the reference range includes this chapter. */
export function coversChapter(ref: string, book: string, chapter: number) {
  const parsed = parseRef(ref)
  if (!parsed) return false
  const { start, end } = parsed
  if (start.book !== book) return false
  return chapter >= start.chapter && chapter <= end.chapter
}

const SMALL = new Set(['of', 'the', 'and'])

export function prettyBook(id: string) {
  return id
    .split('-')
    .map((part, i) => (/^\d+$/.test(part) ? part : i > 0 && SMALL.has(part) ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(' ')
}

/** “John 3:16” or “John 3:16–17”, from an OSIS reference. */
export function refLabel(input: string) {
  const parsed = parseRef(input)
  if (!parsed) return input
  const { start, end } = parsed
  const name = prettyBook(start.book)
  if (end.book === start.book && end.chapter === start.chapter) {
    return end.verse === start.verse ? `${name} ${start.chapter}:${start.verse}` : `${name} ${start.chapter}:${start.verse}–${end.verse}`
  }
  return `${name} ${start.chapter}:${start.verse}–${end.chapter}:${end.verse}`
}

export function hrefForRef(input: string) {
  const parsed = parseRef(input)
  if (!parsed) return null
  const { start } = parsed
  return `/read/${start.book}/${start.chapter}#v${start.verse}`
}
