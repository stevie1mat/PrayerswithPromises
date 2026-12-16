import { useState } from 'react'
import { Button } from './Button'
import { channelSongVideos, type ChannelSongVideo } from '../channelSongs'
const approvedVideoIds = new Set(channelSongVideos.map(video=>video.id))
export function ChannelSongVideos({videos}:{videos:ChannelSongVideo[]}) {
 const [loaded,setLoaded]=useState<Record<string,boolean>>({})
 const approved=videos.filter(video=>approvedVideoIds.has(video.id))
 if(!approved.length)return null
 return <section className="mt-8" aria-labelledby="channel-recordings-title"><h2 id="channel-recordings-title" className="font-display text-[27px] text-ink">Watch on Prayers With Promises</h2><div className="mt-5 grid gap-6">{approved.map(video=><article key={video.id} className="rounded-[16px] border border-line bg-card p-5 shadow-card"><p className="font-display text-[22px] leading-snug text-ink">{video.youtubeTitle}</p><p className="mt-2 text-[13px] text-muted">{video.kind==='clip'?'Channel clip':'Channel recording'} · <time dateTime={video.publishDate}>{video.publishDate.slice(0,10)}</time></p>{loaded[video.id]?<iframe className="mt-4 aspect-video w-full rounded-[12px]" src={`https://www.youtube-nocookie.com/embed/${video.id}`} title={video.youtubeTitle} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>:<div className="mt-4"><img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt={`${video.title} — Prayers With Promises video thumbnail`} width={480} height={360} loading="lazy" className="aspect-video w-full rounded-[12px] object-cover"/><p className="mt-4 text-[14px] leading-relaxed text-muted">Load the YouTube player to watch here, or open the recording directly on YouTube.</p><Button onClick={()=>setLoaded(v=>({...v,[video.id]:true}))} className="mt-4">Load video player</Button></div>}<a href={`https://www.youtube.com/watch?v=${video.id}`} className="mt-4 inline-block text-[14px] text-flame-ink hover:underline">Watch on YouTube →</a></article>)}</div></section>
}
