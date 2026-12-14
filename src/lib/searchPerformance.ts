import improvements from '../search-performance-meta.json'

export type LandingImprovement = {
  path: string; title: string; description: string; heading: string
  paragraphs: string[]; refs: { href: string; label: string }[]
  image: string; alt: string; sourceNote?: string
}

export const normalizeSearchPath = (path: string) => {
  try { return decodeURIComponent(path).replace(/^\/read\//, '/bible/') }
  catch { return path }
}
const byPath = new Map(improvements.map(item => [normalizeSearchPath(item.path), item]))
export const searchImprovement = (path: string) => byPath.get(normalizeSearchPath(path))
