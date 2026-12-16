// Import user-supplied song text; keep source provenance private and records reproducible.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { cleanLyricLine } from './song-text.mjs'
const importTs=async (path,site=false)=>{let code=readFileSync(path,'utf8').replace(/import migratedSongsData from ['"]\.\/migrated-songs\.json['"];?/, 'const migratedSongsData = [];');if(site)code=code.replace(/import site from ['"]\.\/site\.json['"];?/,`const site = ${readFileSync('src/site.json','utf8')};`);return import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'))}
const core=(await importTs('src/content.ts',true)).songs
const sourceSongs=(await importTs('.import/quiz-master-src/src/data/songs.ts')).songs
const base='.import/quiz-master-src/src/data'
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const groups={english:['english-songs.json'],malayalam:['migrated-songs.json','songs.ts'],hindi:readdirSync(base+'/hindi-songs').filter(x=>x.endsWith('.json')).sort().map(x=>'hindi-songs/'+x)}
const audit={source:'https://github.com/ImageGrabber/quiz-master-admin-boost',imported:[],skipped:[],merged:[]}
const catalog={}
const clean=v=>String(v||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
for(const [language,files] of Object.entries(groups)){
 const records=[],seen=new Map(),slugs=new Set()
 for(const file of files)for(const row of (file.endsWith('.ts')?sourceSongs:read(base+'/'+file))){
  const source={file:'src/data/'+file,id:row.id,title:row.title}
  const t=row.translations||{}
  if(language==='malayalam' && /hindi|english/i.test(t.malayalam?.lang||'')){audit.skipped.push({...source,reason:'Language label does not match Malayalam collection'});continue}
  const primary=language==='malayalam'?(t.malayalam_unicode||t.malayalam):t[language]
  const verses=(primary?.lyrics||[]).map(v=>({label:clean(v.verse),lines:(v.lines||[]).flatMap(l=>String(l).split('\n')).map(clean).map(cleanLyricLine).filter(Boolean)})).filter(v=>v.lines.length)
  const lines=verses.flatMap(v=>v.lines)
  if(!clean(row.title)||new Set(lines).size<4||lines.join(' ').length<100){audit.skipped.push({...source,reason:'Incomplete lyric text; needs editorial review'});continue}
  const title=clean(row.title).replace(/\s*&\s*$/,'').trim()
  const normalize=v=>String(v).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  const existing=language==='english'?core.find(x=>{const a=normalize(x.verses[0].split('\n')[0]),b=normalize(lines[0]);return a.length>20&&(a===b)}):null
  if(existing){audit.merged.push({...source,into:'/songs/'+existing.slug,reason:'Existing hymn page retained'});continue}
  const fingerprint=createHash('sha256').update(lines.join(' ').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')).digest('hex')
  const titleKey=title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  if(seen.has(fingerprint)||seen.has('title:'+titleKey)){audit.merged.push({...source,into:seen.get(fingerprint)||seen.get('title:'+titleKey),reason:'Same lyrics or title within language; first complete record retained'});continue}
  let slug=String(row.slug||row.id||'').toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'')
  if(!slug)slug='song-'+fingerprint.slice(0,12)
  if(slugs.has(slug))slug+='-'+fingerprint.slice(0,8)
  slugs.add(slug)
  const href=`/songs/${language}/${slug}`
  seen.set(fingerprint,href);seen.set('title:'+titleKey,href)
  let videoUrl=''
  try{const u=new URL(row.videoUrl);if(['youtube.com','www.youtube.com','youtu.be'].includes(u.hostname)){const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.pathname.startsWith('/embed/')?u.pathname.split('/')[2]:u.searchParams.get('v');if(/^[\w-]{11}$/.test(id||''))videoUrl='https://www.youtube.com/watch?v='+id}}catch{}
  // Secondary fields contain mismatched translations. Import primary text only.
  const record={slug,title,language,script:language==='malayalam'?(/[\u0D00-\u0D7F]/.test(lines.join(' '))?'ml':'ml-Latn'):language==='hindi'?(/[\u0900-\u097F]/.test(lines.join(' '))?'hi':'hi-Latn'):'en',category:clean(row.category),verses,videoUrl,firstLine:lines[0]}
  if(language==='malayalam'&&t.malayalam_unicode&&t.malayalam){record.romanized=(t.malayalam.lyrics||[]).map(v=>({label:clean(v.verse),lines:(v.lines||[]).flatMap(l=>String(l).split('\n')).map(clean).map(cleanLyricLine).filter(Boolean)})).filter(v=>v.lines.length)}
  records.push(record);audit.imported.push({...source,href})
 }
 records.sort((a,b)=>a.title.localeCompare(b.title,'en'))
 catalog[language]=records
 const metadata=records.map(({verses,romanized,videoUrl,...meta})=>meta)
 records.forEach((record,i)=>{record.related=metadata.slice(Math.max(0,i-2),i+4).filter(x=>x.slug!==record.slug).slice(0,4)})
 const dir='public/song-library/'+language;rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true})
 for(const record of records)writeFileSync(dir+'/'+record.slug+'.json',JSON.stringify(record))
 writeFileSync(dir+'/index.json',JSON.stringify(metadata))
}
for(const row of read(base+'/scraped-blog-songs.json'))audit.skipped.push({file:'src/data/scraped-blog-songs.json',title:row.title,reason:'Unstructured blog text mixes lyrics, chords, promotional/download links and commentary; needs editorial extraction'})
mkdirSync('.import',{recursive:true});writeFileSync('.import/song-import-manifest.json',JSON.stringify(audit,null,2))
writeFileSync('.import/song-catalog.json',JSON.stringify(catalog))
writeFileSync('SONG-IMPORT-AUDIT.md',`# Song content import\n\nSource: ${audit.source}\n\n${Object.entries(catalog).map(([k,v])=>`- ${k}: ${v.length} complete song pages`).join('\n')}\n- ${audit.skipped.length} incomplete, mislabeled or unstructured records excluded.\n- ${audit.merged.length} duplicate records merged.\n\nPrimary lyric fields and same-record Malayalam-script/Manglish counterparts are imported. Secondary cross-language translation fields were omitted because sampled records contain unrelated songs. Song language labels follow the source and require editorial review; no new translations, writers, dates, song meanings or channel ownership claims were invented. Unstructured scraped-blog records were inspected and excluded pending editorial extraction of their mixed prose, chords and download promotions. This import does not classify the source archive as public domain. Recordings link to their supplied YouTube URLs rather than being copied or loaded automatically. Existing hymn and channel pages remain unchanged.\n\nPrivate per-record provenance and exclusions: .import/song-import-manifest.json. Re-run with node scripts/import-songs.mjs after placing source JSON files in .import/quiz-master-src/src/data/.\n`)
console.log(Object.fromEntries(Object.entries(catalog).map(([k,v])=>[k,v.length])), 'skipped',audit.skipped.length,'merged',audit.merged.length)
