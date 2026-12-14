import { brand } from '../content'
import { ArrowRight, BookOpen, CalendarDays, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'

import { type BookMeta, loadBooks } from '../bible'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { buildPlan, planToneClasses, plans } from '../plans'

export function PlansPage() {
  const [books, setBooks] = useState<BookMeta[] | null>(null)
  const [error, setError] = useState('')

  usePageMeta({
    title: 'Bible reading plans',
    description:
      'Free Bible reading plans with no sign-up: the whole Bible in a year, the New Testament in 90 days, the Gospels in 40, the Psalms in 30 and short plans for Easter and hard weeks.',
    path: '/plans',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Bible reading plans',
      description: 'Free King James Version Bible reading plans with local progress.',
      url: `https://${brand.domain}/plans`,
    },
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

  const first = plans[0]
  const rest = plans.slice(1)

  const totalChapters = (slug: string) => {
    if (!books) return null
    const def = plans.find((p) => p.slug === slug)
    if (!def) return null
    return buildPlan(def, books).reduce((n, day) => n + day.readings.reduce((m, r) => m + r.to - r.from + 1, 0), 0)
  }
  const tone = planToneClasses[first.tone]
  const firstChapters = totalChapters(first.slug)

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Reading plans</p>
              <h1 className="mt-3 text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
                A path through
                <br />
                <span className="italic text-flame-ink">the whole book.</span>
              </h1>
              <p className="mt-5 max-w-[520px] text-[16px] leading-[1.7] text-muted">
                Pick a pace and start today. Every plan links straight to the chapter, marks the days you finish, and keeps your
                place on this device. No account, no email, no catch.
              </p>
            </div>
            <div className="rounded-[14px] border border-line bg-card p-5">
              <p className="flex items-center gap-2 text-[11.5px] uppercase tracking-[0.14em] text-faint">
                <CalendarDays className="size-3.5" aria-hidden /> How it works
              </p>
              <ol className="mt-3 flex flex-col gap-2.5 text-[13.5px] leading-relaxed text-muted">
                <li>1. Choose a plan and open day one.</li>
                <li>2. Read the chapters in the King James text.</li>
                <li>3. Tick the day off. Your progress stays in this browser.</li>
              </ol>
            </div>
          </div>
        </Container>
      </section>

      <Container className="pt-12">
        {error ? (
          <EmptyState icon={<BookOpen aria-hidden />} title="The plans did not load" body={error} />
        ) : !books ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-[190px] rounded-[16px]" />
            ))}
          </div>
        ) : (
          <>
            <div className="group block">
              <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
                  <div className={`flex flex-col justify-between p-7 sm:p-9 ${tone.panel}`}>
                    <div>
                      <p className={`font-display text-[11.5px] font-medium uppercase tracking-[0.16em] ${tone.ink}`}>Most popular</p>
                      <h2 className="mt-3 text-balance font-display text-[32px] font-medium leading-[1.08] tracking-[-0.03em] text-ink sm:text-[38px]"><Link href={`/plans/${first.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">
                        {first.title}
                      </Link></h2>
                      <p className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-body/80">{first.blurb}</p>
                    </div>
                    <p className={`mt-8 inline-flex items-center gap-2 text-[13px] font-medium ${tone.ink}`}>
                      Start the plan <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </div>
                  <div className="flex flex-col justify-center gap-5 p-7 sm:p-9">
                    <p className="text-[14.5px] leading-[1.8] text-body">{first.intro}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-faint">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" aria-hidden /> {first.days} days
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="size-3.5" aria-hidden /> {firstChapters?.toLocaleString()} chapters
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" aria-hidden /> 15 minutes a day
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {rest.map((plan) => {
                const t = planToneClasses[plan.tone]
                const chapters = totalChapters(plan.slug)
                return (
                  <div key={plan.slug} className="group block h-full">
                    <article className="flex h-full flex-col rounded-[16px] border border-line bg-card p-6 shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                      <p className={`font-display text-[11.5px] font-medium uppercase tracking-[0.14em] ${t.ink}`}>
                        {plan.days} days · {chapters?.toLocaleString()} chapters
                      </p>
                      <h3 className="mt-2.5 font-display text-[23px] font-medium leading-[1.2] tracking-[-0.02em] text-ink group-hover:text-flame-ink"><Link href={`/plans/${plan.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">
                        {plan.title}
                      </Link></h3>
                      <p className="mt-2 flex-1 text-[14px] leading-relaxed text-muted">{plan.blurb}</p>
                      <p className="mt-4 border-t border-line pt-3 text-[12.5px] text-faint">{plan.commitment}</p>
                    </article>
                  </div>
                )
              })}
            </div>

            <div className="mt-14 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-[18px] font-medium text-ink">Not sure where to begin?</p>
                <p className="mt-1 text-[14px] text-muted">The Gospels in 40 days is the best first plan. Start with John if you want one book.</p>
              </div>
              <div className="flex gap-2">
                <Button href="/plans/gospels-40" variant="outline">
                  Gospels in 40
                </Button>
                <Button href="/bible/john/1">Read John</Button>
              </div>
            </div>
          </>
        )}
      </Container>
    </div>
  )
}
