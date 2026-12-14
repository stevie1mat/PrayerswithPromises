import { ArrowRight, Clock, Feather } from 'lucide-react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { devotions, toneClasses } from '../content'
import { Link } from '../lib/router'

export function DevotionsPage() {
  const [first, ...rest] = devotions
  const tone = toneClasses[first.tone]

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Seven short readings</p>
              <h1 className="mt-3 text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
                Christian devotions,
                <br />
                <span className="italic text-flame-ink">the Word open.</span>
              </h1>
            </div>
            <p className="text-[15.5px] leading-[1.7] text-muted">
              Each devotion is a single passage, a few paragraphs of reflection, a prayer and one small thing to do. Ten
              minutes, at most.
            </p>
          </div>
        </Container>
      </section>

      <Container className="pt-12">
        <div className="group block">
          <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
            <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
              <div className={`flex flex-col justify-between p-7 sm:p-10 ${tone.panel}`}>
                <div>
                  <p className={`font-display text-[11.5px] font-medium uppercase tracking-[0.16em] ${tone.ink}`}>{first.day}</p>
                  <h2 className="mt-4 text-balance font-display text-[32px] font-medium leading-[1.08] tracking-[-0.03em] text-ink sm:text-[40px]"><Link href={`/devotions/${first.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">{first.title}</Link></h2>
                  <p className="reading-sm mt-5 text-[19px] leading-[1.6] text-body/80">“{first.scripture.text}”</p>
                  <p className="mt-2.5 font-display text-[12.5px] text-muted">{first.scripture.ref}</p>
                </div>
                <p className={`mt-8 inline-flex items-center gap-2 text-[13px] font-medium ${tone.ink}`}>
                  Begin the week <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </p>
              </div>
              <div className="flex flex-col justify-center gap-4 p-7 sm:p-10">
                <p className="font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">From the reflection</p>
                <p className="text-[16px] leading-[1.8] text-body">{first.body[0]}</p>
                <p className="inline-flex items-center gap-1.5 text-[12.5px] text-faint">
                  <Clock className="size-3.5" aria-hidden /> About 8 minutes · prayer and practice included
                </p>
              </div>
            </div>
          </article>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((d) => {
            const t = toneClasses[d.tone]
            return (
              <div key={d.slug} className="group block h-full">
                <article className="flex h-full flex-col rounded-[16px] border border-line bg-card p-6 shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                  <p className={`font-display text-[11.5px] font-medium uppercase tracking-[0.14em] ${t.ink}`}>{d.day}</p>
                  <h3 className="mt-2.5 font-display text-[22px] font-medium leading-[1.2] tracking-[-0.02em] text-ink group-hover:text-flame-ink"><Link href={`/devotions/${d.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">{d.title}</Link></h3>
                  <p className="reading-sm mt-3 flex-1 text-[14.5px] italic leading-relaxed text-muted">“{d.scripture.text}”</p>
                  <p className="mt-4 border-t border-line pt-3 text-[12px] text-faint">{d.scripture.ref}</p>
                </article>
              </div>
            )
          })}
        </div>

        <div className="mt-14 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="round grid size-10 shrink-0 place-items-center rounded-full bg-card text-flame-ink shadow-card">
              <Feather className="size-4" aria-hidden />
            </span>
            <div>
              <p className="font-display text-[18px] font-medium text-ink">Prefer the whole passage?</p>
              <p className="mt-1 text-[14px] text-muted">Every devotion links back to the chapter it comes from.</p>
            </div>
          </div>
          <Button href="/bible" variant="outline">
            Open the Bible
          </Button>
        </div>
      </Container>
    </div>
  )
}
