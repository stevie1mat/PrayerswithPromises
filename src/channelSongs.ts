import snapshot from './channel-song-links.json'
export type ChannelSongVideo = { id:string; title:string; youtubeTitle:string; href:string; language:string; publishDate:string; lengthSeconds:number; kind:string; also?:string[] }
export const channelSongVideos: ChannelSongVideo[] = snapshot.entries
export const videosForSong = (href:string) => channelSongVideos.filter(v=>v.href===href || v.also?.includes(href))
export const channelSongCards = channelSongVideos.filter((v,i,all)=>all.findIndex(x=>x.href===v.href)===i)
export function channelVideoSchema(v:ChannelSongVideo) {
 return { '@type':'VideoObject', name:v.youtubeTitle, description:`${v.title} on the Prayers With Promises YouTube channel.`, uploadDate:v.publishDate, duration:`PT${v.lengthSeconds}S`, thumbnailUrl:`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, embedUrl:`https://www.youtube.com/embed/${v.id}`, url:`https://www.youtube.com/watch?v=${v.id}`, publisher:{'@type':'Organization',name:'Prayers With Promises',url:'https://prayerswithpromises.com/'} }
}
