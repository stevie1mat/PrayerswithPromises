import { brand } from '../content'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Compass, MapPin, RotateCcw, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { Chip } from '../components/Chip'
import { Container } from '../components/Container'
import { EmptyState } from '../components/EmptyState'
import { cx } from '../lib/cx'
import {
  addBaseMap,
  BASE_REGION_NAMES,
  escapeHtml,
  HOLY_LAND,
  HOLY_LAND_BOUNDS,
  KIND_COLORS,
  SITUATION_ZOOM,
  placeKind,
  type PlaceKind,
} from '../lib/geo'
import { usePageMeta } from '../lib/meta'
import { Link, useLocation } from '../lib/router'

/*
  /map — every place the study data names, on one map. Filter by book, by
  kind of place, or by name. The map uses Natural Earth coastlines and
  rivers and OpenBible geocoding, so it needs no tile server or API key.
*/

type MapPlace = { name: string; type: string; lonlat: string; approximate: boolean; count: number; refs: string[] }
type PlaceIndex = { books: { id: string; name: string }[]; places: MapPlace[] }

type Group = 'all' | PlaceKind

/* At the wide view only these places carry labels. A book filter or a
   search names every place in the result. */
const MAJOR_PLACES = new Set([
  'Jerusalem',
  'Nazareth',
  'Jericho',
  'Damascus',
  'Tyre',
  'Sidon',
  'Antioch',
  'Ephesus',
  'Corinth',
  'Athens',
  'Philippi',
  'Thessalonica',
  'Rome',
  'Alexandria',
  'Babylon',
  'Nineveh',
  'Ur',
  'Haran',
  'Sinai',
])

/* Shift the labels that would otherwise sit on top of each other around
   Jerusalem and the coast. */
const LABEL_OFFSETS: Record<string, { offset: [number, number]; direction: 'right' | 'left' }> = {
  Jerusalem: { offset: [9, -8], direction: 'right' },
  Jericho: { offset: [9, 4], direction: 'right' },
  Nazareth: { offset: [-7, -7], direction: 'left' },
  Damascus: { offset: [9, 0], direction: 'right' },
  Tyre: { offset: [-8, 0], direction: 'left' },
  Sidon: { offset: [-8, 0], direction: 'left' },
}

type LabelEntry = { place: MapPlace; marker: L.CircleMarker; at: L.LatLngTuple; kind: PlaceKind; major: boolean }

/* Put the important names first, then skip any label that would land on one
   already placed. Skipped places keep their hover label and list entry. */
function drawLabels(instance: L.Map, entries: LabelEntry[], detailed: boolean) {
  const size = instance.getSize()
  const placed: { left: number; top: number; right: number; bottom: number }[] = []
  const ordered = [...entries].sort(
    (a, b) => Number(b.major) - Number(a.major) || b.place.count - a.place.count || a.place.name.localeCompare(b.place.name),
  )

  for (const entry of ordered) {
    const isRegion = entry.kind === 'region'
    const baseRegion = isRegion && BASE_REGION_NAMES.has(entry.place.name)
    const show = isRegion ? !baseRegion && detailed : detailed || entry.major
    if (!show) continue

    const point = instance.latLngToContainerPoint(entry.at)
    const shift = LABEL_OFFSETS[entry.place.name]
    const direction = isRegion ? 'center' : shift?.direction ?? 'right'
    const dx = isRegion ? 0 : shift?.offset[0] ?? 7
    const dy = isRegion ? 0 : shift?.offset[1] ?? 0
    const width = isRegion ? entry.place.name.length * 6.4 + 8 : entry.place.name.length * 5.6 + 8
    const height = 16
    const left = direction === 'center' ? point.x - width / 2 : direction === 'right' ? point.x + dx : point.x + dx - width
    const top = point.y + dy - height / 2

    if (left < 2 || top < 2 || left + width > size.x - 2 || top + height > size.y - 2) continue
    const hits = placed.some(
      (box) => left < box.right + 2 && left + width > box.left - 2 && top < box.bottom + 2 && top + height > box.top - 2,
    )
    if (hits) continue

    entry.marker.bindTooltip(entry.place.name, {
      permanent: true,
      direction,
      offset: isRegion ? [0, 0] : [dx, dy],
      className: isRegion ? 'bible-region-label' : 'bible-place-label',
      opacity: 1,
    })
    placed.push({ left, top, right: left + width, bottom: top + height })
  }
}

