"""Use visible Brave Studio controls; verify each saved public upload independently.
No cookies/tokens are extracted. No authenticated Studio API is called directly.
"""
import argparse,datetime,json,subprocess,time,urllib.request
from pathlib import Path
ROOT=Path('channel-audit/youtube-domain-replacement');PLAN=json.loads((ROOT/'plan.json').read_text());WINDOW=77334531;TAB=77334533
CTX={'client':{'clientName':'WEB','clientVersion':'2.20241126.01.00','hl':'en','gl':'US'}}
def osa(code):
 p=subprocess.run(['osascript','-e',code],capture_output=True,text=True,timeout=20)
 if p.returncode:raise RuntimeError(p.stderr.strip())
 return p.stdout.strip()
def js(code):
 literal=json.dumps("JSON.stringify("+code+")",ensure_ascii=False)
 raw=osa(f'tell application "Brave Browser" to execute tab id {TAB} of window id {WINDOW} javascript {literal}')
 return json.loads(raw) if raw and raw!="missing value" else {"ready":False}
def navigate(video):
 if js("({same:location.pathname==="+json.dumps("/video/"+video+"/edit")+"})").get("same"):return
 osa(f'tell application "Brave Browser" to set URL of tab id {TAB} of window id {WINDOW} to "https://studio.youtube.com/video/{video}/edit"')
 for _ in range(120):
  if osa(f'tell application "Brave Browser" to get loading of tab id {TAB} of window id {WINDOW}')=='false':break
  time.sleep(.25)
 time.sleep(.5)
def state(video):
 return js('''(()=>{const video='''+json.dumps(video)+''';if(!location.pathname.includes('/video/'+video+'/edit'))return {ready:false,url:location.href};const fields=[...document.querySelectorAll('[contenteditable=true]')];const title=fields.find(x=>(x.getAttribute('aria-label')||'').startsWith('Add a title'));const description=fields.find(x=>(x.getAttribute('aria-label')||'').startsWith('Tell viewers'));const save=document.querySelector('ytcp-button#save button');return {ready:!!(title&&description&&save),title:title?.innerText,description:description?.innerText,saveDisabled:save?.disabled,requiredAudience:document.querySelectorAll('tp-yt-paper-radio-button[name^=VIDEO_MADE_FOR_KIDS_]').length===2&&![...document.querySelectorAll('tp-yt-paper-radio-button[name^=VIDEO_MADE_FOR_KIDS_]')].some(x=>x.getAttribute('aria-checked')==='true')}})()''')
def norm(value):return value.replace('\r\n','\n').rstrip('\n')
def public(video):
 data=json.dumps({'context':CTX,'videoId':video}).encode()
 request=urllib.request.Request('https://www.youtube.com/youtubei/v1/player',data=data,headers={'Content-Type':'application/json'},method='POST')
 with urllib.request.urlopen(request,timeout=30) as response:r=json.load(response)
 v=r.get('videoDetails')
 if not v:raise RuntimeError('Public metadata unavailable: '+r.get('playabilityStatus',{}).get('status','unknown'))
 return {'id':v.get('videoId'),'channel':v.get('channelId'),'title':v.get('title',''),'description':v.get('shortDescription','')}
def append(name,value):
 with (ROOT/name).open('a') as f:f.write(json.dumps(value,ensure_ascii=False)+'\n');f.flush()
