import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const escape = s => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const readerHref = href => href.replace(/^\/bible(?=\/|$)/, '/read')
const items = [
  ...read('src/search-performance.json').filter(x=>x.image).map(x=>({...x,links:x.refs.slice(0,3)})),
  ...read('src/search-guides.json').filter(x=>x.imageLinks).map(x=>({...x,links:x.imageLinks})),
]
const manifest=read('dist/seo-manifest.json')
for (const item of items) {
  const html=readFileSync(`dist/client${decodeURIComponent(item.path)}.html`,'utf8')
  const diagrams=[...html.matchAll(/<div\b[^>]*data-linked-reading-diagram[^>]*>([\s\S]*?)<\/div>/g)].map(x=>x[1])
  const diagram=diagrams.find(markup=>markup.includes(`src="${item.image}"`))
  assert(diagram,`${item.path}: linked diagram missing`)
  const anchors=[...diagram.matchAll(/<a\b([^>]*)>/g)].map(x=>x[1].replaceAll('&#x27;','&#39;'))
  assert.equal(anchors.length,item.links.length,`${item.path}: one link per image card`)
  for(const [index,ref] of item.links.entries()) {
    const anchor=anchors[index]
    assert(anchor.includes(`href="${escape(readerHref(ref.href))}"`),`${item.path}: wrong card destination ${ref.label}`)
    assert(anchor.includes(`aria-label="${escape(ref.label)}"`),`${item.path}: unnamed card`)
    assert(anchor.includes('position')||anchor.includes('absolute'),`${item.path}: card hit area missing`)
    const path=ref.href.split('#')[0]
    if(path.startsWith('/'))assert(manifest[path],`${item.path}: missing destination ${path}`)
  }
}
const molten=items.find(x=>x.path==='/dictionary/sea%2C%20the%20molten')
assert.deepEqual(molten.links.map(x=>readerHref(x.href)),['/read/1-kings/7#v23','/read/2-chronicles/4#v6','/dictionary'])
console.log(`Verified ${items.length} linked reading diagrams: individually named card anchors, matching destinations and interactive-reader verse links.`)
