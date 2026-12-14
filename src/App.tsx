import { MainPageGuide } from './components/MainPageGuide'
const SearchLandingContext = lazy(() => import('./components/SearchLandingContext').then(module => ({ default: module.SearchLandingContext })))
const ReaderStudyGuide = lazy(() => import('./components/ReaderStudyGuide').then(module => ({ default: module.ReaderStudyGuide })))
import { lazy, Suspense, useEffect, useRef } from 'react'
import type { ComponentType, ReactNode } from 'react'

import { labelFromSlug } from './bible'
import { AuthNotice, SaveNotifier } from './components/AccountFeedback'
import { ToastProvider } from './components/Toast'
import { brand, devotionBySlug, quizBySlug, songBySlug, storyBySlug } from './content'
import { metaTitle, applyPageMeta, pageTitle } from './lib/meta'
import { routeMetadata } from './lib/routeMetadata'
import { importedQuizTitle } from './imported/quiz-meta'
import { importedStoryTitle } from './imported/story-meta'
import { importedStudyTitle } from './imported/studies-meta'
import { importedAnswers } from './imported/answers'
import discover from './discover.json'
import { match, navigate, scrollToHash, useLocation } from './lib/router'
import { readerHref } from './lib/readerHref'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Footer } from './sections/Footer'
import { Nav } from './sections/Nav'

// Inner pages load on demand; the home page ships on its own.
const page = <K extends string>(load: () => Promise<Record<K, ComponentType<{ slug?: string }>>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))

const PrayerReviewPage = page(() => import('./pages/PrayerReviewPage'), 'PrayerReviewPage')
const PrayersPage = page(() => import('./pages/PrayerPages'), 'PrayersPage')
const PrayerPage = page(() => import('./pages/PrayerPages'), 'PrayerPage')
const ChannelSongPage = page(() => import('./pages/ChannelSongPage'), 'ChannelSongPage')
const PolicyPage = page(() => import('./pages/PolicyPage'), 'PolicyPage')
const AccountPage = page(() => import('./pages/AccountPage'), 'AccountPage')
const AboutPage = page(() => import('./pages/AboutPage'), 'AboutPage')
const ActivitiesPage = page(() => import('./pages/ActivitiesPage'), 'ActivitiesPage')

