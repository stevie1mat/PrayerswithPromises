import { renderToString } from 'react-dom/server'
import { AccountProvider } from '../src/lib/account'
import { Home } from '../src/pages/Home'
import { Nav } from '../src/sections/Nav'
import { Footer } from '../src/sections/Footer'

// Build-time render only: no account requests or browser-saved data are read.
export function renderHome() {
  return renderToString(<AccountProvider><Nav /><main id="main"><Home /></main><Footer /></AccountProvider>)
}

import { SongLanguageView, ArchiveSongView } from '../src/pages/SongArchivePages'
import type { SongLanguage, ArchiveSong, ArchiveSongMeta } from '../src/songCatalog'
const shell = (children: React.ReactNode) => renderToString(<AccountProvider><Nav /><main id="main">{children}</main><Footer /></AccountProvider>)
export function renderSongLanguage(language: SongLanguage, items: ArchiveSongMeta[], page: number) {
 return shell(<SongLanguageView language={language} items={items} page={page} onQuery={() => {}} />)
}
export function renderArchiveSong(song: ArchiveSong, related: ArchiveSongMeta[]) {
 return shell(<ArchiveSongView song={song} related={related} />)
}

import { ChannelSongsView } from '../src/pages/ChannelSongsPage'
import { ChannelSongPage } from '../src/pages/ChannelSongPage'
export const renderChannelSongs = () => shell(<ChannelSongsView />)
export const renderChannelCompanion = (slug: string) => shell(<ChannelSongPage slug={slug} />)

import { PolicyView } from '../src/pages/PolicyPage'
import { AboutPage } from '../src/pages/AboutPage'
import type { PolicyKind } from '../src/policies'
export const renderPolicy = (kind: PolicyKind) => shell(<PolicyView kind={kind} />)
export const renderAbout = () => shell(<AboutPage />)

import { SearchGuide } from '../src/components/SearchGuide'
export const renderSearchGuide = (path: string) => renderToString(<SearchGuide path={path} />)

import { SearchLandingContext } from '../src/components/SearchLandingContext'
export const renderSearchLandingContext = (path: string) => renderToString(<SearchLandingContext path={path} />)

import { SongsPage } from '../src/pages/SongsPage'
export const renderSongs = () => shell(<SongsPage />)

export const renderFooter = () => renderToString(<Footer />)

import { PrayersPage, PrayerPage } from '../src/pages/PrayerPages'
export const renderPrayers = (topicSlug?: string) => shell(<PrayersPage slug={topicSlug} />)
export const renderPrayer = (slug: string) => shell(<PrayerPage slug={slug} />)

import { MainPageGuide } from '../src/components/MainPageGuide'
export const renderMainGuide = (path: string) => renderToString(<MainPageGuide path={path} />)

import { QuizzesPage } from '../src/pages/QuizzesPage'
import { DevotionsPage } from '../src/pages/DevotionsPage'
import { KidsPage } from '../src/pages/KidsPage'
import { ActivitiesPage } from '../src/pages/ActivitiesPage'
import { StudiesPage } from '../src/pages/StudyPages'
import { AnswersPage } from '../src/pages/AnswerPages'
import { PlansPage } from '../src/pages/PlansPage'
export function renderMainCollection(path: string) {
  const views: Record<string, React.ReactNode> = { '/quizzes': <QuizzesPage />, '/devotions': <DevotionsPage />, '/kids': <KidsPage />, '/activities': <ActivitiesPage />, '/studies': <StudiesPage />, '/answers': <AnswersPage />, '/plans': <PlansPage /> }
  return views[path] ? shell(views[path]) : undefined
}
