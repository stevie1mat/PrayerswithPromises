import { SongShare } from '../components/SongShare'
import { ArrowLeft, ArrowRight, Check, Copy, Music4, Quote } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { songs, songBySlug } from '../content'
import { Link } from '../lib/router'

export function SongPage({ slug }: { slug?: string }) {
  const song = slug ? songBySlug(slug) : undefined
  const [copied, setCopied] = useState(false)

  if (!song) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<Music4 aria-hidden />}
          title="That hymn is not in the library"
          body="Try another title from the collection."
          action={<Button href="/songs">All hymns</Button>}
        />
      </Container>
    )
  }

  const index = songs.findIndex((s) => s.slug === song.slug)
  const previous = songs[(index - 1 + songs.length) % songs.length]
  const next = songs[(index + 1) % songs.length]

  const copy = async () => {
    const text = [
      song.title,
      `${song.author}, ${song.year} — public domain`,
      '',
      ...song.verses.flatMap((verse, i) => [
        `${i + 1}. ${verse}`,
        ...(song.refrain ? ['', `Refrain: ${song.refrain}`] : []),
        '',
      ]),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text.trim())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="pb-24">
      <Container className="max-w-[800px] pt-10">
        <Link href="/songs" className="inline-flex items-center gap-1.5 text-[13.5px] text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All hymns
        </Link>
      </Container>

      <Container className="max-w-[800px] pt-8">
        <header className="border-b border-line pb-8 text-center">
          <p className="inline-flex items-center gap-2 font-display text-[12px] font-medium uppercase tracking-[0.16em] text-gold-ink">
            <Music4 className="size-4" aria-hidden /> Hymn
          </p>
          <h1 className="mt-4 text-balance font-display text-[38px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[48px]">{song.title}</h1>
          <p className="mt-2 text-[14px] text-muted">
            {song.author} · {song.year}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {song.themes.map((t) => (
              <span key={t} className="rounded-[6px] bg-wash px-2.5 py-1 text-[11.5px] text-muted">
                {t}
              </span>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={copy}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line-strong bg-card px-3 text-[13px] text-ink hover:bg-wash"
            >
              {copied ? <Check className="size-3.5 text-ok" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
              {copied ? 'Copied' : 'Copy the words'}
            </button>
            <Link
              href={song.scripture.href}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-line-strong bg-card px-3 text-[13px] text-ink hover:bg-wash"
            >
              {song.scripture.ref} <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <SongShare path={`/songs/${song.slug}`} title={song.title} />
        </header>

        <figure className="mt-8 rounded-[14px] border border-gold-tint bg-gold-soft/60 p-5 sm:p-6">
          <figcaption className="flex items-center gap-2 font-display text-[11.5px] font-medium uppercase tracking-[0.14em] text-gold-ink">
            <Quote className="size-3.5" aria-hidden /> The story behind it
          </figcaption>
          <p className="mt-2.5 text-[14.5px] leading-[1.75] text-body">{song.story}</p>
        </figure>

        <article className="reading mt-12 text-[18px]" aria-label={`${song.title} lyrics`}>
          {song.verses.map((verse, i) => (
            <section key={i} className="mb-10">
              <h2 className="mb-2 font-sans text-[10.5px] font-medium uppercase tracking-[0.16em] text-faint">Verse {i + 1}</h2>
              <p className="whitespace-pre-line leading-[1.8]">{verse}</p>
              {song.refrain ? (
                <div className="mt-5 border-l-2 border-gold-tint pl-5">
                  <h2 className="mb-1 font-sans text-[10.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Refrain after verse {i + 1}</h2>
                  <p className="whitespace-pre-line italic leading-[1.8] text-ink/90">{song.refrain}</p>
                </div>
              ) : null}
            </section>
          ))}
        </article>

        <p className="border-t border-line pt-6 text-[12.5px] leading-relaxed text-faint">
          Words in the public domain. Scripture reference: {song.scripture.ref}. Read the passage in the{' '}
          <Link href={song.scripture.href} className="text-flame-ink hover:underline">
            King James Version
          </Link>
          .
        </p>

        <nav aria-label="More hymns" className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link href={`/songs/${previous.slug}`} className="group flex items-center gap-3 rounded-[12px] border border-line bg-card p-4 hover:border-line-strong hover:shadow-card">
            <ArrowLeft className="size-4 shrink-0 text-faint transition-transform group-hover:-translate-x-0.5" aria-hidden />
            <span>
              <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Previous hymn</span>
              <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{previous.title}</span>
            </span>
          </Link>
          <Link href={`/songs/${next.slug}`} className="group flex items-center justify-end gap-3 rounded-[12px] border border-line bg-card p-4 text-right hover:border-line-strong hover:shadow-card">
            <span>
              <span className="block text-[11.5px] uppercase tracking-[0.14em] text-faint">Next hymn</span>
              <span className="mt-0.5 block font-display text-[16px] font-medium text-ink">{next.title}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </nav>
      </Container>
    </div>
  )
}
