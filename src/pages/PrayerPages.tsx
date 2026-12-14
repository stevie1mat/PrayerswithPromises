import { useState } from 'react'
import { Container } from '../components/Container'
import { Button } from '../components/Button'
import { PrayerWall } from '../components/PrayerWall'
import topics from '../prayerTopics.json'
import { NotFound } from './NotFound'
import { brand } from '../content'
import discover from '../discover.json'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'

export function PrayersPage({ slug: topicSlug }: { slug?: string }) {
  const [query, setQuery] = useState('')
  const topic = topics.find(t => t.slug === topicSlug)
  const visible = discover.prayers.filter(p => (!topic || p.topic === topic.slug) && `${p.title} ${p.summary} ${p.category} ${p.prayer}`.toLowerCase().includes(query.toLowerCase().trim()))
  const path = topic ? `/prayers/topic/${topic.slug}` : '/prayers'
  const title = topic ? `Prayers for ${topic.title.toLowerCase()}` : 'Christian prayers by topic for everyday life'
  usePageMeta({ title, description: topic ? `${topic.description} Read ${discover.prayers.filter(p => p.topic === topic.slug).length} original prayers with KJV Scripture, reflections and practical steps.` : 'Find Christian prayers for strength, healing, protection, peace, family, relationships, work, hope and gratitude. Share a prayer request without an account.', path })
  if (topicSlug && !topic) return <NotFound />
  const daily = discover.prayers[0]
  return <Container className="pb-20 pt-10 sm:pt-14">
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        {topic && <nav aria-label="Breadcrumb" className="mb-6 text-[14px] text-muted"><Link href="/prayers" className="text-flame-ink">Prayers</Link> / {topic.title}</nav>}
        <p className="text-[12px] uppercase tracking-[0.15em] text-gold-ink">Prayers With Promises</p>
        <h1 className="mt-3 font-display text-[38px] font-medium leading-[1.08] tracking-[-0.03em] text-ink sm:text-[46px]">{topic ? `Prayers for ${topic.title.toLowerCase()}` : 'Find a prayer for every season of life'}</h1>
        <p className="mt-5 text-[16px] leading-relaxed text-muted">{topic ? topic.description : 'Words for your daily walk. A community to pray with you. Read every prayer and its Scripture freely, without an account.'}</p>
        <a href="#prayer-wall-title" className="mt-5 inline-flex min-h-11 items-center text-[14px] text-flame-ink underline lg:hidden">Ask for prayer or pray for someone →</a>
        <label className="mt-7 block text-[14px] text-body">{topic ? `Search ${topic.title.toLowerCase()} prayers` : 'Search the prayer library'}<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="What would you like to pray about?" className="mt-2 block min-h-12 w-full rounded-[9px] border border-line-strong bg-card px-4 text-ink focus-visible:outline-2 focus-visible:outline-flame-strong" /></label>
        {!topic && !query.trim() && <><section className="mt-8" aria-labelledby="prayer-topics-title"><h2 id="prayer-topics-title" className="font-display text-[28px] font-medium text-ink">Prayers by topic</h2><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{topics.map(t => <article key={t.slug} className="rounded-[12px] border border-line-strong bg-card p-4 hover:border-flame-strong"><h3 className="font-display text-[21px] font-medium text-flame-ink"><Link href={`/prayers/topic/${t.slug}`} className="hover:underline">{t.title} prayers <span aria-hidden>→</span></Link></h3><p className="mt-2 text-[14px] leading-relaxed text-body">{t.description}</p><p className="mt-3 text-[12px] text-muted">{discover.prayers.filter(p => p.topic === t.slug).length} prayers</p></article>)}</div></section>
        <section className="mt-8 rounded-[16px] border border-flame-tint bg-flame-soft p-6"><h2 className="font-display text-[25px] text-flame-ink">A prayer to begin today</h2><p className="mt-4 text-[17px] leading-[1.8] text-ink">{daily.prayer}</p><Link href={`/prayers/${daily.slug}`} className="mt-4 inline-block text-[14px] text-flame-ink underline">Read with Scripture →</Link></section>
        <nav aria-label="Daily prayers" className="mt-6 flex flex-wrap gap-5 text-[14px] text-flame-ink"><Link href="/prayers/morning-prayer">Morning prayer</Link><Link href="/prayers/evening-prayer">Evening prayer</Link><Link href="/prayers/prayer-for-guidance">Prayer for guidance</Link></nav></>}
        <section className="mt-10" aria-labelledby="prayer-list-title"><h2 id="prayer-list-title" className="font-display text-[26px] text-ink">{query.trim() ? 'Matching prayers' : topic ? `${topic.title} prayer collection` : 'Explore the prayer library'}</h2><p className="mt-2 text-[13px] text-muted" role="status">{visible.length} {visible.length === 1 ? 'prayer' : 'prayers'} · Scripture and reflection included</p><div className="mt-5 grid gap-4 sm:grid-cols-2">{visible.map(p => <article key={p.slug} className="rounded-[14px] border border-line bg-card p-5 shadow-card hover:border-line-strong"><p className="text-[11px] uppercase tracking-[0.12em] text-gold-ink">{topics.find(t => t.slug === p.topic)?.title}</p><h3 className="mt-3 font-display text-[22px] font-medium leading-tight text-ink"><Link href={`/prayers/${p.slug}`} className="hover:text-flame-ink hover:underline">{p.title}</Link></h3><p className="mt-3 text-[14px] leading-relaxed text-muted">{p.summary}</p><p className="mt-4 text-[13px] text-flame-ink">Scripture and reflection included</p></article>)}</div>{!visible.length && <p className="mt-6 text-muted">No prayers match. Try another word or clear the search.</p>}</section>
        {topic && <nav aria-label="Other prayer topics" className="mt-10 flex flex-wrap gap-4 border-t border-line pt-6">{topics.filter(t => t.slug !== topic.slug).map(t => <Link key={t.slug} href={`/prayers/topic/${t.slug}`} className="text-[14px] text-flame-ink">{t.title}</Link>)}</nav>}
      </div>
      <PrayerWall />
    </div>
  </Container>
}

