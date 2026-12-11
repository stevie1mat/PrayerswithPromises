import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Highlighter,
  ListTree,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Minus,
  NotebookPen,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'

import { type BibleBook, type BookMeta, loadBook, loadBooks, reference } from '../bible'
import { Button, IconButton } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { MapPanel } from '../components/MapPanel'
import { Modal } from '../components/Modal'
import { Segmented } from '../components/Segmented'
import { Sheet } from '../components/Sheet'
import { StudyPanel } from '../components/StudyPanel'
import { useToast } from '../components/Toast'
import { cx } from '../lib/cx'
import {
  HIGHLIGHT_COLORS,
  MARK_KEYS,
  type Bookmarks,
  type HighlightColor,
  type Highlights,
  type Notes,
  chapterKey,
  highlightDot,
  highlightWash,
  parseVerseKey,
  verseKey,
} from '../lib/marks'
import { Link, navigate, useLocation } from '../lib/router'
import { read as readStore, useStored, write } from '../lib/storage'

/*
  /read — the reading app. A contents rail of all 66 books, the chapter set
  in Newsreader, and every mark kept in localStorage: highlights in four
  washes, notes, bookmarks, chapters marked read, plus type size, a prose or
  one-verse-per-line layout, focus mode and a whole-Bible search (⌘K).
*/

type ReaderPrefs = { size: number; layout: 'prose' | 'lines' }
type RailTab = 'highlights' | 'notes' | 'bookmarks'
type Hit = { bookId: string; bookName: string; chapter: number; verse: number; text: string }
type MarkItem = { id: string; ref: string; verse: string; at: number; color?: HighlightColor; note?: string }

const layoutOptions = [
  { value: 'prose', label: 'Prose' },
  { value: 'lines', label: 'Lines' },
] as const

const tabLabels: Record<RailTab, string> = { highlights: 'Highlight', notes: 'Notes', bookmarks: 'Saved' }

const railTitle = 'px-1 pb-1.5 font-display text-[11px] font-medium uppercase tracking-[0.14em] text-faint'

/** Previous or next chapter, crossing book boundaries. */
function stepChapter(books: BookMeta[], bookId: string, chapter: number, dir: 1 | -1) {
  const index = books.findIndex((b) => b.id === bookId)
  if (index === -1) return null
  const book = books[index]!
  const within = chapter + dir
  if (within >= 1 && within <= book.chapters.length) {
    return { id: bookId, chapter: within, label: reference(book.name, within) }
  }
  const sibling = books[index + dir]
  if (!sibling) return null
  const next = dir === 1 ? 1 : sibling.chapters.length
  return { id: sibling.id, chapter: next, label: reference(sibling.name, next) }
}

/** The verse text around a search hit, so results read like a concordance. */
function around(text: string, query: string, radius = 80) {
  const at = text.toLowerCase().indexOf(query.toLowerCase())
  if (at === -1 || text.length <= radius * 2) return text
  const start = Math.max(0, at - radius)
  const end = Math.min(text.length, at + query.length + radius)
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}

