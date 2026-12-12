"""Verify the completed public metadata replacement against a fresh all-upload snapshot."""
from pathlib import Path
import json,re,csv
root=Path('channel-audit/youtube-domain-replacement')
plan=json.loads((root/'plan.json').read_text());before=json.loads((root/'original-metadata.json').read_text());after=json.loads((root/'after-public-snapshot.json').read_text())
def rows(name):
 p=root/name
 return [json.loads(line) for line in p.read_text().splitlines()] if p.exists() else []
normalize=lambda s:s.replace('\r\n','\n').rstrip('\n')
latest={x['id']:x for x in after['items']};verified={x['id']:x for x in rows('verified-public.jsonl')};audience={x['id']:x for x in rows('audience-changes.jsonl')};audience_verified={x['id']:x for x in rows('audience-verified.jsonl')}
old=re.compile(r'biblequizcompetition\.com|phinstudio\.com|thegospelwords\.com|cherrydove\.blogspot\.com|instagram\.com',re.I)
residual=[]
for x in after['items']:
 for field in ['title','description']:
  if old.search(x.get(field,'')):residual.append({'id':x['id'],'field':field,'title':x['title']})
issues=[]
for item in plan['items']:
 current=latest.get(item['id'])
 if item['id'] not in verified:issues.append({'id':item['id'],'issue':'No independent per-save public verification'})
 if not current or not current.get('metadataAvailable'):issues.append({'id':item['id'],'issue':'Final public metadata unavailable'});continue
 for field in ['title','description']:
  if normalize(current[field])!=normalize(item[field]):issues.append({'id':item['id'],'issue':'Final '+field+' differs from plan'})
 if current['channelId']!=plan['channel']:issues.append({'id':item['id'],'issue':'Channel mismatch'})
for id in audience:
 if id not in audience_verified:issues.append({'id':id,'issue':'Audience selection not independently confirmed after reload'})
report={'status':'complete' if not issues and not residual else 'incomplete','publicUploadsAudited':len(after['items']),'plannedUploads':len(plan['items']),'publiclyVerifiedUploads':len(verified),'titleChanges':sum('title' in x['changedFields'] for x in plan['items']),'descriptionChanges':sum('description' in x['changedFields'] for x in plan['items']),'missingAudienceSettingsFilled':len(audience),'audienceSettingsVerifiedAfterReload':len(audience_verified),'residualOldWebsiteReferences':residual,'issues':issues,'capturedAt':after['capturedAt'],'scope':'Five audited old/social website domains replaced. Existing YouTube channel, playlist and source-recording links retained. No visibility, thumbnail, audio, captions or existing audience selection changed. Missing audience settings set to general audience only with explicit user approval.'}
(root/'result.json').write_text(json.dumps(report,indent=2)+'\n')
lines=['# YouTube website replacements','',f'Status: **{report["status"]}**',f'Final public snapshot: {report["capturedAt"]}','','- Public uploads audited: '+str(report['publicUploadsAudited']),'- Affected uploads saved and independently verified: '+str(report['publiclyVerifiedUploads']),'- Titles changed: '+str(report['titleChanges']),'- Descriptions changed: '+str(report['descriptionChanges']),'- Missing audience settings filled and verified: '+str(report['audienceSettingsVerifiedAfterReload']),'- Remaining audited old-domain references: '+str(len(residual)),'',report['scope'],'','Original metadata: original-metadata.json and editor-backups.jsonl. Per-save public evidence: verified-public.jsonl. Fresh final all-upload snapshot: after-public-snapshot.json.','', '| Upload | Saved result |','|---|---|']
for item in plan['items']:
 state='Verified' if item['id'] in verified and not any(x['id']==item['id'] for x in issues) else 'Needs review'
 lines.append('| ['+item['title'].replace('|','—')+'](https://www.youtube.com/watch?v='+item['id']+') | '+state+' |')
(root/'REPORT.md').write_text('\n'.join(lines)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='scope'},indent=2))
assert not issues and not residual,'Replacement audit has outstanding issues'
