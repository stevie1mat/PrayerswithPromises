import { mkdirSync, writeFileSync } from 'node:fs'
const e = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const diagrams = {
 'bible-structure': ['The Bible: 66 books', ['Old Testament','New Testament'], ['39 books','27 books'], 'The 66-book Bible collection contains 39 Old Testament books and 27 New Testament books.'],
 'song-languages': ['Start with your song language', ['Malayalam','English','Hindi'], ['Script or Manglish where supplied','Songs and hymn words','Devanagari song words'], 'Choose Malayalam, English or Hindi, then search for a title or first line and open a song.'],
 'study-steps': ['A thoughtful path through a passage', ['Read the text','Explore the context','Reflect and respond'], ['Notice the words and questions','Check the surrounding chapter','Choose an honest next step'], 'Read the Bible passage, explore its context and then reflect on an appropriate response.'],
 'family-steps': ['A shared moment with Scripture', ['Read together','Ask and listen','Practise kindness'], ['Choose a story or verse','Make room for real questions','Take one small shared action'], 'A family activity moves from reading together to asking questions and practising kindness.'],
 'place-study': ['Connect a Bible place with its passage', ['Find the name','Read its references','Consider the setting'], ['Search or filter the map','Return to the full chapter','Respect approximate locations'], 'Search for a place, read its Bible references and consider the setting; historical locations may be approximate.'],
}
mkdirSync('public/images/guides',{recursive:true})
for(const [slug,[title,labels,notes,description]] of Object.entries(diagrams)) {
 const n=labels.length,w=n===2?500:340,gap=30,start=(1200-(w*n+gap*(n-1)))/2
 const boxes=labels.map((label,i)=>{const x=start+i*(w+gap);return `<rect x="${x}" y="160" width="${w}" height="170" rx="18" fill="#fff" stroke="#e4b6a2"/><text x="${x+24}" y="200" font-size="18" fill="#b23c0b">${i+1 < 10 ? '0'+(i+1):i+1}</text><text x="${x+24}" y="243" font-size="25" font-weight="600" fill="#121214">${e(label)}</text><text x="${x+24}" y="285" font-size="17" fill="#3f3f46">${e(notes[i])}</text>`}).join('')
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 420" width="1200" height="420" role="img" aria-labelledby="title desc"><title id="title">${e(title)}</title><desc id="desc">${e(description)}</desc><rect width="1200" height="420" rx="24" fill="#fff1ea"/><g font-family="Arial, sans-serif"><text x="50" y="68" font-size="15" letter-spacing="2" fill="#b23c0b">PRAYERS WITH PROMISES · READING GUIDE</text><text x="50" y="117" font-size="34" font-weight="600" fill="#121214">${e(title)}</text>${boxes}<text x="50" y="380" font-size="16" fill="#5b5b66">${slug==='bible-structure'?'Choose a book, open a chapter and read freely.':'A guide to using the collection, with Scripture and context kept together.'}</text></g></svg>`
 writeFileSync(`public/images/guides/${slug}.svg`,svg+'\n')
}
console.log('Created five original lightweight SVG guide diagrams.')
