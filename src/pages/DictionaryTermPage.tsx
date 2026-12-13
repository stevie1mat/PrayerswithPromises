import { SearchGuide } from '../components/SearchGuide'
import { ArrowLeft, ArrowRight, BookMarked } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { type BookMeta, loadBooks } from '../bible'
import { Button } from '../components/Button'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { loadDictIndex, loadDictLetter, type DictEntry } from '../study'

const ABBREV: Record<string, string> = {
  Gen: 'genesis',
  Ex: 'exodus',
  Exod: 'exodus',
  Lev: 'leviticus',
  Num: 'numbers',
  Deut: 'deuteronomy',
  Josh: 'joshua',
  Judg: 'judges',
  Ruth: 'ruth',
  '1 Sam': '1-samuel',
  '2 Sam': '2-samuel',
  '1 Kings': '1-kings',
  '2 Kings': '2-kings',
  '1 Chr': '1-chronicles',
  '2 Chr': '2-chronicles',
  Ezra: 'ezra',
  Neh: 'nehemiah',
  Esth: 'esther',
  Job: 'job',
  Ps: 'psalms',
  Prov: 'proverbs',
  Eccl: 'ecclesiastes',
  Song: 'song-of-solomon',
  Isa: 'isaiah',
  Jer: 'jeremiah',
  Lam: 'lamentations',
  Ezek: 'ezekiel',
  Dan: 'daniel',
  Hos: 'hosea',
  Joel: 'joel',
  Amos: 'amos',
  Obad: 'obadiah',
  Jonah: 'jonah',
  Mic: 'micah',
  Nah: 'nahum',
  Hab: 'habakkuk',
  Zeph: 'zephaniah',
  Hag: 'haggai',
  Zech: 'zechariah',
  Mal: 'malachi',
  Matt: 'matthew',
  Mark: 'mark',
  Luke: 'luke',
  John: 'john',
  Acts: 'acts',
  Rom: 'romans',
  '1 Cor': '1-corinthians',
  '2 Cor': '2-corinthians',
  Gal: 'galatians',
  Eph: 'ephesians',
  Phil: 'philippians',
  Col: 'colossians',
  '1 Thess': '1-thessalonians',
  '2 Thess': '2-thessalonians',
  '1 Tim': '1-timothy',
  '2 Tim': '2-timothy',
  Titus: 'titus',
  Philem: 'philemon',
  Heb: 'hebrews',
  James: 'james',
  '1 Pet': '1-peter',
  '2 Pet': '2-peter',
  '1 John': '1-john',
  '2 John': '2-john',
  '3 John': '3-john',
  Jude: 'jude',
  Rev: 'revelation',
}

const names = Object.keys(ABBREV)
  .sort((a, b) => b.length - a.length)
  .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

/** Link the Scripture references inside a dictionary entry to the reader. */
function linkify(body: string, counts: Map<string, number>): ReactNode[] {
  const re = new RegExp(`\\b(${names.join('|')})\\.?\\s+(\\d+):(\\d+)`, 'g')
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of body.matchAll(re)) {
    const [full, name, chapterText, verseText] = m
    const book = ABBREV[name]
    const chapter = Number(chapterText)
    const verse = Number(verseText)
    const max = book ? counts.get(book) : undefined
    if (!book || !max || chapter < 1 || chapter > max || m.index == null) continue
    if (m.index > last) out.push(body.slice(last, m.index))
    out.push(
      <Link
        key={`ref-${i++}`}
        href={`/bible/${book}/${chapter}#v${verse}`}
        className="rounded-[2px] text-flame-ink underline decoration-flame-tint underline-offset-2 hover:decoration-flame-ink"
      >
        {full}
      </Link>,
    )
    last = m.index + full.length
  }
  if (last < body.length) out.push(body.slice(last))
  return out
}

type Data = { entry: DictEntry; related: DictEntry[]; counts: Map<string, number> }

function capitalise(key: string) {
  return key.replace(/(^|[\s-])([a-z])/g, (_match: string, space: string, letter: string) => space + letter.toUpperCase())
}

