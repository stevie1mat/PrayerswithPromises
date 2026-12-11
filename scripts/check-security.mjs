import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import ts from 'typescript'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
const text=readFileSync('src/lib/commentaryText.ts','utf8')
const exports={}
new Function('exports',ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(exports)
const malicious='<p>Read this verse &amp; reflect.</p><img src=x onerror=alert(1)><script>alert(2)</script>&lt;img src=x onerror=alert(3)&gt;'
const markup=renderToStaticMarkup(createElement('div',null,exports.commentaryText(malicious)))
assert(markup.includes('Read this verse &amp; reflect.'))
assert(!/<(?:script|img)\b/i.test(markup),'Untrusted source became an executable element')
assert.equal(exports.commentaryText('<p>First</p><p>Second &nbsp; &#x3b1;</p>'),'First\n\nSecond   α')
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${dir}/${e.name}`):[`${dir}/${e.name}`])
for(const file of walk('src').filter(p=>/\.(?:tsx?|html)$/.test(p))){
 const s=readFileSync(file,'utf8')
 assert(!s.includes('dangerouslySetInnerHTML'),file)
 assert(!/type=["']file["']/.test(s),file)
 assert(!s.includes('href="/saved"'),file)
 assert(!s.includes('restoreBackup')&&!s.includes('parseBackup'),file)
}
const manifest=JSON.parse(readFileSync('dist/seo-manifest.json','utf8'))
assert(!('/saved' in manifest))
console.log('Verified inert commentary rendering, absence of upload/restore UI and removal of the saved route.')
