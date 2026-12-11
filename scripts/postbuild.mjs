// Strips files the Sites uploader refuses (hidden files and source maps)
// from the build output, so `deploy.json` can point straight at dist/.
import { readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

function clean(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (name.startsWith('.') || name.endsWith('.map')) {
      rmSync(path, { recursive: true, force: true })
      continue
    }
    if (statSync(path).isDirectory()) clean(path)
    else if (/\.(js|css)$/.test(name)) {
      // Removed maps must not leave dangling references: Wrangler validates
      // these when deploying the generated Worker bundle.
      const source = readFileSync(path, 'utf8')
      const cleaned = source
        .replace(/^[ \t]*\/\/[#@] sourceMappingURL=.*$/gm, '')
        .replace(/\/\*[#@] sourceMappingURL=[\s\S]*?\*\//g, '')
      if (cleaned !== source) writeFileSync(path, cleaned)
    }
  }
}

clean(new URL('../dist', import.meta.url).pathname)
