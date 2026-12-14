import { BookOpen, Cloud, Eye, EyeOff, Fish, Heart, Shield, Sun, Sunrise, Swords, Trophy, Wheat } from 'lucide-react'
import { useState } from 'react'

import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { images, memoryVerses, quizzes, toneClasses } from '../content'
import { storyCards } from '../library'
import { Link } from '../lib/router'
import { read } from '../lib/storage'

const storyIcons = [Sun, Cloud, Swords, Shield, Fish, Heart, Sunrise, Wheat]
const kidsQuizzes = quizzes.filter((q) => q.category === 'Kids')

function MemoryCard({ index, covered }: { index: number; covered: boolean }) {
  const verse = memoryVerses[index]
  const [revealed, setRevealed] = useState(false)
  const show = !covered || revealed

  return (
    <div className="flex h-full flex-col rounded-[14px] border border-line bg-card p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <span className="font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-gold-ink">{verse.ref}</span>
        {covered ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-ink"
          >
            {revealed ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
            {revealed ? 'Hide' : 'Show'}
          </button>
        ) : null}
      </div>
      {show ? (
        <p className="reading-sm mt-3 flex-1 text-[16.5px] leading-[1.65] text-ink">“{verse.text}”</p>
      ) : (
        <div className="mt-3 flex flex-1 items-center justify-center rounded-[8px] border border-dashed border-line-strong bg-wash px-4 py-8 text-center">
          <p className="text-[13px] text-faint">Say it from memory, then show the words.</p>
        </div>
      )}
      <Link href={verse.href} className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] text-flame-ink hover:underline">
        Read {verse.ref} in the Bible
      </Link>
    </div>
  )
}

export function KidsPage() {
  const [covered, setCovered] = useState(false)
  const [lastStory] = useState(() => read<{ href: string; label: string } | null>('last-story', null))

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-gold-soft/60">
        <Container className="py-12 sm:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">The kids’ corner</p>
              <h1 className="mt-3 text-balance font-display text-[42px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[56px]">
                Bible stories for
                <br />
                <span className="italic text-flame-ink">small people.</span>
              </h1>
              <p className="mt-5 max-w-[500px] text-[16px] leading-[1.7] text-body/80">
                {storyCards.length} stories from the Bible, told simply and truly. Each one takes a few minutes to read
                aloud, with a memory verse, a question to wonder about, and a short quiz to finish.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button href="#stories" size="lg" arrow>
                  Choose a story
                </Button>
                {lastStory ? (
                  <Button href={lastStory.href} size="lg" variant="outline">
                    Continue: {lastStory.label}
                  </Button>
                ) : (
                  <Button href="/quizzes/noah-and-the-ark" size="lg" variant="outline">
                    Try the ark quiz
                  </Button>
                )}
              </div>
            </div>
            <div className="overflow-hidden rounded-[22px] border border-gold-tint bg-card">
              <img
                src={images.kids}
                alt="A warm children’s illustration of Noah’s ark with pairs of animals and a dove carrying an olive branch"
                width={1184}
                height={880}
                className="aspect-[5/4] w-full object-cover"
              />
            </div>
          </div>
        </Container>
      </section>

      <Container>
        <section id="stories" className="scroll-mt-28 pt-16" aria-labelledby="stories-heading">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 id="stories-heading" className="font-display text-[32px] font-medium tracking-[-0.03em] text-ink">
                Read together
              </h2>
              <p className="mt-1.5 text-[14.5px] text-muted">Start anywhere. They are not in a strict order.</p>
            </div>
            <Badge tone="neutral">{storyCards.length} stories</Badge>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {storyCards.map((story, i) => {
              const tone = toneClasses[story.tone]
              const Icon = storyIcons[i % storyIcons.length]
              return (
                <div key={story.slug} className="group block h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-[16px] border border-line bg-card shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                    <div className={`flex h-[92px] items-center justify-between px-5 ${tone.panel}`}>
                      <span className={`round grid size-11 place-items-center rounded-full bg-white/55 ${tone.ink}`}>
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className={`text-[11.5px] font-medium ${tone.ink}`}>{story.minutes} min</span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-display text-[20px] font-medium leading-[1.2] tracking-[-0.02em] text-ink group-hover:text-flame-ink"><Link href={`/kids/${story.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">{story.title}</Link></h3>
                      <p className="mt-1.5 flex-1 text-[13.5px] leading-relaxed text-muted">{story.subtitle}</p>
                      <p className="mt-3 text-[11.5px] uppercase tracking-[0.1em] text-faint">{story.scripture}</p>
                      {story.count ? <p className="mt-1 text-[11.5px] text-gold-ink">{story.count}-question quiz</p> : null}
                    </div>
                  </article>
                </div>
              )
            })}
          </div>
        </section>

        <section id="memory-verses" className="mt-20 scroll-mt-28" aria-labelledby="memory-heading">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Hide it in your heart</p>
              <h2 id="memory-heading" className="mt-2 font-display text-[32px] font-medium tracking-[-0.03em] text-ink">
                Eight verses to learn by heart
              </h2>
              <p className="mt-1.5 max-w-[520px] text-[14.5px] leading-relaxed text-muted">
                Read one aloud each morning for a week. When you think you know it, cover the words and try again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCovered((v) => !v)}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[8px] border border-line-strong bg-card px-3.5 text-[13.5px] font-medium text-ink hover:bg-wash"
              aria-pressed={covered}
            >
              {covered ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              {covered ? 'Show all the words' : 'Cover the words'}
            </button>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {memoryVerses.map((_, i) => (
              <MemoryCard key={i} index={i} covered={covered} />
            ))}
          </div>
        </section>

        <section className="mt-20" aria-labelledby="kids-quiz-heading">
          <div className="grid gap-4 md:grid-cols-2">
            {kidsQuizzes.map((quiz) => (
              <Link key={quiz.slug} href={`/quizzes/${quiz.slug}`} className="group block h-full">
                <div className="flex h-full flex-col justify-between rounded-[18px] border border-line bg-card p-6 shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                  <div>
                    <p className="inline-flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-gold-ink">
                      <Trophy className="size-3.5" aria-hidden /> Kids’ quiz
                    </p>
                    <h3 id={quiz.slug === kidsQuizzes[0].slug ? 'kids-quiz-heading' : undefined} className="mt-2.5 font-display text-[24px] font-medium tracking-[-0.02em] text-ink group-hover:text-flame-ink">
                      {quiz.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{quiz.blurb}</p>
                  </div>
                  <p className="mt-5 border-t border-line pt-3 text-[12.5px] text-faint">
                    {quiz.questions.length} questions · {quiz.level}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-[18px] border border-line bg-wash p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-8">
            <span className="round grid size-12 place-items-center rounded-full bg-card text-flame-ink shadow-card">
              <BookOpen className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink">A note for grown-ups</h2>
              <div className="mt-2 flex flex-col gap-2 text-[14px] leading-relaxed text-muted">
                <p>
                  These are retellings, not a substitute for the text itself. Every story names the passage it comes from,
                  and the memory verses link straight to the King James Version so you can read the original together.
                </p>
                <p>
                  The wonder questions are there to start a conversation, not to test anyone. Let the children answer
                  first; they usually notice something the adults miss.
                </p>
              </div>
            </div>
          </div>
        </section>
      </Container>
    </div>
  )
}
