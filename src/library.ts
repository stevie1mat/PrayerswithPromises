/*
  One place that joins the content written for this site with the content
  imported from the original quiz archive under `src/imported/`.

  Cards carry only what a list needs (title, blurb, counts), so the full quiz
  bank stays out of the main bundle and loads with the quiz page.
*/
import { quizzes as coreQuizzes, stories as coreStories, songBySlug } from './content'
import type { QuizCategory, Tone } from './content'
import { importedQuizMeta } from './imported/quiz-meta'
import { importedStoryMeta } from './imported/story-meta'
import { storyQuizzes } from './imported/stories'
import type { StoryQuizQuestion } from './content'

export type QuizCard = {
  slug: string
  title: string
  blurb: string
  category: QuizCategory
  level: string
  minutes: number
  tone: Tone
  count: number
  imported: boolean
}

export const quizCards: QuizCard[] = [
  ...coreQuizzes.map((q) => ({
    slug: q.slug,
    title: q.title,
    blurb: q.blurb,
    category: q.category,
    level: q.level,
    minutes: q.minutes,
    tone: q.tone,
    count: q.questions.length,
    imported: false,
  })),
  ...importedQuizMeta.map((q) => ({
    slug: q.slug,
    title: q.title,
    blurb: q.blurb,
    category: q.category as QuizCategory,
    level: q.level,
    minutes: q.minutes,
    tone: q.tone,
    count: q.questions,
    imported: true,
  })),
]

export function quizCard(slug: string) {
  return quizCards.find((q) => q.slug === slug)
}

export type StoryCard = {
  slug: string
  title: string
  subtitle: string
  scripture: string
  tone: Tone
  minutes: number
  count: number
}

export const storyCards: StoryCard[] = [
  ...coreStories.map((s) => ({
    slug: s.slug,
    title: s.title,
    subtitle: s.subtitle,
    scripture: s.scripture,
    tone: s.tone,
    minutes: s.minutes,
    count: s.quiz?.length ?? storyQuizzes[s.slug]?.length ?? 0,
  })),
  ...importedStoryMeta.map((s) => ({
    slug: s.slug,
    title: s.title,
    subtitle: s.subtitle,
    scripture: s.scripture,
    tone: s.tone,
    minutes: s.minutes,
    count: s.questions,
  })),
]

export function storyCard(slug: string) {
  return storyCards.find((s) => s.slug === slug)
}

/** Quiz questions attached to a story that already existed on the site. */
export function importedStoryQuiz(slug: string): StoryQuizQuestion[] {
  return storyQuizzes[slug] ?? []
}

/** Songs are unchanged; this re-export keeps page imports in one place. */
export { songBySlug }
