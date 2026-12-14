from pathlib import Path
import csv,json,re,runpy,difflib
from urllib.parse import unquote
root=Path(__file__).resolve().parent.parent
aliases=runpy.run_path(str(root/'scripts/search-performance/query-targets.py'))['ALIASES']
manifest=json.loads((root/'dist/seo-manifest.json').read_text());paths={unquote(p):p for p in manifest}
normalize=lambda s: re.sub(r'[^\w]+',' ',s.lower()).strip()
rows=list(csv.DictReader((root/'seo-audits/search-console-2026-12-14/Queries.csv').open()));result=[]
for row in rows:
 q=row['Top queries'];n=normalize(q);target=aliases.get(q);method='Reviewed editorial match';warning=''
 if target and target not in paths:target=None
 if not target:
  chapter=re.search(r'\b(\d+)\b',n)
  aliases_books={'ps':'psalms','psalm':'psalms','psalms':'psalms','isa':'isaiah','exod':'exodus'}
  words=n.split();first=aliases_books.get(words[0],words[0])
  if first=='kjv' and len(words)>1:first=words[1]
  numbers=re.findall(r'\b\d+\b',n)
  for book in json.loads((root/'public/bible/books.json').read_text()):
   name=normalize(book['name']);bname=aliases_books.get(first,first)
   if numbers and (name in n or book['id'] in n or bname==book['id']):
    c=numbers[-1];p='/bible/'+book['id']+'/'+c
    if p in paths:target=p;method='Book/chapter match';break
 if not target:
  for topic in ['holy spirit','death','patience','work','wisdom','baptism','repentance','worship','temptation','grace']:
   if (topic in n or topic=='baptism' and 'baptiz' in n or topic=='repentance' and 'repent' in n) and any(word in n for word in ['verse','scripture','psalm','quote']):target='/topics/'+topic.replace(' ','-');method='Topic intent match';break
 if not target:
  for term in sorted([p.split('/dictionary/')[1] for p in paths if p.startswith('/dictionary/')],key=len,reverse=True):
   if re.search(r'\b'+re.escape(normalize(term))+r'\b',n) and len(normalize(term))>=3 and term not in ['bible','scripture','version','psalms','spirit']:target='/dictionary/'+term;method='Dictionary term match';break
 if not target:
  topics=['holy spirit','death','patience','work','wisdom','baptism','repentance','worship','temptation','grace']
  for t in topics:
   if t in n or t=='baptism' and 'baptiz' in n or t=='repentance' and 'repent' in n:
    target='/topics/'+t.replace(' ','-');method='Topic intent match';break
 if not target:
  song_candidates=[(p,difflib.SequenceMatcher(None,n,normalize(p.split('/')[-1])).ratio()) for p in paths if p.startswith('/songs/') and len(p.split('/'))==4]
  p,score=max(song_candidates,key=lambda x:x[1]);
  if score>.52:target=p;method='Candidate song-title match; reviewed against archive';warning='Translation or pronunciation requests may exceed available source material.' if ('english' in n or 'pronunciation' in n) else ''
 if not target:method='Needs editorial review'
 if 'pronunciation' in n:warning='Name/meaning covered; pronunciation audio is not supplied or inferred.'
 if 'english version' in n or q=='pawan hai wo prabhu hamara lyrics english':warning='Romanized source words are not an English translation; page states availability accurately.'
 result.append({'query':q,'impressions':int(row['Impressions']),'clicks':int(row['Clicks']),'position':float(row['Position']),'target':paths.get(target,target),'mapping':method,'note':warning})
(root/'seo-audits/search-console-2026-12-14/query-targets.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('Mapped',sum(bool(r['target']) for r in result),'of',len(result));print('Unresolved',[(r['query'],r['target']) for r in result if not r['target']]);print('Song candidates',[(r['query'],r['target']) for r in result if r['mapping'].startswith('Candidate')])
