import { LinkedReadingDiagram } from './LinkedReadingDiagram'
import guides from '../search-guides.json'
import { Link } from '../lib/router'

export function SearchGuide({ path }: { path: string }) {
  const guide = guides.find((item) => item.path === path)
  if (!guide) return null
  return (
    <section aria-label="Bible study guide" className="mt-10 border-t border-line pt-8">
      <h2 className="font-display text-[26px] font-medium tracking-[-0.02em] text-ink">{guide.title}</h2>
      <figure className="my-6">
        {guide.imageLinks ? <LinkedReadingDiagram image={guide.image} alt={guide.alt} refs={guide.imageLinks} /> : <img src={guide.image} alt={guide.alt} width={guide.imageWidth || 1000} height={guide.imageHeight || 420} loading="lazy" decoding="async" className="h-auto w-full rounded-[16px]" />}
        <figcaption className="mt-2 text-[13px] leading-relaxed text-muted">{guide.caption}</figcaption>
      </figure>
      <div className="prose-page text-[16.5px] leading-[1.85] text-body">
        {guide.sections.map((section) => (
          <section key={section.heading}>
            <h3 className="mb-3 mt-8 font-display text-[22px] font-medium text-ink">{section.heading}</h3>
            {section.paragraphs.map((text) => <p key={text} className="mt-4">{text}</p>)}
          </section>
        ))}
        <h3 className="mb-3 mt-8 font-display text-[22px] font-medium text-ink">Read the passages and sources</h3>
        <ul className="list-disc space-y-2 pl-5">
          {guide.refs.map((ref) => <li key={ref.href}><Link href={ref.href} className="text-flame-ink underline underline-offset-2">{ref.label}</Link></li>)}
        </ul>
        <p className="mt-6 text-[13px] text-muted">Original study notes by Prayers With Promises. Read alongside the full Bible passage; explanations are distinct from the KJV text.</p>
      </div>
    </section>
  )
}
