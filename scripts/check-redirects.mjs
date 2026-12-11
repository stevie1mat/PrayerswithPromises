import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const module = {}
new Function('exports', ts.transpileModule(readFileSync('src/worker/canonical.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(module)
const origin = 'https://prayerswithpromises.com'
const aliases = ['www.prayerswithpromises.com', 'prayers-with-promises.prayers-with-promises.workers.dev']
const cases = [
  ['http://prayerswithpromises.com/', origin + '/'],
  ['http://www.prayerswithpromises.com/prayers?utm_source=youtube', origin + '/prayers?utm_source=youtube'],
  ['https://www.prayerswithpromises.com/bible/psalms/23', origin + '/bible/psalms/23'],
  ['https://prayers-with-promises.prayers-with-promises.workers.dev/sitemap.xml', origin + '/sitemap.xml'],
  ['https://www.prayerswithpromises.com/dictionary/%E2%80%99?q=a%26b', origin + '/dictionary/%E2%80%99?q=a%26b'],
  [origin + '/prayers', null],
  [origin + '/api/auth/google/callback?code=test&state=test', null],
  ['http://localhost:5330/prayers', null],
  ['http://127.0.0.1:5330/api/health', null],
  ['https://unrelated.example/prayers', null],
]
for (const [url, expected] of cases) assert.equal(module.canonicalRedirect(url, origin, aliases), expected, url)
console.log(`Canonical redirect checks passed: ${cases.length}/${cases.length}.`)
