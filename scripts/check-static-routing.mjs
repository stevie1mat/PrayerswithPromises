import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import assert from 'node:assert/strict'
const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'))
const dir = mkdtempSync('/tmp/lampstand-routing-')
const files = ['assets/test.js', 'bible/test.json', 'images/test.svg', 'fonts/test.woff2', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'index.html']
for (const name of files) {
  mkdirSync(`${dir}/${name.split('/').slice(0, -1).join('/')}`, { recursive: true })
  writeFileSync(`${dir}/${name}`, 'static')
}
writeFileSync(`${dir}/_headers`, readFileSync('public/_headers'))
const runtime = new Miniflare(convertV4MiniflareOptions({
  modules: true,
  script: 'export default {fetch(){return new Response("worker",{headers:{"x-worker-ran":"yes"}})}}',
  compatibilityDate: config.compatibility_date,
  assets: { directory: dir, binding: 'ASSETS', routerConfig: { has_user_worker: true }, run_worker_first: config.assets.run_worker_first },
}))
try {
  for (const path of files.filter(name => name !== 'index.html').map(name => `/${name}`)) {
    const response = await runtime.dispatchFetch(`https://example.com${path}`)
    assert.equal(response.status, 200, path)
    assert.equal(response.headers.get('x-worker-ran'), null, path)
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path)
  }
  for (const path of ['/', '/songs', '/api/auth/session', '/account', '/prayer-review']) {
    const response = await runtime.dispatchFetch(`https://example.com${path}`)
    assert.equal(response.headers.get('x-worker-ran'), 'yes', path)
  }
  console.log('Passed: 7 static paths bypass Worker with security headers; 5 page/API paths retain Worker handling.')
} finally {
  await runtime.dispose()
  rmSync(dir, { recursive: true, force: true })
}
