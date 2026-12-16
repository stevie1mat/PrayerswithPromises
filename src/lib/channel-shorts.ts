export const SHORTS_CHANNEL = 'UCLYAvOLIC0vYV9mnIaqXLXQ'
export const SHORTS_CHANNEL_URL = `https://www.youtube.com/channel/${SHORTS_CHANNEL}/shorts`
export type ChannelShort = { id: string; title: string; publishedAt: string; description: string }

function xmlText(value: string) {
 return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n:string)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):parseInt(n,10))).replace(/&(amp|lt|gt|quot|apos);/g,(_,n:string)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[n]!)).trim()
}
export function parseChannelFeed(xml: string, now = Date.now()): ChannelShort[] {
 const tag=(s:string,n:string)=>xmlText(s.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)<\\/${n}>`))?.[1]||'')
 const feedChannel=tag(xml,'yt:channelId')
 const canonicalAuthor=tag(xml,'uri')===`https://www.youtube.com/channel/${SHORTS_CHANNEL}`
 if(feedChannel!==SHORTS_CHANNEL&&!(feedChannel===SHORTS_CHANNEL.slice(2)&&canonicalAuthor))throw new Error('Unexpected feed channel')
 return [...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)].flatMap(([,entry])=>{
  const id=tag(entry,'yt:videoId'),title=tag(entry,'title'),publishedAt=tag(entry,'published'),description=tag(entry,'media:description')
  const date=Date.parse(publishedAt)
  return tag(entry,'yt:channelId')===SHORTS_CHANNEL&&/^[\w-]{11}$/.test(id)&&title&&Number.isFinite(date)&&date<=now?[{id,title,publishedAt,description}]:[]
 }).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt))
}
export function parseShortIds(page: string): Set<string> {
 const match=page.match(/(?:var\s+)?ytInitialData\s*=\s*({[\s\S]*?});\s*<\/script>/)
 if(!match)throw new Error('Shorts page data unavailable')
 const data=JSON.parse(match[1]);let channel='';const ids=new Set<string>()
 const walk=(node:unknown,depth=0)=>{
  if(!node||typeof node!=='object'||depth>80)return
  const n=node as Record<string,any>
  if(n.channelMetadataRenderer?.externalId)channel=n.channelMetadataRenderer.externalId
  const item=n.shortsLockupViewModel
  const id=item?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId
  const url=item?.onTap?.innertubeCommand?.commandMetadata?.webCommandMetadata?.url
  if(typeof id==='string'&&/^[\w-]{11}$/.test(id)&&url===`/shorts/${id}`)ids.add(id)
  // Support the older public Shorts page renderer too.
  if(n.reelItemRenderer?.videoId&&/^[\w-]{11}$/.test(n.reelItemRenderer.videoId))ids.add(n.reelItemRenderer.videoId)
  for(const value of Object.values(n))if(Array.isArray(value))value.forEach(v=>walk(v,depth+1));else if(value&&typeof value==='object')walk(value,depth+1)
 }
 walk(data)
 if(channel!==SHORTS_CHANNEL)throw new Error('Unexpected Shorts channel')
 if(!ids.size)throw new Error('No recognizable Shorts found')
 return ids
}
export function selectLatestShort(feed: string, page: string, now = Date.now()): ChannelShort | null {
 const ids=parseShortIds(page)
 return parseChannelFeed(feed,now).find(video=>ids.has(video.id))||null
}
