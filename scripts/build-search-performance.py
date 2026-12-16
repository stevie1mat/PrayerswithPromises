"""Build public landing-page improvements from the saved GSC export and reviewed notes.
Analytics stay in seo-audits; the shipped JSON contains only public page content.
"""
from pathlib import Path
from urllib.parse import urlparse,unquote,quote
import csv,json,re
root=Path(__file__).resolve().parent.parent
read=lambda name:json.loads((root/name).read_text())
notes=read('scripts/search-performance/chapter-notes.json');definitions=read('scripts/search-performance/dictionary-notes.json');topic_notes=read('scripts/search-performance/topic-notes.json')
manifest=read('dist/seo-manifest.json');main={p['path']:p for p in read('src/main-page-seo.json')};guides={p['path']:p for p in read('src/search-guides.json')}
books={b['id']:b for b in read('public/bible/books.json')};topics={t['slug']:t for t in read('public/data/topics.json')};intros=read('public/study/intros.json');prayers={p['slug']:p for p in read('src/discover.json')['prayers']}
canon=lambda path: next((p for p in manifest if unquote(p)==unquote(path)),None)
ref=lambda href,label:{'href':href,'label':label}
def scripture(spec):
 book,c,v=spec.split('/');c=int(c);v=int(v);verses=read(f'public/bible/{book}.json')['chapters'][c-1];assert 0<v<=len(verses),spec
 return ref(f'/bible/{book}/{c}#v{v}',f'{books[book]["name"]} {c}:{v}')
def sentence(text,limit=155):
 text=re.sub(r'\s+',' ',text).strip()
 if len(text)<=limit:return text
 cut=text[:limit-1].rsplit(' ',1)[0].rstrip(' ,;:—')
 return cut+'.'
