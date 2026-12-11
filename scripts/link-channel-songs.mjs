// Apply the reviewed public-channel mapping after a lyric import. Never writes to YouTube.
import { readFileSync,writeFileSync,readdirSync } from 'node:fs'
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const {entries,channel,capturedAt}=read('src/channel-song-links.json')
const catalog={}
for(const language of ['malayalam','english','hindi']) {
 const dir=`public/song-library/${language}`
 const records=readdirSync(dir).filter(x=>x.endsWith('.json')&&x!=='index.json').map(x=>read(`${dir}/${x}`))
 for(const entry of entries.filter(x=>x.language===language&&x.newPage)) {
  const slug=entry.href.split('/').pop()
  if(records.some(x=>x.slug===slug))continue
  records.push({slug,title:entry.title,language,script:language==='malayalam'?'ml-Latn':language==='hindi'?'hi-Latn':'en',category:'From our channel',firstLine:`Watch ${entry.title} on Prayers With Promises.`,verses:[],videoUrl:'',channelOnly:true})
 }
 for(const record of records) {
  const href=`/songs/${language}/${record.slug}`
  record.channelVideos=entries.filter(x=>x.href===href||x.also?.includes(href)).map(({id,title,youtubeTitle,href,language,publishDate,lengthSeconds,kind})=>({id,title,youtubeTitle,href,language,publishDate,lengthSeconds,kind}))
 }
 records.sort((a,b)=>a.title.localeCompare(b.title,'en'))
 const metadata=records.map(({verses,romanized,videoUrl,related,channelVideos,...meta})=>({...meta,hasChannelVideo:!!channelVideos.length}))
 records.forEach((record,i)=>{record.related=metadata.slice(Math.max(0,i-2),i+4).filter(x=>x.slug!==record.slug).slice(0,4);writeFileSync(`${dir}/${record.slug}.json`,JSON.stringify(record))})
 writeFileSync(`${dir}/index.json`,JSON.stringify(metadata));catalog[language]=records
}
const source=read('channel-audit/song-links/public-uploads.json')
const missing=source.items.filter(x=>entries.every(e=>e.id!==x.id))
writeFileSync('channel-audit/song-links/MATCHES.md',`# Channel song links\n\nChannel: ${channel}\nPublic inventory refreshed: ${capturedAt}\n\n${entries.length} song uploads connected to ${new Set(entries.map(x=>x.href)).size} song pages; ${new Set(entries.filter(x=>x.newPage).map(x=>x.href)).size} new watch companions. ${missing.length} prayer, Scripture, message or other non-song uploads are excluded.\n\nMultiple recordings and clips of a song share one destination. Exact video IDs and reviewed title/lyric matches are used; uncertain matches receive a watch companion without unrelated lyrics. The upload titled Thedi Vanno has a conflicting description; it remains video-only rather than inheriting another song's lyrics. No YouTube titles, descriptions, comments or account settings were changed.\n\n| Upload | Song page | Match |\n|---|---|---|\n${entries.map(x=>`| [${x.title.replaceAll('|',' ')}](https://www.youtube.com/watch?v=${x.id}) | [Open](https://prayerswithpromises.com${x.href}) | ${x.method} |`).join('\n')}\n`)
console.log(`Connected ${entries.length} public song uploads to ${new Set(entries.map(x=>x.href)).size} song pages.`)
