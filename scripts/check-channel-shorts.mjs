import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const source=p=>readFileSync(p,'utf8')
function moduleURL(path,replacements={}){
 let code=source(path)
 for(const [from,to] of Object.entries(replacements))code=code.replaceAll(from,to)
 return 'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64')
}
const helperURL=moduleURL('src/lib/channel-shorts.ts')
const promiseURL=moduleURL('src/lib/short-promise.ts',{"import promises from '../promises.json'":`const promises=${source('src/promises.json')}`})
const {SHORTS_CHANNEL,parseChannelFeed,selectLatestShort}=await import(helperURL)
const {matchShortPromise,shortPrayerText}=await import(promiseURL)
const entry=(id,title,published,description='Heavenly Father,\nHelp me today.\nAmen.\n\nPrayers With Promises\nhttps://prayerswithpromises.com')=>`<entry><yt:videoId>${id}</yt:videoId><yt:channelId>${SHORTS_CHANNEL}</yt:channelId><title>${title}</title><published>${published}</published><media:description>${description}</media:description></entry>`
const feed=`<feed><yt:channelId>${SHORTS_CHANNEL}</yt:channelId>${entry('oldSHORT123','A Prayer for Rest','2026-12-15T12:00:00Z')}${entry('longFORM123','Long sermon','2026-12-16T16:00:00Z')}${entry('RKh4NRmx3xk','A Prayer for When You Feel Alone | Prayer For Today','2026-12-16T15:05:06Z')}${entry('futureSH123','Future video','2099-01-01T00:00:00Z')}</feed>`
const page=`<script>var ytInitialData = ${JSON.stringify({metadata:{channelMetadataRenderer:{externalId:SHORTS_CHANNEL}},contents:['oldSHORT123','RKh4NRmx3xk','futureSH123'].map(id=>({shortsLockupViewModel:{onTap:{innertubeCommand:{reelWatchEndpoint:{videoId:id},commandMetadata:{webCommandMetadata:{url:'/shorts/'+id}}}}}}))})};</script>`
const now=Date.parse('2026-12-16T18:00:00Z')
const latest=selectLatestShort(feed,page,now)
assert.equal(parseChannelFeed(feed.replace(`<yt:channelId>${SHORTS_CHANNEL}</yt:channelId>`,`<yt:channelId>${SHORTS_CHANNEL.slice(2)}</yt:channelId><author><uri>https://www.youtube.com/channel/${SHORTS_CHANNEL}</uri></author>`),now)[0].id,'longFORM123','Feed-level channel IDs may omit UC when author and entries verify ownership')
assert.equal(latest.id,'RKh4NRmx3xk','Select the newest published Short, not a newer long-form upload')
assert.equal(matchShortPromise(latest).ref,'Deuteronomy 31:8')
assert.equal(matchShortPromise({...latest,title:'Unknown topic',description:'Prayer referencing John 14:27.'}).ref,'John 14:27')
assert.equal(matchShortPromise({...latest,title:'Unknown topic'}),null,'Unknown topic must not inherit unrelated daily Scripture')
assert.equal(shortPrayerText(latest.description),'Heavenly Father,\nHelp me today.\nAmen.')
assert.equal(shortPrayerText('No prayer included'),null)
assert.throws(()=>parseChannelFeed(feed.replaceAll(SHORTS_CHANNEL,'OTHER_CHANNEL'),now))
assert.throws(()=>selectLatestShort(feed,page.replaceAll(SHORTS_CHANNEL,'OTHER_CHANNEL'),now))
assert.throws(()=>selectLatestShort(feed,'<html>Consent required</html>',now))
let calls=0,fail=false,clock=now,currentFeed=feed,currentPage=page
const savedNow=Date.now,savedFetch=globalThis.fetch,savedCaches=globalThis.caches
Date.now=()=>clock
const cache=new Map()
globalThis.caches={open:async()=>({match:async key=>cache.get(key.url)?.clone(),put:async(key,response)=>cache.set(key.url,response.clone())})}
globalThis.fetch=async url=>{calls++;if(fail)throw new Error('Upstream unavailable');return new Response(String(url).includes('/feeds/')?currentFeed:currentPage)}
try{
 const workerURL=moduleURL('src/worker/channel-shorts.ts',{"'../lib/channel-shorts'":JSON.stringify(helperURL),"'../lib/short-promise'":JSON.stringify(promiseURL)})
 const {latestChannelShort}=await import(workerURL)
 const first=await latestChannelShort();assert.equal(first.video.id,latest.id);assert.equal(first.promise.ref,'Deuteronomy 31:8');assert.equal(calls,2)
 await latestChannelShort();assert.equal(calls,2,'Cache prevents upstream calls on every visit')
 currentFeed=feed.replace('RKh4NRmx3xk','NEWshort123').replace('When You Feel Alone','Strength at Work Today')
 currentPage=page.replaceAll('RKh4NRmx3xk','NEWshort123')
 clock+=301_000;const updated=await latestChannelShort();assert.equal(calls,4,'Refresh automatically after five minutes');assert.equal(updated.video.id,'NEWshort123');assert.equal(updated.promise.ref,'Colossians 3:23','New upload must change the Scripture too')
 fail=true;clock+=301_000;const stale=await latestChannelShort();assert.equal(stale.stale,true);assert.equal(stale.video.id,'NEWshort123');assert.equal(stale.promise.ref,'Colossians 3:23','Failure preserves a matched pair')
 cache.clear();const missing=await latestChannelShort();assert.equal(missing.video,null);assert.equal(missing.promise,null,'No manually saved fallback')
}finally{Date.now=savedNow;globalThis.fetch=savedFetch;globalThis.caches=savedCaches}
const home=source('src/pages/Home.tsx')
assert(!home.includes('It prays this same promise')&&!home.includes('separate from the daily promise'))
assert(home.includes('matchShortPromise(video)')&&home.includes('shortPrayerText(video.description)'))
console.log('Passed Short selection, channel ownership, future/long-form exclusion, Scripture/theme pairing, original prayer, refresh/cache and upstream-failure checks.')

if(process.env.CHANNEL_FEED_FILE&&process.env.CHANNEL_SHORTS_FILE){
 const live=selectLatestShort(source(process.env.CHANNEL_FEED_FILE),source(process.env.CHANNEL_SHORTS_FILE))
 assert(live);const paired=matchShortPromise(live);assert(paired);assert(shortPrayerText(live.description))
 console.log('Public channel verified:',live.id,live.title,'—',paired.ref)
}
