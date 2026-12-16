// Generate useful, route-specific HTML from the same content as the client.
// The existing React app enhances these documents; no private browser data is rendered.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import ts from 'typescript'
import { createServer, loadEnv } from 'vite'
const site = JSON.parse(readFileSync('src/site.json', 'utf8'))
const env = { ...loadEnv('production', process.cwd(), ''), ...process.env }
const base = new URL(env.VITE_SITE_URL || site.origin)
if (base.protocol !== 'https:' || base.pathname !== '/' || base.search || base.hash) throw Error('VITE_SITE_URL must be an HTTPS origin without a path, query or hash.')
const origin=base.origin
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const importTs=async p=>{
 const src=readFileSync(p,'utf8').replace(/import site from ['"]\.\/site\.json['"];?/, `const site = ${JSON.stringify(site)};`).replace(/import promiseData from ['"]\.\/promises\.json['"];?/, `const promiseData = ${readFileSync('src/promises.json','utf8')};`).replace(/import videoData from ['"]\.\/promise-videos\.json['"];?/, `const videoData = ${readFileSync('src/promise-videos.json','utf8')};`)
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
}
const searchGuides=read('src/search-guides.json')
const searchImprovements=read('src/search-performance.json')
const normalizeSearchPath=path=>decodeURIComponent(path).replace(/^\/read\//,'/bible/')
const searchImprovementByPath=new Map(searchImprovements.map(item=>[normalizeSearchPath(item.path),item]))
const { readerHref }=await importTs('src/lib/readerHref.ts')
const content=await importTs('src/content.ts')
const impQ=(await importTs('src/imported/quiz-bank.ts')).importedQuizzes
const impS=(await importTs('src/imported/stories.ts')).importedStories
const impSQ=(await importTs('src/imported/stories.ts')).storyQuizzes
const impA=(await importTs('src/imported/answers.ts')).importedAnswers
const impSt=(await importTs('src/imported/studies.ts')).importedStudies
const plansModule=await importTs('src/plans.ts')
const { prayers, channelSongs }=read('src/discover.json')
const mainPages=read('src/main-page-seo.json'),mainGuides=read('src/main-page-guides.json')
const books=read('public/bible/books.json'), topics=read('public/data/topics.json')
const bible=new Map(books.map(b=>[b.id,read(`public/bible/${b.id}.json`)]))
const intros=read('public/study/intros.json')
const index=read('public/study/dict/index.json')
const letters=new Map([...new Set(Object.values(index))].map(l=>[l,read(`public/study/dict/${l}.json`)]))
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link=(href,label)=>`<a class="text-flame-ink hover:underline" href="${e(href)}">${e(label)}</a>`
const p=text=>`<p class="mt-4 text-[16px] leading-[1.8] text-body">${e(text)}</p>`
const h=text=>`<h2 class="mt-8 font-display text-[26px] font-medium text-ink">${e(text)}</h2>`
const list=items=>`<ul class="mt-5 grid gap-3 sm:grid-cols-2">${items.map(x=>`<li class="rounded-[12px] border border-line bg-card p-4">${link(x.href,x.title)}</li>`).join('')}</ul>`
const paragraphs=values=>values.map(p).join('')
const safeJson=v=>JSON.stringify(v).replace(/</g,'\\u003c')
const template=readFileSync('dist/client/index.html','utf8')
const renderer = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', esbuild: { jsx: 'automatic' } })
let renderSearchLandingContext, renderMainGuide, renderMainCollection, renderPrayers, renderPrayer, footerMarkup, renderSongs, renderSearchGuide, homeMarkup, renderSongLanguage, renderArchiveSong, renderChannelSongs, renderChannelCompanion, renderPolicy, renderAbout
try {
 const rendered = await renderer.ssrLoadModule('/scripts/render-home.tsx')
 renderSearchGuide = rendered.renderSearchGuide
 renderSearchLandingContext = rendered.renderSearchLandingContext
 const { renderHome } = rendered
 renderSongLanguage = rendered.renderSongLanguage
 renderArchiveSong = rendered.renderArchiveSong
 renderPolicy = rendered.renderPolicy
 renderAbout = rendered.renderAbout
 renderMainGuide = rendered.renderMainGuide
 renderMainCollection = rendered.renderMainCollection
 renderPrayers = rendered.renderPrayers
 renderPrayer = rendered.renderPrayer
 footerMarkup = rendered.renderFooter()
 renderSongs = rendered.renderSongs
 renderChannelSongs = rendered.renderChannelSongs
 renderChannelCompanion = rendered.renderChannelCompanion
 homeMarkup = renderHome()
} finally {
 await renderer.close()
}
const publisher={ '@type':'Organization','@id':origin+'/#publisher',name:'Prayers With Promises',url:origin+'/',sameAs:[content.brand.youtube] }
const website={ '@type':'WebSite','@id':origin+'/#website',name:site.name,alternateName:'prayerswithpromises.com',url:origin+'/',publisher:{'@id':publisher['@id']},inLanguage:'en' }
const routes=new Map()
const pageTitle=(title,path='')=>(/^\/songs\/.+/.test(path)||title.includes(site.name))?title:`${title} | ${site.name}`
function add(path,title,description,body,{type='website',noindex=false,canonical=path,video,fullMarkup,inLanguage,channelVideos=[]}={}){
 const mainPage=mainPages.find(page=>page.path===path)
 if(mainPage){title=mainPage.title;description=mainPage.description;fullMarkup=renderMainCollection(path)||fullMarkup}
 const improvement=searchImprovementByPath.get(normalizeSearchPath(path))
 if(improvement){title=improvement.title;description=improvement.description}
 const guide=searchGuides.find(x=>x.path===path)
 if(guide){title=guide.title;description=guide.description;body+=renderSearchGuide(path);type='article'}
 if(routes.has(path))throw Error('Duplicate route: '+path)
 const breadcrumb={'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Prayers With Promises',item:origin+'/'},...(path==='/'?[]:[{'@type':'ListItem',position:2,name:title,item:origin+canonical}])]}
 const songPath=path.match(/^\/songs\/(malayalam|english|hindi)(?:\/(.*))?$/)
 if(songPath){const language=songPath[1],name=language[0].toUpperCase()+language.slice(1);breadcrumb.itemListElement=[breadcrumb.itemListElement[0],{'@type':'ListItem',position:2,name:'Songs',item:origin+'/songs'},{'@type':'ListItem',position:3,name:name+' Christian songs',item:origin+'/songs/'+language},...(songPath[2]?[{'@type':'ListItem',position:4,name:title,item:origin+canonical}]:[])]}
 const graph=[publisher,website,breadcrumb]
 const mainGuide=mainGuides.find(guide=>guide.path===path)
 if(mainPage)graph.push({'@type':mainPage.kind,name:title,description,url:origin+canonical,inLanguage:'en',...(mainGuide?{primaryImageOfPage:{'@type':'ImageObject',url:origin+mainGuide.image}}:{})})
 for(const v of channelVideos)graph.push({'@type':'VideoObject',name:v.youtubeTitle,description:`${v.title} on the Prayers With Promises YouTube channel.`,uploadDate:v.publishDate,duration:`PT${v.lengthSeconds}S`,thumbnailUrl:`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,embedUrl:`https://www.youtube.com/embed/${v.id}`,url:`https://www.youtube.com/watch?v=${v.id}`,publisher:{'@id':publisher['@id']}})
 if(type==='article')graph.push({'@type':inLanguage?'CreativeWork':'Article',headline:title,description,mainEntityOfPage:origin+canonical,...(guide?{image:origin+guide.image}:{}),publisher:{'@id':publisher['@id']},...(inLanguage?{inLanguage}:{author:{'@id':publisher['@id']}})})
 if(video)graph.push({'@type':'VideoObject',name:video.title,description:video.summary,uploadDate:video.uploadDate,duration:video.duration,thumbnailUrl:video.thumbnailUrl,embedUrl:`https://www.youtube.com/embed/${video.videoId}`,url:`https://www.youtube.com/watch?v=${video.videoId}`,publisher:{'@id':publisher['@id']}})
 let html=template.replace(/<title>[\s\S]*?<\/title>/,`<title>${e(pageTitle(title,path))}</title>`)
 for(const key of ['description','og:description','twitter:description'])html=html.replace(new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="[^"]*"\\s*\\/?>(?:\\s*)`),`<meta ${key.startsWith('og:')?'property':'name'}="${key}" content="${e(description)}" />\n`)
 for(const key of ['og:title','twitter:title'])html=html.replace(new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="[^"]*"\\s*\\/?>`),`<meta ${key==='og:title'?'property':'name'}="${key}" content="${e(pageTitle(title,path))}" />`)
 html=html.replace(/<meta name="robots"[^>]*>/,`<meta name="robots" content="${noindex?'noindex,follow':'index,follow'}" />`)
 html=html.replace(/<link rel="canonical"[^>]*>/,`<link rel="canonical" href="${e(origin+canonical)}" />`)
 html=html.replace(/<meta property="og:url"[^>]*>/,`<meta property="og:url" content="${e(origin+canonical)}" />`).replace(/<meta property="og:type"[^>]*>/,`<meta property="og:type" content="${type}" />`)
 if(guide || improvement?.image) {
  const image=guide?.image || improvement.image
  html=html.replace(/<meta property="og:image"[^>]*>/,`<meta property="og:image" content="${e(origin+image)}" />`).replace(/<meta name="twitter:image"[^>]*>/,`<meta name="twitter:image" content="${e(origin+image)}" />`)
 }
 html=html.replaceAll(site.origin,origin)
 html=html.replace(/<script type="application\/ld\+json" id="publisher-schema">[\s\S]*?<\/script>/,`<script type="application/ld+json" id="publisher-schema">${safeJson({'@context':'https://schema.org','@graph':[publisher,website]})}</script><script type="application/ld+json" data-page="schema">${safeJson({'@context':'https://schema.org','@graph':graph.slice(2)})}</script>`)
 const markup=`<header class="border-b border-line bg-paper"><nav aria-label="Main" class="mx-auto flex max-w-[1140px] flex-wrap items-center gap-5 px-5 py-6"><a href="/" class="font-display text-[21px] font-medium text-ink">${e(site.name)}</a>${[['/prayers','Prayers'],['/songs','Songs'],['/bible','Bible'],['/quizzes','Quizzes'],['/kids','Kids'],['/about','About']].map(([href,label])=>link(href,label)).join(' ')}</nav></header><main id="main" class="mx-auto max-w-[1140px] px-5 py-14 sm:px-8"><p class="text-[12px] uppercase tracking-[0.14em] text-gold-ink">Prayers With Promises</p><h1 class="mt-3 font-display text-[44px] font-medium leading-[1.1] text-ink">${e(title)}</h1>${p(description)}${body}</main>${footerMarkup}`
 const pageMarkup=(fullMarkup || (path==='/'?homeMarkup:markup)).replace('</main>',renderMainGuide(path)+renderSearchLandingContext(path)+'</main>')
  .replace(/(<a\b[^>]*\bhref=")([^"<>]*)(")/g, (_all,before,href,after)=>before+readerHref(href)+after)
 html=html.replace('<div id="root"></div>',`<div id="root">${pageMarkup}</div>`)
 const out=path==='/'?'dist/client/index.html':`dist/client${decodeURIComponent(path)}.html`
 mkdirSync(dirname(out),{recursive:true});writeFileSync(out,html)
 routes.set(path,{title,description,noindex,canonical})
}
add('/','Prayers With Promises — Prayers, Songs & Bible',content.brand.description,'')

add('/prayers','Christian prayers by topic for everyday life','Find Christian prayers for strength, healing, protection, peace, family, relationships, work, hope and gratitude. Share a prayer request without an account.','',{fullMarkup:renderPrayers()})
for(const topic of read('src/prayerTopics.json'))add('/prayers/topic/'+topic.slug,'Prayers for '+topic.title.toLowerCase(),`${topic.description} Read ${prayers.filter(p=>p.topic===topic.slug).length} original prayers with KJV Scripture, reflections and practical steps.`,'',{fullMarkup:renderPrayers(topic.slug)})
for(const x of prayers)add('/prayers/'+x.slug,x.title,x.summary,'',{type:'article',fullMarkup:renderPrayer(x.slug)})
add('/prayer-review','Prayer request review','Private moderation of community prayer requests.',p('Moderator access is required. No prayer requests are included in this page.'),{noindex:true})

const channelLinks=read('src/channel-song-links.json').entries
add('/songs/channel','Christian songs from the Prayers With Promises YouTube channel','Watch Malayalam, Hindi and English Christian songs from Prayers With Promises, with full recordings, short clips and links to available lyrics.','',{fullMarkup:renderChannelSongs()})
add('/songs','Christian songs by language','Choose Malayalam, English or Hindi Christian songs. Browse by title or first line and read song lyrics, verses and choruses freely without login.','',{fullMarkup:renderSongs()})
for(const x of channelSongs)add('/songs/'+x.slug,x.title+' — Malayalam Christian song',x.summary,p(x.nativeTitle)+h('Watch the lyric video')+p('Load the video player in the interactive page, or watch directly on YouTube. The Scripture reflection below is available in full.')+link(`https://www.youtube.com/watch?v=${x.videoId}`,'Watch '+x.title+' on Prayers With Promises')+h('Read, listen, reflect')+p(x.reflection)+link(`/bible/${x.book}/${x.chapter}`,`Read ${x.book} ${x.chapter}`)+p('This is original companion reflection, not a claim about the songwriter’s intended meaning. Lyrics and recordings remain with their respective rights holders. No recording downloads are provided.')+h('Continue with a prayer')+link('/prayers/'+x.prayerSlug,prayers.find(p=>p.slug===x.prayerSlug).title),{type:'article',fullMarkup:renderChannelCompanion(x.slug),channelVideos:channelLinks.filter(v=>v.href==='/songs/'+x.slug)})
for(const x of content.songs)add('/songs/'+x.slug,x.title+' — hymn lyrics and story',`Read ${x.title} by ${x.author}, with complete hymn words, the story behind the hymn and a Bible passage.`,p(`${x.author} · ${x.year}`)+x.verses.map(v=>p(v.replaceAll('\n',' '))+(x.refrain?p(x.refrain):'')).join('')+h('The story behind the hymn')+paragraphs(Array.isArray(x.story)?x.story:[x.story])+link(x.scripture.href,x.scripture.ref),{type:'article'})
const { songLanguages, songPageSize, songHref, catalogHref, songSeoTitle, songTextLabel } = await importTs('src/songCatalog.ts')
const songCatalog=Object.fromEntries(Object.keys(songLanguages).map(language=>[language,read(`public/song-library/${language}/index.json`).map(x=>read(`public/song-library/${language}/${x.slug}.json`))]))
for(const [language,records] of Object.entries(songCatalog)) {
 const info=songLanguages[language]
 const items=records.map(({verses,romanized,videoUrl,related,channelVideos,...meta})=>({...meta,hasChannelVideo:!!channelVideos?.length}))
 for(let page=1;page<=Math.ceil(items.length/songPageSize);page++) {
  add(catalogHref(language,page),info.title+(page>1?' — Page '+page:''),(page>1?`Page ${page} of ${info.name} Christian songs. Browse song titles and read the available lyrics, verses and choruses. Free without login.`:info.description),'',{fullMarkup:renderSongLanguage(language,items,page)})
 }
 for(const [i,song] of records.entries()) {
  const related=items.slice(Math.max(0,i-2),i+4).filter(x=>x.slug!==song.slug).slice(0,4)
  add(songHref(song),songSeoTitle(song),song.channelOnly?`Watch ${song.title} on Prayers With Promises and explore more ${info.name} Christian songs.`:`Read ${song.title} lyrics in ${songTextLabel(song)}, with available verses and choruses. Free on Prayers With Promises.`,'',{type:'article',fullMarkup:renderArchiveSong(song,related),inLanguage:song.script,channelVideos:song.channelVideos||[]})
 }
}
add('/quizzes','Bible quizzes with answers and Scripture references','Free Bible quizzes for adults, families and children, including book-by-book quizzes from our original archive. Play without signup and explore the Bible reference behind every answer.',list([...content.quizzes,...impQ].map(x=>({title:x.title,href:'/quizzes/'+x.slug}))))
for(const x of content.quizzes)add('/quizzes/'+x.slug,x.title+' — Bible quiz with answers',x.blurb,x.questions.map((q,i)=>h(`${i+1}. ${q.q}`)+p(q.options.join(' · '))+`<details class="mt-3 rounded-[12px] border border-line p-4"><summary>Show answer and Scripture reference</summary>${p(q.options[q.answer]+' — '+q.ref)}${q.note?p(q.note):''}</details>`).join(''),{type:'article'})
add('/devotions','Short Christian devotions with Scripture and prayer','Read seven complete devotions with Bible passages, reflection, prayer and a daily practice.',list(content.devotions.map(x=>({title:x.title,href:'/devotions/'+x.slug}))))
for(const x of content.devotions)add('/devotions/'+x.slug,x.title,x.body[0].slice(0,155),p(x.scripture.text)+link(x.scripture.href,x.scripture.ref)+paragraphs(x.body)+h('Prayer')+p(x.prayer)+h('Today’s practice')+p(x.practise),{type:'article'})
add('/kids','Bible stories and memory verses for children','Read Bible stories with memory verses, questions to wonder about and a short quiz. Free without login.',list([...content.stories,...impS].map(x=>({title:x.title,href:'/kids/'+x.slug})))+link('/activities','Free printable family activities')+'<section id="memory-verses">'+h('Memory verses')+content.memoryVerses.map(v=>p(v.text)+link(v.href,v.ref)).join('')+'</section>')
const storyQuizHtml=quiz=>h('Quick quiz ('+quiz.length+' questions)')+quiz.map((q,i)=>h(`${i+1}. ${q.q}`)+p(q.options.join(' · '))+`<details class="mt-3 rounded-[12px] border border-line p-4"><summary>Show answer</summary>${p(q.options[q.answer])}</details>`).join('')
for(const x of content.stories)add('/kids/'+x.slug,x.title,`Read ${x.title} together, with a memory verse, a question to wonder about, a prayer and a short quiz.`,x.scenes.map(s=>h(s.title)+p(s.text)).join('')+h('Memory verse')+p(x.memoryVerse.text)+link(x.memoryVerse.href,x.memoryVerse.ref)+h('Wonder together')+p(x.wonder)+h('Prayer')+p(x.prayer)+(impSQ[x.slug]&&impSQ[x.slug].length?storyQuizHtml(impSQ[x.slug]):''),{type:'article'})
for(const x of impS)add('/kids/'+x.slug,x.title,`Read ${x.title} together, with a memory verse, Bible verses and a short quiz.`,(x.paragraphs||[]).map(p).join('')+(x.memoryVerse?h('Memory verse')+p('“'+x.memoryVerse.text+'”')+link(x.memoryVerse.href,x.memoryVerse.ref):'')+(x.moral?h('What the story teaches')+p(x.moral)+(x.takeaways||[]).map(t=>p(t)).join(''):'')+((x.verses||[]).length?h('More verses for this story')+x.verses.map(v=>p('“'+v.text+'”')+link(v.href,v.ref)).join(''):'')+((x.quiz||[]).length?storyQuizHtml(x.quiz):''),{type:'article'})
add('/plans','Free Bible reading plans','Eight KJV Bible plans, from seven days of hope to the Bible in a year. Read every day without an account.',list(plansModule.plans.map(x=>({title:x.title,href:'/plans/'+x.slug}))))
for(const x of plansModule.plans){const days=plansModule.buildPlan(x,books);add('/plans/'+x.slug,x.title,x.blurb,p(x.intro)+p(x.commitment)+days.map(day=>h('Day '+day.day)+list(day.readings.map(r=>({title:`${bible.get(r.book).name} ${r.from}${r.to!==r.from?'–'+r.to:''}`,href:`/bible/${r.book}/${r.from}`})))).join(''),{type:'article'})}
add('/bible','Read the complete King James Bible','All 66 books and 1,189 chapters of the KJV Bible, available freely without login.',list(books.map(x=>({title:x.name,href:`/bible/${x.id}/1` }))))
add('/read','Bible Reader','Read the King James Bible with private highlights, bookmarks and notes. Progress stays on this device without login.',list(books.map(x=>({title:x.name,href:`/read/${x.id}/1`}))))
add('/books','Books of the Bible — guides and chapters','Explore the setting and themes of all 66 Bible books and read every chapter.',list(books.map(x=>({title:x.name,href:'/books/'+x.id}))))
for(const book of books){
 const data=bible.get(book.id),intro=intros[book.id]
 const guide=intro?Object.entries(intro).filter(([k,v])=>['overview','themes','setting','author','date','genre'].includes(k)).map(([k,v])=>h(k.charAt(0).toUpperCase()+k.slice(1))+p(Array.isArray(v)?v.join('; '):v)).join(''):''
 add('/books/'+book.id,book.name+' — book guide and chapters',`Explore ${book.name} and read all ${book.chapters.length} chapters in the King James Version.`,guide+list(book.chapters.map((_,i)=>({title:`${book.name} ${i+1}`,href:`/bible/${book.id}/${i+1}`}))))
 for(let i=0;i<data.chapters.length;i++){
  const path=`/bible/${book.id}/${i+1}`,title=`${book.name} ${i+1} — King James Version`
  const body=data.chapters[i].map((v,n)=>`<p id="v${n+1}" class="reading-sm mt-4 text-[20px] leading-[1.8] text-ink"><sup>${n+1}</sup> ${e(v)}</p>`).join('')+h('Continue reading')+list([{title:'Book guide',href:'/books/'+book.id},...(i>0?[{title:'Previous chapter',href:`/bible/${book.id}/${i}`}]:[]),...(i+1<data.chapters.length?[{title:'Next chapter',href:`/bible/${book.id}/${i+2}`}]:[])])
  add(path,title,`Read ${book.name} ${i+1} in full in the KJV Bible. ${data.chapters[i].length} verses with chapter navigation and study links.`,body)
  add(`/read/${book.id}/${i+1}`,title,`Read ${book.name} ${i+1} with notes and highlights in the Bible Reader.`,body,{canonical:path})
 }
}
add('/topics','Bible verses by topic',`Explore ${topics.length} Bible topics, with complete KJV passages and links to the surrounding chapters.`,list(topics.map(x=>({title:x.title,href:'/topics/'+x.slug}))))
for(const x of topics)add('/topics/'+x.slug,'Bible verses about '+x.title,x.intro,x.refs.map(r=>{const b=bible.get(r.book);const end=r.to??r.from;return h(`${b.name} ${r.chapter}:${r.from}${end!==r.from?'–'+end:''}`)+paragraphs(b.chapters[r.chapter-1].slice(r.from-1,end))+link(`/bible/${r.book}/${r.chapter}#v${r.from}`,'Read the chapter')}).join(''),{type:'article'})
add('/dictionary','Easton’s Bible Dictionary','Browse 3,961 historical Bible dictionary entries, with definitions of people, places and words.',list([...letters.keys()].sort().map(l=>({title:l.toUpperCase(),href:'/dictionary#'+l})))+[...letters.keys()].sort().map(l=>`<h2 id="${e(l)}" class="mt-8 font-display text-[26px] text-ink">${e(l.toUpperCase())}</h2>`+list(Object.keys(index).filter(term=>index[term]===l).map(term=>({title:term,href:'/dictionary/'+encodeURIComponent(term)})))).join(''))
for(const [slug,letter] of Object.entries(index)){
 const entry=Object.values(letters.get(letter)).find(x=>x.term.toLowerCase()===slug.toLowerCase())
 if(!entry)throw Error('Missing dictionary entry: '+slug)
 add('/dictionary/'+encodeURIComponent(slug),entry.term+' — Bible dictionary',entry.body.slice(0,155),p('From Easton’s historical Bible Dictionary. Interpretations and language reflect the period of the source.')+paragraphs(entry.body.split(/\n+/))+link('/dictionary','All dictionary entries'))
}
add('/map','Bible map — places in Scripture','Explore biblical places and their Scripture references. The interactive map loads in your browser.',link('/books','Explore places through the Bible book guides')+link('/read','Open the reader and its map panel'))
const { policies } = await importTs('src/policies.ts')
for (const [kind, policy] of Object.entries(policies)) add('/'+kind,policy.title,policy.description,'',{fullMarkup:renderPolicy(kind)})
add('/account','Your account','Sign in or create an optional Prayers With Promises account to save reading progress across devices.',p('Use email and password or continue with Google. Reading remains free without an account.'),{noindex:true})
add('/about','About Prayers With Promises','Meet Prayers With Promises and learn about our free Christian resources, optional Google accounts, content sources and privacy.','',{fullMarkup:renderAbout()})
add('/activities','Free family Bible activities and printables','A gratitude activity, Bible story discussions, memory verse practice and family quizzes. No email or login needed.',h('A week of noticing good gifts')+p('Read Psalm 103:1–5 together. Each day, name one gift, thank one person, and choose one act of kindness. Print this page with your browser, or save it as a PDF.')+list(['Someone who helped me','Something in the world I noticed','A skill I am learning','A meal or place I am thankful for','A difficult moment someone helped me through','Something I can share','One kindness I want to keep practising'].map((title,i)=>({title:`Day ${i+1}: ${title}`,href:'/bible/psalms/103'})))+h('One story, three questions')+p('What happened? What surprised you? What is one kind or courageous thing we can do after reading?')+list(content.stories.map(x=>({title:x.title,href:'/kids/'+x.slug}))))
const studyBlocks=blocks=>blocks.map(b=>{
 if(b.t==='ul'||b.t==='ol')return `<${b.t} class="mt-4 grid gap-2 pl-5 ${b.t==='ol'?'list-decimal':'list-disc'}">${b.items.map(i=>`<li>${e(i)}</li>`).join('')}</${b.t}>`
 if(b.t==='quote')return `<blockquote class="reading mt-5 border-l-2 border-flame-tint pl-4">${e(b.text)}</blockquote>`
 if(b.t==='h2')return h(b.text)
 if(b.t==='h3')return `<h3 class="mt-6 font-display text-[20px] font-medium text-ink">${e(b.text)}</h3>`
 return p(b.text)
}).join('')
add('/studies','Bible studies and character guides','Longer Bible studies on David, Moses, Esther, Ruth, Joseph and Abraham, plus studies on grace, prayer, hope and study methods. Complete text, free and open without login.',list(impSt.map(x=>({title:x.title,href:'/studies/'+x.slug}))))
for(const x of impSt)add('/studies/'+x.slug,x.title,x.excerpt,studyBlocks(x.blocks)+h('Read the passages')+p('This study was written for the Prayers With Promises Bible quiz library. Scripture quotations follow the wording of the original article and may use a modern translation; the Bible Reader and every quiz answer use the King James Version.')+link('/bible','Read the King James Bible')+link('/quizzes','Bible quizzes with answers'),{type:'article'})
add('/answers','Bible questions answered','Direct answers to common Bible questions, each with the Scripture references behind it.',list(impA.map(x=>({title:x.question,href:'/answers/'+x.slug}))))
for(const x of impA)add('/answers/'+x.slug,x.question,x.excerpt,studyBlocks(x.blocks)+h('Keep reading')+p('Answers are written in plain words and are not a substitute for reading the passage in context. The Bible Reader gives the King James Version.')+link('/bible','Read the King James Bible')+link('/quizzes','Try a Bible quiz'),{type:'article'})
for(const x of impQ)add('/quizzes/'+x.slug,x.title,x.blurb,p(x.blurb)+p('Questions and explanations come from our original Bible quiz archive. Quoted Scripture there may follow a modern translation; every reference opens the King James Version. Long quizzes are played in rounds of ten.')+x.questions.map((q,i)=>h(`${i+1}. ${q.q}`)+p(q.options.join(' · '))+`<details class="mt-3 rounded-[12px] border border-line p-4"><summary>Show answer and Scripture reference</summary>${p(q.options[q.answer]+(q.ref?' — '+q.ref:''))}${q.note?p(q.note):''}</details>`).join(''),{type:'article'})
add('/404','Page not found','This page could not be found. Explore prayers, songs or the Bible.',list([{title:'Prayers',href:'/prayers'},{title:'Songs',href:'/songs'},{title:'Bible',href:'/bible'}]),{noindex:true})
const urls=[...routes].filter(([path,r])=>!r.noindex&&r.canonical===path)
writeFileSync('dist/client/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([path])=>`<url><loc>${e(origin+path)}</loc></url>`).join('\n')}\n</urlset>\n`)
writeFileSync('dist/client/robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
writeFileSync('dist/seo-manifest.json',JSON.stringify(Object.fromEntries(routes),null,2))
console.log(`Prerendered ${routes.size} documents; sitemap: ${urls.length} canonical public pages; origin: ${origin}`)
