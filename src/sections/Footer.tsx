import { Container } from '../components/Container'
import { Logo } from '../components/Logo'
import { brand, footer } from '../content'
import { Link } from '../lib/router'
import { Button } from '../components/Button'

export function Footer() {
  return <footer className="border-t border-flame-tint bg-flame-soft">
    <Container>
      <div className="flex flex-col gap-7 border-b border-flame-tint py-10 sm:py-12 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[520px]">
          <Logo />
          <p className="mt-4 text-[15px] leading-relaxed text-body">{footer.blurb}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button href="/prayers">Find a prayer</Button>
          <Button href="/songs" variant="outline">Choose your song language</Button>
        </div>
      </div>
      <nav aria-label="Footer resources" className="grid grid-cols-1 gap-x-8 gap-y-9 py-10 min-[360px]:grid-cols-2 lg:grid-cols-4">
        {footer.columns.map(col => <div key={col.title}>
          <h2 className="font-display text-[17px] font-medium text-ink">{col.title}</h2>
          <ul className="mt-3 flex flex-col">
            {col.links.map(link => <li key={link.href}>
              <Link href={link.href} className="inline-flex min-h-11 items-center rounded text-[14.5px] leading-relaxed text-body hover:text-flame-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-strong">{link.label}</Link>
            </li>)}
          </ul>
        </div>)}
      </nav>
      <div className="flex flex-col gap-4 border-t border-flame-tint py-6 text-[14px] text-body sm:flex-row sm:items-center sm:justify-between">
        <p>Watch songs and prayers on <a href={brand.youtube} className="rounded font-medium text-flame-ink hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">Prayers With Promises on YouTube</a></p>
        <nav aria-label="Legal information" className="flex flex-wrap gap-x-6 gap-y-3">
          <Link href="/privacy" className="rounded hover:text-flame-ink hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">Privacy policy</Link>
          <Link href="/terms" className="rounded hover:text-flame-ink hover:underline focus-visible:outline-2 focus-visible:outline-flame-strong">Terms of use</Link>
        </nav>
      </div>
      <p className="max-w-[850px] pb-8 text-[12.5px] leading-relaxed text-muted">{footer.legal}</p>
    </Container>
  </footer>
}
