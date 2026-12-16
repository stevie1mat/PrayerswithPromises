import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import ts from 'typescript'
import { textIssues } from './song-text.mjs'
const findings=[],counts={}
for(const language of ['hindi','malayalam','english']) {
 counts[language]=0
 for(const file of readdirSync(`public/song-library/${language}`).filter(f=>f.endsWith('.json')&&f!=='index.json')) {
  const song=JSON.parse(readFileSync(`public/song-library/${language}/${file}`,'utf8'));counts[language]++
  for(const field of ['title','firstLine','category'])for(const issue of textIssues(song[field]||'',language))findings.push({path:`/songs/${language}/${song.slug}`,field,issue,text:song[field]})
  for(const field of ['verses','romanized'])for(const [verseIndex,verse] of (song[field]||[]).entries())for(const [lineIndex,line] of verse.lines.entries()) {
   for(const issue of textIssues(line,language))findings.push({path:`/songs/${language}/${song.slug}`,field,verse:verseIndex,line:lineIndex,issue,text:line})
  }
 }
}
// The separate authored hymn collection is not stored in song-library.
let content=readFileSync('src/content.ts','utf8').replace(/import (\w+) from ['"](.+?\.json)['"]/g,(_all,name,path)=>`const ${name} = ${readFileSync('src/'+path.replace(/^\.\//,''),'utf8')}`)
const module=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(content,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'))
const authoredHymns=module.songs.length
for(const song of module.songs)for(const [verse,text] of song.verses.entries())for(const issue of textIssues(text,'english'))findings.push({path:`/songs/${song.slug}`,field:'verses',verse,issue,text})
mkdirSync('seo-audits/lyrics-review',{recursive:true})
writeFileSync('seo-audits/lyrics-review/readability.json',JSON.stringify({counts,authoredHymns,total:Object.values(counts).reduce((a,b)=>a+b,0),flaggedSongs:new Set(findings.map(x=>x.path)).size,findings},null,2))
console.log({counts,authoredHymns,flaggedSongs:new Set(findings.map(x=>x.path)).size,findings:findings.length})
// This audit detects encoding/debris, not the theological or linguistic accuracy
// of every lyric. Never treat a clean scan as a complete editorial review.
if(process.argv.includes('--check')&&findings.length)process.exitCode=1
