from pathlib import Path
import json,html,textwrap
from PIL import Image, ImageDraw, ImageFont
root=Path(__file__).resolve().parent.parent
items=json.loads((root/'src/search-performance.json').read_text());items.append({'heading':'Scripture for an opening prayer','image':'/images/study/invocation.png','alt':'Thanksgiving in Psalm 100, dependence in Psalm 121, and attentive worship in Colossians 3.','refs':[{'label':'Psalm 100: thanksgiving'},{'label':'Psalm 121: dependence'},{'label':'Colossians 3: word and song'}]})
e=html.escape
for item in items:
 if not item['image']:continue
 title=item['heading'];labels=[r['label'] for r in item['refs'][:3]];n=len(labels);w=(1100-(n-1)*24)/n
 lines=[]
 for i,label in enumerate(labels):
  x=50+i*(w+24);lines.append(f'<rect x="{x}" y="155" width="{w}" height="135" rx="14" fill="#fff" stroke="#e4b6a2"/>')
  for j,line in enumerate(textwrap.wrap(label,width=int(w/12))[:3]):lines.append(f'<text x="{x+20}" y="{199+j*27}" font-size="21" fill="#27272a">{e(line)}</text>')
 title_lines=textwrap.wrap(title,72)
 svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="360" viewBox="0 0 1200 360" role="img" aria-labelledby="title desc"><title id="title">{e(title)}</title><desc id="desc">{e(item["alt"])}</desc><rect width="1200" height="360" fill="#fff4ed"/><g font-family="Georgia, serif">'+''.join(f'<text x="50" y="{65+j*38}" font-size="30" fill="#121214">{e(line)}</text>' for j,line in enumerate(title_lines[:2]))+''.join(lines)+'</g><text x="50" y="333" font-family="sans-serif" font-size="15" fill="#713c2a">PRAYERS WITH PROMISES · READ THE PASSAGES IN CONTEXT</text></svg>'
 out=root/('public'+item['image']);out.parent.mkdir(parents=True,exist_ok=True);out.with_suffix('.svg').write_text(svg)
 image=Image.new('RGB',(1200,360),'#fff4ed');draw=ImageDraw.Draw(image)
 fontpath='/System/Library/Fonts/Supplemental/Georgia.ttf'
 titlefont=ImageFont.truetype(fontpath,30);bodyfont=ImageFont.truetype(fontpath,21);smallfont=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',15)
 for j,line in enumerate(title_lines[:2]):draw.text((50,35+j*38),line,font=titlefont,fill='#121214')
 for i,label in enumerate(labels):
  x=50+i*(w+24);draw.rounded_rectangle((x,155,x+w,290),radius=14,fill='white',outline='#e4b6a2',width=2)
  for j,line in enumerate(textwrap.wrap(label,width=int(w/12))[:3]):draw.text((x+20,177+j*27),line,font=bodyfont,fill='#27272a')
 draw.text((50,320),'PRAYERS WITH PROMISES · READ THE PASSAGES IN CONTEXT',font=smallfont,fill='#713c2a')
 image.save(out,optimize=True)
print('Generated',sum(bool(x['image']) for x in items),'original reading-reference diagrams')
