import { ChevronDown, Compass, MapPin, Search, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { Modal } from '../components/Modal'
import { Segmented } from '../components/Segmented'
import { cx } from '../lib/cx'
import { commentaryText } from '../lib/commentaryText'
import {
  COMMENTARY_SOURCES,
  type CommentarySource,
  type CommentaryUnit,
  type DictEntry,
  type HarmonyEvent,
  type Person,
  type Place,
  type Question,
  type StudyEvent,
  type StudyIntro,
  type Xref,
  coversChapter,
  hrefForRef,
  loadCommentary,
  loadEvents,
  loadHarmony,
  loadIntros,
  loadPeople,
  loadPlaces,
  loadQuestions,
  loadXrefs,
  lookupWord,
  refLabel,
} from '../study'

/*
  The Study tab: book introduction, the people and places the chapter names,
  where it sits on the timeline, Matthew Henry / JFB in a source switch,
  cross references, study questions, a dictionary lookup and, for the
  Gospels, the harmony of the accounts.
*/

const sourceOptions = COMMENTARY_SOURCES.map((s) => ({ value: s.id, label: s.short }))

function Section({
  title,
  meta,
  children,
  defaultOpen = false,
}: {
  title: string
  meta?: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details open={defaultOpen} className="group rounded-[10px] border border-line bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2.5 py-2 font-display text-[12px] font-medium text-ink marker:hidden">
        <ChevronDown className="size-3.5 shrink-0 text-faint transition-transform group-open:rotate-0 -rotate-90" aria-hidden />
        <span className="flex-1">{title}</span>
        {meta ? <span className="text-[11px] font-normal tabular-nums text-faint">{meta}</span> : null}
      </summary>
      <div className="border-t border-line px-2.5 py-2.5">{children}</div>
    </details>
  )
}

const unitLabel = (unit: CommentaryUnit) =>
  unit.from === 0 ? 'Chapter overview' : unit.to === unit.from ? `v. ${unit.from}` : `v. ${unit.from}–${unit.to}`

export function StudyPanel({
  bookId,
  chapter,
  selectedVerse,
  onJump,
  onLocate,
}: {
  bookId: string
  chapter: number
  selectedVerse: number | null
  onJump: (href: string) => void
  onLocate: (place: string) => void
}) {
  const [intro, setIntro] = useState<StudyIntro | null>(null)
  const [events, setEvents] = useState<StudyEvent[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [places, setPlaces] = useState<Place[]>([])
  const [xrefs, setXrefs] = useState<Record<string, Xref[]>>({})
  const [questions, setQuestions] = useState<Question[]>([])
  const [harmony, setHarmony] = useState<HarmonyEvent[]>([])
  const [source, setSource] = useState<CommentarySource>('henry')
  const [units, setUnits] = useState<CommentaryUnit[] | null>(null)
  const [entry, setEntry] = useState<DictEntry | { term: string; body: string } | null>(null)
  const [word, setWord] = useState('')
  const [looking, setLooking] = useState(false)
  const [showAllPeople, setShowAllPeople] = useState(false)
  const [showAllRefs, setShowAllRefs] = useState(false)

  useEffect(() => {
    let alive = true
    setIntro(null)
    setPeople([])
    setPlaces([])
    setXrefs({})
    setQuestions([])
    setShowAllPeople(false)
    setShowAllRefs(false)
    Promise.all([loadIntros(), loadXrefs(bookId), loadPlaces(bookId), loadPeople(bookId), loadQuestions(bookId)])
      .then(([intros, refs, placeData, peopleData, questionData]) => {
        if (!alive) return
        setIntro(intros[bookId] ?? null)
        setXrefs(refs.chapters[String(chapter)] ?? {})
        setPlaces(placeData.chapters[String(chapter)]?.places ?? [])
        setPeople(peopleData.chapters[String(chapter)]?.people ?? [])
        setQuestions(questionData.chapters[String(chapter)] ?? [])
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [bookId, chapter])

  useEffect(() => {
    let alive = true
    Promise.all([loadEvents(), loadHarmony()])
      .then(([timeline, hymns]) => {
        if (!alive) return
        setEvents(timeline.filter((e) => e.refs.some((r) => coversChapter(r, bookId, chapter))).slice(0, 4))
        setHarmony(hymns.filter((h) => h.refs.some((r) => coversChapter(r, bookId, chapter))))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [bookId, chapter])

  useEffect(() => {
    let alive = true
    setUnits(null)
    loadCommentary(source, bookId, chapter).then((data) => {
      if (alive) setUnits(data.units)
    })
    return () => {
      alive = false
    }
  }, [source, bookId, chapter])

  const visibleUnits = useMemo(() => {
    if (!units) return []
    if (!selectedVerse) return units
    const onVerse = units.filter((u) => u.from > 0 && selectedVerse >= u.from && selectedVerse <= u.to)
    const overview = units.filter((u) => u.from === 0)
    return [...overview, ...onVerse]
  }, [units, selectedVerse])

  const openWord = async (term: string) => {
    setLooking(true)
    const found = await lookupWord(term)
    setLooking(false)
    if (found) setEntry(found)
    else {
      const person = people.find((p) => p.name.toLowerCase() === term.toLowerCase())
      setEntry({ term, body: person?.description ?? `No dictionary entry for “${term}”.` })
    }
  }

  const verseRefs = selectedVerse ? xrefs[String(selectedVerse)] ?? [] : []
  const refGroups = Object.entries(xrefs).sort((a, b) => Number(a[0]) - Number(b[0]))
  const totalRefs = refGroups.reduce((n, [, list]) => n + list.length, 0)
  const shownPeople = showAllPeople ? people : people.slice(0, 6)

  return (
    <div className="flex flex-col gap-2">
      {intro ? (
        <div className="rounded-[10px] border border-line bg-card p-2.5">
          <p className="text-[11px] uppercase tracking-[0.12em] text-faint">{intro.genre}</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-ink">{intro.setting}</p>
          <p className="mt-1.5 text-[11.5px] text-faint">
            {intro.author} · {intro.date}
          </p>
          <details className="mt-1.5">
            <summary className="cursor-pointer list-none text-[11.5px] font-medium text-flame-ink marker:hidden">Overview</summary>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">{intro.overview}</p>
            <p className="mt-1 text-[11px] text-faint">Themes: {intro.themes.join(', ')}</p>
          </details>
        </div>
      ) : null}

      {events.length ? (
        <Section title="On the timeline" meta={String(events.length)} defaultOpen>
          <ol className="flex flex-col gap-2">
            {events.map((e) => (
              <li key={e.id} className="border-l-2 border-flame-tint pl-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-flame-ink">{e.date}</p>
                <p className="font-display text-[12.5px] font-medium leading-snug text-ink">{e.title}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{e.summary}</p>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {people.length ? (
        <Section title="People" meta={String(people.length)} defaultOpen>
          <ul className="flex flex-col gap-1.5">
            {shownPeople.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => void openWord(p.name)}
                  className="w-full rounded-[6px] px-1 py-0.5 text-left transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong"
                >
                  <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                    <Users className="size-3 shrink-0 text-faint" aria-hidden />
                    {p.name}
                  </span>
                  <span className="mt-0.5 block pl-4.5 text-[11.5px] leading-snug text-muted">{p.description}</span>
                </button>
              </li>
            ))}
          </ul>
          {people.length > 6 ? (
            <button
              type="button"
              onClick={() => setShowAllPeople((v) => !v)}
              className="mt-1.5 text-[11.5px] font-medium text-flame-ink hover:underline"
            >
              {showAllPeople ? 'Show fewer' : `Show all ${people.length}`}
            </button>
          ) : null}
        </Section>
      ) : null}

      {places.length ? (
        <Section title="Places" meta={String(places.length)} defaultOpen>
          <ul className="flex flex-wrap gap-1">
            {places.map((p) => (
              <li key={p.name}>
                <button
                  type="button"
                  onClick={() => onLocate(p.name)}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-wash px-2 py-1 text-[11.5px] text-ink transition-colors hover:border-flame-tint hover:bg-flame-soft hover:text-flame-ink focus-visible:outline-2 focus-visible:outline-flame-strong"
                  title={`${p.type}${p.approximate ? ' · approximate location' : ''} — show on the map`}
                >
                  <MapPin className="size-3 text-faint" aria-hidden />
                  {p.name}
                  {p.approximate ? <span className="text-faint">?</span> : null}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onLocate('')} className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-flame-ink hover:underline">
            <Compass className="size-3" aria-hidden /> Open the map
          </button>
        </Section>
      ) : null}

      <Section title="Commentary" defaultOpen>
        <div className="mb-2 flex items-center justify-between gap-1">
          <Segmented options={sourceOptions} value={source} onChange={setSource} label="Commentary source" size="xs" tone="white" />
          <span className="text-[10.5px] text-faint">public domain</span>
        </div>
        {units === null ? (
          <div className="flex flex-col gap-1.5">
            <div className="skeleton h-3 w-full rounded" />
            <div className="skeleton h-3 w-4/5 rounded" />
          </div>
        ) : visibleUnits.length ? (
          <div className="flex flex-col gap-2.5">
            {visibleUnits.map((unit, i) => (
              <div key={`${unit.from}-${i}`}>
                <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-faint">{unitLabel(unit)}</p>
                <div className="study-prose mt-0.5 whitespace-pre-line text-[12.5px] leading-[1.6] text-body">
                  {commentaryText(unit.text)}
                </div>
              </div>
            ))}
            {selectedVerse ? (
              <p className="text-[11px] text-faint">Showing the note on verse {selectedVerse}. Select the verse again to clear.</p>
            ) : null}
          </div>
        ) : (
          <p className="text-[12px] text-muted">
            {source === 'henry' ? 'Matthew Henry has no note on this chapter.' : 'JFB has no note on this chapter.'}
          </p>
        )}
      </Section>

      <Section title="Cross references" meta={String(totalRefs)} defaultOpen={Boolean(selectedVerse)}>
        {verseRefs.length ? (
          <ul className="flex flex-col gap-1">
            {verseRefs.map((x) => {
              const href = hrefForRef(x.to)
              return (
                <li key={`${x.to}-${x.votes}`}>
                  <button
                    type="button"
                    disabled={!href}
                    onClick={() => href && onJump(href)}
                    className="flex w-full items-center justify-between gap-2 rounded-[6px] px-1 py-1 text-left text-[12px] text-ink transition-colors hover:bg-wash disabled:opacity-50"
                  >
                    <span className="min-w-0 truncate">{refLabel(x.to)}</span>
                    <span className="shrink-0 text-[10.5px] tabular-nums text-faint">{x.votes} votes</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : refGroups.length ? (
          <>
            <ul className="flex flex-col">
              {(showAllRefs ? refGroups : refGroups.slice(0, 5)).map(([verse, list]) => (
                <li key={verse}>
                  <details className="group/ref">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-[6px] px-1 py-1 text-[12px] text-ink marker:hidden hover:bg-wash">
                      <span className="font-medium">Verse {verse}</span>
                      <span className="text-[10.5px] text-faint">{list.length} refs</span>
                    </summary>
                    <ul className="mb-1 ml-2 flex flex-col border-l border-line pl-2">
                      {list.map((x) => {
                        const href = hrefForRef(x.to)
                        return (
                          <li key={x.to}>
                            <button
                              type="button"
                              disabled={!href}
                              onClick={() => href && onJump(href)}
                              className="block w-full truncate rounded-[5px] px-1 py-[3px] text-left text-[11.5px] text-muted hover:bg-wash hover:text-ink"
                            >
                              {refLabel(x.to)}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
            {refGroups.length > 5 ? (
              <button type="button" onClick={() => setShowAllRefs((v) => !v)} className="mt-1.5 text-[11.5px] font-medium text-flame-ink hover:underline">
                {showAllRefs ? 'Show fewer verses' : `All ${refGroups.length} verses`}
              </button>
            ) : null}
          </>
        ) : (
          <p className="text-[12px] text-muted">No cross references for this chapter.</p>
        )}
      </Section>

      {questions.length ? (
        <Section title="Questions" meta={String(questions.length)}>
          <ol className="flex flex-col gap-2">
            {questions.map((q) => (
              <li key={q.q}>
                <p className="text-[12.5px] font-medium leading-snug text-ink">{q.q}</p>
                <details className="mt-0.5">
                  <summary className="cursor-pointer list-none text-[11px] font-medium text-flame-ink marker:hidden">Answer</summary>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{q.a}</p>
                </details>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {harmony.length ? (
        <Section title="Harmony of the Gospels" meta={String(harmony.length)}>
          <ul className="flex flex-col gap-2">
            {harmony.map((h) => (
              <li key={h.title}>
                <p className="text-[12.5px] font-medium leading-snug text-ink">{h.title}</p>
                <ul className="mt-0.5 flex flex-wrap gap-1">
                  {h.refs.map((ref) => {
                    const href = hrefForRef(ref)
                    return (
                      <li key={ref}>
                        <button
                          type="button"
                          disabled={!href}
                          onClick={() => href && onJump(href)}
                          className={cx(
                            'rounded-full border border-line px-1.5 py-0.5 text-[10.5px] transition-colors hover:border-flame-tint hover:bg-flame-soft hover:text-flame-ink',
                            coversChapter(ref, bookId, chapter) ? 'border-flame-tint bg-flame-soft text-flame-ink' : 'text-muted',
                          )}
                        >
                          {refLabel(ref)}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title="Word study">
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            const term = word.trim()
            if (term) void openWord(term)
          }}
        >
          <label className="relative flex-1">
            <span className="sr-only">Look up a word</span>
            <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-faint" aria-hidden />
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Mercy, altar, shekel…"
              className="h-9 w-full rounded-[7px] border border-line-strong bg-card pl-7 pr-2 text-[12px] text-ink placeholder:text-[#8b8b95] focus:border-flame-strong focus:outline-none focus:ring-2 focus:ring-flame/20"
            />
          </label>
          <button
            type="submit"
            disabled={looking}
            className="h-9 shrink-0 rounded-[7px] bg-flame-strong px-2.5 font-display text-[12px] font-medium text-white transition-colors hover:bg-flame-hover disabled:opacity-50"
          >
            Look up
          </button>
        </form>
        <p className="mt-1.5 text-[11px] leading-relaxed text-faint">Easton's Bible Dictionary (1897), public domain.</p>
      </Section>

      <details className="rounded-[10px] border border-line bg-card px-2.5 py-2">
        <summary className="cursor-pointer list-none text-[11.5px] font-medium text-muted marker:hidden">Sources & licences</summary>
        <ul className="mt-1.5 flex flex-col gap-1 text-[11px] leading-relaxed text-faint">
          <li>Cross references: OpenBible.info, CC BY 4.0.</li>
          <li>Commentary: Matthew Henry and Jamieson-Fausset-Brown, public domain, via the HelloAO Bible API.</li>
          <li>People: STEPBible TIPNR, CC BY 4.0. Places: OpenBible Bible Geocoding, CC BY 4.0.</li>
          <li>Dictionary: Easton's Bible Dictionary (1897), public domain.</li>
          <li>Book introductions, timeline, harmony and questions: written for Prayers With Promises.</li>
        </ul>
      </details>

      <Modal open={Boolean(entry)} onClose={() => setEntry(null)} title={entry?.term ?? ''} className="max-w-[520px]">
        <p className="text-[10.5px] uppercase tracking-[0.12em] text-faint">Easton's Bible Dictionary</p>
        <p className="mt-2 text-[14px] leading-relaxed text-body">{entry?.body}</p>
      </Modal>
    </div>
  )
}
