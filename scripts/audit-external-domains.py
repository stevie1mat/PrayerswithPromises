"""Inventory external website references in every generated page and public text asset.
Run with --live to also inspect all known routes over HTTPS. Findings flush per page;
successful live routes are resumed from receipts. No external destinations are fetched.
"""
import argparse, collections, concurrent.futures, csv, html, http.client, json, re, ssl, threading, time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote, quote

ROOT=Path('dist/client'); OUT=Path('channel-audit/domain-audit'); OUT.mkdir(parents=True,exist_ok=True)
OWN={'prayerswithpromises.com'}
URL=re.compile(r'https?://[^\s<>"\'`\\\]\[{}]+',re.I)
BARE=re.compile(r'(?<![\w@/])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|org|net|io|co|me|in|dev|app|edu|gov|info|uk|ca|us|au|de|fr|nz|tv|xyz|church|bible|cloud|online|site|store)(?![\w.-])',re.I)
SERVICES={'www.youtube.com':'YouTube video/channel links and video schema','youtube.com':'YouTube links','youtu.be':'YouTube short links','www.youtube-nocookie.com':'Click-to-load YouTube player','i.ytimg.com':'YouTube video thumbnails','schema.org':'Structured-data vocabulary; not a visitor navigation link','www.w3.org':'SVG/XML namespace; not a visitor navigation link','accounts.google.com':'Google account sign-in','oauth2.googleapis.com':'Google OAuth service','openidconnect.googleapis.com':'Google identity service','www.googleapis.com':'Google APIs','lh3.googleusercontent.com':'Google profile images','static.cloudflareinsights.com':'Cloudflare Web Analytics script','cloudflareinsights.com':'Cloudflare analytics','www.openstreetmap.org':'Map attribution','tile.openstreetmap.org':'Map tiles','a.tile.openstreetmap.org':'Map tiles','b.tile.openstreetmap.org':'Map tiles','c.tile.openstreetmap.org':'Map tiles','leafletjs.com':'Map-library attribution','react.dev':'React library diagnostics','reactjs.org':'React library references','github.com':'Source/library reference','www.gnu.org':'Library license reference','www.cloudflare.com':'Cloudflare reference'}
RETIRED={'biblequizcompetition.com','phinstudio.com','thegospelwords.com','yourbible.church','yourbible.com'}
manifest=json.loads(Path('dist/seo-manifest.json').read_text())

def domain(value):
 try:return (urlsplit(value if '://' in value else 'https://'+value).hostname or '').lower().rstrip('.')
 except ValueError:return ''
def category(host,kind):
 if host in OWN:return 'owned'
 if host=='www.prayerswithpromises.com':return 'owned_alias'
 if any(host==x or host.endswith('.'+x) for x in RETIRED):return 'retired_domain'
 if host in SERVICES:return 'service_or_technical_reference'
 return 'review_external_domain'
def references(value,kind,found,bare=False):
 value=html.unescape(str(value)).replace('\\/','/')
 for match in URL.finditer(value):
  target=match.group().rstrip('.,;:!?)');host=domain(target)
  if host and host not in OWN:found.add((host,kind,target))
 if bare:
  for match in BARE.finditer(URL.sub(' ',value)):
   host=match.group().lower()
   if host not in OWN:found.add((host,kind,host))

