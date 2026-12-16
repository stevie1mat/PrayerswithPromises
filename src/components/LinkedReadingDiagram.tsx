import { Link } from '../lib/router'

type Reference = { href: string; label: string }

// These panels use the 1200 × 360 artwork produced by build-search-diagrams.py.
// Real anchors cover the drawn cards, preserving the artwork and native link
// behavior (keyboard focus, copying a link, and opening it in a new tab).
export function LinkedReadingDiagram({ image, alt, refs }: {
  image: string; alt: string; refs: Reference[]
}) {
  const cards = refs.slice(0, 3)
  const cardWidth = (1100 - (cards.length - 1) * 24) / cards.length
  return <div className="relative" data-linked-reading-diagram>
    <img src={image} alt={alt} width={1200} height={360} loading="lazy" decoding="async" className="block h-auto w-full rounded-[16px]" />
    {cards.map((reference, index) => <Link
      key={reference.href}
      href={reference.href}
      aria-label={reference.label}
      title={reference.label}
      className="absolute cursor-pointer rounded-[14px] transition-shadow hover:ring-2 hover:ring-flame-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-ink"
      style={{ left: `${(50 + index * (cardWidth + 24)) / 12}%`, top: `${155 / 3.6}%`, width: `${cardWidth / 12}%`, height: `${135 / 3.6}%` }}
    ><span className="sr-only">{reference.label}</span></Link>)}
  </div>
}
