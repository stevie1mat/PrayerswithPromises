import { ArrowLeft, ArrowRight, Check, Clock, Heart, Lightbulb, ListChecks, Quote, Trophy, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { stories, storyBySlug as coreStoryBySlug, toneClasses } from '../content'
import type { Story, StoryQuizQuestion, Tone } from '../content'
import { importedStories } from '../imported/stories'
import { importedStoryQuiz } from '../library'
import { Link } from '../lib/router'
import { write } from '../lib/storage'

const allStories: Story[] = [...stories, ...importedStories]

function findStory(slug: string) {
  return coreStoryBySlug(slug) ?? importedStories.find((s) => s.slug === slug)
}

/** Quiz questions attached to a story, from either content source. */
function questionsFor(story: Story): StoryQuizQuestion[] {
  return story.quiz ?? importedStoryQuiz(story.slug)
}

function StoryQuiz({ questions, tone }: { questions: StoryQuizQuestion[]; tone: Tone }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null))
  const answered = answers.filter((a) => a !== null).length
  const score = answers.filter((a, i) => a === questions[i].answer).length
  const done = answered === questions.length
  const classes = toneClasses[tone]

  return (
    <section aria-labelledby="story-quiz" className="mt-8 rounded-[16px] border border-line bg-card p-6 shadow-card sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={`flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] ${classes.ink}`}>
            <Trophy className="size-3.5" aria-hidden /> Quick quiz
          </p>
          <h2 id="story-quiz" className="mt-2 font-display text-[22px] font-medium tracking-[-0.02em] text-ink">
            {questions.length} questions about the story
          </h2>
        </div>
        <p className="text-[12.5px] text-faint" aria-live="polite">
          {done ? `${score} of ${questions.length} correct` : `${answered} of ${questions.length} answered`}
        </p>
      </div>

      <ol className="mt-5 flex flex-col gap-5">
        {questions.map((question, qi) => {
          const chosen = answers[qi]
          return (
            <li key={question.q}>
              <p className="font-display text-[16px] font-medium leading-snug text-ink">
                {qi + 1}. {question.q}
              </p>
              <div className="mt-2.5 flex flex-col gap-2" role="group" aria-label={`Answers for question ${qi + 1}`}>
                {question.options.map((option, oi) => {
                  const isChosen = chosen === oi
                  const isAnswer = oi === question.answer
                  const state = chosen === null ? 'idle' : isAnswer ? 'right' : isChosen ? 'wrong' : 'dim'
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={chosen !== null}
                      onClick={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)))}
                      className={[
                        'flex items-center gap-3 rounded-[10px] border px-3.5 py-2.5 text-left text-[14px] leading-snug transition-colors duration-150',
                        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-flame-strong',
                        state === 'idle' && 'border-line bg-paper text-ink hover:border-flame-strong hover:bg-flame-soft/50',
                        state === 'right' && 'border-ok/40 bg-ok-soft text-ink',
                        state === 'wrong' && 'border-bad/40 bg-bad-soft text-ink',
                        state === 'dim' && 'border-line bg-paper text-muted opacity-70',
                        chosen !== null && 'cursor-default',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span
                        className={[
                          'round grid size-6 shrink-0 place-items-center rounded-full border font-display text-[11.5px] font-medium',
                          state === 'right' ? 'border-ok/30 bg-ok text-white' : state === 'wrong' ? 'border-bad/30 bg-bad text-white' : 'border-line-strong bg-card text-muted',
                        ].join(' ')}
                      >
                        {state === 'right' ? <Check className="size-3" aria-hidden /> : state === 'wrong' ? <X className="size-3" aria-hidden /> : String.fromCharCode(65 + oi)}
                      </span>
                      {option}
                    </button>
                  )
                })}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export function StoryPage({ slug }: { slug?: string }) {
  const story = slug ? findStory(slug) : undefined

  useEffect(() => {
    if (story) write('last-story', { href: `/kids/${story.slug}`, label: story.title })
  }, [story])

  if (!story) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<Heart aria-hidden />}
          title="That story is not here"
          body="It may have a different name. Every story is in the kids’ corner."
          action={<Button href="/kids">Kids’ corner</Button>}
        />
      </Container>
    )
  }

  const tone = toneClasses[story.tone]
  const index = allStories.findIndex((s) => s.slug === story.slug)
  const next = allStories[(index + 1) % allStories.length]
  const quiz = questionsFor(story)
  const scenes = story.scenes ?? []
  const paragraphs = story.paragraphs ?? []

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
          {scenes.map((scene, i) => (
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
          {paragraphs.length ? (
            <div className="reading flex flex-col gap-5 text-[18px] leading-[1.8]">
              {paragraphs.map((paragraph, i) => (
                <p key={i} className={i === 0 ? 'drop-first' : undefined}>
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}
        </article>

        {story.memoryVerse ? (
          <section className="mt-10 rounded-[16px] border border-gold-tint bg-gold-soft/70 p-6 sm:p-8">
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
        ) : null}

        {story.moral ? (
          <section className="mt-4 rounded-[16px] border border-line bg-card p-6 shadow-card">
            <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
              <ListChecks className="size-3.5" aria-hidden /> What the story teaches
            </p>
            <p className="mt-2.5 text-[16px] leading-[1.75] text-ink">{story.moral}</p>
            {story.takeaways?.length ? (
              <ul className="mt-3 grid gap-1.5">
                {story.takeaways.map((item) => (
                  <li key={item} className="flex gap-2 text-[14.5px] leading-[1.7] text-body">
                    <Check className="mt-1 size-3.5 shrink-0 text-ok" aria-hidden /> {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {story.verses?.length ? (
          <section className="mt-4 rounded-[16px] border border-line bg-wash p-6">
            <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
              <Quote className="size-3.5" aria-hidden /> More verses for this story
            </p>
            <ul className="mt-3 flex flex-col gap-3">
              {story.verses.map((verse) => (
                <li key={verse.ref}>
                  <p className="reading-sm text-[16px] leading-[1.7] text-ink">“{verse.text}”</p>
                  <Link href={verse.href} className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] text-flame-ink hover:underline">
                    {verse.ref} <ArrowRight className="size-3" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {story.wonder || story.prayer ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {story.wonder ? (
              <section className="rounded-[16px] border border-line bg-card p-6 shadow-card">
                <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
                  <Lightbulb className="size-3.5" aria-hidden /> Wonder together
                </p>
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink">{story.wonder}</p>
              </section>
            ) : null}
            {story.prayer ? (
              <section className="rounded-[16px] border border-line bg-card p-6 shadow-card">
                <p className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-faint">
                  <Heart className="size-3.5" aria-hidden /> A short prayer
                </p>
                <p className="reading-sm mt-2.5 text-[15.5px] leading-[1.7] text-ink">{story.prayer}</p>
              </section>
            ) : null}
          </div>
        ) : null}

        {quiz.length ? <StoryQuiz questions={quiz} tone={story.tone} /> : null}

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
