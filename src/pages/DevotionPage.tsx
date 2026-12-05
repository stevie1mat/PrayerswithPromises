import { ArrowLeft, ArrowRight, CheckCircle2, Heart, Quote, Sun } from 'lucide-react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { devotions, devotionBySlug, toneClasses } from '../content'
import { Link } from '../lib/router'

export function DevotionPage({ slug }: { slug?: string }) {
  const devotion = slug ? devotionBySlug(slug) : undefined

  if (!devotion) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<Sun aria-hidden />}
          title="That devotion is not here"
          body="The week has seven readings. Pick one from the list."
          action={<Button href="/devotions">All devotions</Button>}
        />
      </Container>
    )
  }

  const tone = toneClasses[devotion.tone]
  const index = devotions.findIndex((d) => d.slug === devotion.slug)
  const previous = devotions[(index - 1 + devotions.length) % devotions.length]
  const next = devotions[(index + 1) % devotions.length]

  return (
    <div className="pb-24">
      <Container className="max-w-[780px] pt-10">
        <Link href="/devotions" className="inline-flex items-center gap-1.5 text-[13.5px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All devotions
        </Link>
      </Container>

      <Container className="max-w-[780px] pt-8">
        <header>
          <p className={`font-display text-[12px] font-medium uppercase tracking-[0.16em] ${tone.ink}`}>{devotion.day}</p>
          <h1 className="mt-3 text-balance font-display text-[38px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[48px]">{devotion.title}</h1>
        </header>

        <section className={`mt-8 rounded-[18px] p-6 sm:p-8 ${tone.panel}`}>
          <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-body/60">
            <Quote className="size-3.5" aria-hidden /> Read slowly
          </p>
          <p className="reading-sm mt-3 text-[21px] leading-[1.6] text-ink sm:text-[23px]">“{devotion.scripture.text}”</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-[13px] font-medium text-body/70">{devotion.scripture.ref}</p>
            <Link href={devotion.scripture.href} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-flame-ink hover:underline">
              Read the chapter <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </section>

        <article className="prose-page mt-9 text-[16.5px] leading-[1.8] text-body">
          {devotion.body.map((paragraph, i) => (
            <p key={i} className={i === 0 ? 'drop-first' : undefined}>
              {paragraph}
            </p>
          ))}
        </article>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <section className="rounded-[16px] border border-line bg-card p-6 shadow-card">
            <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
              <Heart className="size-3.5" aria-hidden /> Prayer
            </p>
            <p className="reading-sm mt-2.5 text-[15.5px] leading-[1.75] text-ink">{devotion.prayer}</p>
          </section>
          <section className="rounded-[16px] border border-line bg-wash p-6">
            <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
              <CheckCircle2 className="size-3.5" aria-hidden /> Today’s practice
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-ink">{devotion.practise}</p>
          </section>
        </div>

        <nav aria-label="More devotions" className="mt-10 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
          <Link href={`/devotions/${previous.slug}`} className="group flex items-center gap-3 rounded-[12px] border border-line bg-card p-4 hover:border-line-strong hover:shadow-card">
            <ArrowLeft className="size-4 shrink-0 text-faint transition-transform group-hover:-translate-x-0.5" aria-hidden />
            <span>
              <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Previous</span>
              <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{previous.title}</span>
            </span>
          </Link>
          <Link href={`/devotions/${next.slug}`} className="group flex items-center justify-end gap-3 rounded-[12px] border border-line bg-card p-4 text-right hover:border-line-strong hover:shadow-card">
            <span>
              <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Next</span>
              <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{next.title}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </nav>
      </Container>
    </div>
  )
}
