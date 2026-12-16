import { SHORTS_CHANNEL, SHORTS_CHANNEL_URL, selectLatestShort, type ChannelShort } from '../lib/channel-shorts'
import { matchShortPromise } from '../lib/short-promise'
const FRESH_MS=5*60_000
const cacheKey=new Request('https://prayerswithpromises.com/_internal/channel-short-v1')
type Snapshot={video:ChannelShort|null;checkedAt:string}
async function publicText(url:string) {
 const response=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0','Accept-Language':'en-US,en;q=0.8'},signal:AbortSignal.timeout(10_000)})
 if(!response.ok)throw new Error('Public channel metadata unavailable')
 const text=await response.text()
 if(text.length>4_000_000)throw new Error('Unexpected channel response')
 return text
}
export async function latestChannelShort() {
 const cache=await caches.open('channel-shorts-v1')
 let saved:Snapshot|undefined
 try{const response=await cache.match(cacheKey);if(response)saved=await response.json<Snapshot>()}catch{/* Cache failure must not break the public page. */}
 if(saved&&Date.now()-Date.parse(saved.checkedAt)<FRESH_MS)return {...saved,promise:saved.video?matchShortPromise(saved.video):null,stale:false}
 try{
  const [feed,page]=await Promise.all([publicText(`https://www.youtube.com/feeds/videos.xml?channel_id=${SHORTS_CHANNEL}`),publicText(SHORTS_CHANNEL_URL)])
  const snapshot:Snapshot={video:selectLatestShort(feed,page),checkedAt:new Date(Date.now()).toISOString()}
  try{await cache.put(cacheKey,new Response(JSON.stringify(snapshot),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=86400'}}))}catch{/* The fresh result is still usable. */}
  return {...snapshot,promise:snapshot.video?matchShortPromise(snapshot.video):null,stale:false}
 }catch{
  // Older cached results are explicitly labeled; never substitute a manually saved film.
  return saved?{...saved,promise:saved.video?matchShortPromise(saved.video):null,stale:true}:{video:null,promise:null,checkedAt:null,stale:true}
 }
}
