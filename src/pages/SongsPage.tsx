import { Music4, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Chip } from '../components/Chip'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { brand, songThemes, songs } from '../content'
import discover from '../discover.json'
import { LanguageLinks } from './SongArchivePages'
import { Link } from '../lib/router'

export function SongsPage() {
  const [query, setQuery] = useState('')
  const [theme, setTheme] = useState<string>('All')

  const channelVisible = discover.channelSongs.filter(song => (theme === 'All' || song.theme === theme) && `${song.title} ${song.nativeTitle} ${song.summary}`.toLowerCase().includes(query.trim().toLowerCase()))
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return songs.filter(
      (song) =>
        (theme === 'All' || song.themes.includes(theme)) &&
        (!q || song.title.toLowerCase().includes(q) || song.author.toLowerCase().includes(q) || song.verses[0].toLowerCase().includes(q)),
    )
  }, [query, theme])

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-14 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Prayers With Promises</p>
              <h1 className="mt-3 text-balance font-display text-[44px] font-medium leading-[1.02] tracking-[-0.035em] text-ink sm:text-[58px]">
                Songs for prayer,
                <br />
                <span className="italic text-flame-ink">words for worship.</span>
              </h1>
            </div>
            <p className="max-w-[420px] text-[15.5px] leading-[1.7] text-muted">
              Browse Malayalam, English and Hindi Christian song lyrics, explore our channel’s Scripture reflections, or read the public-domain hymn collection. No login required.
            </p>
          </div>
        </Container>
      </section>

      <Container className="pt-10">
        <section aria-label="Browse songs by language" className="mb-10"><h2 className="mb-5 font-display text-[28px] text-ink">Christian songs by language</h2><LanguageLinks /></section>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <Chip active={theme === 'All'} onClick={() => setTheme('All')} count={songs.length + discover.channelSongs.length}>
              All
            </Chip>
            {[...new Set([...songThemes, ...discover.channelSongs.map(s => s.theme)])].map((t) => (
              <Chip key={t} active={theme === t} onClick={() => setTheme(t)} count={songs.filter((s) => s.themes.includes(t)).length + discover.channelSongs.filter(s => s.theme === t).length}>
                {t}
              </Chip>
            ))}
          </div>
          <label className="relative block w-full lg:w-[270px]">
            <span className="sr-only">Search songs and hymns</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Song title, Malayalam, hymn or author…"
              className="h-10 w-full rounded-[8px] border border-line-strong bg-card pl-9 pr-3 text-[14px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
            />
          </label>
        </div>

        <section aria-labelledby="channel-songs-title" className="mt-10">
          <Link href="/songs/channel" className="mb-4 inline-block text-[14px] text-flame-ink">All songs from our YouTube channel →</Link><h2 id="channel-songs-title" className="font-display text-[28px] font-medium text-ink">From the Prayers With Promises channel</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{channelVisible.map(song => <Link key={song.slug} href={`/songs/${song.slug}`} className="rounded-[16px] border border-line bg-card p-6 shadow-card hover:border-line-strong"><p className="text-[11.5px] uppercase tracking-[0.12em] text-gold-ink">{song.language} · {song.theme}</p><h3 className="mt-4 font-display text-[23px] font-medium leading-[1.15] text-ink">{song.title}</h3><p lang="ml" className="mt-3 text-[16px] leading-relaxed text-body">{song.nativeTitle}</p><p className="mt-3 text-[14px] leading-relaxed text-muted">{song.summary}</p><p className="mt-4 text-[13px] text-flame-ink">Watch and reflect →</p></Link>)}</div>
          {!channelVisible.length && <p role="status" className="mt-4 text-muted">No channel songs match these filters.</p>}
          <a href={brand.youtube} className="mt-6 inline-block text-[14px] text-flame-ink hover:underline">Explore Malayalam and Hindi songs on YouTube →</a>
        </section>
        <h2 className="mt-14 font-display text-[28px] font-medium text-ink">Public-domain hymns</h2>
        {visible.length === 0 ? (
          <EmptyState
            className="mt-8"
            icon={<Music4 aria-hidden />}
            title="No hymn matches that"
            body="Try a different theme, or search for the first line."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setTheme('All')
                }}
                className="text-[14px] font-medium text-flame-ink hover:underline"
              >
                Show every hymn
              </button>
            }
          />
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((song) => (
              <Link key={song.slug} href={`/songs/${song.slug}`} className="group block h-full">
                <article className="flex h-full flex-col rounded-[16px] border border-line bg-card p-6 shadow-card transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-float">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] uppercase tracking-[0.12em] text-gold-ink">
                      <Music4 className="size-3.5" aria-hidden /> Hymn
                    </span>
                    <span className="rounded-[6px] bg-wash px-2 py-1 text-[11px] text-muted">{song.themes[0]}</span>
                  </div>
                  <h2 className="mt-4 font-display text-[23px] font-medium leading-[1.15] tracking-[-0.02em] text-ink group-hover:text-flame-ink">{song.title}</h2>
                  <p className="mt-1 text-[13px] text-muted">
                    {song.author} · {song.year}
                  </p>
                  <p className="reading-sm mt-4 flex-1 text-[15px] italic leading-relaxed text-body/80">
                    “{song.verses[0].split('\n')[0]}”
                  </p>
                  <p className="mt-4 border-t border-line pt-3 text-[12px] text-faint">{song.scripture.ref}</p>
                </article>
              </Link>
            ))}
          </div>
        )}

        <p className="mt-14 max-w-[720px] border-t border-line pt-6 text-[13px] leading-relaxed text-faint">
          The hymn texts in the collection above are in the public domain. Archive songs on the language pages may have separate rights. Where a hymn has a refrain, it is printed with each verse so the
          page can be read or sung straight through.
        </p>
      </Container>
    </div>
  )
}
