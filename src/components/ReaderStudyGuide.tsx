import guides from '../search-guides.json'
import { Container } from './Container'
import { SearchGuide } from './SearchGuide'

export function ReaderStudyGuide({ path }: { path: string }) {
  const canonical = path.replace(/^\/read\//, '/bible/')
  if (!guides.some(guide => guide.path === canonical)) return null
  return <Container className="max-w-[1000px] pb-12"><SearchGuide path={canonical} /></Container>
}
