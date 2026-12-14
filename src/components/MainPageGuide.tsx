import guides from '../main-page-guides.json'
import pages from '../main-page-seo.json'
import { Container } from './Container'
import { SongShare } from './SongShare'
import { Link } from '../lib/router'

export function MainPageGuide({ path }: { path: string }) {
  const page = pages.find(item => item.path === path)
  if (!page) return null
  const guide = guides.find(item => item.path === path)
  return <Container className="pb-12">
    {guide && <section aria-label={guide.heading} className="border-t border-line pt-8">
      <h2 className="max-w-[850px] font-display text-[28px] font-medium leading-tight text-ink">{guide.heading}</h2>
      <p className="mt-5 max-w-[850px] text-[16px] leading-[1.85] text-body">{guide.intro}</p>
      <figure className="my-7 max-w-[1000px]"><img src={guide.image} alt={guide.alt} width={1200} height={420} loading="lazy" decoding="async" className="h-auto w-full rounded-[16px]" /><figcaption className="mt-2 text-[12px] text-muted">An original guide to using this collection from Prayers With Promises.</figcaption></figure>
      <div className="max-w-[850px] space-y-7">{guide.sections.map(section => <section key={section.heading}><h3 className="font-display text-[21px] font-medium text-ink">{section.heading}</h3><p className="mt-3 text-[16px] leading-[1.85] text-body">{section.text}</p></section>)}</div>
      <section className="mt-8 max-w-[850px]"><h3 className="font-display text-[22px] text-ink">Questions about this collection</h3><dl className="mt-4 space-y-5">{guide.questions.map(item => <div key={item.question}><dt className="font-medium text-ink">{item.question}</dt><dd className="mt-2 text-[15px] leading-relaxed text-body">{item.answer}</dd></div>)}</dl></section>
      <nav aria-label="Suggested next resources" className="mt-7 flex flex-wrap gap-x-6 gap-y-3">{guide.refs.map(ref => <Link key={ref.href} href={ref.href} className="inline-flex min-h-10 items-center rounded text-[14px] text-flame-ink underline focus-visible:outline-2 focus-visible:outline-flame-strong">{ref.label}</Link>)}</nav>
    </section>}
    {page.share && path !== '/songs' && <div className="mt-7 border-t border-line pt-2"><SongShare path={path} title={page.title} label="Share this page" /></div>}
  </Container>
}