def titlecase(text):return text.title() if text.isupper() else text
rows=list(csv.DictReader((root/'seo-audits/search-console-2026-12-14/Pages.csv').open()));data={};audit=[]
for row in rows:
 raw=urlparse(row['Top pages']).path;path=canon(raw);assert path,raw
 canonical=manifest[path]['canonical'];path=canon(canonical) or canonical
 if path in data:
  audit.append({'reported':raw,'target':path,'impressions':int(row['Impressions']),'action':'Improve canonical page; retain reader alias canonical'});continue
 meta=manifest[path];entry={'path':path,'title':meta['title'],'description':meta['description'],'heading':'Continue your reading','paragraphs':[],'refs':[],'image':'','alt':''}
 parts=unquote(path).strip('/').split('/');kind=parts[0]
 if path in main:
  entry.update(title=main[path]['title'],description=main[path]['description']);action='Collection introduction, specific metadata, original guide image and resource links'
 elif path in guides:
  entry.update(title=guides[path]['title'],description=guides[path]['description']);action='Retain original 300+ word illustrated study guide and source links'
 elif kind=='dictionary':
  term=parts[1];letter=read('public/study/dict/index.json')[term];source=next(v for v in read(f'public/study/dict/{letter}.json').values() if v['term'].lower()==term.lower())
  item=definitions.get(term)
  if not item:raise ValueError('Missing reviewed dictionary note '+term)
  heading,note,*refs=item;entry.update(title=heading,description=sentence(note),heading='Read in context: '+heading[0].lower()+heading[1:],paragraphs=[note],refs=[scripture(s) for s in refs]+[ref('/dictionary','Browse Easton’s Bible Dictionary')])
  entry['sourceNote']='Original explanatory note. The historical Easton entry above is preserved; disputed identifications are not presented as settled facts.';action='Modern explanation, direct-answer snippet and verified passage links'
 elif kind=='bible' and len(parts)==3:
  book,chapter=parts[1:];n=int(chapter);name=books[book]['name'];key=f'{book}/{chapter}';heading,note,verses=notes[key]
  entry.update(title=f'{name} {n} KJV: {heading[0].lower()+heading[1:]}',description=sentence(f'Read {name} {n} in the King James Version. {heading}. Full chapter, verse links and an original context note.'),heading=f'Understanding {name} {n}: {heading[0].lower()+heading[1:]}',paragraphs=[note],refs=[scripture(f'{book}/{n}/{v}') for v in verses]+[ref('/books/'+book,f'{name}: book setting and themes')])
  entry['sourceNote']='Original context note, separate from the unchanged King James Bible text.';action='Chapter-specific title, context note and verified verse anchors'
 elif kind=='topics':
  t=topics[parts[1]];note=topic_notes[parts[1]];entry.update(title=f'Bible verses about {t["title"].lower()} (KJV)',description=sentence(f'{t["intro"]} Read full KJV verses with context and chapter links.'),heading=f'Reading the verses about {t["title"].lower()}',paragraphs=[note],refs=[scripture(f'{r["book"]}/{r["chapter"]}/{r["from"]}') for r in t['refs'][:3]]+[ref('/topics','Explore related Bible topics')]);action='Topic-specific reading context, clear snippet and passage links'
 elif kind=='songs' and len(parts)==3:
  song=read(f'public/song-library/{parts[1]}/{parts[2]}.json');name=titlecase(song['title']);lang=parts[1].title();verses=song['verses'];first=next((l for v in verses for l in v['lines'] if l.strip()),'');roman=bool(song.get('romanized'));entry.update(title=f'{name} — {lang} lyrics',description=sentence(f'Read {name} lyrics in {lang}. '+(('Hindi and Romanized Hindi, with verses and chorus.' if parts[1]=='hindi' else 'Malayalam and supplied Manglish text, with verses and choruses.') if roman else 'Available verses and choruses in their source order.')))
  if parts[2]=='jhoomte-hai-taare':entry.update(title='Jhoomte Hai Taare / Jhoomti Hai Ye Zameen lyrics',description='Read Jhoomte Hai Taare lyrics, beginning “Jhoomti Hai Ye Zameen,” with the supplied Hindi and Roman-letter verses for this Christmas song.')
  if parts[2]=='song-c61f90c43cd8':entry['title']='Jivit Parmeshwar Ki Aradhana — Hindi lyrics'
  entry['heading']='Text and language notes';entry['paragraphs']=[f'The supplied opening line of {name} is “{first}”. Use it to check that this is the song you are looking for before reading the remaining verses. The archive preserves its supplied stanza order; a similarly named recording may use a different arrangement.']
  if roman and parts[1]=='hindi':entry['paragraphs'].append('The Romanized Hindi section writes the Hindi words using Roman letters. It follows the Hindi text for readers who do not read Devanagari; it is not an English translation. See any cited text sources for the scope of source verification.')
  elif roman:entry['paragraphs'].append('The Manglish section writes Malayalam words using Roman letters. It helps readers follow the original pronunciation; it is not an English translation of the meaning. Read the Malayalam and supplied Manglish sections alongside one another.')
  elif parts[1]!='english':entry['paragraphs'].append('Roman-letter wording, when included in the source text, is a way of writing the original language. It should not be assumed to be an English translation. An English translation is not supplied here unless it is explicitly identified as one.')
  entry['refs']=[ref('/songs/'+parts[1],f'Browse {lang} Christian songs'),ref('/topics/worship','Bible passages about worship'),ref('/topics/thankfulness','Bible passages about thanksgiving')];
  if parts[2]=='nee-ente-sankethavum':entry['paragraphs'].append('The refrain includes “Adiyanitha Deva,” another phrase used to find this song. This page keeps that refrain with the song rather than treating it as a separate composition.')
  entry['sourceNote']='Source wording is retained with encoding recovery and reviewed text repairs where needed. Writer and recording credits are not inferred when absent.';action='Recognizable title, language accuracy, first-line identification and relevant collection links'
 elif kind=='books' and len(parts)==2:
  b=books[parts[1]];intro=intros[parts[1]];entry.update(title=f'{b["name"]}: Bible book overview and KJV chapters',description=sentence(intro['overview']),heading=f'Reading {b["name"]} in context',paragraphs=[{'proverbs':'Proverbs combines an extended invitation to wisdom with collections of shorter sayings. Read a saying as wisdom about characteristic patterns, not a guarantee of immediate success. Compare its counsel with other proverbs and with biblical books that explore innocent suffering, especially Job.', 'song-of-solomon':'Song of Solomon is poetry using the language of desire, beauty and mutual affection. Follow the changing voices and repeated images rather than reading every line as a separate factual statement. Christian and Jewish traditions have interpreted the poem in different ways; distinguish the text from any particular interpretive tradition.', 'numbers':'Numbers combines travel, census lists, laws and stories of Israel in the wilderness. Track where the people are and what has happened immediately before a command or complaint. The journey and its repeated leadership crises provide context for passages that can otherwise seem disconnected.'}[parts[1]]],refs=[ref(f'/bible/{b["id"]}/1',f'Begin {b["name"]} 1'),ref('/books','Compare all Bible book guides')]);action='Book-specific setting, overview and chapter discovery'
 elif kind=='prayers' and len(parts)==2:
  pr=prayers[parts[1]];sc=pr['scripture'];entry.update(title=pr['title']+' with a Bible verse',description=sentence(pr['summary']+' Read an original Christian prayer, its Scripture passage and a practical reflection.'),heading='Read the Scripture behind this prayer',paragraphs=[pr['reflection']],refs=[scripture(f'{sc["book"]}/{sc["chapter"]}/{sc["verse"]}'),ref('/prayers','Find prayers by topic')]);action='Prayer-specific snippet, scriptural context and collection discovery'
 else:
  # These existing resources already contain authored stories, reflections or plan instructions.
  # Add focused navigation instead of generic SEO padding.
  targets={'plans':[('/plans','Compare Bible reading plans'),('/bible','Read the KJV Bible'),('/topics/hope','Bible verses about hope')],'devotions':[('/devotions','Read more Christian devotions'),('/prayers','Prayers for daily life'),('/read','Read the surrounding Bible passage')],'kids':[('/kids','More Bible stories for children'),('/activities','Family Bible activities'),('/quizzes','Bible quizzes with answers')]}
  entry['refs']=[ref(h,l) for h,l in targets.get(kind,[('/bible','Read the KJV Bible'),('/topics','Explore Bible verses by topic'),('/books','Bible book guides')])];entry['description']=sentence(meta['description'] + (' Follow the daily KJV readings, open each chapter and keep track of your progress without signing in.' if kind=='plans' and 'Follow the daily KJV' not in meta['description'] else ''));action='Retain authored content; improve descriptive metadata and relevant next-reading links'
 if entry['paragraphs']:
  if kind in ['dictionary','bible','topics','books']:
   slug=re.sub('[^a-z0-9]+','-',unquote(path).lower()).strip('-');entry['image']=f'/images/search/{slug}.png';entry['alt']=f'Reading guide for {entry["heading"]}: '+', '.join(r['label'] for r in entry['refs'][:3])+'.'
  entry.setdefault('sourceNote','Original reading guidance by Prayers With Promises. Read alongside the linked Bible passages.')

 if path in ['/topics/prayer','/topics/worship'] and entry['refs']:entry['refs'].append(ref('/topics/invocation','Scriptures for an opening prayer or invocation'))
 data[path]=entry;audit.append({'reported':raw,'target':path,'impressions':int(row['Impressions']),'action':action})
