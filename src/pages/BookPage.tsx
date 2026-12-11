import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Feather, Landmark, User } from 'lucide-react'
import { useEffect, useState } from 'react'

import { type BookMeta, chapterHref, loadBooks, reference } from '../bible'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { loadIntros, type StudyIntro } from '../study'

type Data = { books: BookMeta[]; book: BookMeta; intro?: StudyIntro }

export function BookPage({ slug = '' }: { slug?: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [missing, setMissing] = useState(false)

  usePageMeta({
    title: data ? `${data.book.name}: book guide` : 'Book guide',
    description: data?.intro
      ? `${data.book.name} at a glance: ${data.intro.genre.toLowerCase()}, ${data.intro.author}. ${data.intro.overview}`
      : 'A guide to the book, its author, setting, themes and chapters, with the King James text.',
    path: `/books/${slug}`,
    type: 'article',
  })

  useEffect(() => {
    let alive = true
    Promise.all([loadBooks(), loadIntros()])
      .then(([books, intros]) => {
        if (!alive) return
        const book = books.find((b) => b.id === slug)
        if (!book) {
          setMissing(true)
          return
        }
        setData({ books, book, intro: intros[slug] })
      })
      .catch(() => alive && setMissing(true))
    return () => {
      alive = false
    }
  }, [slug])

  if (missing) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<BookOpen aria-hidden />}
          title="That book is not here"
          body="Choose one of the 66 books of the Bible."
          action={<Button href="/books">All books</Button>}
        />
      </Container>
    )
  }

  if (!data) {
    return (
      <Container className="max-w-[860px] py-14 sm:py-20">
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton mt-5 h-12 w-3/5 rounded" />
        <div className="mt-6 flex flex-col gap-3">
          <div className="skeleton h-5 rounded" />
          <div className="skeleton h-5 w-5/6 rounded" />
          <div className="skeleton h-5 w-4/6 rounded" />
        </div>
      </Container>
    )
  }

  const { books, book, intro } = data
  const index = books.findIndex((b) => b.id === book.id)
  const prev = index > 0 ? books[index - 1] : undefined
  const next = index < books.length - 1 ? books[index + 1] : undefined
  const chapters = book.chapters.length
  const verses = book.verses

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="max-w-[920px] py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12.5px] text-faint">
            <Link href="/books" className="rounded-[6px] hover:text-ink">
              Books
            </Link>
            <span aria-hidden>/</span>
            <span>{book.testament === 'old' ? 'Old Testament' : 'New Testament'}</span>
          </nav>
          <p className="mt-6 font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">{intro?.genre ?? 'Book guide'}</p>
          <h1 className="mt-2 text-balance font-display text-[44px] font-medium leading-[1.03] tracking-[-0.035em] text-ink sm:text-[58px]">
            {book.name}
          </h1>
          <p className="mt-4 max-w-[720px] text-[16.5px] leading-[1.75] text-muted">
            {intro?.overview ?? `${book.name} in the King James Version: ${chapters} chapters and ${verses.toLocaleString()} verses.`}
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Button href={chapterHref(book.id, 1)} size="lg" arrow>
              Read {book.name}
            </Button>
            <Button href={`/read/${book.id}/1`} size="lg" variant="outline">
              Open with study tools
            </Button>
          </div>
        </Container>
      </section>

      <Container className="max-w-[920px] pt-10">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Feather, label: 'Genre', value: intro?.genre ?? '—' },
            { icon: User, label: 'Author', value: intro?.author ?? '—' },
            { icon: CalendarDays, label: 'Date', value: intro?.date ?? '—' },
            { icon: BookOpen, label: 'Length', value: `${chapters} chapters · ${verses.toLocaleString()} verses` },
          ].map((item) => (
            <div key={item.label} className="rounded-[14px] border border-line bg-card p-4">
              <dt className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-faint">
                <item.icon className="size-3.5" aria-hidden /> {item.label}
              </dt>
              <dd className="mt-2 text-[13.5px] leading-relaxed text-body">{item.value}</dd>
            </div>
          ))}
        </dl>

        {intro?.setting ? (
          <section className="mt-8 rounded-[16px] border border-line bg-wash p-6" aria-labelledby="setting">
            <h2 id="setting" className="flex items-center gap-2 font-display text-[18px] font-medium text-ink">
              <Landmark className="size-4 text-flame-ink" aria-hidden /> The setting
            </h2>
            <p className="mt-2 text-[15px] leading-[1.8] text-body">{intro.setting}</p>
          </section>
        ) : null}

        {intro?.themes?.length ? (
          <section className="mt-8" aria-labelledby="themes">
            <h2 id="themes" className="font-display text-[20px] font-medium tracking-[-0.02em] text-ink">
              Themes
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {intro.themes.map((theme) => (
                <span key={theme} className="inline-flex h-9 items-center rounded-full border border-line bg-card px-3.5 text-[13px] text-body">
                  {theme}
                </span>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-10" aria-labelledby="chapters">
          <div className="flex items-end justify-between gap-4">
            <h2 id="chapters" className="font-display text-[24px] font-medium tracking-[-0.02em] text-ink">
              Every chapter
            </h2>
            <Link href={chapterHref(book.id, 1)} className="text-[13px] text-flame-ink hover:underline">
              Start at chapter 1
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-10 lg:grid-cols-12">
            {book.chapters.map((count, i) => (
              <Link
                key={i}
                href={chapterHref(book.id, i + 1)}
                title={reference(book.name, i + 1) + ` · ${count} verses`}
                className="grid h-10 place-items-center rounded-[6px] border border-line bg-card text-[12.5px] tabular-nums text-body transition-colors hover:border-flame-strong hover:bg-flame-soft hover:text-flame-ink"
              >
                {i + 1}
              </Link>
            ))}
          </div>
        </section>

        <nav aria-label="Books around this one" className="mt-12 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
          {prev ? (
            <Link href={`/books/${prev.id}`} className="group flex items-center gap-3 rounded-[12px] border border-line bg-card p-4 hover:border-line-strong hover:shadow-card">
              <ArrowLeft className="size-4 shrink-0 text-faint transition-transform group-hover:-translate-x-0.5" aria-hidden />
              <span>
                <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Previous book</span>
                <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{prev.name}</span>
              </span>
            </Link>
          ) : (
            <span aria-hidden />
          )}
          {next ? (
            <Link href={`/books/${next.id}`} className="group flex items-center justify-end gap-3 rounded-[12px] border border-line bg-card p-4 text-right hover:border-line-strong hover:shadow-card">
              <span>
                <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Next book</span>
                <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{next.name}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          ) : null}
        </nav>
      </Container>
    </div>
  )
}
