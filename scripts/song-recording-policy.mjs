import { readFileSync } from 'node:fs'
const snapshot=JSON.parse(readFileSync('src/channel-song-links.json','utf8'))
const channel='UCLYAvOLIC0vYV9mnIaqXLXQ'
if(snapshot.channel!==channel)throw new Error('Unexpected song-channel mapping')
export function applySongRecordingPolicy(song) {
 const href=`/songs/${song.language}/${song.slug}`
 // The source archive's recording URLs are never published. Only the reviewed
 // mapping for this exact destination can supply a recording.
 song.videoUrl=''
 song.channelVideos=snapshot.entries.filter(entry=>entry.href===href||entry.also?.includes(href)).map(({id,title,youtubeTitle,href,language,publishDate,lengthSeconds,kind})=>({id,title,youtubeTitle,href,language,publishDate,lengthSeconds,kind}))
 return song
}
