/*
  Splits the per-book commentary files produced by build-commentary.mjs into
  one file per chapter, so a chapter fetch is ~10-40 KB instead of the whole
  book (Henry's Psalms is 2.9 MB). The per-book file is then rewritten as a
  small index of the chapters it has.

  Usage: node scripts/study/split-commentary.mjs
*/
import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

const root = 'public/study/commentary'

for (const source of await readdir(root)) {
  const dir = join(root, source)
  if (!(await stat(dir)).isDirectory()) continue
  let chapters = 0
  for (const file of await readdir(dir)) {
    if (!file.endsWith('.json')) continue
    const book = file.replace(/\.json$/, '')
    const path = join(dir, file)
    const data = JSON.parse(await readFile(path, 'utf8'))
    if (!data.chapters) continue
    // Already split (chapters map to filenames rather than unit arrays).
    if (typeof Object.values(data.chapters)[0] === 'string') continue
    const out = join(dir, book)
    await mkdir(out, { recursive: true })
    const index = {}
    for (const [chapter, units] of Object.entries(data.chapters)) {
      await writeFile(join(out, `${chapter}.json`), JSON.stringify({ book, source, chapter: Number(chapter), units }))
      index[chapter] = `${chapter}.json`
      chapters++
    }
    await writeFile(path, JSON.stringify({ book, source, chapters: index }))
  }
  console.log(source, 'chapters split:', chapters)
}
