"""Validate the built public content, structured data and route graph."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

class Inspect(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]; self.images=[]; self.canonical=[]; self.descriptions=[]; self.h1=0
        self.schema=False; self.buf=''; self.schemas=[]; self.robots=''
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a': self.links.append(a.get('href',''))
        if tag=='img': self.images.append(a)
        if tag=='link' and a.get('rel')=='canonical': self.canonical.append(a['href'])
        if tag=='meta' and a.get('name')=='description': self.descriptions.append(a.get('content',''))
        if tag=='meta' and a.get('name')=='robots': self.robots=a.get('content','')
        if tag=='h1': self.h1+=1
        if tag=='script' and a.get('type')=='application/ld+json': self.schema=True; self.buf=''
    def handle_data(self,data):
        if self.schema: self.buf+=data
    def handle_endtag(self,tag):
        if tag=='script' and self.schema:
            self.schemas.append(json.loads(self.buf)); self.schema=False

root=Path('dist/client')
manifest=json.loads((root.parent/'seo-manifest.json').read_text())
site=json.loads(Path('src/site.json').read_text())
assert site['name']=='Prayers With Promises'
assert site['readerName']=='Bible Reader'
for asset in (root/'assets').glob('*.js'):
    assert 'yourbible' not in asset.read_text().lower(),(str(asset),'retired branding in client bundle')
assert '/saved' not in manifest,'Removed page must not be generated'
assert not (root/'saved.html').exists(),'Removed saved page still deployed'
assert not (root/'seo-manifest.json').exists(),'Audit manifest must not be public'
broken=[]
for route,meta in manifest.items():
    file=root/('index.html' if route=='/' else unquote(route.lstrip('/'))+'.html')
    html=file.read_text()
    assert 'yourbible' not in html.lower(),(route,'retired branding')
    assert site['youtube'] in html,(route,'YouTube link missing')
    assert 'href="/saved"' not in html,(route,'retired saved-page link')
    assert 'type="file"' not in html,(route,'file upload control')
    page=Inspect(); page.feed(html)
    if route=='/':
        for heading in ['Go deeper than a verse.', 'Begin where you are.', 'Read freely. Return when you need.']:
            assert heading in html,('homepage section missing from initial HTML',heading)
        for image in page.images:
            assert image.get('alt','').strip(),'Homepage image needs descriptive alt text'
            assert image.get('width') and image.get('height'),'Homepage image dimensions missing'
        photos=[i for i in page.images if i.get('src','').startswith('/')]
        assert len(photos)==2,'Homepage photographs missing from initial HTML'
        for image in photos:
            assert (root/image['src'].lstrip('/')).is_file(),('Missing homepage image',image['src'])
        assert 'opacity:0' not in html,'Initial homepage content must be visible without JavaScript'
    assert urlsplit(page.canonical[0]).netloc=='prayerswithpromises.com',(route,'incorrect canonical domain')
    publisher_graph=page.schemas[0]['@graph']
    assert next(x for x in publisher_graph if x['@type']=='WebSite')['name']==site['name'],(route,'incorrect site identity')
    assert site['youtube'] in next(x for x in publisher_graph if x['@type']=='Organization')['sameAs'],(route,'missing channel identity')
    assert page.h1==1,(route,'heading')
    assert len(page.canonical)==1,(route,'canonical')
    assert len(page.descriptions)==1 and page.descriptions[0],(route,'description')
    assert len(page.schemas)==2,(route,'schema')
    assert ('noindex' in page.robots)==meta['noindex'],(route,'robots')
    assert page.canonical[0].endswith(meta['canonical']),(route,'canonical path')
    for href in page.links:
        if href.startswith('/'):
            target=href.split('#')[0].split('?')[0]
            if target and target not in manifest: broken.append((route,href))
assert not broken,broken[:15]
urls=[x.text for x in ET.parse(root/'sitemap.xml').findall('.//{*}loc')]
assert len(urls)==len(set(urls))
assert not any('/read/' in x or x.endswith('/saved') or x.endswith('/404') for x in urls)
print(f'Checked {len(manifest)} HTML documents: metadata, structured data, robots and route links; {len(urls)} unique canonical sitemap URLs.')
