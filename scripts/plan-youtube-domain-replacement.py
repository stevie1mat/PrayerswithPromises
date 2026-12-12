from pathlib import Path
import json,re
root=Path('channel-audit/youtube-domain-replacement');root.mkdir(parents=True,exist_ok=True)
snapshot=json.loads(Path('channel-audit/youtube-domain-audit/public-snapshot.json').read_text())
links={x['id']:x['href'] for x in json.loads(Path('src/channel-song-links.json').read_text())['entries']}
domains=['biblequizcompetition.com','phinstudio.com','thegospelwords.com','cherrydove.blogspot.com','instagram.com']
pattern=re.compile(r'(?:https?://)?(?:www\.)?(?:biblequizcompetition\.com|phinstudio\.com|thegospelwords\.com|cherrydove\.blogspot\.com|instagram\.com)(?:/[^\s<>"\]\)]*)?',re.I)
items=[]
for item in snapshot['items']:
 original_title=item['title'];original_description=item['description']
 if not any(d in (original_title+'\n'+original_description).lower() for d in domains):continue
 title=re.sub(r'(?:https?://)?(?:www\.)?biblequizcompetition\.com','Prayers With Promises',original_title,flags=re.I)
 title=pattern.sub('prayerswithpromises.com',title)
 song=links.get(item['id']);default='https://prayerswithpromises.com'+(song or '')
 lines=original_description.splitlines();out=[]
 for number,line in enumerate(lines):
  context=' '.join(lines[max(0,number-2):number+1]).lower()
  def replace(match):
   url=match.group().lower()
   if 'phinstudio.com' in url:return 'https://prayerswithpromises.com/devotions' if 'devotional' in url else 'https://prayerswithpromises.com/topics'
   if 'instagram.com' in url:return default
   if any(x in context for x in ['weekly bible quiz','quiz question','bible questions']) and not any(x in url for x in ['.html','ho-teri','gin-gin']):return 'https://prayerswithpromises.com/quizzes'
   return default
  changed=pattern.sub(replace,line)
  upcoming=' '.join(lines[number+1:number+4]).lower()
  if re.search(r'get\s+(?:your\s+|the\s+)?lyrics|lyrics\s+at',line,re.I) and any(d in upcoming for d in domains):changed='Song page:'
  if 'instagram' in changed.lower() and ('instagram.com' in upcoming or 'instagram.com' in line.lower()):
   changed=re.sub(r'follow\s+us\s+on\s+instagram','Explore Prayers With Promises',changed,flags=re.I)
  if pattern.search(line):
   # These are destination invitations, not claims that we own a source recording.
   if re.search(r'lyrics.*chords.*mp3|chords.*mp3',changed,re.I):changed=re.sub(r'lyrics.*chords.*mp3(?:\s+download)?','Song page',changed,flags=re.I)
  out.append(changed)
 description='\n'.join(out)
 if 'prayerswithpromises.com' not in description.lower():
  description=description.rstrip()+'\n\nRead prayers, explore songs and study Scripture: '+default
 if song and default not in description:
  description=description.rstrip()+'\n\nWatch and explore this song: '+default
 assert len(title)<=100,(item['id'],'title too long')
 assert len(description)<=5000,(item['id'],'description too long')
 assert not pattern.search(title+'\n'+description)
 items.append({'id':item['id'],'originalTitle':original_title,'originalDescription':original_description,'title':title,'description':description,'changedFields':[k for k,old,new in [('title',original_title,title),('description',original_description,description)] if old!=new]})
plan={'channel':snapshot['channel'],'sourceCapturedAt':snapshot['capturedAt'],'scope':'Replace all five audited non-YouTube website/social domains in public upload titles/descriptions; retain YouTube recording/playlist credits and original text.','items':items}
(root/'plan.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
(root/'original-metadata.json').write_text(json.dumps(snapshot,ensure_ascii=False,indent=2)+'\n')
(root/'PLAN.md').write_text('# Website replacements\n\n'+str(len(items))+' affected public uploads. Existing YouTube recording/channel/playlist links and lyric text are retained. Original metadata is backed up before applying changes.\n\n'+ '\n'.join('- '+x['id']+' — '+', '.join(x['changedFields'])+' — '+x['title'] for x in items)+'\n')
print('Prepared',len(items),'uploads;',sum('title' in x['changedFields'] for x in items),'title changes;',sum('description' in x['changedFields'] for x in items),'description changes.')