function Marked({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  const body = q ? around(text, q) : text
  const at = q ? body.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (at === -1) return <>{body}</>
  return (
    <>
      {body.slice(0, at)}
      <mark className="rounded-[3px] bg-flame-soft px-0.5 font-medium text-flame-ink">{body.slice(at, at + q.length)}</mark>
      {body.slice(at + q.length)}
    </>
  )
}

export function ReadPage({ slug = '' }: { slug?: string }) {
  const { hash } = useLocation()
  const toast = useToast()

  const [bookId, chapterRaw] = slug.split('/')
  const chapter = Number(chapterRaw)
  const valid = Boolean(bookId) && Number.isInteger(chapter) && chapter > 0

  const [books, setBooks] = useState<BookMeta[] | null>(null)
  const [book, setBook] = useState<BibleBook | null>(null)
  const [error, setError] = useState('')

  const [highlights, setHighlights] = useStored<Highlights>(MARK_KEYS.highlights, {})
  const [notes, setNotes] = useStored<Notes>(MARK_KEYS.notes, {})
  const [bookmarks, setBookmarks] = useStored<Bookmarks>(MARK_KEYS.bookmarks, {})
  const [done, setDone] = useStored<Record<string, number>>(MARK_KEYS.done, {})
  const [prefs, setPrefs] = useStored<ReaderPrefs>(MARK_KEYS.prefs, { size: 19, layout: 'lines' })

  const [selectedVerse, setSelectedVerse] = useState<number | null>(null)
  const [rail, setRail] = useState<'marks' | 'study' | 'map'>('marks')
  const [marksTab, setMarksTab] = useState<RailTab>('highlights')
  const [mapFocus, setMapFocus] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [expanded, setExpanded] = useState<string | null>(bookId ?? null)
  const [contentsOpen, setContentsOpen] = useState(false)
  const [marksOpen, setMarksOpen] = useState(false)
  const [focus, setFocus] = useState(false)
  const [noteFor, setNoteFor] = useState<{ id: string; ref: string; verse: string } | null>(null)
  const [draft, setDraft] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [searched, setSearched] = useState('')
  const [searching, setSearching] = useState(false)
  const [scanning, setScanning] = useState(0)

  const last = readStore<{ href: string; label: string } | null>(MARK_KEYS.last, null)

  /* /read on its own reopens the last chapter. */
  useEffect(() => {
    if (valid) return
    const remembered = readStore<{ href: string } | null>(MARK_KEYS.last, null)
    const href = remembered?.href?.replace(/^\/bible\//, '/read/') ?? '/read/john/1'
    navigate(href.startsWith('/read/') ? href : '/read/john/1', { replace: true })
  }, [valid])

  useEffect(() => {
    if (!valid) return
    let alive = true
    setBook(null)
    setError('')
    setSelectedVerse(null)
    setMapFocus(null)
    setExpanded(bookId!)
    Promise.all([loadBooks(), loadBook(bookId!)])
      .then(([meta, data]) => {
        if (!alive) return
        setBooks(meta)
        setBook(data)
        if (chapter > data.chapters.length) {
          setError(`${data.name} has ${data.chapters.length} chapter${data.chapters.length === 1 ? '' : 's'}.`)
          return
        }
        write(MARK_KEYS.last, { href: `/read/${bookId}/${chapter}`, label: reference(data.name, chapter) })
      })
      .catch(() => {
        if (alive) setError('This chapter could not be loaded. Check your connection and try again.')
      })
    return () => {
      alive = false
    }
  }, [bookId, chapter, valid])

  const verses = book && !error ? book.chapters[chapter - 1] : undefined
  const prev = books && valid ? stepChapter(books, bookId!, chapter, -1) : null
  const next = books && valid ? stepChapter(books, bookId!, chapter, 1) : null

  /* A mark in another chapter arrives as #v12: scroll it into view once the
     text is on the page. */
  useEffect(() => {
    if (!verses || !hash) return
    const match = /^#v(\d+)$/.exec(hash)
    if (!match) return
    const n = Number(match[1])
    const el = document.getElementById(`verse-${n}`)
    if (!el) return
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    setSelectedVerse(n)
  }, [verses, hash])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target
      const typing = target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
        return
      }
      if (typing) return
      if (e.key === 'Escape') {
        setSelectedVerse(null)
        return
      }
      if (!e.altKey) return
      const target2 = e.key === 'ArrowRight' ? next : e.key === 'ArrowLeft' ? prev : null
      if (!target2) return
      e.preventDefault()
      navigate(`/read/${target2.id}/${target2.chapter}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  const totalChapters = useMemo(() => (books ?? []).reduce((n, b) => n + b.chapters.length, 0), [books])
  const doneCount = Object.keys(done).length
  const percent = totalChapters ? Math.round((doneCount / totalChapters) * 100) : 0

  const highlightList = useMemo<MarkItem[]>(
    () =>
      Object.entries(highlights)
        .map(([id, m]) => ({ id, ref: m.ref, verse: m.verse, at: m.at, color: m.color }))
        .sort((a, b) => b.at - a.at),
    [highlights],
  )
  const noteList = useMemo<MarkItem[]>(
    () =>
      Object.entries(notes)
        .map(([id, m]) => ({ id, ref: m.ref, verse: m.verse, note: m.note, at: m.at }))
        .sort((a, b) => b.at - a.at),
    [notes],
  )
  const bookmarkList = useMemo<MarkItem[]>(
    () => Object.entries(bookmarks).map(([id, m]) => ({ id, ref: m.ref, verse: m.verse, at: m.at })).sort((a, b) => b.at - a.at),
    [bookmarks],
  )

  const selectedId = selectedVerse && valid ? verseKey(bookId!, chapter, selectedVerse) : null
  const selectedText = selectedVerse ? (verses?.[selectedVerse - 1] ?? '') : ''
  const selectedRef = book && selectedVerse ? `${book.name} ${chapter}:${selectedVerse}` : ''
  const selectionHighlight = selectedId ? highlights[selectedId] : undefined

  const setMark = (id: string, color: HighlightColor) => {
    setHighlights((h) => {
      const nextMarks = { ...h }
      if (nextMarks[id]?.color === color) delete nextMarks[id]
      else nextMarks[id] = { ref: selectedRef, verse: selectedText, at: Date.now(), color }
      return nextMarks
    })
  }

  const toggleBookmark = (id: string) => {
    setBookmarks((b) => {
      const nextMarks = { ...b }
      if (nextMarks[id]) delete nextMarks[id]
      else nextMarks[id] = { ref: selectedRef, verse: selectedText, at: Date.now() }
      return nextMarks
    })
  }

  const openNote = (id: string) => {
    setDraft(notes[id]?.note ?? '')
    setNoteFor({ id, ref: selectedRef, verse: selectedText })
  }

  const saveNote = () => {
    if (!noteFor) return
    const text = draft.trim()
    setNotes((n) => {
      const nextNotes = { ...n }
      if (text) nextNotes[noteFor.id] = { ref: noteFor.ref, verse: noteFor.verse, note: text, at: Date.now() }
      else delete nextNotes[noteFor.id]
      return nextNotes
    })
    setNoteFor(null)
    toast(text ? 'Note saved' : 'Note removed')
  }

  const copyVerse = async () => {
    if (!selectedText) return
    try {
      await navigator.clipboard.writeText(`“${selectedText}” — ${selectedRef} (KJV)`)
      toast('Verse copied')
    } catch {
      toast('Could not copy on this browser')
    }
  }

  const copyMarks = async () => {
    const lines: string[] = []
    for (const m of noteList) lines.push(`${m.ref}\n${m.verse}\nNote: ${m.note}`)
    for (const m of highlightList) lines.push(`${m.ref}\n${m.verse}`)
    for (const m of bookmarkList) lines.push(`${m.ref}\n${m.verse}  [bookmark]`)
    if (!lines.length) {
      toast('Nothing saved yet')
      return
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n\n'))
      toast('Your marks were copied')
    } catch {
      toast('Could not copy on this browser')
    }
  }

  const jumpToMark = (item: MarkItem) => {
    const { book: b, chapter: c, verse: v } = parseVerseKey(item.id)
    setContentsOpen(false)
    setMarksOpen(false)
    navigate(`/read/${b}/${c}#v${v}`)
  }

  const removeMark = (id: string) => {
    if (marksTab === 'highlights') setHighlights((h) => Object.fromEntries(Object.entries(h).filter(([k]) => k !== id)))
    if (marksTab === 'notes') setNotes((n) => Object.fromEntries(Object.entries(n).filter(([k]) => k !== id)))
    if (marksTab === 'bookmarks') setBookmarks((b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== id)))
  }

  const chapterId = valid ? chapterKey(bookId!, chapter) : ''
  const isRead = Boolean(done[chapterId])
  const toggleRead = () => {
    setDone((d) => {
      const nextChapters = { ...d }
      if (nextChapters[chapterId]) delete nextChapters[chapterId]
      else nextChapters[chapterId] = Date.now()
      return nextChapters
    })
  }

  const runSearch = async (e?: FormEvent) => {
    e?.preventDefault()
    const q = query.trim()
    if (q.length < 2 || searching) return
    setSearching(true)
    setHits(null)
    setSearched(q)
    setScanning(0)
    try {
      const list = books ?? (await loadBooks())
      const found: Hit[] = []
      const needle = q.toLowerCase()
      for (let i = 0; i < list.length; i++) {
        const meta = list[i]!
        setScanning(i + 1)
        try {
          const data = await loadBook(meta.id)
          data.chapters.forEach((chapterVerses, index) => {
            for (let v = 0; v < chapterVerses.length; v++) {
              if (found.length >= 80) return
              const text = chapterVerses[v]!
              if (text.toLowerCase().includes(needle)) {
                found.push({ bookId: meta.id, bookName: meta.name, chapter: index + 1, verse: v + 1, text })
              }
            }
          })
        } catch {
          /* skip a book that fails to load */
        }
        if (found.length >= 80) break
      }
      setHits(found)
    } finally {
      setSearching(false)
      setScanning(0)
    }
  }

  const go = (id: string, n: number) => {
    setContentsOpen(false)
    setMarksOpen(false)
    navigate(`/read/${id}/${n}`)
  }

  const booksFiltered = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    return (books ?? []).filter((b) => b.name.toLowerCase().includes(needle))
  }, [books, filter])

  /* ------------------------------------------------------------------ */
  /* Rails                                                               */
  /* ------------------------------------------------------------------ */

  const contents = (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {last?.href ? (
        <button
          type="button"
          onClick={() => {
            setContentsOpen(false)
            navigate(last.href.startsWith('/read/') ? last.href : last.href.replace('/bible/', '/read/'))
          }}
          className="rounded-[12px] border border-line bg-wash p-3 text-left transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-flame-strong"
        >
          <span className="block text-[11px] uppercase tracking-[0.14em] text-faint">Continue reading</span>
          <span className="mt-1 flex items-center gap-1.5 font-display text-[15px] font-medium text-ink">
            {last.label}
            <ArrowRight className="size-3.5 text-flame-ink" aria-hidden />
          </span>
        </button>
      ) : null}

      <label className="relative block">
        <span className="sr-only">Find a book</span>
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Find a book"
          className="h-10 w-full rounded-[9px] border border-line-strong bg-card pl-8 pr-3 text-[13.5px] text-ink placeholder:text-[#8b8b95] focus:border-flame-strong focus:outline-none focus:ring-2 focus:ring-flame/20"
        />
      </label>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {(['old', 'new'] as const).map((testament) => {
          const list = booksFiltered.filter((b) => b.testament === testament)
          if (!list.length) return null
          return (
            <section key={testament} className="pb-2">
              <h3 className={railTitle}>{testament === 'old' ? 'Old Testament' : 'New Testament'}</h3>
              <ul className="flex flex-col gap-0.5">
                {list.map((b) => {
                  const readHere = b.chapters.filter((_, i) => done[chapterKey(b.id, i + 1)]).length
                  const open = expanded === b.id
                  return (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => setExpanded(open ? null : b.id)}
                        aria-expanded={open}
                        className={cx(
                          'flex h-9 w-full items-center gap-1.5 rounded-[8px] px-2 text-left text-[13.5px] transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong',
                          open ? 'bg-wash text-ink' : 'text-body',
                          b.id === bookId && 'font-medium text-ink',
                        )}
                      >
                        <ChevronRight className={cx('size-3.5 shrink-0 text-faint transition-transform', open && 'rotate-90')} aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{b.name}</span>
                        <span className="shrink-0 text-[11px] tabular-nums text-faint">
                          {readHere}/{b.chapters.length}
                        </span>
                      </button>
                      {open ? (
                        <div className="grid grid-cols-6 gap-1 px-2 pb-2 pt-1.5">
                          {b.chapters.map((_, i) => {
                            const n = i + 1
                            const here = b.id === bookId && n === chapter
                            const wasRead = Boolean(done[chapterKey(b.id, n)])
                            return (
                              <button
                                key={n}
                                type="button"
                                onClick={() => go(b.id, n)}
                                aria-current={here ? 'page' : undefined}
                                className={cx(
                                  'grid h-7 place-items-center rounded-[6px] text-[12px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-flame-strong',
                                  here
                                    ? 'bg-flame-strong font-medium text-white'
                                    : wasRead
                                      ? 'bg-flame-soft text-flame-ink hover:bg-flame-tint'
                                      : 'text-muted hover:bg-wash',
                                )}
                              >
                                {n}
                              </button>
                            )
                          })}
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
        {books && !booksFiltered.length ? <p className="px-2 py-6 text-[13px] text-muted">No book by that name.</p> : null}
      </div>

      <div className="rounded-[12px] border border-line p-3">
        <div className="flex items-baseline justify-between">
          <span className="text-[12px] text-muted">Reading progress</span>
          <span className="font-display text-[13px] font-medium text-ink">{percent}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-wash-2">
          <div className="h-full rounded-full bg-flame transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-1.5 text-[11.5px] text-faint">
          {doneCount} of {totalChapters || 1189} chapters read
        </p>
      </div>
    </div>
  )

  const markLists: Record<RailTab, MarkItem[]> = { highlights: highlightList, notes: noteList, bookmarks: bookmarkList }
  const shown = markLists[marksTab]

  const marksPanel = (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="rounded-[12px] border border-line bg-card p-3 shadow-card">
        <div className="flex items-center justify-between">
          <span className="font-display text-[13.5px] font-medium text-ink">This chapter</span>
          {isRead ? (
            <span className="inline-flex items-center gap-1 rounded-[6px] bg-flame-soft px-1.5 py-0.5 text-[10.5px] font-medium text-flame-ink">
              <Check className="size-3" aria-hidden /> Read
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-[12px] text-muted">
          {verses?.length ?? 0} verses{valid ? ` · ${reference(book?.name ?? '', chapter).trim()}` : ''}
        </p>
        <button
          type="button"
          onClick={toggleRead}
          aria-pressed={isRead}
          className={cx(
            'mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] border font-display text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-flame-strong',
            isRead
              ? 'border-flame-tint bg-flame-soft text-flame-ink hover:bg-flame-tint'
              : 'border-line-strong bg-card text-ink hover:border-[#b9b9c1] hover:bg-wash',
          )}
        >
          <Check className="size-3.5" aria-hidden />
          {isRead ? 'Marked as read' : 'Mark chapter read'}
        </button>
      </div>

      <div className="flex items-center justify-between">
        <h3 className={railTitle}>Your marks</h3>
        <button
          type="button"
          onClick={copyMarks}
          className="rounded-[6px] px-1.5 py-0.5 text-[11.5px] text-muted hover:bg-wash hover:text-ink focus-visible:outline-2 focus-visible:outline-flame-strong"
        >
          Copy all
        </button>
      </div>

      <div className="flex gap-1 rounded-[9px] bg-wash-2 p-[3px]" role="tablist" aria-label="Your marks">
        {(['highlights', 'notes', 'bookmarks'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={marksTab === tab}
            onClick={() => setMarksTab(tab)}
            className={cx(
              'h-8 flex-1 rounded-[7px] font-display text-[11.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-flame-strong',
              marksTab === tab ? 'bg-card text-ink shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            {tabLabels[tab]}
            <span className="ml-1 tabular-nums text-faint">{markLists[tab].length}</span>
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {shown.length ? (
          <ul className="flex flex-col gap-1.5">
            {shown.map((item) => (
              <li key={item.id} className="group relative rounded-[10px] border border-line bg-card p-2.5 transition-colors hover:border-line-strong">
                <button type="button" onClick={() => jumpToMark(item)} className="block w-full text-left focus-visible:outline-2 focus-visible:outline-flame-strong">
                  <span className="flex items-center gap-1.5">
                    <span className={cx('size-2 shrink-0 rounded-full', highlightDot(item.color))} aria-hidden />
                    <span className="font-display text-[12px] font-medium text-ink">{item.ref}</span>
                  </span>
                  <span className="mt-1 block line-clamp-2 text-[12px] leading-snug text-muted">{item.note ?? item.verse}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeMark(item.id)}
                  aria-label={`Remove the mark on ${item.ref}`}
                  className="absolute right-0.5 top-0.5 grid size-7 place-items-center rounded-[6px] text-faint opacity-0 transition-opacity hover:bg-wash hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[10px] border border-dashed border-line-strong px-3 py-6 text-center text-[12.5px] leading-relaxed text-muted">
            {marksTab === 'highlights'
              ? 'Tap any verse and choose a colour to highlight it.'
              : marksTab === 'notes'
                ? 'Tap a verse, then the note button, to write beside it.'
                : 'Tap a verse and save it for later.'}
          </p>
        )}
      </div>

      <p className="text-[11px] leading-relaxed text-faint">
        <kbd className="rounded-[4px] border border-line-strong px-1 py-0.5 font-sans text-[10px]">⌘K</kbd> search ·{' '}
        <kbd className="rounded-[4px] border border-line-strong px-1 py-0.5 font-sans text-[10px]">Alt ←</kbd> chapter. Your marks stay in this browser, or in your account when you sign in.
      </p>
    </div>
  )

  /* ------------------------------------------------------------------ */
  /* Right panel: marks, study, map                                      */
  /* ------------------------------------------------------------------ */

  const panelTabs = [
    { id: 'marks' as const, label: 'Marks' },
    { id: 'study' as const, label: 'Study' },
    { id: 'map' as const, label: 'Map' },
  ]

  const openPanel = (tab: 'marks' | 'study' | 'map') => {
    setRail(tab)
    if (!window.matchMedia('(min-width: 1024px)').matches) setMarksOpen(true)
  }

  const jumpRef = (href: string) => {
    setContentsOpen(false)
    setMarksOpen(false)
    navigate(href)
  }

  const locate = (place: string) => {
    setMapFocus(place || null)
    openPanel('map')
  }

  const railPanel = (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex gap-1 rounded-[9px] bg-wash-2 p-[3px]" role="tablist" aria-label="Reader panel">
        {panelTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={rail === tab.id}
            onClick={() => setRail(tab.id)}
            className={cx(
              'h-8 flex-1 rounded-[7px] font-display text-[11.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-flame-strong',
              rail === tab.id ? 'bg-card text-ink shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className={cx('min-h-0 flex-1', rail !== 'marks' && 'overflow-y-auto pr-1')}>
        {rail === 'marks' ? (
          marksPanel
        ) : rail === 'study' ? (
          <StudyPanel
            bookId={bookId!}
            chapter={chapter}
            selectedVerse={selectedVerse}
            onJump={jumpRef}
            onLocate={locate}
          />
        ) : (
          <MapPanel bookId={bookId!} bookName={book?.name} chapter={chapter} focus={mapFocus} />
        )}
      </div>
    </div>
  )

  /* ------------------------------------------------------------------ */
  /* Loading and errors                                                 */
  /* ------------------------------------------------------------------ */

  if (!valid) {
    return (
      <div className="mx-auto max-w-[720px] px-5 py-16">
        <div className="skeleton h-4 w-28 rounded" />
        <div className="skeleton mt-4 h-12 w-2/3 rounded" />
        <div className="mt-10 flex flex-col gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="skeleton h-4 rounded" style={{ width: `${64 + ((i * 17) % 34)}%` }} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[720px] px-5 py-24">
        <EmptyState
          icon={<BookOpen aria-hidden />}
          title="We could not open that passage"
          body={error}
          action={<Button href="/read/john/1">Open John 1</Button>}
        />
      </div>
    )
  }

  if (!book || !verses || !books) {
    return (
      <div className="mx-auto max-w-[720px] px-5 py-16">
        <div className="skeleton h-4 w-28 rounded" />
        <div className="skeleton mt-4 h-12 w-2/3 rounded" />
        <div className="mt-10 flex flex-col gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="skeleton h-4 rounded" style={{ width: `${66 + ((i * 13) % 30)}%` }} />
          ))}
        </div>
      </div>
    )
  }

  const heading = reference(book.name, chapter)

  /* One verse, as a clickable run of text. Highlights sit straight on the
     line as a continuous wash (no per-line rounding, which breaks into
     pills); the selected verse is marked with the number and an underline
     rather than an outline that would trace every line fragment. */
  const renderVerse = (n: number, text: string) => {
    const id = verseKey(bookId!, chapter, n)
    const mark = highlights[id]
    const active = selectedVerse === n
    const choose = () => setSelectedVerse(active ? null : n)
    return (
      <span
        role="button"
        tabIndex={0}
        onClick={choose}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          choose()
        }}
        className={cx(
          'cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-strong',
          mark ? highlightWash(mark.color) : 'hover:bg-wash',
          active && 'underline decoration-flame-strong/50 decoration-2 underline-offset-[0.3em]',
        )}
        data-verse={id}
      >
        <sup
          className={cx(
            'mr-1.5 select-none align-super font-sans text-[10px] font-medium',
            active ? 'font-semibold text-flame-strong' : mark ? 'text-ink/60' : 'text-faint',
          )}
        >
          {n}
        </sup>
        {text}
      </span>
    )
  }

  return (
    <div className="pb-10">
      {/* App toolbar, tucked under the site header */}
      <div className="sticky top-[76px] z-30 border-b border-line bg-paper/92 backdrop-blur-xl lg:top-[104px]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-3 sm:px-6">
          <IconButton label="Contents" onClick={() => setContentsOpen(true)} className="lg:hidden">
            <ListTree aria-hidden />
          </IconButton>

          <button
            type="button"
            onClick={() => setContentsOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-1.5 rounded-[9px] px-2 py-1.5 text-left transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong lg:hidden"
          >
            <span className="truncate font-display text-[15px] font-medium text-ink">{heading}</span>
            <ChevronRight className="size-3.5 shrink-0 text-faint" aria-hidden />
          </button>

          <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
            <label className="sr-only" htmlFor="read-book">
              Book
            </label>
            <select
              id="read-book"
              value={bookId}
              onChange={(e) => go(e.target.value, 1)}
              className="h-10 w-[190px] rounded-[9px] border border-line-strong bg-card px-3 font-display text-[14px] text-ink focus:border-flame-strong focus:outline-none focus:ring-2 focus:ring-flame/20"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="read-chapter">
              Chapter
            </label>
            <select
              id="read-chapter"
              value={chapter}
              onChange={(e) => go(bookId!, Number(e.target.value))}
              className="h-10 w-[132px] rounded-[9px] border border-line-strong bg-card px-3 font-display text-[14px] text-ink focus:border-flame-strong focus:outline-none focus:ring-2 focus:ring-flame/20"
            >
              {book.chapters.map((_, i) => (
                <option key={i} value={i + 1}>
                  Chapter {i + 1}
                </option>
              ))}
            </select>
            <span className="rounded-[6px] bg-wash-2 px-2 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">KJV</span>
          </div>

          <div className="flex items-center gap-0.5">
            <IconButton label="Search the Bible (⌘K)" onClick={() => setSearchOpen(true)}>
              <Search aria-hidden />
            </IconButton>
            <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden />
            <div className="hidden items-center gap-0.5 sm:flex">
              <IconButton
                label="Smaller text"
                onClick={() => setPrefs((p) => ({ ...p, size: Math.max(16, p.size - 1) }))}
                disabled={prefs.size <= 16}
                size="sm"
              >
                <Minus aria-hidden />
              </IconButton>
              <span className="w-6 text-center text-[12px] tabular-nums text-faint">{prefs.size}</span>
              <IconButton
                label="Larger text"
                onClick={() => setPrefs((p) => ({ ...p, size: Math.min(28, p.size + 1) }))}
                disabled={prefs.size >= 28}
                size="sm"
              >
                <Plus aria-hidden />
              </IconButton>
            </div>
            <Segmented
              options={layoutOptions}
              value={prefs.layout}
              onChange={(layout) => setPrefs((p) => ({ ...p, layout }))}
              label="Text layout"
              size="xs"
              tone="white"
              className="ml-1 max-lg:hidden"
            />
            <IconButton
              label={focus ? 'Leave focus mode' : 'Focus mode'}
              active={focus}
              onClick={() => setFocus((f) => !f)}
              className="ml-1 max-lg:hidden"
            >
              {focus ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
            </IconButton>
            <IconButton label="Study and marks" onClick={() => setMarksOpen(true)} className="lg:hidden">
              <Highlighter aria-hidden />
            </IconButton>
          </div>
        </div>
      </div>

      <div
        className={cx(
          'mx-auto grid max-w-[1440px] items-start px-3 sm:px-6',
          focus ? 'lg:grid-cols-1' : 'lg:grid-cols-[264px_minmax(0,1fr)_312px]',
        )}
      >
        {!focus ? (
          <aside className="hidden border-r border-line lg:block">
            <div className="sticky top-[176px] flex h-[calc(100vh-196px)] flex-col py-6 pr-4">{contents}</div>
          </aside>
        ) : null}

        <article className={cx('min-w-0 pb-24 pt-8 sm:pt-10', focus ? 'mx-auto w-full max-w-[760px]' : 'lg:px-10')}>
          <header className="border-b border-line pb-7">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-faint">
              <Link href="/bible" className="inline-flex items-center gap-1 rounded-[5px] px-1 py-0.5 hover:bg-wash hover:text-ink">
                <ArrowLeft className="size-3" aria-hidden /> All books
              </Link>
              <span aria-hidden>·</span>
              <span>{books.find((b) => b.id === bookId)?.testament === 'old' ? 'Old Testament' : 'New Testament'}</span>
              <span aria-hidden>·</span>
              <span>King James Version</span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h1 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[42px]">{book.name}</h1>
              <p className="font-display text-[15px] text-muted">
                Chapter {chapter} <span className="text-faint">of {book.chapters.length}</span>
              </p>
            </div>
            <p className="mt-1.5 text-[12.5px] text-faint">
              {verses.length} verses
              {highlightList.filter((m) => parseVerseKey(m.id).book === bookId && parseVerseKey(m.id).chapter === chapter).length
                ? ` · ${highlightList.filter((m) => parseVerseKey(m.id).book === bookId && parseVerseKey(m.id).chapter === chapter).length} highlighted here`
                : ''}
            </p>
          </header>

          <div className={cx('reading mt-8', prefs.layout === 'prose' && 'text-pretty')} style={{ fontSize: `${prefs.size}px` }}>
            {prefs.layout === 'lines'
              ? verses.map((text, i) => (
                  <p key={i} id={`verse-${i + 1}`} className="mb-3">
                    {renderVerse(i + 1, text)}
                  </p>
                ))
              : (
                  <p>
                    {verses.map((text, i) => (
                      <span key={i} id={`verse-${i + 1}`}>
                        {renderVerse(i + 1, text)}{' '}
                      </span>
                    ))}
                  </p>
                )}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-line pt-6">
            <button
              type="button"
              onClick={toggleRead}
              aria-pressed={isRead}
              className={cx(
                'inline-flex h-10 items-center gap-1.5 rounded-[9px] border px-3 font-display text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-flame-strong',
                isRead ? 'border-flame-tint bg-flame-soft text-flame-ink' : 'border-line-strong bg-card text-ink hover:bg-wash',
              )}
            >
              <Check className="size-4" aria-hidden />
              {isRead ? 'Marked as read' : 'Mark chapter read'}
            </button>
            <span className="text-[12.5px] text-faint">Saved on this device.</span>
          </div>

          <nav aria-label="Chapter navigation" className="mt-6 grid gap-3 sm:grid-cols-2">
            {prev ? (
              <button
                type="button"
                onClick={() => go(prev.id, prev.chapter)}
                className="group flex items-center gap-3 rounded-[12px] border border-line bg-card p-4 text-left transition-colors hover:border-line-strong hover:shadow-card"
              >
                <ArrowLeft className="size-4 shrink-0 text-faint transition-transform group-hover:-translate-x-0.5" aria-hidden />
                <span>
                  <span className="block text-[11px] uppercase tracking-[0.14em] text-faint">Previous</span>
                  <span className="mt-0.5 block font-display text-[15.5px] font-medium text-ink">{prev.label}</span>
                </span>
              </button>
            ) : (
              <span aria-hidden />
            )}
            {next ? (
              <button
                type="button"
                onClick={() => go(next.id, next.chapter)}
                className="group flex items-center justify-end gap-3 rounded-[12px] border border-line bg-card p-4 text-right transition-colors hover:border-line-strong hover:shadow-card"
              >
                <span>
                  <span className="block text-[11px] uppercase tracking-[0.14em] text-faint">Next</span>
                  <span className="mt-0.5 block font-display text-[15.5px] font-medium text-ink">{next.label}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
              </button>
            ) : null}
          </nav>
        </article>

        {!focus ? (
          <aside className="hidden border-l border-line lg:block">
            <div className="sticky top-[176px] flex h-[calc(100vh-196px)] flex-col py-6 pl-4">{railPanel}</div>
          </aside>
        ) : null}
      </div>

      {/* Verse toolbar */}
      {selectedVerse ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[75] flex justify-center px-3">
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1 rounded-[14px] border border-line bg-card/95 px-2 py-1.5 shadow-pop backdrop-blur-xl">
            <span className="px-2 font-display text-[13px] font-medium text-ink">{selectedRef}</span>
            <span className="mx-0.5 h-6 w-px bg-line" aria-hidden />
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setMark(selectedId!, c.id)}
                aria-label={`${selectionHighlight?.color === c.id ? 'Remove' : 'Highlight'} ${c.label.toLowerCase()}`}
                aria-pressed={selectionHighlight?.color === c.id}
                className={cx(
                  'grid size-8 place-items-center rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-strong',
                  selectionHighlight?.color === c.id && 'ring-2 ring-ink/25 ring-offset-1',
                )}
              >
                <span className={cx('size-[18px] rounded-full', c.dot)} aria-hidden />
              </button>
            ))}
            <span className="mx-0.5 h-6 w-px bg-line" aria-hidden />
            <IconButton
              label={bookmarks[selectedId!] ? 'Remove bookmark' : 'Bookmark this verse'}
              active={Boolean(bookmarks[selectedId!])}
              onClick={() => toggleBookmark(selectedId!)}
              size="sm"
            >
              <Bookmark aria-hidden />
            </IconButton>
            <IconButton label="Write a note" active={Boolean(notes[selectedId!])} onClick={() => openNote(selectedId!)} size="sm">
              <NotebookPen aria-hidden />
            </IconButton>
            <IconButton label="Study this verse" onClick={() => openPanel('study')} size="sm">
              <BookOpen aria-hidden />
            </IconButton>
            <IconButton label="Copy verse" onClick={copyVerse} size="sm">
              <Copy aria-hidden />
            </IconButton>
            <IconButton label="Clear selection" onClick={() => setSelectedVerse(null)} size="sm">
              <X aria-hidden />
            </IconButton>
          </div>
        </div>
      ) : null}

      {/* Contents on small screens */}
      <Sheet open={contentsOpen} onClose={() => setContentsOpen(false)} title="Contents" side="left">
        <div className="flex min-h-0 flex-1 flex-col pt-1">{contents}</div>
      </Sheet>

      {/* Marks on small screens */}
      <Sheet open={marksOpen} onClose={() => setMarksOpen(false)} title="Study & marks">
        <div className="flex min-h-0 flex-1 flex-col pt-1">{railPanel}</div>
      </Sheet>

      {/* Note editor */}
      <Modal open={Boolean(noteFor)} onClose={() => setNoteFor(null)} title={noteFor ? `Note on ${noteFor.ref}` : 'Note'}>
        <div className="rounded-[10px] bg-wash p-3">
          <p className="reading-sm line-clamp-3 text-[14px] text-body">{noteFor?.verse}</p>
        </div>
        <label className="mt-4 block">
          <span className="text-[12.5px] font-medium text-ink">Your note</span>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            autoFocus
            placeholder="What do you want to remember here?"
            className="mt-1.5 w-full resize-y rounded-[9px] border border-line-strong bg-card px-3 py-2 text-[14px] leading-relaxed text-ink placeholder:text-[#8b8b95] focus:border-flame-strong focus:outline-none focus:ring-2 focus:ring-flame/20"
          />
        </label>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft('')
              saveNote()
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-[9px] px-2 text-[13px] text-muted transition-colors hover:bg-wash hover:text-ink focus-visible:outline-2 focus-visible:outline-flame-strong"
          >
            <Trash2 className="size-3.5" aria-hidden /> Remove
          </button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setNoteFor(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={saveNote}>
              Save note
            </Button>
          </div>
        </div>
      </Modal>

      {/* Whole-Bible search */}
      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="Search the whole Bible" description="King James Version, all 66 books." className="max-w-[560px]">
        <form onSubmit={runSearch} className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Search words</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              placeholder="e.g. still waters, born again, lamp unto my feet"
              className="h-11 w-full rounded-[9px] border border-line-strong bg-card pl-8 pr-3 text-[14px] text-ink placeholder:text-[#8b8b95] focus:border-flame-strong focus:outline-none focus:ring-2 focus:ring-flame/20"
            />
          </label>
          <Button type="submit" size="md" loading={searching}>
            Search
          </Button>
        </form>

        <div className="mt-3 min-h-8" aria-live="polite">
          {searching ? (
            <p className="flex items-center gap-2 text-[13px] text-muted">
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
              Reading the books… {scanning}/66
            </p>
          ) : hits ? (
            <p className="text-[13px] text-muted">
              {hits.length
                ? `${hits.length}${hits.length >= 80 ? '+' : ''} verse${hits.length === 1 ? '' : 's'} with “${searched}”`
                : `Nothing found for “${searched}”.`}
            </p>
          ) : (
            <p className="text-[13px] text-muted">Look it up across Genesis to Revelation.</p>
          )}
        </div>

        {hits?.length ? (
          <ul className="mt-1 max-h-[46vh] overflow-y-auto pr-1">
            {hits.map((hit) => (
              <li key={`${hit.bookId}.${hit.chapter}.${hit.verse}`}>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false)
                    navigate(`/read/${hit.bookId}/${hit.chapter}#v${hit.verse}`)
                  }}
                  className="flex w-full gap-3 rounded-[10px] px-2 py-2 text-left transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong"
                >
                  <span className="w-[92px] shrink-0 font-display text-[12.5px] font-medium text-flame-ink">
                    {hit.bookName} {hit.chapter}:{hit.verse}
                  </span>
                  <span className="reading-sm min-w-0 flex-1 text-[14px] leading-snug text-body">
                    <Marked text={hit.text} query={searched} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Modal>
    </div>
  )
}
