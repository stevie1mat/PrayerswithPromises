import { lazy, Suspense, useEffect, useRef } from 'react'
import type { ComponentType, ReactNode } from 'react'

import { labelFromSlug } from './bible'
import { ToastProvider } from './components/Toast'
import { brand, devotionBySlug, quizBySlug, songBySlug, storyBySlug } from './content'
import { match, scrollToHash, useLocation } from './lib/router'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Footer } from './sections/Footer'
import { Nav } from './sections/Nav'

// Inner pages load on demand; the home page ships on its own.
const page = <K extends string>(load: () => Promise<Record<K, ComponentType<{ slug?: string }>>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))

const BiblePage = page(() => import('./pages/BiblePage'), 'BiblePage')
const ChapterPage = page(() => import('./pages/ChapterPage'), 'ChapterPage')
const QuizzesPage = page(() => import('./pages/QuizzesPage'), 'QuizzesPage')
const QuizPage = page(() => import('./pages/QuizPage'), 'QuizPage')
const SongsPage = page(() => import('./pages/SongsPage'), 'SongsPage')
const SongPage = page(() => import('./pages/SongPage'), 'SongPage')
const KidsPage = page(() => import('./pages/KidsPage'), 'KidsPage')
const StoryPage = page(() => import('./pages/StoryPage'), 'StoryPage')
const DevotionsPage = page(() => import('./pages/DevotionsPage'), 'DevotionsPage')
const DevotionPage = page(() => import('./pages/DevotionPage'), 'DevotionPage')
const ReadPage = page(() => import('./pages/ReadPage'), 'ReadPage')

/*
  The route table. Add a page with a line here and a link in `nav` or
  `footer` (src/content.ts).
*/
type Route = {
  path: string
  title: string | ((p: Record<string, string>) => string | null)
  render: (p: Record<string, string>) => ReactNode
}

const routes: Route[] = [
  { path: '/', title: brand.name, render: () => <Home /> },
  { path: '/bible', title: 'Read the Bible', render: () => <BiblePage /> },
  { path: '/read', title: 'Reader', render: () => <ReadPage /> },
  { path: '/read/:book/:chapter', title: (p) => labelFromSlug(p.book, p.chapter), render: (p) => <ReadPage key={`read-${p.book}${p.chapter}`} slug={`${p.book}/${p.chapter}`} /> },
  { path: '/bible/:book/:chapter', title: (p) => labelFromSlug(p.book, p.chapter), render: (p) => <ChapterPage key={p.book + p.chapter} slug={`${p.book}/${p.chapter}`} /> },
  { path: '/quizzes', title: 'Quizzes', render: () => <QuizzesPage /> },
  { path: '/quizzes/:slug', title: (p) => quizBySlug(p.slug)?.title ?? null, render: (p) => <QuizPage key={p.slug} slug={p.slug} /> },
  { path: '/songs', title: 'Hymns and songs', render: () => <SongsPage /> },
  { path: '/songs/:slug', title: (p) => songBySlug(p.slug)?.title ?? null, render: (p) => <SongPage key={p.slug} slug={p.slug} /> },
  { path: '/kids', title: 'Kids’ corner', render: () => <KidsPage /> },
  { path: '/kids/:slug', title: (p) => storyBySlug(p.slug)?.title ?? null, render: (p) => <StoryPage key={p.slug} slug={p.slug} /> },
  { path: '/devotions', title: 'Devotions', render: () => <DevotionsPage /> },
  { path: '/devotions/:slug', title: (p) => devotionBySlug(p.slug)?.title ?? null, render: (p) => <DevotionPage key={p.slug} slug={p.slug} /> },
]

function resolve(path: string) {
  for (const r of routes) {
    const params = match(r.path, path)
    if (!params) continue
    const title = typeof r.title === 'function' ? r.title(params) : r.title
    if (title === null) return null
    return { route: r, params, title }
  }
  return null
}

export function App() {
  const { path, hash } = useLocation()
  const hit = resolve(path)
  const main = useRef<HTMLElement>(null)
  const lastPath = useRef<string | null>(null)
  const title = hit ? hit.title : 'Page not found'

  useEffect(() => {
    document.title = title === brand.name ? `${brand.name} — ${brand.tagline}` : `${title} | ${brand.name}`
  }, [title])

  // On navigation: jump to the hash target (after the page renders) or the
  // top, and move focus to <main> so screen readers announce the new page.
  useEffect(() => {
    const initial = lastPath.current === null
    const samePage = lastPath.current === path
    lastPath.current = path
    let raf = 0
    let tries = 0
    const run = () => {
      const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
      if (hash && !target && tries++ < 120) {
        raf = requestAnimationFrame(run)
        return
      }
      if (!(samePage && !hash)) scrollToHash(hash, !initial)
      if (!initial && !samePage && !hash) main.current?.focus({ preventScroll: true })
    }
    raf = requestAnimationFrame(run)
    return () => cancelAnimationFrame(raf)
  }, [path, hash])

  return (
    <ToastProvider>
      <a
        href="#main"
        className="sr-only rounded-[8px] bg-night px-4 py-2.5 text-[14px] font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90]"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" ref={main} tabIndex={-1} className="outline-none">
        <Suspense fallback={<div className="min-h-screen" />}>{hit ? hit.route.render(hit.params) : <NotFound />}</Suspense>
      </main>
      <Footer />
    </ToastProvider>
  )
}