export function PrayerPage({ slug = '' }: { slug?: string }) {
  const prayer = discover.prayers.find(p => p.slug === slug)
  usePageMeta({ title: prayer?.title ?? 'Prayer not found', description: prayer?.summary ?? 'Explore the prayer library.', path: `/prayers/${slug}`, type: 'article', jsonLd: prayer ? { '@context': 'https://schema.org', '@type': 'Article', headline: prayer.title, description: prayer.summary, author: { '@type': 'Organization', name: brand.publisher }, mainEntityOfPage: `https://${brand.domain}/prayers/${slug}` } : undefined })
  if (!prayer) return <NotFound />
  return <Container className="max-w-[800px] py-12"><Link href="/prayers" className="text-[14px] text-muted">← All prayers</Link><Link href={`/prayers/topic/${prayer.topic}`} className="mt-5 inline-block text-[14px] text-flame-ink">Browse {topics.find(t => t.slug === prayer.topic)?.title.toLowerCase()} prayers →</Link><p className="mt-8 text-[12px] uppercase tracking-[0.16em] text-gold-ink">{prayer.category} · Prayers With Promises</p><h1 className="mt-3 font-display text-[38px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[48px]">{prayer.title}</h1><p className="mt-5 text-[17px] leading-relaxed text-muted">{prayer.summary}</p><section className="mt-8 rounded-[18px] bg-flame-soft p-6 sm:p-8"><h2 className="font-display text-[20px] text-ink">Pray</h2><p className="reading-sm mt-4 text-[21px] leading-[1.8] text-ink">{prayer.prayer}</p></section><section className="mt-8"><h2 className="font-display text-[25px] font-medium text-ink">Scripture to reflect on</h2><blockquote className="reading-sm mt-4 text-[21px] leading-relaxed text-body">“{prayer.scripture.text}”</blockquote><Link className="mt-3 inline-block text-flame-ink hover:underline" href={`/bible/${prayer.scripture.book}/${prayer.scripture.chapter}#v${prayer.scripture.verse}`}>{prayer.scripture.ref} · Read the full chapter (KJV)</Link><p className="mt-5 text-[16px] leading-[1.8] text-body">{prayer.reflection}</p></section><section className="mt-8 rounded-[16px] border border-line bg-card p-6 shadow-card"><h2 className="font-display text-[22px] text-ink">One small step</h2><p className="mt-3 leading-relaxed text-body">{prayer.practice}</p></section><div className="mt-8 flex flex-wrap gap-3"><Button onClick={() => window.print()} variant="outline">Print prayer</Button></div><nav aria-label="Related prayers" className="mt-10 border-t border-line pt-6"><h2 className="font-display text-[22px] text-ink">More prayers for your day</h2><div className="mt-4 flex flex-wrap gap-3">{discover.prayers.filter(p => p.slug !== slug && p.topic === prayer.topic).slice(0,4).map(p => <Link key={p.slug} href={`/prayers/${p.slug}`} className="text-flame-ink hover:underline">{p.title}</Link>)}</div></nav></Container>
}