export function DictionaryTermPage({ slug = '' }: { slug?: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [missing, setMissing] = useState(false)

  usePageMeta({
    title: data?.entry.term ?? 'Bible dictionary',
    description: data?.entry.body.slice(0, 158) ?? 'A Bible dictionary entry from Easton, with links to the verses it mentions.',
    path: `/dictionary/${encodeURIComponent(slug)}`,
    jsonLd: data
      ? {
          '@context': 'https://schema.org',
          '@type': 'DefinedTerm',
          name: data.entry.term,
          description: data.entry.body.slice(0, 300),
          inDefinedTermSet: { '@type': 'DefinedTermSet', name: "Easton's Bible Dictionary" },
        }
      : undefined,
  })

  useEffect(() => {
    let alive = true
    setData(null)
    setMissing(false)
    const key = slug.trim().toLowerCase()
    Promise.all([loadDictIndex(), loadBooks()])
      .then(async ([index, books]) => {
        const letter = index[key]
        if (!letter) {
          if (alive) setMissing(true)
          return
        }
        const entries = await loadDictLetter(letter)
        const list = Object.values(entries).sort((a, b) => a.term.localeCompare(b.term))
        const at = list.findIndex((e) => e.term.toLowerCase() === key)
        if (at === -1) {
          if (alive) setMissing(true)
          return
        }
        const related = [...list.slice(Math.max(0, at - 4), at), ...list.slice(at + 1, at + 5)]
        const counts = new Map<string, number>((books as BookMeta[]).map((b) => [b.id, b.chapters.length]))
        if (alive) setData({ entry: list[at], related, counts })
      })
      .catch(() => alive && setMissing(true))
    return () => {
      alive = false
    }
  }, [slug])

  if (missing) {
    return (
      <Container className="py-24">
        <EmptyState
          icon={<BookMarked aria-hidden />}
          title="That entry is not here"
          body="Search the dictionary for a person, place or word."
          action={<Button href="/dictionary">Open the dictionary</Button>}
        />
      </Container>
    )
  }

  if (!data) {
    return (
      <Container className="max-w-[820px] py-14 sm:py-20">
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton mt-5 h-12 w-1/2 rounded" />
        <div className="mt-8 flex flex-col gap-3">
          <div className="skeleton h-5 rounded" />
          <div className="skeleton h-5 rounded" />
          <div className="skeleton h-5 w-5/6 rounded" />
          <div className="skeleton h-5 w-4/6 rounded" />
        </div>
      </Container>
    )
  }

  const { entry, related, counts } = data

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="max-w-[820px] py-12 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12.5px] text-faint">
            <Link href="/dictionary" className="rounded-[6px] hover:text-ink">
              Bible dictionary
            </Link>
            <span aria-hidden>/</span>
            <span>{entry.term.charAt(0).toUpperCase()}</span>
          </nav>
          <p className="mt-6 font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Easton's Bible Dictionary</p>
          <h1 className="mt-2 text-balance font-display text-[42px] font-medium leading-[1.05] tracking-[-0.035em] text-ink sm:text-[54px]">
            {entry.term}
          </h1>
        </Container>
      </section>

      <Container className="max-w-[820px] pt-10">
        <article className="prose-page text-[16.5px] leading-[1.85] text-body">
          <p>{linkify(entry.body, counts)}</p>
        </article>

        <SearchGuide path={`/dictionary/${encodeURIComponent(slug)}`} />

        <div className="mt-8 flex flex-wrap gap-2 border-t border-line pt-6">
          <Button href="/bible" size="md">
            Read the Bible
          </Button>
          <Button href="/dictionary" size="md" variant="outline">
            All entries
          </Button>
        </div>

        {related.length > 0 ? (
          <section className="mt-12" aria-labelledby="nearby">
            <h2 id="nearby" className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink">
              Nearby in the dictionary
            </h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {related.map((e) => (
                <Link
                  key={e.term}
                  href={`/dictionary/${encodeURIComponent(e.term.toLowerCase())}`}
                  className="group flex items-center justify-between gap-3 rounded-[10px] border border-line bg-card px-4 py-3 transition-colors hover:border-line-strong hover:bg-wash"
                >
                  <span className="font-display text-[15px] font-medium text-ink group-hover:text-flame-ink">{capitalise(e.term)}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <div className="mt-12 flex flex-col items-start gap-3 rounded-[14px] border border-line bg-wash p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] leading-relaxed text-muted">
            From Easton's Bible Dictionary (1897), in the public domain. Words are linked to the King James text.
          </p>
          <Link href="/dictionary" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-flame-ink hover:underline">
            <ArrowLeft className="size-3.5" aria-hidden /> Back to A–Z
          </Link>
        </div>
      </Container>
    </div>
  )
}
