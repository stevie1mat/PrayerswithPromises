"""Read-only lyric provenance/source comparison. Never auto-publishes source text.
Coverage is recorded per page; a textual match is not a complete linguistic review.
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote,urlsplit
import collections,csv,difflib,hashlib,json,re,unicodedata,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'seo-audits/song-review';CACHE=OUT/'source-cache';OUT.mkdir(exist_ok=True)
read=lambda p:json.loads((ROOT/p).read_text())
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKC',s).lower() if unicodedata.category(c)[0] in 'LMN')
HINDI=dict(zip('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह',['k','kh','g','gh','ng','ch','chh','j','jh','ny','t','th','d','dh','n','t','th','d','dh','n','p','ph','b','bh','m','y','r','l','v','sh','sh','s','h']))
MALAYALAM=dict(zip('കഖഗഘങചഛജഝഞടഠഡഢണതഥദധനപഫബഭമയരലവശഷസഹളഴറൺൻർൽൾൿ',['k','kh','g','gh','ng','ch','chh','j','jh','ny','t','th','d','dh','n','t','th','d','dh','n','p','ph','b','bh','m','y','r','l','v','sh','sh','s','h','l','zh','r','n','n','r','l','l','k']))
def key(s):
 # Only candidate discovery/cross-script comparison; never used as proof of exact wording.
 s=''.join(HINDI.get(c,MALAYALAM.get(c,c if c.isascii() else '')) for c in unicodedata.normalize('NFD',s).lower())
 s=re.sub(r'by\s+.*$|lyrics|christian|worship|song|chords','',s)
 s=re.sub(r'[^a-z]','',s).replace('w','v').replace('zh','l').replace('ch','c').replace('sh','s').replace('ph','f')
 s=re.sub('[aeiouh]','',s)
 return re.sub(r'(.)\1+',r'\1',s)
class Links(HTMLParser):
 def __init__(self):super().__init__();self.cur=None;self.links=[]
 def handle_starttag(self,t,a):
  if t=='a':self.cur={'url':dict(a).get('href',''),'title':''}
 def handle_data(self,d):
  if self.cur:self.cur['title']+=d
 def handle_endtag(self,t):
  if t=='a' and self.cur:
   if '/song/' in self.cur['url']:self.links.append(self.cur)
   self.cur=None
class Visible(HTMLParser):
 def __init__(self):super().__init__();self.skip=0;self.text=[]
 def handle_starttag(self,t,a):
  if t in ['script','style','noscript']:self.skip+=1
 def handle_endtag(self,t):
  if t in ['script','style','noscript']:self.skip=max(0,self.skip-1)
 def handle_data(self,d):
  if not self.skip:self.text.append(d)
def lines(d,field='verses'):return [l for v in d.get(field,[]) for l in v['lines']]
def indexes():
 result=[]
 for p in CACHE.glob('waytochurch-*-index*.html'):
  parser=Links();parser.feed(p.read_text());lang='hindi' if 'hindi' in p.name else 'malayalam'
  result.extend(dict(x,language=lang) for x in parser.links)
 for filename,lang in [('yeshukegeet-pages-sitemap.xml','hindi'),('malayalamchristiansongs-sitemap.xml','malayalam'),('lyricsgospel-sitemap.xml','any'),('malayalamchristiannetwork-pages-1.xml','malayalam'),('malayalamchristiannetwork-pages-2.xml','malayalam')]:
  p=CACHE/filename
  if not p.exists():continue
  for e in ET.parse(p).iter():
   if not e.tag.endswith('}loc'):continue
   url=e.text.strip();slug=unquote(urlsplit(url).path.rstrip('/').split('/')[-1]).replace('.html','')
   if filename.startswith('lyricsgospel') and '/songs/' not in url:continue
   if filename.startswith('malayalamchristiannetwork'):
    slug=re.sub(r'-with-lyrics.*$|-download-mp3.*$','',slug)
   result.append(dict(url=url,title=slug,language=lang))
 result=list({x['url']:x for x in result}.values())
 for x in result:x['key']=key(x['title']);x['norm']=norm(x['title'])
 return result

def main():
 refs=indexes();bykey=collections.defaultdict(list)
 for x in refs:
  if len(x['key'])>=4:bykey[x['key']].append(x)
 language_keys={lang:sorted({x['key'] for x in refs if x['language']==lang and len(x['key'])>=5}) for lang in ['hindi','malayalam']}
 provenance={x['href']:x for x in read('.import/song-import-manifest.json')['imported']}
 snapshots=read('src/song-lyric-corrections.json')+read('src/song-malayalam-corrections.json')
 reviewed={x['path']:x for x in snapshots};enc={x['path'] for x in read('src/song-encoding-corrections.json')}
 files={};rows=[]
 for lang in ['hindi','malayalam']:
  for p in sorted((ROOT/'public/song-library'/lang).glob('*.json')):
   if p.name=='index.json':continue
   d=json.loads(p.read_text());path=f'/songs/{lang}/{d["slug"]}';lyric=lines(d);prov=provenance.get(path);issues=[];source=None
   if prov and prov['file'].endswith('.json'):
    file='.import/quiz-master-src/'+prov['file']
    if file not in files:files[file]=read(file)
    source=next((x for x in files[file] if x['id']==prov['id']),None)
   candidates=[]
   for k in sorted({key(d['title']),key(d['slug']),key(d.get('firstLine',''))}):
    if len(k)>=4:candidates.extend(x for x in bykey[k] if x['language'] in [lang,'any'])
   fuzzy_urls=set()
   if not candidates:
    keys={key(d['title']),key(d['slug'])}
    for k in sorted(keys):
     for match in difflib.get_close_matches(k,language_keys[lang],n=2,cutoff=.78):
      for x in bykey[match]:
       if x['language']==lang:candidates.append(x);fuzzy_urls.add(x['url'])
   exact=[]
   for x in candidates:
    title_norm=norm(d['title']);slug_norm=norm(d['slug'])
    x=dict(x);x['match']='exact title' if x['norm'] in [title_norm,slug_norm] else ('fuzzy title candidate' if x['url'] in fuzzy_urls else 'phonetic candidate');exact.append(x)
   exact=list({x['url']:x for x in exact}.values())
   # Prefer readable references and exact title identity. A title match alone is not a lyric verification.
   exact.sort(key=lambda x:(x['match']!='exact title', 'lyricsgospel.com' in x['url'], 'waytochurch.com' in x['url']))
   if not lyric:status='channel video only; no lyrics to certify'
   elif path in reviewed:status='specific source-checked correction'
   elif exact:status='reference comparison pending'
   else:status='no matching independent reference located in consulted indexes'
   if d['script'] not in (['hi','hi-Latn'] if lang=='hindi' else ['ml','ml-Latn']):issues.append('collection/script mismatch')
   if any(re.search(r'\[(?:संगीत|प्रशंसा|हंसी|तालियां)|\b(?:Subscribe|Song Credits|Lyrics:|Singers:)\b',l,re.I) for l in lyric):issues.append('possible transcript or credits mixed into lyrics')
   if len(lyric)>120:issues.append('long transcript requires stanza/song-boundary review')
   if source:
    translations=source.get('translations',{})
    other=translations.get('hinglish' if lang=='hindi' else 'malayalam',{})
    otherlines=[l for v in other.get('lyrics',[]) for l in v.get('lines',[]) if l!='Download MP3' and not l.startswith('[thaudio')]
    # Report first-line counterpart disagreement, do not silently substitute the field.
    if otherlines and lyric:
     a,b=key(lyric[0]),key(otherlines[0]);score=difflib.SequenceMatcher(None,a,b).ratio()
     if score<.45:issues.append('supplied cross-script opening disagrees; field cannot be trusted without review')
   rows.append(dict(path=path,title=d['title'],language=lang,lineCount=len(lyric),status=status,issues=issues,sourceFile=prov['file'] if prov else None,encodingRecovered=path in enc,referenceCandidates=exact[:3],officialVideos=len(d.get('channelVideos',[]))))
 OUT.joinpath('review-plan.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 print('Rows',len(rows),'statuses',dict(collections.Counter(x['status'] for x in rows)))
 print('Issue counts',dict(collections.Counter(i for x in rows for i in x['issues'])))
 print('Reference hosts',dict(collections.Counter(urlsplit(x['referenceCandidates'][0]['url']).hostname for x in rows if x['referenceCandidates'])))
if __name__=='__main__':main()
