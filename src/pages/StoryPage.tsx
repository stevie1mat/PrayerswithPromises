import { ArrowLeft, ArrowRight, Clock, Heart, Quote, Sparkles } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { stories, storyBySlug, toneClasses } from '../content'
import { Link } from '../lib/router'
import { write } from '../lib/storage'

export function StoryPage({ slug }: { slug?: string }) {
  const story = slug ? storyBySlug(slug) : undefined

  useEffect(() => {
    if (story) write('last-story', { href: `/kids/${story.slug}`, label: story.title })
  }, [story])

  if (!story) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<Sparkles aria-hidden />}
          title="That story is not here"
          body="It may have a different name. All eight are in the kids’ corner."
          action={<Button href="/kids">Kids’ corner</Button>}
        />
      </Container>
    )
  }

  const tone = toneClasses[story.tone]
  const index = stories.findIndex((s) => s.slug === story.slug)
  const next = stories[(index + 1) % stories.length]

  return (
    <div className="pb-24">
      <Container className="max-w-[800px] pt-10">
        <Link href="/kids" className="inline-flex items-center gap-1.5 text-[13.5px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Kids’ corner
        </Link>
      </Container>

      <Container className="max-w-[800px] pt-8">
        <header className={`rounded-[20px] p-7 sm:p-10 ${tone.panel}`}>
          <p className={`font-display text-[12px] font-medium uppercase tracking-[0.16em] ${tone.ink}`}>{story.scripture}</p>
          <h1 className="mt-3 text-balance font-display text-[36px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[46px]">{story.title}</h1>
          <p className="mt-2 max-w-[560px] text-[15.5px] leading-relaxed text-body/80">{story.subtitle}</p>
          <p className={`mt-4 inline-flex items-center gap-1.5 text-[12.5px] ${tone.ink}`}>
            <Clock className="size-3.5" aria-hidden /> About {story.minutes} minutes to read aloud
          </p>
        </header>

        <article className="mt-10">
          {story.scenes.map((scene, i) => (
            <section key={scene.title} className="mb-9">
              <div className="flex items-center gap-3">
                <span className={`round grid size-8 shrink-0 place-items-center rounded-full bg-wash font-display text-[13px] font-medium ${tone.ink}`}>
                  {i + 1}
                </span>
                <h2 className="font-display text-[20px] font-medium tracking-[-0.02em] text-ink">{scene.title}</h2>
              </div>
              <p className="reading mt-2.5 pl-11 text-[18px] leading-[1.8]">{scene.text}</p>
            </section>
          ))}
        </article>

        <section className="rounded-[16px] border border-gold-tint bg-gold-soft/70 p-6 sm:p-8">
          <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-gold-ink">
            <Quote className="size-3.5" aria-hidden /> Memory verse
          </p>
          <p className="reading-sm mt-3 text-[21px] leading-[1.55] text-ink">“{story.memoryVerse.text}”</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-[13px] text-gold-ink">{story.memoryVerse.ref}</p>
            <Link href={story.memoryVerse.href} className="inline-flex items-center gap-1.5 text-[13px] text-flame-ink hover:underline">
              Read it in the Bible <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </section>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <section className="rounded-[16px] border border-line bg-card p-6 shadow-card">
            <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
              <Sparkles className="size-3.5" aria-hidden /> Wonder together
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-ink">{story.wonder}</p>
          </section>
          <section className="rounded-[16px] border border-line bg-card p-6 shadow-card">
            <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
              <Heart className="size-3.5" aria-hidden /> A short prayer
            </p>
            <p className="reading-sm mt-2.5 text-[15.5px] leading-[1.7] text-ink">{story.prayer}</p>
          </section>
        </div>

        <nav aria-label="Next story" className="mt-10">
          <Link href={`/kids/${next.slug}`} className="group flex items-center justify-between gap-4 rounded-[14px] border border-line bg-wash p-5 hover:border-line-strong hover:shadow-card">
            <span>
              <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Next story</span>
              <span className="mt-0.5 block font-display text-[20px] font-medium text-ink group-hover:text-flame-ink">{next.title}</span>
              <span className="mt-0.5 block text-[13px] text-muted">{next.subtitle}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </nav>
      </Container>
    </div>
  )
}
