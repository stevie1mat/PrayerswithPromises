// Apply reviewed text corrections after import and before every production build.
import { readFileSync, writeFileSync } from 'node:fs'
const read = path => JSON.parse(readFileSync(path,'utf8'))
for (const correction of read('src/song-lyric-corrections.json')) {
 const [, , language, slug] = correction.path.split('/')
 const dir = `public/song-library/${language}`
 const file = `${dir}/${slug}.json`
 const song = read(file)
 Object.assign(song,{script:correction.script,verses:correction.verses,romanized:correction.romanized,lyricSources:correction.sources,firstLine:correction.verses[0].lines[0]})
 writeFileSync(file,JSON.stringify(song))
 const catalog = read(`${dir}/index.json`)
 Object.assign(catalog.find(item=>item.slug===slug),{script:song.script,firstLine:song.firstLine})
 writeFileSync(`${dir}/index.json`,JSON.stringify(catalog))
 // Related-card metadata must not retain the old encoded first line.
 for (const meta of catalog) {
  const path = `${dir}/${meta.slug}.json`
  const item = read(path)
  for (const related of item.related||[]) if(related.slug===slug) Object.assign(related,{script:song.script,firstLine:song.firstLine})
  writeFileSync(path,JSON.stringify(item))
 }
 console.log('Applied checked Hindi and Romanized text:',correction.path)
}
