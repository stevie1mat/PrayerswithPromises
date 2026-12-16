"""Read-only whole-catalog reference screening; never replaces lyrics automatically.
Exact line containment is evidence of archive/reference agreement, not authorship,
completeness, translation accuracy, or linguistic certification.
"""
import importlib.util,json,hashlib,re,urllib.request,concurrent.futures,collections,time,subprocess,sys
from pathlib import Path
from urllib.parse import quote
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('audit-song-sources.py'));a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
CACHED_ONLY='--cached-only' in sys.argv
ARCHIVE_ONLY='--source-archive-only' in sys.argv
RETRY_URLS=None
if '--retry-unavailable' in sys.argv:
 previous=json.loads((a.OUT/'source-comparison.json').read_text())
 RETRY_URLS={ref['url'] for row in previous if row['comparison']=='reference unavailable' for ref in row['referenceCandidates']}
OUT=a.OUT; CACHE=a.CACHE/'pages';CACHE.mkdir(exist_ok=True)

def fetch(url):
 if url.startswith('/'):url='https://waytochurch.com'+url
 file=CACHE/(hashlib.sha256(url.encode()).hexdigest()+'.html')
 try:
  if file.exists():text=file.read_text()
  else:
   if CACHED_ONLY or (ARCHIVE_ONLY and 'malayalamchristiannetwork.com' not in url) or (RETRY_URLS is not None and url not in RETRY_URLS):return '', 'Reference was not retrieved in this pass'
   result=subprocess.run(['curl','--max-time','18','--connect-timeout','8','-fsSL',quote(url,safe=':/?=&%')],capture_output=True,timeout=22)
   if result.returncode:raise RuntimeError(result.stderr.decode('utf-8','replace').strip())
   text=result.stdout.decode('utf-8','replace');file.write_text(text)
  if 'waytochurch.com' in url:
   parts=re.findall(r'<div id="(?:original|english)"[^>]*>(.*?)</div>',text,re.S|re.I)
   text='\n'.join(parts) if parts else ''
  p=a.Visible();p.feed(text);return a.norm(' '.join(p.text)),None
 except Exception as e:
  (CACHE/(file.stem+'.error.json')).write_text(json.dumps({'url':url,'error':str(e)}));return '',str(e)

def main():
 rows=json.loads((OUT/'review-plan.json').read_text());urls={ref['url'] for r in rows if r['lineCount'] for ref in (r['referenceCandidates'] if CACHED_ONLY or ARCHIVE_ONLY or RETRY_URLS is not None else r['referenceCandidates'][:1])}
 fetched={};start=time.time()
 with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
  tasks={pool.submit(fetch,u):u for u in sorted(urls)}
  for f in concurrent.futures.as_completed(tasks):
   fetched[tasks[f]]=f.result()
   if len(fetched)%50==0:print('Fetched',len(fetched),'/',len(urls),'seconds',round(time.time()-start),flush=True)
 results=[]
 for r in rows:
  song=json.loads((a.ROOT/'public/song-library'/('/'.join(r['path'].split('/')[2:])+'.json')).read_text())
  detail=dict(r);detail['comparison']='no lyrics' if not r['lineCount'] else 'no reference located'
  if r['referenceCandidates'] and r['lineCount']:
   songlines=[(x,a.norm(x)) for x in a.lines(song) if len(a.norm(x))>=8]
   candidates=[]
   for ref in (r['referenceCandidates'] if CACHED_ONLY or ARCHIVE_ONLY or RETRY_URLS is not None else r['referenceCandidates'][:1]):
    body,error=fetched[ref['url']]
    matched=[x for x,n in songlines if n in body];missing=[x for x,n in songlines if n not in body]
    roman=[(x,a.norm(x)) for x in a.lines(song,'romanized') if len(a.norm(x))>=8]
    rm=sum(n in body for x,n in roman)
    candidates.append(dict(reference=ref['url'],error=error,comparedLines=len(songlines),matchingLines=len(matched),lineAgreement=round(len(matched)/len(songlines),4) if songlines else 0,unmatchedLines=missing,romanizedComparedLines=len(roman),romanizedMatchingLines=rm,romanizedAgreement=round(rm/len(roman),4) if roman else None,readableReference=bool(body)))
   best=max(candidates,key=lambda x:(x['lineAgreement'],x['romanizedAgreement'] or 0,x['readableReference']))
   detail.update(best);detail['referencesScreened']=len(candidates)
   detail['comparison']='reference unavailable' if best['error'] or not best['readableReference'] else ('all substantial lines present in reference' if best['lineAgreement']==1 else 'partial line agreement; manual review required' if best['lineAgreement']>=.5 else 'reference/wording mismatch; manual review required')
  results.append(detail)
 (OUT/'source-comparison.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 print('Complete',dict(collections.Counter(x['comparison'] for x in results)),flush=True)
if __name__=='__main__':main()