const QuizzesPage = page(() => import('./pages/QuizzesPage'), 'QuizzesPage')
const QuizPage = page(() => import('./pages/QuizPage'), 'QuizPage')
const SongLanguagePage = page(() => import('./pages/SongArchivePages'), 'SongLanguagePage')
const ArchiveSongPage = page(() => import('./pages/SongArchivePages'), 'ArchiveSongPage')
const ChannelSongsPage = page(() => import('./pages/ChannelSongsPage'), 'ChannelSongsPage')
const SongsPage = page(() => import('./pages/SongsPage'), 'SongsPage')
const SongPage = page(() => import('./pages/SongPage'), 'SongPage')
const KidsPage = page(() => import('./pages/KidsPage'), 'KidsPage')
const StoryPage = page(() => import('./pages/StoryPage'), 'StoryPage')
const DevotionsPage = page(() => import('./pages/DevotionsPage'), 'DevotionsPage')
const DevotionPage = page(() => import('./pages/DevotionPage'), 'DevotionPage')
const ReadPage = page(() => import('./pages/ReadPage'), 'ReadPage')
const TopicsPage = page(() => import('./pages/TopicsPage'), 'TopicsPage')
const TopicPage = page(() => import('./pages/TopicPage'), 'TopicPage')
const PlansPage = page(() => import('./pages/PlansPage'), 'PlansPage')
const PlanPage = page(() => import('./pages/PlanPage'), 'PlanPage')
const BooksPage = page(() => import('./pages/BooksPage'), 'BooksPage')
const BookPage = page(() => import('./pages/BookPage'), 'BookPage')
const MapPage = page(() => import('./pages/MapPage'), 'MapPage')
const DictionaryPage = page(() => import('./pages/DictionaryPage'), 'DictionaryPage')
const DictionaryTermPage = page(() => import('./pages/DictionaryTermPage'), 'DictionaryTermPage')
const StudiesPage = page(() => import('./pages/StudyPages'), 'StudiesPage')
const StudyPage = page(() => import('./pages/StudyPages'), 'StudyPage')
const AnswersPage = page(() => import('./pages/AnswerPages'), 'AnswersPage')
const AnswerPage = page(() => import('./pages/AnswerPages'), 'AnswerPage')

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
  { path: '/prayer-review', title: 'Prayer request review', render: () => <PrayerReviewPage /> },
  { path: '/prayers', title: 'Christian prayers', render: () => <PrayersPage /> },
  { path: '/prayers/topic/:topic', title: 'Prayers by topic', render: p => <PrayersPage key={p.topic} slug={p.topic} /> },
  { path: '/prayers/:slug', title: p => discover.prayers.find(x => x.slug === p.slug)?.title ?? null, render: p => <PrayerPage key={p.slug} slug={p.slug} /> },
  { path: '/privacy', title: 'Privacy policy', render: () => <PolicyPage slug="privacy" /> },
  { path: '/terms', title: 'Terms of use', render: () => <PolicyPage slug="terms" /> },
  { path: '/account', title: 'Your account', render: () => <AccountPage /> },
  { path: '/about', title: 'About Prayers With Promises', render: () => <AboutPage /> },
  { path: '/activities', title: 'Family Bible activities', render: () => <ActivitiesPage /> },
  { path: '/bible', title: 'Bible Reader', render: () => <ReadPage /> },
  { path: '/read', title: 'Reader', render: () => <ReadPage /> },
  { path: '/read/:book/:chapter', title: (p) => labelFromSlug(p.book, p.chapter), render: (p) => <ReadPage key={`read-${p.book}${p.chapter}`} slug={`${p.book}/${p.chapter}`} /> },
  { path: '/bible/:book/:chapter', title: (p) => labelFromSlug(p.book, p.chapter), render: (p) => <ReadPage key={p.book + p.chapter} slug={`${p.book}/${p.chapter}`} /> },
  { path: '/topics', title: 'Bible verses by topic', render: () => <TopicsPage /> },
  { path: '/topics/:slug', title: 'Bible verses by topic', render: (p) => <TopicPage key={p.slug} slug={p.slug} /> },
  { path: '/plans', title: 'Bible reading plans', render: () => <PlansPage /> },
  { path: '/plans/:slug', title: 'Bible reading plan', render: (p) => <PlanPage key={p.slug} slug={p.slug} /> },
  { path: '/books', title: 'Books of the Bible', render: () => <BooksPage /> },
  { path: '/books/:book', title: 'Book guide', render: (p) => <BookPage key={p.book} slug={p.book} /> },
  { path: '/map', title: 'Bible map', render: () => <MapPage /> },
  { path: '/dictionary', title: "Easton's Bible Dictionary", render: () => <DictionaryPage /> },
  { path: '/dictionary/:term', title: 'Bible dictionary', render: (p) => <DictionaryTermPage key={p.term} slug={p.term} /> },
  { path: '/quizzes', title: 'Quizzes', render: () => <QuizzesPage /> },
  { path: '/quizzes/:slug', title: (p) => quizBySlug(p.slug)?.title ?? importedQuizTitle(p.slug), render: (p) => <QuizPage key={p.slug} slug={p.slug} /> },
  { path: '/songs', title: 'Hymns and songs', render: () => <SongsPage /> },
  { path: '/songs/channel', title: 'Songs from our YouTube channel', render: () => <ChannelSongsPage /> },
  ...['malayalam', 'english', 'hindi'].flatMap(language => [
    { path: `/songs/${language}`, title: `${language} Christian songs`, render: () => <SongLanguagePage key={language} slug={language} /> },
    { path: `/songs/${language}/page/:page`, title: `${language} Christian songs`, render: (p: Record<string,string>) => <SongLanguagePage key={`${language}-${p.page}`} slug={`${language}/${p.page}`} /> },
    { path: `/songs/${language}/:slug`, title: 'Christian song lyrics', render: (p: Record<string,string>) => <ArchiveSongPage key={`${language}-${p.slug}`} slug={`${language}/${p.slug}`} /> },
  ]),
  { path: '/songs/:slug', title: (p) => discover.channelSongs.find(s => s.slug === p.slug)?.title ?? songBySlug(p.slug)?.title ?? null, render: (p) => discover.channelSongs.some(s => s.slug === p.slug) ? <ChannelSongPage key={p.slug} slug={p.slug} /> : <SongPage key={p.slug} slug={p.slug} /> },
  { path: '/kids', title: 'Kids’ corner', render: () => <KidsPage /> },
  { path: '/kids/:slug', title: (p) => storyBySlug(p.slug)?.title ?? importedStoryTitle(p.slug), render: (p) => <StoryPage key={p.slug} slug={p.slug} /> },
  { path: '/studies', title: 'Bible studies', render: () => <StudiesPage /> },
  { path: '/studies/:slug', title: (p) => importedStudyTitle(p.slug), render: (p) => <StudyPage key={p.slug} slug={p.slug} /> },
  { path: '/answers', title: 'Bible questions answered', render: () => <AnswersPage /> },
  { path: '/answers/:slug', title: (p) => importedAnswers.find((a) => a.slug === p.slug)?.question ?? null, render: (p) => <AnswerPage key={p.slug} slug={p.slug} /> },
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
  useEffect(() => {
    // The reader's own landing effect resumes the last chapter for /bible.
    // Do not override a navigation the reader already completed on mount.
    if (!path.startsWith('/bible/') || window.location.pathname !== path) return
    const destination = readerHref(path + window.location.search + hash)
    if (destination !== path + window.location.search + hash) navigate(destination, { replace: true })
  }, [path, hash])
  const hit = resolve(path)
  const main = useRef<HTMLElement>(null)
  const lastPath = useRef<string | null>(null)
  const title = hit ? hit.title : 'Page not found'

  // The page's own title (set after its data loads) wins over the route's.
  useEffect(() => {
    const custom = metaTitle(path)
    const fallback = routeMetadata(path, String(title))
    if (!custom) applyPageMeta(fallback, false)
    document.title = custom ?? pageTitle(fallback.title)
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = `https://${brand.domain}${path.startsWith('/read/') ? path.replace('/read/', '/bible/') : path}`
    let robots = document.head.querySelector<HTMLMetaElement>('meta[name=robots]')
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots) }
    robots.content = !hit || path === '/account' || path === '/prayer-review' ? 'noindex,follow' : 'index,follow'
  }, [title, path])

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
      <AuthNotice />
      <SaveNotifier />
      <main id="main" ref={main} tabIndex={-1} className="outline-none">
        <Suspense fallback={<div className="min-h-screen" />}>{hit ? hit.route.render(hit.params) : <NotFound />}</Suspense>
        {hit && <MainPageGuide path={path} />}
        {hit && /^\/(?:read|bible)\//.test(path) && <Suspense fallback={null}><ReaderStudyGuide path={path} /></Suspense>}
        {hit && <Suspense fallback={null}><SearchLandingContext path={path} /></Suspense>}
      </main>
      <Footer />
    </ToastProvider>
  )
}