class Scan(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.found=set();self.hidden=0;self.json_script=False;self.script=[];self.visible=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for key,value in attrs:
   if value and key in ('href','src','srcset','action','poster','data-src','xlink:href','content','style','xmlns','xmlns:xlink'):
    kind=('metadata' if tag=='meta' else 'structured_namespace' if key.startswith('xmlns') else 'navigation' if tag=='a' and key=='href' else 'canonical' if tag=='link' and a.get('rel')=='canonical' else 'resource_or_attribute')
    if value.startswith('mailto:'):continue
    references(value,kind,self.found)
  if tag in ('script','style'):
   self.hidden+=1
   if tag=='script' and a.get('type')=='application/ld+json':self.json_script=True;self.script=[]
 def handle_data(self,data):
  if self.json_script:self.script.append(data)
  elif not self.hidden:self.visible.append(data)
 def handle_endtag(self,tag):
  if tag=='script' and self.json_script:
   references(''.join(self.script),'structured_data',self.found);self.json_script=False;self.script=[]
  if tag in ('script','style'):self.hidden=max(0,self.hidden-1)
 def finish(self):
  references(' '.join(self.visible),'visible_text',self.found,bare=True);return self.found

def inspect(text):
 parser=Scan();parser.feed(text);return parser.finish()
def entries(location,found):
 return [{'location':location,'domain':host,'kind':kind,'value':value,'category':category(host,kind)} for host,kind,value in sorted(found)]
def aggregate(records):
 hosts={}
 for x in records:
  d=hosts.setdefault(x['domain'],{'locations':set(),'kinds':set(),'examples':[],'category':x['category'],'description':SERVICES.get(x['domain'],'Review actual usage')})
  d['locations'].add(x['location']);d['kinds'].add(x['kind'])
  if len(d['examples'])<5 and x['value'] not in d['examples']:d['examples'].append(x['value'])
 return {host:{**data,'locationCount':len(data['locations']),'locations':sorted(data['locations']),'kinds':sorted(data['kinds'])} for host,data in sorted(hosts.items())}
def load_lines(path):
 if not path.exists():return []
 result=[]
 for line in path.read_text().splitlines():
  try:result.append(json.loads(line))
  except json.JSONDecodeError:pass
 return result

def local():
 findings=[];scanned=0;errors=[]
 with (OUT/'local-findings.jsonl').open('w') as out:
  for route in manifest:
   path=ROOT/('index.html' if route=='/' else unquote(route.lstrip('/'))+'.html')
   try:rows=entries(route,inspect(path.read_text()))
   except Exception as e:errors.append({'route':route,'error':str(e)});continue
   for row in rows:out.write(json.dumps(row,ensure_ascii=False)+'\n')
   out.flush();findings.extend(rows);scanned+=1
 assets=[];assets_scanned=0;binary_skipped=0
 with (OUT/'asset-findings.jsonl').open('w') as out:
  for path in ROOT.rglob('*'):
   if not path.is_file() or path.suffix=='.html':continue
   if path.suffix not in ('.json','.geojson','.js','.css','.svg','.txt','.xml'):binary_skipped+=1;continue
   found=set();text=path.read_text(errors='replace')
   if path.suffix in ('.json','.geojson'):
    try:
     def walk(x):
      if isinstance(x,str):references(x,'public_data',found,bare=True)
      elif isinstance(x,dict):
       for value in x.values():walk(value)
      elif isinstance(x,list):
       for value in x:walk(value)
     walk(json.loads(text))
    except json.JSONDecodeError:references(text,'public_data',found)
   else:references(text,'client_bundle_reference' if path.suffix=='.js' else 'asset_reference',found)
   rows=entries(str(path.relative_to(ROOT)),found);assets.extend(rows)
   for row in rows:out.write(json.dumps(row,ensure_ascii=False)+'\n')
   out.flush();assets_scanned+=1
 report={'generatedPagesScanned':scanned,'canonicalPages':sum(not r['noindex'] and r['canonical']==p for p,r in manifest.items()),'pageErrors':errors,'pageDomains':aggregate(findings),'publicTextAssetsScanned':assets_scanned,'binaryAssetsSkipped':binary_skipped,'assetDomains':aggregate(assets)}
 (OUT/'local-summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps({k:v for k,v in report.items() if k not in ('pageDomains','assetDomains')},ensure_ascii=False),flush=True)
 print('Page external domains:',', '.join(report['pageDomains']),flush=True);print('Asset external domains:',', '.join(report['assetDomains']),flush=True)
 return report

thread=threading.local()
def fetch(route):
 for attempt in range(3):
  try:
   if not hasattr(thread,'connection'):thread.connection=http.client.HTTPSConnection('prayerswithpromises.com',timeout=30,context=ssl.create_default_context())
   path=quote(unquote(route),safe='/')
   thread.connection.request('GET',path,headers={'User-Agent':'PrayersWithPromises-DomainAudit/1.0','Accept':'text/html'})
   response=thread.connection.getresponse();body=response.read();status=response.status
   if status>=500 and attempt<2:thread.connection.close();del thread.connection;continue
   content_type=response.getheader('content-type','')
   found=inspect(body.decode('utf8',errors='replace')) if status==200 and 'text/html' in content_type else set()
   return {'route':route,'status':status,'contentType':content_type,'bytes':len(body),'location':response.getheader('location'),'references':entries(route,found),'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}
  except Exception as e:
   if hasattr(thread,'connection'):thread.connection.close();del thread.connection
   if attempt==2:return {'route':route,'status':0,'error':str(e),'references':[]}

def live():
 receipt_path=OUT/'live-receipts.jsonl';findings_path=OUT/'live-findings.jsonl'
 receipts=load_lines(receipt_path);done={r['route'] for r in receipts if r.get('status')==200};todo=[route for route in manifest if route not in done]
 print(f'Live audit: {len(done)} successful pages already recorded; {len(todo)} remaining.',flush=True)
 with receipt_path.open('a') as receipt_out,findings_path.open('a') as found_out,concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
  futures={pool.submit(fetch,route):route for route in todo}
  for future in concurrent.futures.as_completed(futures):
   result=future.result();found=result.pop('references');receipt_out.write(json.dumps(result,ensure_ascii=False)+'\n');receipt_out.flush();receipts.append(result)
   for row in found:found_out.write(json.dumps(row,ensure_ascii=False)+'\n')
   found_out.flush()
   if len(receipts)%250==0:print(f'Live responses recorded: {len(receipts)}/{len(manifest)}',flush=True)
 latest={r['route']:r for r in receipts};records=load_lines(findings_path)
 report={'knownRoutes':len(manifest),'routesAttempted':len(latest),'statusCounts':dict(collections.Counter(r.get('status') for r in latest.values())),'failedPages':[r for r in latest.values() if r.get('status')!=200],'domains':aggregate(records),'checkedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}
 (OUT/'live-summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print('Live audit complete:',json.dumps({k:v for k,v in report.items() if k not in ('domains','failedPages')}),flush=True)
 return report

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--live',action='store_true');parser.add_argument('--local-only',action='store_true');args=parser.parse_args()
 if args.live:live()
 else:local()
