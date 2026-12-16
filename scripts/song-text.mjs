// Remove source-site controls, never lyrical words or entire song pages.
export function cleanLyricLine(value) {
 const line=String(value).trim()
 if (/^(?:.*? Lyrics (?:is|are|talks? about)\b|The meaning of the .* Lyrics is)/i.test(line)) return ''
 if (/^(?:download\s+(?:mp3|audio)|\[thaudio\b)/i.test(line)) return ''
 return line.replace(/\[\/?clear\]/gi,'').trim()
}
export function cleanVerses(verses=[]) {
 return verses.map(v=>({...v,lines:v.lines.map(cleanLyricLine).filter(Boolean)})).filter(v=>v.lines.length)
}
export function textIssues(text,language) {
 const issues=[]
 if (/\uFFFD|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]|Ã[\u0080-\u00bf]|â€|à¤|à´|\\u[0-9a-f]{4}/i.test(text)) issues.push('encoding damage')
 if (/https?:\/\/|\[(?:\/?clear|thaudio)\b|download\s+mp3/i.test(text)) issues.push('source website debris')
 if(language==='hindi') {
  const shusha=(text.match(/yaISau|p`Bau|maOM|Aa%maa|AaraQanaa|maoM|torI|\bhO\b|\]sa|\bmauJao\b/g)||[]).length
  if(shusha>=2||/yaISau|p`Bau|Aa%maa|AaraQanaa|svargaI-ya|dyaasaagar/.test(text)) issues.push('Shusha legacy font encoding')
  if(/iqdkjks|;h[’']kq|\bmlds\b|\bygq\b|\bgS\b|\besjk\b|\brsjs\b|\bvkjk\/kuk\b/.test(text))issues.push('Kruti Dev legacy font encoding')
 }
 return issues
}
