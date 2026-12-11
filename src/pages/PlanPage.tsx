import { ArrowDown, ArrowRight, BookOpen, CalendarDays, Check, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { type BookMeta, loadBooks } from '../bible'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { useStored } from '../lib/storage'
import { buildPlan, planBySlug, planToneClasses, readingLabel, readingStart } from '../plans'

export function PlanPage({ slug = '' }: { slug?: string }) {
  const def = planBySlug(slug)
  const [books, setBooks] = useState<BookMeta[] | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useStored<number[]>(`plan-${slug}`, [])

  usePageMeta({
    title: def?.title ?? 'Bible reading plan',
    description: def ? `${def.intro} ${def.commitment}.` : 'A free King James Version Bible reading plan.',
    path: `/plans/${slug}`,
    type: 'article',
  })

  useEffect(() => {
    let alive = true
    loadBooks()
      .then((b) => alive && setBooks(b))
      .catch(() => alive && setError('The book list could not be loaded. Check your connection and try again.'))
    return () => {
      alive = false
    }
  }, [])

  const days = useMemo(() => (def && books ? buildPlan(def, books) : []), [def, books])
  const names = useMemo(() => new Map((books ?? []).map((b) => [b.id, b.name])), [books])
  const doneSet = useMemo(() => new Set(done.filter((d) => d >= 1 && d <= days.length)), [done, days.length])
  const completed = doneSet.size
  const percent = days.length ? Math.round((completed / days.length) * 100) : 0
  const next = days.find((d) => !doneSet.has(d.day))?.day ?? 1

  const toggle = (day: number) =>
    setDone((prev) => {
      const set = new Set(prev)
      if (set.has(day)) set.delete(day)
      else set.add(day)
      return [...set].sort((a, b) => a - b)
    })

  if (!def) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<BookOpen aria-hidden />}
          title="That plan is not here"
          body="Choose one of the reading plans and start today."
          action={<Button href="/plans">All reading plans</Button>}
        />
      </Container>
    )
  }

  const tone = planToneClasses[def.tone]

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="max-w-[900px] py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12.5px] text-faint">
            <Link href="/plans" className="rounded-[6px] hover:text-ink">
              Reading plans
            </Link>
            <span aria-hidden>/</span>
            <span>{def.title}</span>
          </nav>
          <p className="mt-6 font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">{def.commitment}</p>
          <h1 className="mt-2 text-balance font-display text-[40px] font-medium leading-[1.05] tracking-[-0.035em] text-ink sm:text-[52px]">
            {def.title}
          </h1>
          <p className="mt-4 max-w-[680px] text-[16px] leading-[1.75] text-muted">{def.intro}</p>

          <div className="mt-8 rounded-[14px] border border-line bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-[14px] font-medium text-ink">
                {completed === 0 ? 'Not started yet' : `${completed} of ${def.days} days complete`}
              </p>
              <p className="text-[12.5px] tabular-nums text-faint">{percent}%</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-wash-2" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Plan progress">
              <div className={`h-full rounded-full transition-[width] duration-500 ${tone.bar}`} style={{ width: `${percent}%` }} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a
                href={`#day-${next}`}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-flame-strong px-4 font-display text-[14px] font-medium text-white transition-colors hover:bg-flame-hover"
              >
                {completed === 0 ? 'Start day 1' : completed === days.length ? 'Look back at day 1' : `Continue at day ${next}`}
                <ArrowDown className="size-3.5" aria-hidden />
              </a>
              <span className="inline-flex items-center gap-1.5 text-[12.5px] text-faint">
                <CalendarDays className="size-3.5" aria-hidden /> {def.days} days · saved on this device or your account
              </span>
              {completed > 0 ? (
                <button
                  type="button"
                  onClick={() => setDone([])}
                  className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] text-muted hover:bg-wash hover:text-ink"
                >
                  <RotateCcw className="size-3.5" aria-hidden /> Reset
                </button>
              ) : null}
            </div>
          </div>
        </Container>
      </section>

      <Container className="max-w-[900px] pt-10">
        {error ? (
          <EmptyState icon={<BookOpen aria-hidden />} title="The plan did not load" body={error} />
        ) : !books ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-[72px] rounded-[12px]" />
            ))}
          </div>
        ) : (
          <>
            {completed === days.length ? (
              <div className="mb-6 rounded-[14px] border border-ok/30 bg-ok-soft p-5">
                <p className="font-display text-[18px] font-medium text-ok">Plan complete. Well done.</p>
                <p className="mt-1 text-[14px] text-body">Read it again at a slower pace, or choose another plan for the next season.</p>
              </div>
            ) : null}

            <ol className="overflow-hidden rounded-[16px] border border-line bg-card">
              {days.map((day) => {
                const isDone = doneSet.has(day.day)
                return (
                  <li key={day.day} id={`day-${day.day}`} className="scroll-mt-28 border-b border-line last:border-b-0">
                    <div className={`flex gap-4 p-4 sm:p-5 ${isDone ? 'bg-wash/60' : 'bg-card'}`}>
                      <button
                        type="button"
                        onClick={() => toggle(day.day)}
                        aria-pressed={isDone}
                        aria-label={`Mark day ${day.day} as ${isDone ? 'not read' : 'read'}`}
                        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border transition-colors ${
                          isDone ? 'border-ok bg-ok text-white' : 'border-line-strong bg-card text-transparent hover:border-flame-strong'
                        }`}
                      >
                        <Check className="size-3.5" aria-hidden />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className={`font-display text-[11.5px] font-medium uppercase tracking-[0.14em] ${isDone ? 'text-ok' : 'text-faint'}`}>
                            Day {day.day}
                          </p>
                          {day.readings.length > 0 ? (
                            <p className="text-[11.5px] text-faint">
                              {day.readings.reduce((n, r) => n + r.to - r.from + 1, 0)} chapter
                              {day.readings.reduce((n, r) => n + r.to - r.from + 1, 0) === 1 ? '' : 's'}
                            </p>
                          ) : null}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
                          {day.readings.map((r) => (
                            <Link
                              key={`${r.book}-${r.from}`}
                              href={readingStart(r)}
                              className={`inline-flex items-center gap-1 font-display text-[16px] font-medium ${
                                isDone ? 'text-muted hover:text-ink' : 'text-ink hover:text-flame-ink'
                              }`}
                            >
                              {readingLabel(r, names.get(r.book) ?? r.book)}
                              <ArrowRight className="size-3.5 text-faint" aria-hidden />
                            </Link>
                          ))}
                          {day.readings.length === 0 ? <span className="text-[14px] text-faint">Rest day</span> : null}
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </Container>
    </div>
  )
}
