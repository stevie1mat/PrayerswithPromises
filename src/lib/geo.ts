/*
  Shared map base for the reader panel and the full Bible map. No tile
  server: Natural Earth land and rivers (public domain) on a parchment sea,
  with the water bodies, regions and coast names a Bible map needs. Places
  come from OpenBible's geocoding (CC BY 4.0).
*/
import L from 'leaflet'

export type Geo = { land: GeoJSON.FeatureCollection; rivers: GeoJSON.FeatureCollection }

export const HOLY_LAND: L.LatLngTuple = [31.9, 35.25]
export const SITUATION_ZOOM = 5.5
/* A regional frame for books whose places all sit in the Holy Land. */
export const HOLY_LAND_BOUNDS = L.latLngBounds([30.8, 34.2], [33.4, 36.4])

let geoPromise: Promise<Geo> | null = null

export function loadGeo(): Promise<Geo> {
  geoPromise ??= Promise.all([
    fetch('/geo/land.geojson').then((r) => r.json() as Promise<GeoJSON.FeatureCollection>),
    fetch('/geo/rivers.geojson').then((r) => r.json() as Promise<GeoJSON.FeatureCollection>),
  ])
    .then(([land, rivers]) => ({ land, rivers }))
    .catch(() => {
      geoPromise = null
      return { land: { type: 'FeatureCollection', features: [] }, rivers: { type: 'FeatureCollection', features: [] } }
    })
  return geoPromise
}

const LAND_STYLE: L.PathOptions = { color: '#d8cbae', weight: 1, fillColor: '#f6efdd', fillOpacity: 1 }
const RIVER_STYLE: L.PathOptions = { color: '#8fc0dc', weight: 1.2, fill: false }
const WATER_STYLE: L.PathOptions = { color: '#8bbad4', weight: 0.8, fillColor: '#b9dced', fillOpacity: 1 }

/* The inland seas are not holes in the Natural Earth land layer, so draw
   them. Coordinates are deliberately simple: this is a study map. */
const WATER_SHAPES: { name: string; coords: L.LatLngTuple[] }[] = [
  {
    name: 'Sea of Galilee',
    coords: [
      [32.885, 35.59],
      [32.86, 35.615],
      [32.815, 35.61],
      [32.78, 35.59],
      [32.8, 35.565],
      [32.845, 35.565],
      [32.875, 35.575],
    ],
  },
  {
    name: 'Salt Sea',
    coords: [
      [31.79, 35.5],
      [31.75, 35.55],
      [31.66, 35.57],
      [31.56, 35.55],
      [31.48, 35.51],
      [31.39, 35.45],
      [31.36, 35.42],
      [31.44, 35.41],
      [31.55, 35.43],
      [31.66, 35.455],
      [31.74, 35.48],
    ],
  },
]

type Label = { name: string; kind: 'water' | 'region'; at: L.LatLngTuple }

