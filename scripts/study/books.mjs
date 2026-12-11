/*
  Shared book metadata for the study-data builders. Reads the real book list
  from public/bible/books.json so every dataset uses this app's book ids
  (`1-samuel`, `song-of-solomon`, …) and its real chapter counts.
*/
import { readFile } from 'node:fs/promises'

const ROOT = new URL('../../', import.meta.url)

export async function loadBooks() {
  const raw = await readFile(new URL('public/bible/books.json', ROOT), 'utf8')
  return JSON.parse(raw)
}

/* Standard OSIS codes (OpenBible) and the abbreviations TIPNR uses. */
const ALIASES = {
  gen: 'genesis',
  exod: 'exodus',
  exo: 'exodus',
  lev: 'leviticus',
  num: 'numbers',
  deut: 'deuteronomy',
  deu: 'deuteronomy',
  josh: 'joshua',
  jos: 'joshua',
  judg: 'judges',
  jdg: 'judges',
  ruth: 'ruth',
  rut: 'ruth',
  '1sam': '1-samuel',
  '1sa': '1-samuel',
  '2sam': '2-samuel',
  '2sa': '2-samuel',
  '1kgs': '1-kings',
  '1ki': '1-kings',
  '2kgs': '2-kings',
  '2ki': '2-kings',
  '1chr': '1-chronicles',
  '1ch': '1-chronicles',
  '2chr': '2-chronicles',
  '2ch': '2-chronicles',
  ezra: 'ezra',
  ezr: 'ezra',
  neh: 'nehemiah',
  esth: 'esther',
  est: 'esther',
  job: 'job',
  ps: 'psalms',
  psa: 'psalms',
  psalm: 'psalms',
  pss: 'psalms',
  prov: 'proverbs',
  pro: 'proverbs',
  eccl: 'ecclesiastes',
  ecc: 'ecclesiastes',
  song: 'song-of-solomon',
  songofsol: 'song-of-solomon',
  sng: 'song-of-solomon',
  isa: 'isaiah',
  jer: 'jeremiah',
  lam: 'lamentations',
  ezek: 'ezekiel',
  ezk: 'ezekiel',
  dan: 'daniel',
  hos: 'hosea',
  joel: 'joel',
  jol: 'joel',
  amos: 'amos',
  amo: 'amos',
  obad: 'obadiah',
  oba: 'obadiah',
  jonah: 'jonah',
  jon: 'jonah',
  mic: 'micah',
  nah: 'nahum',
  nam: 'nahum',
  hab: 'habakkuk',
  zeph: 'zephaniah',
  zep: 'zephaniah',
  hag: 'haggai',
  zech: 'zechariah',
  zec: 'zechariah',
  mal: 'malachi',
  matt: 'matthew',
  mat: 'matthew',
  mark: 'mark',
  mrk: 'mark',
  luke: 'luke',
  luk: 'luke',
  john: 'john',
  jhn: 'john',
  acts: 'acts',
  act: 'acts',
  rom: 'romans',
  '1cor': '1-corinthians',
  '1co': '1-corinthians',
  '2cor': '2-corinthians',
  '2co': '2-corinthians',
  gal: 'galatians',
  eph: 'ephesians',
  phil: 'philippians',
  php: 'philippians',
  col: 'colossians',
  '1thess': '1-thessalonians',
  '1th': '1-thessalonians',
  '2thess': '2-thessalonians',
  '2th': '2-thessalonians',
  '1tim': '1-timothy',
  '1ti': '1-timothy',
  '2tim': '2-timothy',
  '2ti': '2-timothy',
  titus: 'titus',
  tit: 'titus',
  phlm: 'philemon',
  phm: 'philemon',
  heb: 'hebrews',
  jas: 'james',
  '1pet': '1-peter',
  '1pe': '1-peter',
  '2pet': '2-peter',
  '2pe': '2-peter',
  '1john': '1-john',
  '1jn': '1-john',
  '2john': '2-john',
  '2jn': '2-john',
  '3john': '3-john',
  '3jn': '3-john',
  jude: 'jude',
  jud: 'jude',
  rev: 'revelation',
}

export function bookIdFor(code) {
  if (!code) return null
  return ALIASES[String(code).toLowerCase()] ?? null
}

/** Split an OSIS reference (`John.3.16` or `John.3.16-John.3.18`) into parts. */
export function parseRef(ref) {
  const parts = String(ref).trim().split('-')
  const first = parts[0].split('.')
  return {
    book: bookIdFor(first[0]),
    chapter: Number(first[1]),
    verse: Number(first[2]),
    end: parts[1] ? parts[1].split('.') : null,
  }
}
