import { SearchGuide } from '../components/SearchGuide'
import { ArrowLeft, ArrowRight, BookOpen, Check, Link2, Minus, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { type BibleBook, type BookMeta, chapterHref, loadBook, loadBooks, neighbours, reference } from '../bible'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { usePageMeta } from '../lib/meta'
import { Link, navigate, useLocation } from '../lib/router'
import { useStored, write } from '../lib/storage'

export function ChapterPage({ slug = '' }: { slug?: string }) {
  const [bookId, chapterRaw] = slug.split('/')
  const chapter = Number(chapterRaw)

  const [books, setBooks] = useState<BookMeta[] | null>(null)
  const [book, setBook] = useState<BibleBook | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [size, setSize] = useStored('reader-size', 19)
  const { hash } = useLocation()

  useEffect(() => {
    let alive = true
    setBook(null)
    setError('')
    setCopied(false)
    Promise.all([loadBooks(), loadBook(bookId)])
      .then(([meta, data]) => {
        if (!alive) return
        setBooks(meta)
        setBook(data)
        if (!Number.isInteger(chapter) || chapter < 1 || chapter > data.chapters.length) {
          setError(`${data.name} has ${data.chapters.length} chapter${data.chapters.length === 1 ? '' : 's'}.`)
          return
        }
        write('last-read', { href: chapterHref(bookId, chapter), label: reference(data.name, chapter) })
      })
      .catch(() => alive && setError('This chapter could not be loaded. Check your connection and try again.'))
    return () => {
      alive = false
    }
  }, [bookId, chapter])

  const nav = useMemo(() => (books && book ? neighbours(books, bookId, chapter) : {}), [books, book, bookId, chapter])
  const verses = book && !error ? book.chapters[chapter - 1] : undefined

  usePageMeta({
    title: book ? `${book.name} ${chapter} (KJV)` : 'Bible chapter',
    description:
      book && verses
        ? `Read ${book.name} ${chapter} in the King James Version: ${verses.length} verses of Scripture, with cross references, commentary and study notes.`
        : 'Read the King James Version with cross references, commentary and study notes.',
    path: `/bible/${bookId}/${chapter}`,
    type: 'article',
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (error) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<BookOpen aria-hidden />}
          title="We could not open that passage"
          body={error || 'Check the address, or choose a book from the list.'}
          action={<Button href="/bible">Browse the books</Button>}
        />
      </Container>
    )
  }

  if (!book || !verses || !books) {
    return (
      <Container className="max-w-[820px] py-14 sm:py-20">
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton mt-5 h-12 w-2/3 rounded" />
        <div className="mt-10 flex flex-col gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="skeleton h-5 rounded" style={{ width: `${70 + ((i * 13) % 30)}%` }} />
          ))}
        </div>
      </Container>
    )
  }

  const heading = reference(book.name, chapter)

  return (
    <div className="pb-24">
      <div className="sticky top-[74px] z-30 border-b border-line bg-paper/92 backdrop-blur lg:top-[88px]">
        <Container className="flex h-14 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2 text-[13px] text-muted">
            <Link href="/bible" className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 hover:bg-wash hover:text-ink">
              <ArrowLeft className="size-3.5" aria-hidden /> Books
            </Link>
            <span className="text-line-strong" aria-hidden>
              /
            </span>
            <span className="truncate font-medium text-ink">{heading}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={copy}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] text-muted hover:bg-wash hover:text-ink"
            >
              {copied ? <Check className="size-3.5 text-ok" aria-hidden /> : <Link2 className="size-3.5" aria-hidden />}
              <span className="max-sm:sr-only">{copied ? 'Copied' : 'Copy link'}</span>
            </button>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            <button
              type="button"
              aria-label="Smaller text"
              onClick={() => setSize(Math.max(16, size - 1))}
              disabled={size <= 16}
              className="grid size-9 place-items-center rounded-[6px] text-muted hover:bg-wash hover:text-ink disabled:opacity-30"
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="w-7 text-center text-[12px] tabular-nums text-faint">{size}</span>
            <button
              type="button"
              aria-label="Larger text"
              onClick={() => setSize(Math.min(26, size + 1))}
              disabled={size >= 26}
              className="grid size-9 place-items-center rounded-[6px] text-muted hover:bg-wash hover:text-ink disabled:opacity-30"
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        </Container>
      </div>

      <Container className="max-w-[800px] pt-12 sm:pt-16">
        <header className="border-b border-line pb-8">
          <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">
            {books.find((b) => b.id === bookId)?.testament === 'old' ? 'Old Testament' : 'New Testament'}
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[52px]">{book.name} {chapter}</h1>
            <label className="flex items-center gap-2 text-[13px] text-muted">
              <span className="max-sm:sr-only">Chapter</span>
              <select
                value={chapter}
                onChange={(e) => navigate(chapterHref(bookId, Number(e.target.value)))}
                className="h-10 rounded-[8px] border border-line-strong bg-card px-3 font-display text-[15px] text-ink focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
                aria-label={`Chapter of ${book.name}`}
              >
                {book.chapters.map((_, i) => (
                  <option key={i} value={i + 1}>
                    Chapter {i + 1}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-3 text-[13px] text-faint">
            {heading} · {verses.length} verses · King James Version
          </p>
        </header>

        <article aria-label={heading} className="reading mt-10 sm:mt-12" style={{ fontSize: `${size}px` }}>
          {verses.map((text, i) => (
            <p key={i} id={`v${i + 1}`} className={`mb-4 scroll-mt-32 ${hash === `#v${i + 1}` ? 'verse-target' : ''}`}>
              <sup className="mr-1.5 select-none align-super font-sans text-[10px] font-medium text-faint">{i + 1}</sup>
              {text}
            </p>
          ))}
        </article>

        <SearchGuide path={`/bible/${bookId}/${chapter}`} />

        <nav aria-label="Chapter navigation" className="mt-14 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
          {nav.prev ? (
            <Link href={nav.prev.href} className="group flex items-center gap-3 rounded-[12px] border border-line bg-card p-4 hover:border-line-strong hover:shadow-card">
              <ArrowLeft className="size-4 shrink-0 text-faint transition-transform group-hover:-translate-x-0.5" aria-hidden />
              <span>
                <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Previous</span>
                <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{nav.prev.label}</span>
              </span>
            </Link>
          ) : (
            <span aria-hidden />
          )}
          {nav.next ? (
            <Link href={nav.next.href} className="group flex items-center justify-end gap-3 rounded-[12px] border border-line bg-card p-4 text-right hover:border-line-strong hover:shadow-card">
              <span>
                <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Next</span>
                <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{nav.next.label}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          ) : null}
        </nav>
      </Container>
    </div>
  )
}