const LABELS: Label[] = [
  { name: 'Great Sea', kind: 'water', at: [33.35, 31.4] },
  { name: 'Sea of Galilee', kind: 'water', at: [32.9, 35.68] },
  { name: 'Salt Sea', kind: 'water', at: [31.52, 35.66] },
  { name: 'Jordan', kind: 'water', at: [32.3, 35.69] },
  { name: 'Red Sea', kind: 'water', at: [27.7, 34.1] },
  { name: 'Euphrates', kind: 'water', at: [34.3, 40.4] },
  { name: 'Tigris', kind: 'water', at: [34.0, 43.9] },
  { name: 'Nile', kind: 'water', at: [27.2, 31.1] },

  { name: 'Phoenicia', kind: 'region', at: [33.3, 35.1] },
  { name: 'Lebanon', kind: 'region', at: [34.15, 35.9] },
  { name: 'Syria', kind: 'region', at: [34.6, 37.3] },
  { name: 'Assyria', kind: 'region', at: [35.6, 43.1] },
  { name: 'Galilee', kind: 'region', at: [33.05, 35.15] },
  { name: 'Samaria', kind: 'region', at: [32.12, 35.02] },
  { name: 'Judea', kind: 'region', at: [31.45, 34.82] },
  { name: 'Philistia', kind: 'region', at: [31.5, 34.42] },
  { name: 'Negeb', kind: 'region', at: [30.85, 34.75] },
  { name: 'Sinai', kind: 'region', at: [29.25, 33.85] },
  { name: 'Egypt', kind: 'region', at: [30.1, 31.0] },
  { name: 'Gilead', kind: 'region', at: [32.1, 35.78] },
  { name: 'Bashan', kind: 'region', at: [32.95, 36.05] },
  { name: 'Ammon', kind: 'region', at: [31.95, 36.2] },
  { name: 'Moab', kind: 'region', at: [31.3, 35.85] },
  { name: 'Edom', kind: 'region', at: [30.5, 35.55] },
  { name: 'Cyprus', kind: 'region', at: [35.0, 33.2] },
  { name: 'Crete', kind: 'region', at: [35.18, 24.9] },
  { name: 'Asia Minor', kind: 'region', at: [39.0, 32.8] },
  { name: 'Macedonia', kind: 'region', at: [41.0, 22.3] },
  { name: 'Achaia', kind: 'region', at: [37.9, 22.2] },
  { name: 'Italy', kind: 'region', at: [42.6, 12.6] },
  { name: 'Mesopotamia', kind: 'region', at: [34.8, 41.6] },
  { name: 'Babylonia', kind: 'region', at: [31.3, 45.4] },
]

export const BASE_REGION_NAMES = new Set(LABELS.filter((label) => label.kind === 'region').map((label) => label.name))
export const BASE_WATER_NAMES = new Set(LABELS.filter((label) => label.kind === 'water').map((label) => label.name))

/* These crowd the Jordan valley at the wide view. They appear after a zoom. */
const MINOR_REGIONS = new Set(['Philistia', 'Negeb', 'Gilead', 'Bashan', 'Ammon', 'Moab', 'Edom'])

export function addBaseMap(instance: L.Map): Promise<L.LayerGroup> {
  const group = L.layerGroup().addTo(instance)
  return loadGeo().then(({ land, rivers }) => {
    if (!instance.getContainer().isConnected) return group
    L.geoJSON(rivers, { style: RIVER_STYLE, interactive: false }).addTo(group)
    L.geoJSON(land, { style: LAND_STYLE, interactive: false }).addTo(group)
    for (const water of WATER_SHAPES) L.polygon(water.coords, WATER_STYLE).addTo(group)
    for (const label of LABELS) {
      const dot = L.circleMarker(label.at, { radius: 0, opacity: 0, fillOpacity: 0, interactive: false })
      const className =
        label.kind === 'water'
          ? 'bible-water-label'
          : `bible-region-label${MINOR_REGIONS.has(label.name) ? ' bible-region-label-detail' : ''}`
      dot.bindTooltip(label.name, { permanent: true, direction: 'center', className, opacity: 1 }).addTo(group)
    }
    const container = instance.getContainer()
    const syncDetail = () => container.classList.toggle('bm-detail', instance.getZoom() >= 6.5)
    instance.on('zoomend', syncDetail)
    syncDetail()
    return group
  })
}

export type PlaceKind = 'settlement' | 'region' | 'water' | 'land' | 'other'

const WATER_TYPES = new Set(['river', 'body of water', 'spring', 'pool', 'well', 'canal', 'wadi', 'ford'])
const LAND_TYPES = new Set([
  'mountain',
  'mountain range',
  'valley',
  'hill',
  'cliff',
  'forest',
  'natural area',
  'campsite',
  'field',
  'garden',
  'tree',
  'rock',
  'stone heap',
  'promontory',
  'mountain pass',
])

export function placeKind(type: string): PlaceKind {
  if (type === 'settlement' || type === 'district in settlement') return 'settlement'
  if (type === 'region' || type === 'island' || type === 'people group') return 'region'
  if (WATER_TYPES.has(type)) return 'water'
  if (LAND_TYPES.has(type)) return 'land'
  return 'other'
}

export const KIND_COLORS: Record<PlaceKind, string> = {
  settlement: '#b23c0b',
  region: '#7a6a4f',
  water: '#2f6f9b',
  land: '#6f6047',
  other: '#8d8372',
}

export function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
