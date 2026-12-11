import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Compass, Maximize2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  addBaseMap,
  BASE_REGION_NAMES,
  BASE_WATER_NAMES,
  escapeHtml,
  HOLY_LAND,
  KIND_COLORS,
  SITUATION_ZOOM,
  placeKind,
} from '../lib/geo'
import { Link } from '../lib/router'
import { type Place, loadPlaces } from '../study'

const LABEL_OFFSETS: Record<string, { offset: [number, number]; direction: 'right' | 'left' }> = {
  Jerusalem: { offset: [-8, -7], direction: 'left' },
  Aenon: { offset: [-8, 0], direction: 'left' },
  Salim: { offset: [8, 0], direction: 'right' },
}

/*
  The Map tab. A self-hosted Natural Earth coastline and river layer drawn
  on parchment, with the chapter's places from OpenBible's geocoding
  (CC BY 4.0). Labels are permanent so the panel reads like a study map;
  regions appear as place names, not dots.
*/
export function MapPanel({
  bookId,
  bookName,
  chapter,
  places,
  focus,
}: {
  bookId: string
  bookName?: string
  chapter: number
  places?: Place[]
  focus?: string | null
}) {
  const holder = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const pins = useRef<L.LayerGroup | null>(null)
  const markers = useRef(new Map<string, L.CircleMarker>())
  const [loaded, setLoaded] = useState<Place[] | null>(places ?? null)

  useEffect(() => {
    if (places) {
      setLoaded(places)
      return
    }
    let alive = true
    setLoaded(null)
    loadPlaces(bookId).then((data) => {
      if (alive) setLoaded(data.chapters[String(chapter)]?.places ?? [])
    })
    return () => {
      alive = false
    }
  }, [places, bookId, chapter])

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
    L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 70 }).addTo(instance)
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

  const list = useMemo(() => (loaded ?? []).slice().sort((a, b) => a.name.localeCompare(b.name)), [loaded])

  useEffect(() => {
    const instance = map.current
    const group = pins.current
    if (!instance || !group) return
    group.clearLayers()
    markers.current.clear()
    const bounds: L.LatLngTuple[] = []

    for (const place of list) {
      const [lon, lat] = place.lonlat.split(',').map(Number)
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue
      const kind = placeKind(place.type)
      const at: L.LatLngTuple = [lat!, lon!]
      bounds.push(at)

      const marker =
        kind === 'region'
          ? L.circleMarker(at, { radius: 0, opacity: 0, fillOpacity: 0 })
          : L.circleMarker(at, {
              radius: 5.5,
              color: '#fffdf8',
              weight: 1.4,
              fillColor: KIND_COLORS[kind],
              fillOpacity: place.approximate ? 0.55 : 0.95,
              dashArray: place.approximate ? '2 3' : undefined,
            })

      const baseLabel = BASE_REGION_NAMES.has(place.name) || BASE_WATER_NAMES.has(place.name)
      const shift = LABEL_OFFSETS[place.name]
      marker.bindTooltip(place.name, {
        permanent: !baseLabel,
        direction: kind === 'region' ? 'center' : shift?.direction ?? 'right',
        offset: kind === 'region' ? [0, 0] : shift?.offset ?? [6, 0],
        className: baseLabel ? 'bible-hover-label' : kind === 'region' ? 'bible-region-label' : 'bible-place-label',
        opacity: 1,
      })

      marker.bindPopup(
        `<strong>${escapeHtml(place.name)}</strong><br><span style="text-transform:capitalize;color:#6a6a75">${escapeHtml(
          place.type,
        )}</span>${place.approximate ? '<br><em>approximate location</em>' : ''}<br><a href="/read/${bookId}/${chapter}" style="color:#b23c0b;font-weight:600">Read ${escapeHtml(
          bookName ?? bookId,
        )} ${chapter}</a>`,
        { closeButton: true, maxWidth: 260 },
      )

      marker.addTo(group)
      markers.current.set(place.name, marker)
    }

    if (focus) {
      const target = markers.current.get(focus)
      if (target) {
        instance.setView(target.getLatLng(), 9)
        target.openPopup()
        return
      }
    }
    if (bounds.length === 1) instance.setView(bounds[0]!, 8)
    else if (bounds.length > 1) instance.fitBounds(L.latLngBounds(bounds).pad(0.3), { maxZoom: 9 })
    else instance.setView(HOLY_LAND, SITUATION_ZOOM)
  }, [list, focus, bookId, bookName, chapter])

  const show = (place: Place) => {
    const marker = markers.current.get(place.name)
    if (!marker || !map.current) return
    map.current.setView(marker.getLatLng(), 9)
    marker.openPopup()
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="bible-map bible-map-compact overflow-hidden rounded-[12px] border border-line">
        <div
          ref={holder}
          className="h-[300px] w-full lg:h-[360px]"
          role="region"
          aria-label={`Map of the places named in ${bookName ?? bookId} ${chapter}`}
        />
      </div>
      <div className="flex items-start justify-between gap-2 px-0.5">
        <p className="text-[10.5px] leading-relaxed text-faint">
          Natural Earth base · OpenBible places, CC BY 4.0. Dashed markers are approximate.
        </p>
        <Link
          href={`/map?book=${bookId}`}
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-flame-ink hover:underline"
        >
          <Maximize2 className="size-3" aria-hidden /> Full map
        </Link>
      </div>

      {list.length ? (
        <ul className="flex flex-col gap-0.5">
          {list.map((place) => (
            <li key={place.name}>
              <button
                type="button"
                onClick={() => show(place)}
                className="flex w-full items-center gap-2 rounded-[6px] px-1.5 py-1 text-left text-[12px] text-ink transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-flame-strong"
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: KIND_COLORS[placeKind(place.type)] }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">
                  {place.name}
                  <span className="ml-1 text-[10.5px] capitalize text-faint">{place.type}</span>
                </span>
                {place.approximate ? <span className="shrink-0 text-[10px] text-faint">approx.</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-1.5 rounded-[10px] border border-dashed border-line-strong px-3 py-5 text-[12px] text-muted">
          <Compass className="size-4 shrink-0" aria-hidden />
          No named places in this chapter.
        </p>
      )}
    </div>
  )
}
