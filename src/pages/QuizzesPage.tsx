import { BookOpen, Clock, Feather, Music4, ScrollText, Search, Smile, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Badge } from '../components/Badge'
import { Chip } from '../components/Chip'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { quizCategories, toneClasses } from '../content'
import { quizCards } from '../library'
import type { QuizCategory } from '../content'
import { Link, useLocation } from '../lib/router'

const categoryIcon = {
  'Old Testament': ScrollText,
  'New Testament': BookOpen,
  People: Users,
  Wisdom: Feather,
  Kids: Smile,
  Hymns: Music4,
}

type Filter = QuizCategory | 'All'

export function QuizzesPage() {
  const { search } = useLocation()
  const requested = new URLSearchParams(search).get('category')
  const [category, setCategory] = useState<Filter>(() =>
    requested && (quizCategories as string[]).includes(requested) ? (requested as QuizCategory) : 'All',
  )
  const [query, setQuery] = useState('')

  useEffect(() => {
    const next = new URLSearchParams(search).get('category')
    setCategory(next && (quizCategories as string[]).includes(next) ? (next as QuizCategory) : 'All')
  }, [search])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return quizCards.filter((quiz) => (category === 'All' || quiz.category === category) && (!q || quiz.title.toLowerCase().includes(q) || quiz.blurb.toLowerCase().includes(q)))
  }, [category, query])

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">How well do you know it?</p>
          <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-end">
            <h1 className="text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
              Questions, not
              <br />
              <span className="italic text-flame-ink">quizzes for grades.</span>
            </h1>
            <p className="text-[15.5px] leading-[1.7] text-muted">
              Short rounds on the Gospels, the kings, the psalms and the hymns, plus book-by-book quizzes from our
              original archive. Most answers point back to the verse they came from.{" "}
              {quizCards.reduce((n, q) => n + q.count, 0).toLocaleString('en-GB')} questions in all.
            </p>
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <Chip active={category === 'All'} onClick={() => setCategory('All')} count={quizCards.length}>
              All
            </Chip>
            {quizCategories.map((c) => (
              <Chip key={c} active={category === c} onClick={() => setCategory(c)} count={quizCards.filter((q) => q.category === c).length}>
                {c}
              </Chip>
            ))}
          </div>
          <label className="relative block w-full lg:w-[260px]">
            <span className="sr-only">Search quizzes</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search quizzes…"
              className="h-10 w-full rounded-[8px] border border-line-strong bg-card pl-9 pr-3 text-[14px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
            />
          </label>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={<Search aria-hidden />}
            title="No quiz matches that"
            body="Try another category, or clear the search."
            action={
              <button
                type="button"
                onClick={() => {
                  setCategory('All')
                  setQuery('')
                }}
                className="text-[14px] font-medium text-flame-ink hover:underline"
              >
                Show all quizzes
              </button>
            }
          />
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((quiz) => {
              const tone = toneClasses[quiz.tone]
              const Icon = categoryIcon[quiz.category]
              return (
                <div key={quiz.slug} className="group block h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-[16px] border border-line bg-card shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                    <div className={`flex items-center justify-between px-5 py-4 ${tone.panel}`}>
                      <span className={`inline-flex items-center gap-2 text-[12px] font-medium ${tone.ink}`}>
                        <Icon className="size-4" aria-hidden /> {quiz.category}
                      </span>
                      <span className={`rounded-[6px] bg-white/60 px-2 py-1 text-[11px] font-medium ${tone.ink}`}>{quiz.level}</span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="font-display text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-ink group-hover:text-flame-ink"><Link href={`/quizzes/${quiz.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">{quiz.title}</Link></h2>
                      <p className="mt-2 flex-1 text-[14px] leading-relaxed text-muted">{quiz.blurb}</p>
                      <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-[12.5px] text-faint">
                        <span>{quiz.count} questions</span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="size-3.5" aria-hidden /> {quiz.minutes} min
                        </span>
                      </div>
                    </div>
                  </article>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-16 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-[19px] font-medium text-ink">Reading first, quizzing second.</p>
            <p className="mt-1 text-[14px] text-muted">Every quiz answer is in the text. Open a chapter and look it up.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/bible" className="inline-flex h-10 items-center rounded-[8px] border border-line-strong bg-card px-4 text-[13.5px] font-medium text-ink hover:bg-wash">
              Read the Bible
            </Link>
            <Badge tone="flame" className="h-10 rounded-[8px] px-3">
              {quizCards.length} quizzes
            </Badge>
          </div>
        </div>
      </Container>
    </div>
  )
}