def apply(item):
 audience_changed=False
 video=item['id'];navigate(video)
 for _ in range(120):
  current=state(video)
  if current.get('ready'):break
  time.sleep(.5)
 else:raise RuntimeError('Studio editor did not load')
 append('editor-backups.jsonl',{'id':video,'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'title':current['title'],'description':current['description']})
 time.sleep(1)
 current=state(video)
 original=(norm(current['title'])==norm(item['originalTitle']) and norm(current['description'])==norm(item['originalDescription']))
 already=(norm(current['title'])==norm(item['title']) and norm(current['description'])==norm(item['description']))
 if not original and not already:raise RuntimeError('Live editor differs from both the audited original and planned replacement; left untouched')
 if already:
  actual=public(video)
  already=norm(actual['title'])==norm(item['title']) and norm(actual['description'])==norm(item['description'])
 if not already:
  payload={'id':video,'title':item['title'],'description':item['description']}
  changed=js('''(()=>{const p='''+json.dumps(payload,ensure_ascii=False)+''';if(!location.pathname.includes('/video/'+p.id+'/edit'))throw Error('Wrong video');const fields=[...document.querySelectorAll('[contenteditable=true]')];for(const [prefix,value] of [['Add a title',p.title],['Tell viewers',p.description]]){const field=fields.find(x=>(x.getAttribute('aria-label')||'').startsWith(prefix));if(!field)throw Error('Editable field missing');field.focus();const range=document.createRange();range.selectNodeContents(field);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);if(!document.execCommand('insertText',false,value))throw Error('Native editor insertion failed');field.dispatchEvent(new KeyboardEvent('keyup',{key:' ',bubbles:true,composed:true}));}return {prepared:true}})()''')
  authorization_path=ROOT/'audience-authorization.json'
  if state(video).get('requiredAudience') and authorization_path.exists():
   authorization=json.loads(authorization_path.read_text())
   if authorization.get('approved') and video in authorization.get('ids',[]):
    result=js("(()=>{const yes=document.querySelector('tp-yt-paper-radio-button[name=\"VIDEO_MADE_FOR_KIDS_MFK\"]');const no=document.querySelector('tp-yt-paper-radio-button[name=\"VIDEO_MADE_FOR_KIDS_NOT_MFK\"]');if(!yes||!no)throw Error('Audience controls unavailable');if(yes.getAttribute('aria-checked')==='true'||no.getAttribute('aria-checked')==='true')return {changed:false};no.click();return {changed:true}})()")
    audience_changed=result.get('changed',False)
    if audience_changed:append('audience-changes.jsonl',{'id':video,'old':'missing','new':'not_made_for_kids','approved':True})
  for _ in range(30):
   current=state(video)
   if current.get('ready') and not current['saveDisabled']:break
   time.sleep(.3)
  else:
   if state(video).get('requiredAudience'):
    append('blocked-audience.jsonl',{'id':video,'reason':'YouTube requires an audience selection before saving; audience left unchanged'})
    js("(()=>{const undo=document.querySelector('ytcp-button#discard button');if(undo&&!undo.disabled)undo.click();return {reverted:true}})()")
    return 'blocked'
   raise RuntimeError('Save did not enable; no save submitted')
  if norm(current['title'])!=norm(item['title']) or norm(current['description'])!=norm(item['description']):raise RuntimeError('Prepared editor text does not match plan; no save submitted')
  js('''(()=>{if(!location.pathname.includes('/video/'''+video+'''/edit'))throw Error('Wrong video');const save=document.querySelector('ytcp-button#save button');if(!save||save.disabled)throw Error('Save unavailable');save.click();return {submitted:true}})()''')
  append('submitted.jsonl',{'id':video,'submittedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()})
  for _ in range(80):
   current=state(video)
   if current.get('ready') and current['saveDisabled']:break
   time.sleep(.5)
  else:raise RuntimeError('Studio did not finish saving')
 if audience_changed:
  osa(f'tell application "Brave Browser" to reload tab id {TAB} of window id {WINDOW}')
  time.sleep(.5)
  for _ in range(120):
   if osa(f'tell application "Brave Browser" to get loading of tab id {TAB} of window id {WINDOW}')=='false':break
   time.sleep(.25)
  for _ in range(60):
   checked=js("({checked:document.querySelector('tp-yt-paper-radio-button[name=\"VIDEO_MADE_FOR_KIDS_NOT_MFK\"]')?.getAttribute('aria-checked')==='true'})")
   if checked.get('checked'):break
   time.sleep(.5)
  else:raise RuntimeError('Saved general-audience setting not confirmed after reload')
  append('audience-verified.jsonl',{'id':video,'notMadeForKids':True,'verifiedAfterReload':True})
 for attempt in range(8):
  actual=public(video)
  if actual['channel']!=PLAN['channel']:raise RuntimeError('Public metadata channel mismatch')
  if norm(actual['title'])==norm(item['title']) and norm(actual['description'])==norm(item['description']):
   append('verified-public.jsonl',{**actual,'verifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()});return
  time.sleep(min(2+attempt,8))
 raise RuntimeError('Saved public metadata did not match planned title/description')
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--limit',type=int,default=0);parser.add_argument('--video');args=parser.parse_args()
 done=set()
 if (ROOT/'verified-public.jsonl').exists():
  for line in (ROOT/'verified-public.jsonl').read_text().splitlines():done.add(json.loads(line)['id'])
 pending=[x for x in PLAN['items'] if x['id'] not in done]
 pending.sort(key=lambda item:'title' in item['changedFields'])
 if args.video:pending=[x for x in pending if x['id']==args.video]
 if args.limit:pending=pending[:args.limit]
 print(f'Applying {len(pending)} uploads; {len(done)} already publicly verified.',flush=True)
 for i,item in enumerate(pending,1):
  try:
   outcome=apply(item)
   if outcome=='blocked':print('Audience selection needed; left untouched:',item['id'],flush=True)
   else:
    done.add(item['id']);print(f'Verified {len(done)}/{len(PLAN["items"])}: {item["id"]}',flush=True)
  except Exception as error:
   append('errors.jsonl',{'id':item['id'],'error':str(error),'at':datetime.datetime.now(datetime.timezone.utc).isoformat()});print('Stopped on',item['id'],str(error),flush=True);raise
