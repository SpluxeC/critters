#!/usr/bin/env python3
"""Normalize original transparent image atlases into crisp per-town runtime PNGs.

Run from repo root with five source PNGs in manifest order plus optional gym
corrections. Requires Pillow, numpy and scipy (offline authoring only).
"""
import sys, json, hashlib
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import label,find_objects

BASE=Path('assets/hoshino-town-art/v1')
GROUPS=[['orchard','garden-market','woodland','lakeside'],['harbor','wetland','canal','rice-basin'],['alpine','quarry','thermal','championship'],['memorial','wind-garden']]
CIVICS=['harbor','memorial','wetland','wind-garden','quarry','alpine','thermal','championship']
ROLES=['home','shop','center','landmark','tree']
PALETTES={
 'orchard':('#493321','#8f593c','#c88852','#efd3a1','#e0a14b','shoji'),
 'garden-market':('#3c4630','#69744b','#a4b379','#e5d9bb','#d6bc73','shoji'),
 'woodland':('#3e3026','#754b2e','#aa754a','#d3b780','#9eb465','wood'),
 'lakeside':('#3c5556','#527a7a','#94b9b2','#e6dcb9','#c6dfdb','shoji'),
 'harbor':('#2e3b55','#4b6288','#86a4b8','#f2e5cd','#d1a653','marine'),
 'wetland':('#3d462c','#6d794a','#b49d59','#e8d5a0','#b3cf75','wood'),
 'canal':('#2d4850','#477c83','#71a9ab','#edcda0','#d5b577','marine'),
 'rice-basin':('#4c3323','#88663b','#c19653','#f1d49a','#ebb85c','wood'),
 'alpine':('#374354','#697b92','#a3bdd0','#e0edf1','#ebbb68','snow'),
 'quarry':('#383847','#726f81','#aaa2a6','#d9c9c0','#c1a4e5','stone'),
 'thermal':('#58392d','#a46341','#d49a65','#ead4ae','#64b7ae','tile'),
 'championship':('#4e415e','#8170a3','#b7a2cc','#f2e8cf','#e4c66b','royal'),
 'memorial':('#3f343e','#76566f','#aa829d','#e4d6bf','#d8bc78','royal'),
 'wind-garden':('#354c61','#597792','#95c0d3','#e9e0c8','#ddb865','marine')
}

records={};sources=[]
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def split(path,rows,cols):
 im=Image.open(path).convert('RGBA');arr=np.array(im);mask=arr[:,:,3]>=180
 labels,n=label(mask);counts=np.bincount(labels.ravel());boxes=find_objects(labels)
 significant=sorted(range(1,n+1),key=lambda k:counts[k],reverse=True)[:rows*cols]
 assert len(significant)==rows*cols and min(counts[k] for k in significant)>1000,(path, len(significant))
 objects=[]
 for k in significant:
  ys,xs=boxes[k-1];objects.append((xs.start,ys.stop,k,(xs.start,ys.start,xs.stop,ys.stop)))
 # Sprite bases within each generated row align more accurately than top edges.
 objects.sort(key=lambda t:t[1]);ordered=[]
 for row in range(rows):ordered.extend(sorted(objects[row*cols:(row+1)*cols],key=lambda t:t[0]))
 out=[]
 for _,__,k,(l,t,r,b) in ordered:
  part=arr[t:b,l:r].copy();keep=labels[t:b,l:r]==k;part[~keep]=[0,0,0,0];part[keep,3]=255
  out.append(Image.fromarray(part,'RGBA'))
 return out

