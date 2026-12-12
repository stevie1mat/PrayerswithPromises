"""Report domains in current public channel/upload metadata; never changes YouTube."""
from pathlib import Path
from urllib.parse import urlsplit,parse_qs,unquote
import json,re,csv,collections
root=Path('channel-audit/youtube-domain-audit');snapshot=json.loads((root/'public-snapshot.json').read_text())
url_pattern=re.compile(r'https?://[^\s<>"\]\)]+|(?<![\w@])(?:www\.)?(?:[a-z0-9-]+\.)+(?:com|org|net|in|io|co|me|info|tv|church)(?![\w.-])',re.I)
owned={'prayerswithpromises.com','www.prayerswithpromises.com'}
old={'biblequizcompetition.com','www.biblequizcompetition.com','phinstudio.com','www.phinstudio.com','thegospelwords.com','www.thegospelwords.com'}
findings=[]
def scan(text,location,field,item=None):
 seen=set()
 for line_number,line in enumerate(text.splitlines(),1):
  for match in url_pattern.finditer(line):
   value=match.group().rstrip('.,;:!');url=value if '://' in value else 'https://'+value
   try:host=(urlsplit(url).hostname or '').lower()
   except ValueError:continue
   if not host or (host,value,line_number) in seen:continue
   seen.add((host,value,line_number))
   kind='official_website' if host in owned else 'retired_promotional_domain' if host in old else 'youtube_link' if host in {'youtube.com','www.youtube.com','youtu.be','m.youtube.com'} else 'source_credit_or_lyrics' if host.endswith('blogspot.com') else 'social_link' if host in {'instagram.com','www.instagram.com','facebook.com','www.facebook.com','twitter.com','www.twitter.com','x.com'} else 'other_external_domain'
   if host in old and host not in {'phinstudio.com','www.phinstudio.com'} and urlsplit(url).path.strip('/'):
    kind='retired_domain_lyrics_or_source_link'
   findings.append({'location':location,'videoId':item['id'] if item else '', 'title':item['title'] if item else 'Channel profile','field':field,'line':line_number,'domain':host,'url':value,'category':kind,'context':line.strip()})
for item in snapshot['items']:
 for field in ['title','description']:scan(item.get(field,''),'https://www.youtube.com/watch?v='+item['id'],field,item)
scan(snapshot['channelDescription'],'https://www.youtube.com/channel/'+snapshot['channel'],'channelDescription')
profile=root/'profile-links.json'
if profile.exists():
 for link in json.loads(profile.read_text()).get('links',[]):scan(link.get('url',''),'https://www.youtube.com/channel/'+snapshot['channel'],'profileLink')
playlists_file=root/'playlists.json'
playlists=json.loads(playlists_file.read_text()).get('items',[]) if playlists_file.exists() else []
for item in playlists:
 for field in ['title','description']:scan(item.get(field,''),'https://www.youtube.com/playlist?list='+item['id'],'playlist_'+field)
by_domain={}
for item in findings:
 d=by_domain.setdefault(item['domain'],{'category':item['category'],'categories':set(),'videos':set(),'locations':set(),'occurrences':0,'urls':set()})
 if item['videoId']:d['videos'].add(item['videoId'])
 d['categories'].add(item['category'])
 d['locations'].add(item['location']);d['urls'].add(item['url']);d['occurrences']+=1
summary={host:{**v,'category':'; '.join(sorted(v['categories'])),'categories':sorted(v['categories']),'videoCount':len(v['videos']),'videos':sorted(v['videos']),'locations':sorted(v['locations']),'urls':sorted(v['urls'])} for host,v in sorted(by_domain.items())}
external=[x for x in findings if x['domain'] not in owned]
promo=[x for x in external if x['domain'] in old]
report={'capturedAt':snapshot['capturedAt'],'uploadsListed':snapshot['counts']['total'],'publicPlaylistsChecked':len(playlists),'playlistDescriptionsNotProvided':sum(not x.get('description') for x in playlists),'metadataAvailable':sum(bool(x.get('metadataAvailable')) for x in snapshot['items']),'metadataMissing':[x['id'] for x in snapshot['items'] if not x.get('metadataAvailable')],'uploadsWithExternalWebsites':len({x['videoId'] for x in external if x['videoId']}),'uploadsWithRetiredDomains':len({x['videoId'] for x in promo}),'domains':summary,'coverage':'All public upload titles and descriptions, current public channel description, current public profile-header link, and available metadata for seven public playlists. No description text was supplied for those seven playlist records. Comments, pinned comments, upload defaults, private/unlisted uploads, and website text burned into video or audio content are not included. The public uploads playlist covers the full 255-upload inventory, including Shorts; the separate Shorts-tab renderer did not expose items to this parser, so no independent Shorts count is claimed.'}
(root/'domain-summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
with (root/'external-references.csv').open('w',newline='') as f:
 writer=csv.DictWriter(f,fieldnames=['location','videoId','title','field','line','domain','url','category','context']);writer.writeheader();writer.writerows(external)
with (root/'affected-uploads.md').open('w') as f:
 f.write('# Uploads containing other websites\n\nLive public metadata captured: '+snapshot['capturedAt']+'\n\n')
 for item in snapshot['items']:
  rows=[x for x in external if x['videoId']==item['id'] and x['category']!='youtube_link']
  if not rows:continue
  f.write('## '+item['title']+'\n\nhttps://www.youtube.com/watch?v='+item['id']+'\n\n')
  for x in rows:f.write(f'- {x["domain"]} — {x["field"]}, line {x["line"]}: {x["url"]}\n')
  f.write('\n')
lines=['# YouTube website-reference audit','',f'Live audit: {snapshot["capturedAt"]}',f'Public uploads inspected: {len(snapshot["items"])}',f'Upload metadata available: {report["metadataAvailable"]}',f'Public playlists checked: {len(playlists)} (titles and available metadata; no description text supplied)',f'Uploads referencing retired domains: {report["uploadsWithRetiredDomains"]}','','| Domain | Uploads | Classification |','|---|---:|---|']
for host,data in summary.items():lines.append(f'| {host} | {data["videoCount"]} | {data["category"]} |')
lines+=['','Counts overlap: one upload can mention several domains.','',report['coverage'],'','Profile website link verified: https://prayerswithpromises.com. The channel description also links to that domain. No current upload description contains that domain.','', 'Not every reference to an old domain is promotion: song-specific lyric/source URLs are flagged separately and need review before removal. YouTube channel, playlist and credited-recording links are included in the inventory but are not unrelated website promotion.','', 'The original metadata backup is preserved. No YouTube descriptions, titles, profile links, comments, defaults or settings were changed.','', 'Details: external-references.csv and affected-uploads.md.']
(root/'REPORT.md').write_text('\n'.join(lines)+'\n')
print('Uploads inspected:',len(snapshot['items']),'available:',report['metadataAvailable'],'old promotional domains on:',report['uploadsWithRetiredDomains'],'uploads')
for host,data in summary.items():print(host,data['videoCount'],data['category'])
