import type { ChannelSongVideo } from './channelSongs'
export const songLanguages = {
  malayalam: { name: 'Malayalam', native: 'മലയാളം', title: 'Malayalam Christian songs and lyrics', description: 'Read Malayalam Christian song lyrics and Manglish text, browse devotional songs by title, and explore songs from Prayers With Promises.', intro: 'Find Malayalam Christian songs for personal prayer, family worship and church singing. The archive includes romanized Malayalam (Manglish) and Malayalam-script entries where supplied. Open a song to read its available verses in order.', guidance: 'Search using the song’s English-letter title or first line. Script labels identify whether the supplied text is Malayalam or Manglish; these are source texts, not newly generated translations.' },
  english: { name: 'English', native: 'English', title: 'English Christian songs and hymn lyrics', description: 'Explore English Christian songs and hymn lyrics, with verses and choruses for reading and worship, alongside our hymn stories and Scripture links.', intro: 'Browse English Christian songs and hymns for quiet reading, family singing and worship. Each archive page preserves the available verses and chorus. Our separate public-domain hymn collection also includes author details, hymn stories and related Scripture.', guidance: 'Search by title or first line, then open the full song. Where the source includes a chorus, it appears in the supplied order. Writer and publication details are shown only when known.' },
  hindi: { name: 'Hindi', native: 'हिन्दी', title: 'Hindi Christian songs and lyrics', description: 'Read Hindi Christian song lyrics in Devanagari, find Yeshu worship songs by title or first line, and follow available links to recordings.', intro: 'Explore Hindi Christian songs, Yeshu bhajans and worship lyrics. Read the available Hindi verses and choruses without signing in. Titles use the source’s romanized spelling so you can find songs even when you do not have a Hindi keyboard.', guidance: 'Search by the romanized title or the Hindi first line. This collection keeps the source’s primary Hindi text. Secondary translations are not shown when their relationship to the song could not be established.' },
} as const
export type SongLanguage = keyof typeof songLanguages
export const songPageSize = 48
export function isSongLanguage(value: string): value is SongLanguage { return value in songLanguages }
export type ArchiveSong = { slug: string; title: string; language: SongLanguage; script: string; category: string; credits?: string[]; lyricSources?: {label: string; url: string}[]; readingNote?: {heading: string; paragraphs: string[]}; resources?: {label: string; url: string; note: string}[]; firstLine: string; channelOnly?: boolean; hasChannelVideo?: boolean; channelVideos?: ChannelSongVideo[]; related?: ArchiveSongMeta[]; romanized?: {label: string; lines: string[]}[]; verses: {label: string; lines: string[]; script?: string}[]; videoUrl: string }
export type ArchiveSongMeta = Omit<ArchiveSong,'verses'|'romanized'|'videoUrl'|'related'|'channelVideos'>
export const songHref = (song: Pick<ArchiveSong,'language'|'slug'>) => `/songs/${song.language}/${song.slug}`
export const catalogHref = (language: SongLanguage, page = 1) => `/songs/${language}${page > 1 ? `/page/${page}` : ''}`

export function songTextLabel(song: { language: SongLanguage; script?: string }) {
  if(song.script==='en')return 'English'
  if(song.script==='und-Beng')return 'Bengali-script'
  return songLanguages[song.language].name
}

// Keep complete song names; omit the brand suffix on individual song metadata.
export function songSeoTitle(song: Pick<ArchiveSong, 'title' | 'language' | 'channelOnly'> & {script?: string}) {
  return `${song.title} — ${songTextLabel(song)} ${song.channelOnly ? 'song video' : 'lyrics'}`
}
