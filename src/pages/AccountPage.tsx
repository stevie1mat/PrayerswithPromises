import { Container } from '../components/Container'
import { AccountPanel } from '../components/AccountControl'
import { usePageMeta } from '../lib/meta'

export function AccountPage() {
  usePageMeta({ title: 'Your account', description: 'Sign in or create an optional Prayers With Promises account to save your reading progress across devices.', path: '/account' })
  return <Container className="max-w-[520px] py-12 sm:py-16"><h1 className="mb-7 font-display text-[36px] font-medium text-ink">Your account</h1><AccountPanel /></Container>
}
