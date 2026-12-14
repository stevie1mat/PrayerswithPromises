import { Container } from '../components/Container'
import { Link } from '../lib/router'
import { songLanguages } from '../songCatalog'

export function SongsPage() {
  return <div className="pb-24">
    <section className="border-b border-line bg-wash"><Container className="py-14 sm:py-20">
      <p className="font-display text-[12.5px] uppercase tracking-[0.16em] text-gold-ink">Prayers With Promises</p>
      <h1 className="mt-3 font-display text-[44px] font-medium leading-[1.02] text-ink sm:text-[58px]">Christian songs by language</h1>
      <p className="mt-6 max-w-[720px] text-[17px] leading-relaxed text-muted">Choose Malayalam, English or Hindi to find Christian songs and read their lyrics. Search each collection by title or first line, then open a song for its available verses, choruses and recordings. No login required.</p>
    </Container></section>
    <Container className="pt-10"><nav aria-label="Choose a song language" className="grid gap-5 md:grid-cols-3">
      {Object.entries(songLanguages).map(([key, info]) => <Link key={key} href={`/songs/${key}`} className="rounded-[16px] border border-line bg-card p-6 shadow-card hover:border-line-strong">
        <p lang={key === 'malayalam' ? 'ml' : key === 'hindi' ? 'hi' : 'en'} className="text-[17px] text-gold-ink">{info.native}</p>
        <h2 className="mt-3 font-display text-[28px] leading-tight text-ink">{info.name} Christian songs</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{info.intro}</p>
        <p className="mt-5 text-[14px] text-flame-ink">Browse {info.name} songs →</p>
      </Link>)}
    </nav><section className="mt-12 border-t border-line pt-7"><h2 className="font-display text-[25px] text-ink">Recordings from our channel</h2><p className="mt-3 max-w-[720px] text-[15px] leading-relaxed text-muted">Looking for a Prayers With Promises video? Explore the channel collection for recordings and Scripture reflections, with links to lyrics where available.</p><Link href="/songs/channel" className="mt-4 inline-block text-flame-ink">Browse Prayers With Promises recordings →</Link></section></Container>
  </div>
}
