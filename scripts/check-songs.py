"""Check all generated song text, language catalogs, pagination and metadata."""
import json
from pathlib import Path
from html.parser import HTMLParser
from html import unescape
import xml.etree.ElementTree as ET
class Page(HTMLParser):
 def __init__(self):super().__init__();self.text=[];self.skip=False
 def handle_starttag(self,t,a):
  if t in ('script','style'):self.skip=True
 def handle_endtag(self,t):
  if t in ('script','style'):self.skip=False
 def handle_data(self,d):
  if not self.skip:self.text.append(d)
root=Path('dist/client')
urls={e.text for e in ET.parse(root/'sitemap.xml').findall('.//{*}loc')}
count=0
for language in ('malayalam','english','hindi'):
 items=json.loads((root/'song-library'/language/'index.json').read_text())
 assert items
 assert len({x['slug'] for x in items})==len(items)
 for page in range(1,(len(items)+47)//48+1):
  route=f'/songs/{language}'+(f'/page/{page}' if page>1 else '')
  html=(root/(route.lstrip('/')+'.html')).read_text()
  for x in items[(page-1)*48:page*48]:assert f'/songs/{language}/{x["slug"]}' in html,(route,x['slug'])
  assert 'https://prayerswithpromises.com'+route in urls
 for item in items:
  record=json.loads((root/'song-library'/language/(item['slug']+'.json')).read_text())
  route=f'/songs/{language}/{item["slug"]}'
  html=(root/(route.lstrip('/')+'.html')).read_text()
  page=Page();page.feed(html);text=' '.join(page.text)
  assert record['title'] in text
  for section in ('verses','romanized'):
   for verse in record.get(section,[]):
    for line in verse['lines']:assert line in text,(route,'missing lyric line',line)
  if record['verses']:assert f'lang="{record["script"]}"' in html
  assert 'https://prayerswithpromises.com'+route in urls
  assert '"inLanguage":"'+record['script']+'"' in html
  count+=1
print(f'Verified {count} song pages: complete supplied lyric text, script labels, catalog pagination and sitemap inclusion.')
# Every curated song upload must have an actual destination and matching video schema.
import re
mapping=json.loads(Path('src/channel-song-links.json').read_text())
public=json.loads(Path('channel-audit/song-links/public-uploads.json').read_text())
public_ids={v['id'] for v in public['items']}
assert len({v['id'] for v in mapping['entries']})==len(mapping['entries'])
for video in mapping['entries']:
 assert video['id'] in public_ids,('Video is not in channel inventory',video['id'])
 for href in [video['href'],*video.get('also',[])]:
  html=(root/(href.lstrip('/')+'.html')).read_text()
  assert f'https://www.youtube.com/watch?v={video["id"]}' in html,(href,'Missing YouTube link')
  schemas=[json.loads(s) for s in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>',html,re.S)]
  graph=[item for schema in schemas for item in schema.get('@graph',[])]
  assert any(x.get('@type')=='VideoObject' and x.get('url')==f'https://www.youtube.com/watch?v={video["id"]}' for x in graph),(href,'Missing video schema',video['id'])
 assert video['href'] in (root/'songs/channel.html').read_text(),('Missing channel-directory link',video['href'])
print(f'Verified {len(mapping["entries"])} official-channel song uploads and their linked pages, video metadata and directory entries.')