def encode(im,path,role,source):
 # Native logical pixels (16 per world tile). Keep crisp silhouette and a
 # restrained palette instead of shrink-wrapped high-resolution render noise.
 maxw,maxh=(32,37) if role=='tree' else ((205,125) if role in ('landmark','civic') else (144,100))
 k=min(maxw/im.width,maxh/im.height);size=(max(1,round(im.width*k)),max(1,round(im.height*k)))
 rgba=im.resize(size,Image.Resampling.LANCZOS);a=rgba.getchannel('A').point(lambda x:255 if x>=144 else 0)
 color=rgba.convert('RGB').quantize(colors=56 if role!='tree' else 42,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB')
 out=color.convert('RGBA');out.putalpha(a);out=out.crop(out.getbbox());path.parent.mkdir(parents=True,exist_ok=True);out.save(path,optimize=True)
 records[str(path)]={'source':source,'dimensions':list(out.size),'sha256':sha(path),'origin':'upper-left; facade fits authored lot; tree bottom-center anchor' if role!='tree' else 'bottom-center foot anchor'}

def door(theme):
 dark,mid,light,panel,trim,style=PALETTES[theme];sheet=Image.new('RGBA',(60,26));
 for f,w in enumerate((13,9,4,0)):
  im=Image.new('RGBA',(15,26));d=ImageDraw.Draw(im)
  # 2x screen rendering: anchored to native facade thresholds. Perfectly
  # consistent jamb and sill between all four animation frames.
  d.rectangle((0,1,14,25),fill=dark);d.rectangle((1,2,13,23),fill='#252b32');d.rectangle((0,0,14,2),fill=mid);d.line((1,0,13,0),fill=light)
  d.line((0,2,0,23),fill=light);d.line((14,2,14,23),fill=mid);d.rectangle((0,24,14,25),fill=mid);d.line((1,24,13,24),fill=panel)
  if w:
   d.rectangle((1,3,w,23),fill=mid);d.line((1,3,1,23),fill=light);d.line((w,3,w,23),fill=dark)
   if style in ('shoji','marine','snow') and w>=4:
    d.rectangle((2,4,w-1,13),fill=panel);d.rectangle((2,15,w-1,21),fill=light)
    if w>=7:
     d.line((w//2,4,w//2,13),fill=dark);d.line((2,9,w-1,9),fill=mid)
   elif style in ('wood','stone','tile','royal'):
    for x in range(3,w,3):d.line((x,4,x,22),fill=light)
    if w>=6:d.line((2,7,w-1,7),fill=trim);d.line((2,19,w-1,19),fill=dark)
    if style=='royal' and w>=9:d.polygon([(w//2,8),(w//2+2,10),(w//2,12),(w//2-2,10)],fill=trim)
   if w>=4:d.rectangle((w-2,14,w-1,15),fill=trim)
  sheet.alpha_composite(im,(f*15,0))
 path=BASE/theme/'doors.png';path.parent.mkdir(parents=True,exist_ok=True);sheet.save(path,optimize=True);records[str(path)]={'source':'original procedural 4-frame pixel drawing','dimensions':list(sheet.size),'sha256':sha(path),'anchor':'door.x+1, door.y-21 at 2x; each 15x26; closed/ajar/half-open/open'}

assert len(sys.argv) in (6,7), 'Provide four theme atlases and civic atlas; optional Water/Venom gym correction atlas'
for path,themes in zip(sys.argv[1:5],GROUPS):
 source=sha(path);sources.append({'name':Path(path).name,'sha256':source,'themes':themes,'generator':'OpenAI ImageGen; original design; no existing sprites used'})
 for i,im in enumerate(split(path,len(themes),5)):
  theme,role=themes[i//5],ROLES[i%5];encode(im,BASE/theme/(role+'.png'),role,source)
path=sys.argv[5];source=sha(path);sources.append({'name':Path(path).name,'sha256':source,'themes':CIVICS,'generator':'OpenAI ImageGen; original civic designs'})
for theme,im in zip(CIVICS,split(path,2,4)):encode(im,BASE/theme/'civic.png','civic',source)
if len(sys.argv)==7:
 path=sys.argv[6];source=sha(path);sources.append({'name':Path(path).name,'sha256':source,'themes':['harbor','wetland'],'generator':'OpenAI ImageGen; original gym-specific correction'})
 for theme,im in zip(['harbor','wetland'],split(path,1,2)):encode(im,BASE/theme/'landmark.png','landmark',source)
for theme in PALETTES:door(theme)
(BASE/'manifest.json').write_text(json.dumps({'version':1,'approval':'prepared for visual review; not owner-approved','provenance':'Original Critters-specific generated architecture and hand-drawn pixel doors, created Dec 9 2026. No external assets or copied franchise art.','sources':sources,'assets':dict(sorted(records.items()))},indent=2)+'\n')
print('Prepared',len(records),'production PNGs')
