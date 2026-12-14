import { brand } from '../content'
export function SongShare({ path, title, label = 'Share this song' }: { path: string; title: string; label?: string }) {
  const url = `https://${brand.domain}${path}`
  return <nav aria-label={label} className="mt-6 flex flex-wrap gap-4 text-[14px] text-flame-ink">
    <a href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
    <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}>Share by email</a>
  </nav>
}
