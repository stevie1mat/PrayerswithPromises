# Render original study diagrams from src/search-guides.json. Requires Pillow.
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json,textwrap
p=Path('src/search-guides.json');guides=json.loads(p.read_text())
font='/System/Library/Fonts/Supplemental/Arial.ttf'
for g in guides:
 im=Image.new('RGB',(2000,840),'#faf7f1');d=ImageDraw.Draw(im)
 f=lambda size:ImageFont.truetype(font,size)
 title=g['title'].split(':')[0]
 d.text((100,85),'PRAYERS WITH PROMISES',font=f(25),fill='#9d623a')
 d.text((100,145),title,font=f(58),fill='#493c32')
 d.text((100,235),'A guide to reading the passage in context',font=f(32),fill='#756658')
 for i,(label,color) in enumerate(zip(g['steps'],['#f0dfc7','#e6e9dd','#e9ded7'])):
  left=84+i*608
  d.rounded_rectangle((left,360,left+560,660),radius=36,fill=color)
  d.ellipse((left+238,390,left+322,474),outline='#9d623a',width=3)
  d.text((left+280,432),str(i+1),font=f(37),fill='#493c32',anchor='mm')
  for j,line in enumerate(textwrap.wrap(label,25)):
   d.text((left+280,535+j*46),line,font=f(35),fill='#493c32',anchor='mm')
  if i<2:
   x=left+574;d.line((x,510,x+22,510),fill='#9d623a',width=4);d.line((x+14,502,x+22,510,x+14,518),fill='#9d623a',width=4)
 d.text((100,743),'Original Bible study diagram • Read the full passages alongside these notes',font=f(26),fill='#756658')
 im.save('public'+g['image'],optimize=True)