# Reviewed pronunciation-query destinations use explicit external references.
# Do not invent pronunciation audio or equate Hebrew/Greek guides with every
# English church tradition's pronunciation.
for source in read('scripts/search-performance/pronunciation-sources.json'):
 path=canon('/dictionary/'+source['term']);assert path,source['term']
 term=source['term'].capitalize();meta=manifest[path]
 if path not in data:data[path]={'path':path,'title':meta['title'],'description':meta['description'],'heading':'Pronunciation reference for '+term,'paragraphs':[],'refs':[],'image':'','alt':''}
 entry=data[path]
 entry['paragraphs'].append('For help pronouncing '+term+', use the linked pronunciation reference. Hebrew and Greek word guides describe their own reading conventions; English pronunciations can vary. The reference opens on an external website.')
 entry['refs'].append(ref(source['url'],source['label']+' (external)'))

(root/'src/search-performance-meta.json').write_text(json.dumps([{k:x[k] for k in ['path','title','description','image','alt']} for x in data.values()],ensure_ascii=False,indent=2)+'\n')
(root/'src/search-performance.json').write_text(json.dumps(list(data.values()),ensure_ascii=False,indent=2)+'\n')
(root/'seo-audits/search-console-2026-12-14/page-actions.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n')
print('Covered',len(rows),'reported pages;',len(data),'distinct canonical targets; notes',sum(bool(x['paragraphs']) for x in data.values()))
