"""Explicit main-page checks. This is NOT a Seobility or Lighthouse score."""
import json,re,sys
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
from collections import Counter
from xml.etree import ElementTree as ET
from PIL import ImageFont
ROOT=Path('dist/client')
PAGES=json.loads(Path('src/main-page-seo.json').read_text())
GUIDES={g['path']:g for g in json.loads(Path('src/main-page-guides.json').read_text())}
MANIFEST=json.loads(Path('dist/seo-manifest.json').read_text())
SITEMAP={x.text for x in ET.parse(ROOT/'sitemap.xml').findall('.//{*}loc')}
FONT=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',20)
class Inspect(HTMLParser):
 def __init__(self):
  super().__init__();self.main=False;self.skip=0;self.text=[];self.links=[];self.images=[];self.headings=[];self.heading=None;self.link=None;self.title='';self.in_title=False;self.meta={};self.canonical=[];self.schemas=[];self.schema=None
 def handle_starttag(self,t,a):
  a=dict(a)
  if t=='main':self.main=True
  if t=='title':self.in_title=True
  if t=='meta':self.meta[a.get('name',a.get('property',''))]=a.get('content','')
  if t=='link' and a.get('rel')=='canonical':self.canonical.append(a.get('href'))
  if t=='script' and a.get('type')=='application/ld+json':self.schema=''
  if self.main:
   if t in ['script','style']:self.skip+=1
   if t in ['h1','h2','h3','h4','h5','h6']:self.heading=[t,''];self.headings.append(self.heading)
   if t=='a':self.link=[a.get('href',''),''];self.links.append(self.link)
   if t=='img':self.images.append(a)
 def handle_data(self,d):
  if self.in_title:self.title+=d
  if self.schema is not None:self.schema+=d
  if self.main and not self.skip:self.text.append(d)
  if self.heading:self.heading[1]+=d
  if self.link:self.link[1]+=d
 def handle_endtag(self,t):
  if t=='title':self.in_title=False
  if t=='script' and self.schema is not None:self.schemas.append(json.loads(self.schema));self.schema=None
  if t=='main':self.main=False
  if t in ['script','style']:self.skip=max(0,self.skip-1)
  if t in ['h1','h2','h3','h4','h5','h6']:self.heading=None
  if t=='a':self.link=None
results=[]
for expected in PAGES:
 path=expected['path'];p=Inspect();file=ROOT/('index.html' if path=='/' else path[1:]+'.html');p.feed(file.read_text())
 checks={};checks['title_matches_shared_metadata']=p.title==(expected['title'] if 'Prayers With Promises' in expected['title'] or path.startswith('/songs/') else expected['title']+' | Prayers With Promises')
 width=round(FONT.getlength(p.title));checks['estimated_title_width_under_580px']=width<=580
 checks['description_matches_shared_metadata']=p.meta.get('description')==expected['description']
 checks['description_length']=110<=len(p.meta.get('description',''))<=160
 checks['one_h1']=sum(h[0]=='h1' for h in p.headings)==1
 names=[' '.join(h[1].split()).casefold() for h in p.headings];duplicates=[name for name,count in Counter(names).items() if count>1]
 checks['no_duplicate_main_headings']=not duplicates
 checks['canonical']=p.canonical==['https://prayerswithpromises.com'+path]
 checks['indexable']='noindex' not in p.meta.get('robots','')
 checks['sitemap']='https://prayerswithpromises.com'+path in SITEMAP
 graph=[x for s in p.schemas for x in s.get('@graph',[])];checks['page_structured_data']=any(x.get('@type')==expected['kind'] and x.get('url')=='https://prayerswithpromises.com'+path for x in graph)
 checks['social_metadata']=p.meta.get('og:title')==p.title and p.meta.get('twitter:title')==p.title and p.meta.get('og:url')=='https://prayerswithpromises.com'+path
 checks['images_accessible']=all(bool(i.get('alt','').strip()) and bool(i.get('width')) and bool(i.get('height')) for i in p.images)
 checks['local_images_exist']=all((ROOT/i['src'].lstrip('/')).is_file() for i in p.images if i.get('src','').startswith('/'))
 links=[(url,' '.join(text.split())) for url,text in p.links];local=[(url,text) for url,text in links if url.startswith('/')]
 broken=[url for url,text in local if unquote(urlsplit(url).path) and urlsplit(url).path not in MANIFEST and unquote(urlsplit(url).path) not in MANIFEST]
 checks['internal_links_valid']=bool(local) and not broken
 checks['links_named']=all(bool(text) for url,text in links)
 if path in GUIDES:
  g=GUIDES[path];checks['original_guide_visible']=g['intro'] in ' '.join(p.text)
  checks['guide_image_present']=any(i.get('src')==g['image'] and i.get('alt')==g['alt'] for i in p.images)
  checks['guide_refs_present']=all(any(url==r['href'] for url,text in links) for r in g['refs'])
  checks['guide_minimum_depth']=len(re.findall(r'\b\w+\b',' '.join([g['intro'],*[s['text'] for s in g['sections']],*[q['answer'] for q in g['questions']]]))) >= (150 if path=='/dictionary' else 350)
 if expected['share']:checks['sharing_links']=any(url.startswith('https://wa.me/') for url,text in links) and any(url.startswith('mailto:') for url,text in links)
 long_links=[text for url,text in links if len(text)>100]
 row=dict(path=path,title=p.title,estimatedTitleWidthPx=width,descriptionCharacters=len(p.meta.get('description','')),mainWords=len(re.findall(r'\b\w+\b',' '.join(p.text))),images=len(p.images),longLinkTexts=long_links,duplicateHeadings=duplicates,checks=checks,failed=[name for name,ok in checks.items() if not ok],seobilityScore=None,lighthouseScore=None)
 results.append(row);print(path, 'PASS' if not row['failed'] else 'FAIL '+','.join(row['failed']),f'{width}px; {row["mainWords"]} main words; {len(p.images)} images; {len(long_links)} long links',flush=True)
Path('seo-audits').mkdir(exist_ok=True)
Path('seo-audits/main-pages-local-after.json').write_text(json.dumps({'measurement':'Local pass/fail checks, not an external SEO percentage. Title widths estimated with Arial 20px.','pages':results},ensure_ascii=False,indent=2)+'\n')
failed=[r for r in results if r['failed']]
print(f'{len(results)-len(failed)}/{len(results)} main pages passed the applicable local checks. External scores are unverified.')
sys.exit(bool(failed))
