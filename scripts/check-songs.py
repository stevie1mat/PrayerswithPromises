"""Check all generated song text, language catalogs, pagination and metadata."""
import json
import re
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
mapping=json.loads(Path('src/channel-song-links.json').read_text())
search_titles={x['path']:x['title'] for x in json.loads(Path('src/search-performance-meta.json').read_text())}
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
  assert len(re.findall(r'<h1(?:\s|>)',html)) == 1,(route,'Expected one H1')
  headings=[re.sub('<[^>]+>','',unescape(h)).strip() for h in re.findall(r'<h[1-6]\b[^>]*>(.*?)</h[1-6]>',html,re.S)]
  assert len(headings)==len(set(headings)),(route,'Duplicate headings')
  title=unescape(re.search(r'<title>(.*?)</title>',html,re.S)[1])
  if route in search_titles:
   assert title == search_titles[route],(route,'Reviewed search title differs from rendered title')
  else:
   assert record['title'] in title,(route,'Song title is missing')
  assert ' | Prayers With Promises' not in title,(route,'Redundant song title suffix')
  assert 'https://wa.me/' in html and 'mailto:?' in html,(route,'Missing sharing links')
  assert record['title'] in text
  approved={v['id'] for v in mapping['entries'] if v['href']==route or route in v.get('also',[])}
  assert record.get('videoUrl','')=='',(route,'Archive recording URL must not be published')
  assert {v['id'] for v in record.get('channelVideos',[])}==approved,(route,'Incorrect own-channel mapping')
  assert 'Recording linked in the archive' not in html,(route,'Third-party recording fallback restored')
  published=set(re.findall(r'(?:youtube(?:-nocookie)?\.com/(?:watch\?v=|embed/)|i\.ytimg\.com/vi/)([\w-]{11})',html))
  assert published<=approved,(route,'Unapproved recording or thumbnail on song page',published-approved)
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

landing=(root/'songs.html').read_text()
assert 'Choose a song language' in landing
for language in ('malayalam','english','hindi'):
 assert f'href="/songs/{language}"' in landing
assert 'From the Prayers With Promises channel' not in landing
print('Verified language-first landing page, unique song headings, concise title format and sharing links.')

landing_title=unescape(re.search(r'<title>(.*?)</title>',landing,re.S)[1])
assert landing_title == 'Christian songs by language | Prayers With Promises',landing_title
language_links=re.findall(r'<a\b[^>]*href="/songs/(?:malayalam|english|hindi)"[^>]*>(.*?)</a>',landing,re.S)
assert language_links
for label in language_links:
 assert len(re.sub('<[^>]+>','',unescape(label)).strip()) <= 50,('Overlong language link',label)
assert 'https://wa.me/' in landing and 'mailto:?' in landing
print('Verified concise songs landing title, short language link text and sharing links.')