const groups: { id: Group; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'settlement', label: 'Towns' },
  { id: 'region', label: 'Regions' },
  { id: 'water', label: 'Water' },
  { id: 'land', label: 'Land' },
  { id: 'other', label: 'Other' },
]

function popupHtml(place: MapPlace, names: Map<string, string>) {
  const links = place.refs
    .slice(0, 8)
    .map((ref) => {
      const [book, chapter] = ref.split(':')
      return `<a href="/read/${book}/${chapter}" class="map-popup-link">${escapeHtml(names.get(book!) ?? book!)} ${chapter}</a>`
    })
    .join('')
  const more = place.count > 8 ? `<span class="map-popup-more">+${place.count - 8} more</span>` : ''
  return `<div class="map-popup">
    <p class="map-popup-title">${escapeHtml(place.name)}</p>
    <p class="map-popup-meta">${escapeHtml(place.type)}${place.approximate ? ' · approximate' : ''}</p>
    <p class="map-popup-count">Appears in ${place.count} chapter${place.count === 1 ? '' : 's'}</p>
    <div class="map-popup-links">${links}${more}</div>
  </div>`
}

export function MapPage() {
  const { search } = useLocation()
  const [data, setData] = useState<PlaceIndex | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [book, setBook] = useState(() => new URLSearchParams(search).get('book') ?? 'all')
  const [group, setGroup] = useState<Group>('all')
  const [selected, setSelected] = useState<string | null>(null)

  const holder = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const pins = useRef<L.LayerGroup | null>(null)
  const markers = useRef(new Map<string, L.CircleMarker>())

  usePageMeta({
    title: 'Bible map',
    description:
      'A free Bible map of 1,099 places named in Scripture, from Genesis to Revelation. Search a place, filter by book or by kind, and open the chapters where it appears.',
    path: '/map',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Bible map',
      description: '1,099 places named in the Bible, on one map.',
      url: `https://${brand.domain}/map`,
    },
  })

  useEffect(() => {
    let alive = true
    fetch('/geo/places.json')
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json() as Promise<PlaceIndex>
      })
      .then((next) => alive && setData(next))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!holder.current || map.current) return
    const instance = L.map(holder.current, {
      center: HOLY_LAND,
      zoom: 5,
      minZoom: 3,
      maxZoom: 13,
      zoomSnap: 0.5,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: true,
      scrollWheelZoom: false,
      zoomAnimation: false,
    })
    L.control.zoom({ position: 'bottomright' }).addTo(instance)
    L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 90 }).addTo(instance)
    pins.current = L.layerGroup().addTo(instance)
    map.current = instance
    void addBaseMap(instance)

    const resize = new ResizeObserver(() => instance.invalidateSize())
    resize.observe(holder.current)
    return () => {
      resize.disconnect()
      instance.remove()
      map.current = null
      pins.current = null
      markers.current.clear()
    }
  }, [])

  const places = data?.places ?? []
  const names = useMemo(() => new Map((data?.books ?? []).map((b) => [b.id, b.name])), [data])

  useEffect(() => {
    if (!data || book === 'all') return
    if (!data.books.some((b) => b.id === book)) setBook('all')
  }, [data, book])

  const counts = useMemo(() => {
    const map = new Map<Group, number>()
    for (const place of places) {
      const kind = placeKind(place.type)
      map.set(kind, (map.get(kind) ?? 0) + 1)
    }
    return map
  }, [places])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return places.filter((place) => {
      if (book !== 'all' && !place.refs.some((ref) => ref.startsWith(`${book}:`))) return false
      if (group !== 'all' && placeKind(place.type) !== group) return false
      return !q || place.name.toLowerCase().includes(q)
    })
  }, [places, book, group, query])

  const listed = useMemo(
    () => [...filtered].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    [filtered],
  )
  const shown = listed.slice(0, 150)
  const hasFilter = book !== 'all' || group !== 'all' || query.trim() !== ''
  const activeBook = book === 'all' ? null : data?.books.find((b) => b.id === book)

  useEffect(() => {
    const instance = map.current
    const layer = pins.current
    if (!instance || !layer) return
    layer.clearLayers()
    markers.current.clear()
    const bounds: L.LatLngTuple[] = []
    const entries: LabelEntry[] = []
    const detailed = filtered.length <= 150 || group === 'region'

    for (const place of filtered) {
      const [lon, lat] = place.lonlat.split(',').map(Number)
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
      const kind = placeKind(place.type)
      const at: L.LatLngTuple = [lat!, lon!]
      bounds.push(at)

      const major = MAJOR_PLACES.has(place.name)
      const marker =
        kind === 'region'
          ? L.circleMarker(at, { radius: 0, opacity: 0, fillOpacity: 0 })
          : L.circleMarker(at, {
              radius: detailed
                ? place.count > 80
                  ? 7
                  : place.count > 15
                    ? 5.5
                    : 4.5
                : place.count > 80
                  ? 6
                  : place.count > 25
                    ? 4
                    : 2.5,
              color: '#fffdf8',
              weight: detailed ? 1.4 : 1,
              fillColor: KIND_COLORS[kind],
              fillOpacity: place.approximate ? (detailed ? 0.5 : 0.3) : detailed ? 0.95 : place.count > 25 ? 0.9 : 0.55,
              dashArray: place.approximate ? '2 3' : undefined,
            })

      marker.bindTooltip(place.name, { direction: 'top', className: 'bible-hover-label' })
      marker.bindPopup(popupHtml(place, names), { className: 'bible-popup', maxWidth: 300 })
      marker.addTo(layer)
      markers.current.set(place.name, marker)
      entries.push({ place, marker, at, kind, major })
    }

    if (hasFilter && bounds.length) {
      const placeBounds = L.latLngBounds(bounds)
      if (bounds.length === 1) instance.setView(bounds[0]!, 8)
      else if (bounds.length > 1 && HOLY_LAND_BOUNDS.contains(placeBounds))
        instance.fitBounds(HOLY_LAND_BOUNDS, { padding: [24, 24] })
      else instance.fitBounds(placeBounds.pad(0.22), { maxZoom: 8 })
    } else {
      instance.setView(HOLY_LAND, SITUATION_ZOOM)
    }
    drawLabels(instance, entries, detailed)
    // `names` is stable for a data set; filters decide the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, hasFilter, group])

  useEffect(() => {
    if (!selected || !map.current) return
    const marker = markers.current.get(selected)
    if (!marker) return
    map.current.flyTo(marker.getLatLng(), Math.max(map.current.getZoom(), 8), { duration: 0.55 })
    marker.openPopup()
  }, [selected])

  const reset = () => {
    setBook('all')
    setGroup('all')
    setQuery('')
    setSelected(null)
    map.current?.setView(HOLY_LAND, SITUATION_ZOOM)
  }

  const totalRefs = useMemo(() => places.reduce((n, p) => n + p.count, 0), [places])

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-wash">
        <Container className="py-12 sm:py-16">
          <p className="font-display text-[12.5px] font-medium uppercase tracking-[0.16em] text-gold-ink">Bible map</p>
          <h1 className="mt-3 text-balance font-display text-[42px] font-medium leading-[1.03] tracking-[-0.035em] text-ink sm:text-[56px]">
            The world of
            <br />
            <span className="italic text-flame-ink">the Bible.</span>
          </h1>
          <p className="mt-4 max-w-[640px] text-[16px] leading-[1.7] text-muted">
            Every place named in Scripture, from the Great Sea to Babylon. Search a name, choose a book, or tap a town to see
            the chapters where it appears.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[13px] text-faint">
            <span>
              <strong className="font-display text-[15px] font-medium text-ink">{data ? places.length.toLocaleString() : '—'}</strong>{' '}
              places
            </span>
            <span>
              <strong className="font-display text-[15px] font-medium text-ink">{data ? totalRefs.toLocaleString() : '—'}</strong>{' '}
              chapter references
            </span>
            <span>
              <strong className="font-display text-[15px] font-medium text-ink">{data?.books.length ?? 66}</strong> books
            </span>
          </div>
        </Container>
      </section>

      <Container wide className="pt-8">
        {failed ? (
          <EmptyState
            icon={<Compass aria-hidden />}
            title="The map data did not load"
            body="Check your connection and reload the page."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
            <aside className="order-2 flex flex-col gap-3 lg:order-1 lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-[14px] border border-line bg-card p-4">
                <label className="relative block">
                  <span className="sr-only">Search a place</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setSelected(null)
                    }}
                    placeholder="Search a place…"
                    className="h-11 w-full rounded-[9px] border border-line-strong bg-card pl-9 pr-9 text-[14px] text-ink placeholder:text-faint focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear the search"
                      className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-[6px] text-faint hover:bg-wash hover:text-ink"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  ) : null}
                </label>

                <label className="mt-3 block">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-faint">Book</span>
                  <select
                    value={book}
                    onChange={(e) => {
                      setBook(e.target.value)
                      setSelected(null)
                    }}
                    className="mt-1 h-10 w-full rounded-[8px] border border-line-strong bg-card px-2.5 font-display text-[14px] text-ink focus:border-flame-strong focus:outline-none focus-visible:outline-2 focus-visible:outline-flame-strong"
                  >
                    <option value="all">All books</option>
                    {data?.books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="mt-3">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-faint">Kind of place</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {groups.map((g) => (
                      <Chip
                        key={g.id}
                        active={group === g.id}
                        count={g.id === 'all' ? places.length || undefined : counts.get(g.id)}
                        onClick={() => {
                          setGroup(g.id)
                          setSelected(null)
                        }}
                        className="h-8 px-2.5 text-[12.5px]"
                      >
                        {g.label}
                      </Chip>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={reset}
                  className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2 text-[12.5px] text-muted hover:bg-wash hover:text-ink"
                >
                  <RotateCcw className="size-3.5" aria-hidden /> Reset the map
                </button>
              </div>

              <div className="flex min-h-0 flex-col rounded-[14px] border border-line bg-card p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-[14px] font-medium text-ink">Places</h2>
                  <span className="text-[11.5px] tabular-nums text-faint">{filtered.length.toLocaleString()}</span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-faint">
                  {shown.length < listed.length ? `Showing ${shown.length} of ${listed.length.toLocaleString()} by chapter count` : 'Sorted by chapter count'}
                </p>
                <ul className="mt-2 max-h-[340px] min-h-0 overflow-y-auto pr-1 lg:max-h-[430px]">
                  {shown.map((place) => (
                    <li key={place.name}>
                      <button
                        type="button"
                        onClick={() => setSelected(place.name)}
                        className={cx(
                          'flex w-full items-center gap-2 rounded-[6px] px-1.5 py-1.5 text-left transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong',
                          selected === place.name && 'bg-flame-soft',
                        )}
                      >
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: KIND_COLORS[placeKind(place.type)] }}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-[12.5px] font-medium text-ink">{place.name}</span>
                          <span className="block text-[10.5px] capitalize text-faint">{place.type}</span>
                        </span>
                        <span className="shrink-0 text-[10.5px] tabular-nums text-faint">{place.count}</span>
                      </button>
                    </li>
                  ))}
                  {!shown.length ? (
                    <li className="px-1 py-6 text-[12px] text-muted">No place matches those filters.</li>
                  ) : null}
                </ul>
              </div>
            </aside>

            <div className="order-1 flex flex-col gap-3 lg:order-2">
              <div className="bible-map relative overflow-hidden rounded-[16px] border border-line shadow-card">
                <div
                  ref={holder}
                  className="h-[400px] w-full sm:h-[520px] lg:h-[720px]"
                  role="region"
                  aria-label="Map of places named in the Bible"
                />
                <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-paper/90 px-3 py-1.5 text-[11.5px] font-medium text-ink shadow-card backdrop-blur">
                  {query
                    ? `“${query}” · ${filtered.length}`
                    : activeBook
                      ? `${activeBook.name} · ${filtered.length} places`
                      : `${filtered.length.toLocaleString()} places`}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-muted">
                {(
                  [
                    ['settlement', 'Towns'],
                    ['region', 'Regions'],
                    ['water', 'Water'],
                    ['land', 'Mountains & valleys'],
                    ['other', 'Other'],
                  ] as const
                ).map(([kind, label]) => (
                  <span key={kind} className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ backgroundColor: KIND_COLORS[kind] }} aria-hidden />
                    {label}
                  </span>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-faint">
                Base map: Natural Earth, public domain. Places and coordinates: OpenBible Bible Geocoding, CC BY 4.0. At this
                wide view only the main places are named; choose a book or search to label them all. Region and sea labels are
                approximate. Dashed places are approximate.
              </p>
            </div>
          </div>
        )}

        <div className="mt-12 flex flex-col items-start gap-4 rounded-[16px] border border-line bg-wash p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-flame-ink shadow-card">
              <MapPin className="size-4" aria-hidden />
            </span>
            <div>
              <p className="font-display text-[18px] font-medium text-ink">Every place has a chapter</p>
              <p className="mt-1 text-[14px] text-muted">Tap a place, then a chapter link, to read the passage that names it.</p>
            </div>
          </div>
          <Link
            href="/read"
            className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-4 font-display text-[14px] font-medium text-ink transition-colors hover:bg-wash"
          >
            Open the reader
          </Link>
        </div>
      </Container>
    </div>
  )
}
