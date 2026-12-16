import { LinkedReadingDiagram } from './LinkedReadingDiagram'
import improvements from '../search-performance.json'
import { normalizeSearchPath, type LandingImprovement } from '../lib/searchPerformance'
import { Link } from '../lib/router'
import { Container } from './Container'
const byPath = new Map((improvements as LandingImprovement[]).map(item => [normalizeSearchPath(item.path), item]))

export function SearchLandingContext({ path }: { path: string }) {
  const item = byPath.get(normalizeSearchPath(path))
  if (!item || (!item.paragraphs.length && !item.refs.length)) return null
  return <Container className="max-w-[1000px] pb-12">
    <section aria-label="Reading context and related resources" className="border-t border-line pt-8">
      <h2 className="font-display text-[27px] font-medium leading-tight text-ink">{item.heading}</h2>
      {item.paragraphs.map(text => <p key={text} className="mt-5 max-w-[850px] text-[16.5px] leading-[1.85] text-body">{text}</p>)}
      {item.image && <figure className="my-6"><LinkedReadingDiagram image={item.image} alt={item.alt} refs={item.refs} /><figcaption className="mt-2 text-[12px] text-muted">Select a card to open its passage or resource.</figcaption></figure>}
      <nav aria-label="Related reading" className="mt-6 flex flex-wrap gap-x-6 gap-y-3">{item.refs.map(ref => ref.href.startsWith('https://')?<a key={ref.href} href={ref.href} className="inline-flex min-h-10 items-center text-[15px] text-flame-ink underline underline-offset-4">{ref.label}</a>:<Link key={ref.href} href={ref.href} className="inline-flex min-h-10 items-center text-[15px] text-flame-ink underline underline-offset-4">{ref.label}</Link>)}</nav>
      {item.sourceNote && <p className="mt-5 max-w-[850px] text-[13px] leading-relaxed text-muted">{item.sourceNote}</p>}
    </section>
  </Container>
}
