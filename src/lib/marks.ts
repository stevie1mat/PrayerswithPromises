/*
  The reader's private marginalia: highlights, notes, bookmarks and the
  chapters marked read. Everything lives in localStorage under `read:*`,
  never leaves the browser, and carries its own reference and verse text so
  the marks panel can list a verse from any chapter without loading it.
*/

export const HIGHLIGHT_COLORS = [
  { id: 'amber', label: 'Amber', dot: 'bg-[#e2a125]', wash: 'bg-[#fbefca]' },
  { id: 'sage', label: 'Green', dot: 'bg-[#4f9a5e]', wash: 'bg-[#e2f0e1]' },
  { id: 'sky', label: 'Blue', dot: 'bg-[#4f83e3]', wash: 'bg-[#e2ecfd]' },
  { id: 'rose', label: 'Rose', dot: 'bg-[#d95d76]', wash: 'bg-[#fbe2e7]' },
] as const

export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]['id']

export function highlightWash(color?: HighlightColor) {
  return HIGHLIGHT_COLORS.find((c) => c.id === color)?.wash ?? ''
}

export function highlightDot(color?: HighlightColor) {
  return HIGHLIGHT_COLORS.find((c) => c.id === color)?.dot ?? 'bg-[#c3c3cb]'
}

/** One verse, stored with the words as they were when it was marked. */
export type MarkBase = { ref: string; verse: string; at: number }
export type Highlights = Record<string, MarkBase & { color: HighlightColor }>
export type Notes = Record<string, MarkBase & { note: string }>
export type Bookmarks = Record<string, MarkBase>

export const MARK_KEYS = {
  highlights: 'read:highlights',
  notes: 'read:notes',
  bookmarks: 'read:bookmarks',
  done: 'read:chapters',
  last: 'read:last',
  prefs: 'read:prefs',
} as const

/** `john.3.16` — the key every mark uses. */
export const verseKey = (book: string, chapter: number, verse: number) => `${book}.${chapter}.${verse}`

export function parseVerseKey(id: string) {
  const [book = '', chapter = '1', verse = '1'] = id.split('.')
  return { book, chapter: Number(chapter), verse: Number(verse) }
}

export const chapterKey = (book: string, chapter: number) => `${book}.${chapter}`
