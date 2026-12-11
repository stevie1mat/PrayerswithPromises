import { Container } from '../components/Container'
import { Link } from '../lib/router'
import { usePageMeta } from '../lib/meta'
import { policies } from '../policies'
import type { PolicyKind } from '../policies'
export function PolicyView({kind}:{kind:PolicyKind}) {
 const policy=policies[kind]
 return <Container className="max-w-[850px] py-14"><Link href="/about" className="text-[14px] text-muted">About Prayers With Promises</Link><header className="mt-7 border-b border-line pb-7"><p className="text-[12px] uppercase tracking-[0.14em] text-gold-ink">Prayers With Promises</p><h1 className="mt-3 font-display text-[44px] font-medium leading-tight text-ink">{policy.title}</h1><p className="mt-4 text-[14px] text-muted">Effective December 11, 2026</p><p className="mt-4 text-[16px] leading-relaxed text-muted">{policy.description}</p></header>{policy.sections.map(section=><section key={section.title} className="mt-8"><h2 className="font-display text-[26px] text-ink">{section.title}</h2><p className="mt-4 text-[16px] leading-[1.8] text-body">{section.text}</p></section>)}<section className="mt-8"><h2 className="font-display text-[26px] text-ink">Contact</h2><p className="mt-4 text-[16px] text-body">Prayers With Promises support: <a href="mailto:mathewsteven1996@gmail.com" className="text-flame-ink hover:underline">mathewsteven1996@gmail.com</a></p></section><nav aria-label="Policies" className="mt-10 flex gap-5 border-t border-line pt-6"><Link href="/privacy" className="text-flame-ink">Privacy policy</Link><Link href="/terms" className="text-flame-ink">Terms of use</Link></nav></Container>
}
export function PolicyPage({slug}:{slug?:string}){const kind:PolicyKind=slug==='terms'?'terms':'privacy';const policy=policies[kind];usePageMeta({title:policy.title,description:policy.description,path:`/${kind}`});return <PolicyView kind={kind}/>}
