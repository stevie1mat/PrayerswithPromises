import promises from '../promises.json'
import type { ChannelShort } from './channel-shorts'

// Reviewed thematic pairings. A matching title selects supporting Scripture;
// it is never described as a verse quoted in the recording. Unknown themes
// receive no verse instead of an unrelated calendar promise.
const themes: [RegExp,string][] = [
 [/feel alone|loneliness|lonely/i,'When you feel alone'],
 [/strength at work|work today/i,'When your work feels unseen'],
 [/rest and peace|night prayer|sleep/i,'When your mind will not rest'],
 [/family and home|your family/i,'When you want a blessed home'],
 [/anxious|anxiety|worry/i,'When you are anxious'],
 [/financial|money|wise decisions/i,'When you need wisdom'],
 [/healing|health|sick/i,'When you need healing'],
 [/morning prayer|begin your day/i,'When you count your days'],
 [/depression|hope when/i,'When hope is low'],
]
export function matchShortPromise(video:ChannelShort) {
 // Prefer an explicit reference in the description to a thematic pairing.
 const explicit=promises.find(p=>new RegExp(`\\b${p.ref.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?![0-9])`,'i').test(video.description))
 if(explicit)return {...explicit,match:'reference' as const}
 const theme=themes.find(([pattern])=>pattern.test(video.title))?.[1]
 const match=theme?promises.find(p=>p.theme===theme):undefined
 return match?{...match,match:'theme' as const}:null
}
export function shortPrayerText(description:string) {
 const body=description.split(/\n\s*(?:Prayers With Promises|https?:\/\/|#)/i)[0].trim()
 return /\bamen[.!]?\s*$/i.test(body)?body:null
}
