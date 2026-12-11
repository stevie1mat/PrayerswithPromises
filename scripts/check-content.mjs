import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const {prayers,channelSongs}=read('src/discover.json')
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
for(const p of prayers){
 const verses=read(`public/bible/${p.scripture.book}.json`).chapters[p.scripture.chapter-1]
 assert(verses?.[p.scripture.verse-1],`Missing Scripture: ${p.slug}`)
 assert(clean(verses[p.scripture.verse-1]).includes(clean(p.scripture.text)),`Quotation mismatch: ${p.slug}`)
}
assert.equal(new Set(prayers.map(p=>p.slug)).size,prayers.length)
assert.equal(new Set(channelSongs.map(p=>p.slug)).size,channelSongs.length)
for(const s of channelSongs){assert(/^[A-Za-z0-9_-]{11}$/.test(s.videoId));assert(prayers.some(p=>p.slug===s.prayerSlug));assert(read(`public/bible/${s.book}.json`).chapters[s.chapter-1])}
console.log(`Verified ${prayers.length} Scripture excerpts and ${channelSongs.length} song companions.`)
