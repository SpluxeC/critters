/* Phase 11.26.1–3: original environment refinement, anchored to Kyle's themed art. */
(function(root){
'use strict';
const CARD=[[0,-1],[1,0],[0,1],[-1,0]], LAND=new Set(['grass','yard','forest','snow','rice','swamp','desert','sand','beach','rock','mountain','volcanic']);
const HARD=new Set(['path','road','stone','plaza','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers','asphalt','asphalt-marked']);
const PALETTES=Object.freeze(Object.fromEntries(Object.entries({
 "grass": [
  "#80ad65",
  "#699651",
  "#a1c77c"
 ],
 "forest": [
  "#426d46",
  "#34563a",
  "#729653"
 ],
 "path": [
  "#d0b487",
  "#b49a70",
  "#e5cca0"
 ],
 "road": [
  "#aaa69a",
  "#89877d",
  "#cbc4b4"
 ],
 "plaza": [
  "#beb8a5",
  "#9d998b",
  "#ddd2ba"
 ],
 "sand": [
  "#dec68d",
  "#c7aa70",
  "#f0d9a4"
 ],
 "desert": [
  "#cba36a",
  "#a98653",
  "#e1bd7b"
 ],
 "snow": [
  "#dce9e8",
  "#b9d2d7",
  "#f4f8f4"
 ],
 "swamp": [
  "#63866b",
  "#496c58",
  "#8ca27b"
 ],
 "rice": [
  "#9bb36b",
  "#78964d",
  "#c4ca83"
 ],
 "rock": [
  "#7c8278",
  "#626c65",
  "#a2a69a"
 ],
 "mountain": [
  "#847f77",
  "#6a6864",
  "#aaa093"
 ],
 "volcanic": [
  "#815548",
  "#593d37",
  "#ad795b"
 ],
 "water": [
  "#468fb2",
  "#347b9d",
  "#88c0cc"
 ],
 "floor": [
  "#b4a58d",
  "#968571",
  "#d6c3a4"
 ],
 "wood": [
  "#b38b60",
  "#8b6847",
  "#d2ac7e"
 ],
 "wall": [
  "#9c9280",
  "#796f60",
  "#b9ad95"
 ],
 "cavefloor": [
  "#827d70",
  "#69665c",
  "#a69b85"
 ],
 "cavewall": [
  "#565650",
  "#3e4442",
  "#78786b"
 ]
}).map(([k,v])=>[k,Object.freeze(v)])));
const alias=k=>({yard:'grass',stone:'road',beach:'sand'})[k]||k;
// Shared material palette: identical base colors at chart and path boundaries.
function materialPalette(kind){const art=root.CRITTERS_TERRAIN_ART,k=art?.key(kind),base=art?.BASES[k];if(base&&(!PALETTES[k]||['yard','stone','beach'].includes(k))){const n=parseInt(base.slice(1),16),shade=d=>'#'+[16,8,0].map(s=>Math.max(0,Math.min(255,((n>>s)&255)+d)).toString(16).padStart(2,'0')).join('');return [base,shade(-20),shade(20)]}return PALETTES[({bridge:'wood',door:'wood'})[kind]||alias(kind)]||null;}
const THEME_ACCENTS=Object.freeze({orchard:'#e3a64e','garden-market':'#82a74d',harbor:'#5cbfcd',memorial:'#ac8ebd',wetland:'#9cbe71','wind-garden':'#8ebdd6',woodland:'#8ca95c',quarry:'#b9a0d5',alpine:'#a6dbe7','rice-basin':'#c4c45f',canal:'#70c7bf',thermal:'#eb9b61',championship:'#d6b76c',lakeside:'#e9a1b1'});
function themeAccent(theme){return THEME_ACCENTS[theme]||'#d6bd83';}
function lightPalette(phase,inside,dark){
 const d=Math.max(0,Math.min(.52,Number(dark)||0));
 return {warm:inside?'rgba(237,174,91,.045)':phase==='Dawn'?'rgba(244,181,116,.075)':phase==='Dusk'?'rgba(220,151,112,.095)':null,shade:d?'rgba(24,43,76,'+(d*(inside?.20:.78)).toFixed(3)+')':null};
}
function hash(x,y,s=0){let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1597334677);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;}
const mod=(x,n)=>((x%n)+n)%n;
function edgeDepth(along,line,hard=false){
 // A shared world-space interpolated profile, not a fresh random sequence per tile.
 const knot=Math.floor(along/12),f=mod(along,12)/12;
 const a=hash(knot,line,31)%5,b=hash(knot+1,line,31)%5;
 return (hard?1:3)+Math.round((a+(b-a)*f)*(hard?.5:1.25));
}
// The receiving tile owns the fringe, so a shared edge is painted only once.
// Grass extends into other natural land; dirt paths transition into paving.
// Keep the dedicated water/bridge and indoor material renderers untouched.
function ownsVerge(kind,adj){
 if(alias(kind)===alias(adj))return false;
 if(HARD.has(kind)&&LAND.has(adj))return true;
 if(kind==='path'&&HARD.has(adj))return true;
 return LAND.has(kind)&&alias(kind)!=='grass'&&alias(adj)==='grass';
}
function edgeMarks(kind,x,y,neighbor){
 if(!HARD.has(kind)&&!LAND.has(kind))return [];
 const out=[],hard=HARD.has(kind)&&kind!=='path';
 for(let side=0;side<4;side++){
  const [dx,dy]=CARD[side],adj=neighbor(dx,dy),colors=materialPalette(adj);
  if(!ownsVerge(kind,adj)||!colors)continue;
  const horiz=side%2===0,line=horiz?(y+(side===2?1:0))*32:(x+(side===1?1:0))*32;
  for(let t=0;t<32;t+=2){
   const depth=edgeDepth((horiz?x:y)*32+t,line,hard),u=side===1?32-depth:side===3?0:t,v=side===2?32-depth:side===0?0:t;
   out.push([u,v,horiz?2:depth,horiz?depth:2,colors[0]]);
   const rim=hash((horiz?x:y)*32+t,line,8)%5===0;
   if(rim)out.push([side===1?u:side===3?depth-1:t,side===2?v:side===0?depth-1:t,horiz?2:1,horiz?1:2,colors[1]]);
  }
 }
 // Soften diagonal notches in connected grass/terrain and path/paving
 // junctions, retaining the existing dirt-to-land inside-corner behavior.
 if(!hard)for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
  const adj=neighbor(dx,dy),colors=materialPalette(adj);
  const connected=k=>kind==='path'&&LAND.has(adj)?HARD.has(k):alias(k)===alias(kind);
  if(!ownsVerge(kind,adj)||!colors||!connected(neighbor(dx,0))||!connected(neighbor(0,dy)))continue;
  for(let j=0;j<3;j++){const w=6-j*2;out.push([dx<0?0:32-w,dy<0?j*2:30-j*2,w,2,colors[0]]);}
 }
 return out;
}
function drawVerge(target,kind,x,y,sx,sy,neighbor){for(const [u,v,w,h,c] of edgeMarks(kind,x,y,neighbor)){target.fillStyle=c;target.fillRect(sx+u,sy+v,w,h);}}
function treeTheme(theme,biome,seed){
 if(theme)return theme;
 if(biome==='snow')return 'alpine';
 if(biome==='swamp')return seed%3===0?'lakeside':'wetland';
 if(biome==='rice')return 'rice-basin';
 // Reuse Kyle's natural woodland art primarily; garden and willow provide occasional silhouettes.
 return seed%9===0?'lakeside':seed%7===0?'garden-market':'woodland';
}
function forestPlan(x,y,neighbors,theme,biome){
 const seed=hash(x,y,92),dense=neighbors.filter(Boolean).length,edge=dense<4;
 // Alternating world-space planting keeps route shoulders readable without
 // filling each solid cell with a crown. Isolated decorative trees remain.
 // The forest tile mask, not this cosmetic choice, controls collision.
 const tree=dense===0||mod(x+y,2)===0;
 return {tree,edge,theme:treeTheme(theme,biome,seed),width:edge?72+seed%9:78+seed%11,height:edge?94+((seed>>>5)%11):100+((seed>>>5)%13),dx:((seed>>>12)%9)-4,understory:!tree||edge&&seed%3===0,shrub:!tree,seed};
}
// A crown can cover a door even when the tree trunk is several tiles away.
// Compare the conservative rendered crown rectangle with the front-facing
// door (including its 15:26 sprite aspect ratio and a small breathing margin).
// Only foreground trees can hide a doorway; rear-facing private doors are
// intentionally occluded by their own roof. Coordinates are world tiles.
function entranceCanopyClearance(x,y,p,entrances){
 if(!p?.tree)return p;
 const width=Math.max(80,p.width),height=Math.max(105,p.height);
 const cx=x*32+16+(p.dx||0),left=cx-width/2,right=cx+width/2;
 const bottom=(y+1)*32,top=bottom-height;
 const blocked=entrances.some(e=>!e.rear&&['building','facility','cave'].includes(e.kind)&&y>e.y&&left<e.x*32+36&&right>e.x*32-4&&top<e.y*32+35&&bottom>e.y*32-25);
 // Keep the original collision tile visibly solid, without a tall crown.
 return blocked?{...p,tree:false,understory:true,shrub:true,entranceClearance:true}:p;
}
function drawUnderstory(target,sx,sy,p,biome,load){
 if(root.CRITTERS_NATURAL_ART?.understory(target,load,sx,sy,p,biome))return;
 // Every omitted tree receives a low, visibly solid woodland shrub. Reuse
 // approved alpha art; do not add objects or change terrain/collision.
 if(p.shrub&&load&&biome!=='snow'){
  const names=['outdoor-shrub-1-036','outdoor-shrub-2-068','outdoor-shrub-3-037'];
  const im=load(names[p.seed%names.length]);
  if(im?.naturalWidth&&im?.naturalHeight){
   const scale=Math.min(30/im.naturalWidth,23/im.naturalHeight),w=Math.max(1,Math.round(im.naturalWidth*scale)),h=Math.max(1,Math.round(im.naturalHeight*scale));
   target.save();target.imageSmoothingEnabled=false;target.drawImage(im,sx+Math.floor((32-w)/2),sy+30-h,w,h);target.restore();return;
  }
 }
 const colors=biome==='snow'?['#476b68','#789797','#b4cbcc','#e0eae5']:['#365b3d','#527b49','#739852','#9db875'];
 const rect=(x,y,w,h,c)=>{target.fillStyle=c;target.fillRect(sx+x,sy+y,w,h);};
 if(p.shrub){
  // Connected, scalloped shrub silhouettes provide a visible obstacle even
  // during image loading, including snow-covered boundary undergrowth.
  for(const [x,y,w,h] of [[2,17,12,12],[11,12,13,17],[21,18,9,11]]){
   rect(x+2,y,w-4,h,colors[0]);rect(x,y+3,w,h-5,colors[0]);
   rect(x+2,y+2,w-4,h-5,colors[1]);rect(x+1,y+5,w-2,h-8,colors[1]);
   rect(x+3,y+2,w-6,3,colors[2]);rect(x+4,y+2,Math.max(1,w-8),1,colors[3]);
  }
 }else{
  for(let i=0;i<2;i++){const x=3+hash(p.seed,i,4)%21,y=18+hash(i,p.seed,7)%9;rect(x,y,8,3,colors[0]);rect(x+1,y-2,5,3,colors[1]);rect(x+2,y-3,2,2,colors[2]);}
 }
}
// Cache a flattened canopy mask for each approved sprite. Cropping the
// lower trunk/base avoids projecting the existing contact shadow again.
const treeShadowMasks=new WeakMap();
function treeShadowMask(im,doc=root.document){
 if(!im||!im.naturalWidth||!im.naturalHeight||!doc?.createElement)return null;
 if(treeShadowMasks.has(im))return treeShadowMasks.get(im);
 const mask=doc.createElement('canvas');mask.width=48;mask.height=28;
 const g=mask.getContext('2d');if(!g)return null;
 const canopyH=Math.max(1,Math.round(im.naturalHeight*.83));
 g.imageSmoothingEnabled=false;
 g.drawImage(im,0,0,im.naturalWidth,canopyH,0,0,48,28);
 g.globalCompositeOperation='source-in';g.fillStyle='#1c332b';g.fillRect(0,0,48,28);
 g.globalCompositeOperation='source-over';treeShadowMasks.set(im,mask);return mask;
}
// Fallback tree shadows preserve the different crown shapes even while the
// corresponding artwork is loading. Coordinates are relative to one tree tile.
// Forest uses its dedicated dark green ground art beneath the canopy.
function forestFloor(kind,tile,theme){return kind;}
function treeShadowProfile(conifer=false){
 return conifer?[[0,4], [3,9], [5,7], [7,13], [9,10], [11,15], [13,13], [15,9], [17,3]]:
 [[0,5],[2,10],[4,13],[6,15],[8,14],[10,15],[12,12],[14,10],[16,6]];
}
// Use the exact same scaled sprite rectangle for the canopy and its shadow.
function treeDimensions(im,p){
 if(!im?.naturalWidth||!im?.naturalHeight)return null;
 const scale=Math.min(p.width/im.naturalWidth,p.height/im.naturalHeight);
 return {w:Math.max(1,Math.round(im.naturalWidth*scale)),h:Math.max(1,Math.round(im.naturalHeight*scale))};
}
function treeShadowGeometry(im,p,sx,sy,conifer=false){
 const dimensions=treeDimensions(im,p);
 // The procedural fallback has a roughly 76–79 world-pixel crown.
 const width=dimensions?.w??Math.min(p.width,conifer?76:79);
 const height=Math.max(22,Math.round(width*(conifer?.38:.32)));
 const cx=sx+16+(dimensions?(p.dx||0):0),base=sy+32;
 return {width,height,cx,base,left:cx-width/2,top:base-Math.round(height*.65)};
}
function drawTreeShadow(target,load,p,sx,sy,townArt,biome='grass'){
 const path=townArt?.asset(p.theme,'tree'),im=path&&load(path),mask=treeShadowMask(im);
 const conifer=p.theme==='woodland'||p.theme==='alpine'||biome==='snow';
 const {width,height,cx,base,left,top}=treeShadowGeometry(im,p,sx,sy,conifer);
 // Shadows may cross tile edges; only the canopy's alpha silhouette is drawn.
 // Lower opacity keeps overlapping shadows in dense woodland from turning black.
 target.save();target.globalAlpha*=.23;target.imageSmoothingEnabled=true;
 if(mask){
  target.drawImage(mask,left,top,width,height);
 }else{
  const rows=treeShadowProfile(conifer),lastY=rows[rows.length-1][0];
  target.fillStyle='#1c332b';target.beginPath();
  for(let i=0;i<rows.length;i++){const [y,w]=rows[i],x=cx-w*width/30; if(!i)target.moveTo(x,top+y/lastY*height);else target.lineTo(x,top+y/lastY*height);}
  for(let i=rows.length-1;i>=0;i--){const [y,w]=rows[i];target.lineTo(cx+w*width/30,top+y/lastY*height);}
  target.closePath();target.fill();
 }
 target.globalAlpha*=.8;target.fillStyle='#1c332b';target.beginPath();target.ellipse(cx,base-2,7,3,0,0,Math.PI*2);target.fill();
 target.restore();return true;
}
function drawTree(target,load,p,sx,sy,townArt){
 const path=townArt?.asset(p.theme,'tree'),im=path&&load(path);if(!im||!im.naturalWidth||!im.naturalHeight)return false;
 const {w,h}=treeDimensions(im,p);
 target.save();target.imageSmoothingEnabled=false;target.drawImage(im,sx+16+p.dx-Math.floor(w/2),sy+32-h,w,h);target.restore();return true;
}
// Phase 11.26.8: deterministic, low-profile scenery accents. No gameplay objects.
const DECOR=Object.freeze({
 grass:['flower','leaf','pebble'],yard:['flower','flower','leaf'],snow:['snow','pebble'],
 swamp:['reed','leaf'],rice:['leaf'],sand:['shell','pebble'],beach:['shell','shell','pebble'],
 desert:['pebble','sand'],rock:['pebble','mineral'],mountain:['pebble','mineral'],volcanic:['emberstone','pebble']
});
const FLOWERS={orchard:'#e6bb78','garden-market':'#dca2b6',memorial:'#e7ded0',alpine:'#e5eef0',thermal:'#dc9a62',lakeside:'#dba3bc','wind-garden':'#a6c8dc',woodland:'#e0c78e'};
function detailPlan(x,y,kind,theme,flags={}){
 if(flags.inside||flags.reserved||flags.encounter||flags.elevation||flags.restricted||flags.overlay)return null;
 const options=DECOR[kind];if(!options)return null;
 const seed=hash(x,y,168),near=!!flags.verge;
 const density=kind==='yard'?9:near?14:31;
 if(seed%density!==0)return null;
 const type=options[(seed>>>8)%options.length],u=5+(seed>>>12)%17,v=12+(seed>>>19)%13;
 return {type,u,v,seed,flower:FLOWERS[theme]||'#e3c88e'};
}
function detailMarks(p,sway=0){
 if(!p)return [];
 const {u,v,type,seed}=p,m=[],r=(x,y,w,h,c)=>m.push([u+x,v+y,w,h,c]);
 if(type==='flower'){r(0,0,1,5,'#4d7749');r(-2,2,3,1,'#749950');r(-2+sway,-2,5,3,p.flower);r(sway,-1,1,1,'#f1d89a');}
 else if(type==='leaf'){r(-2,1,6,2,'#52764b');r(-1,-1,4,2,'#9eb77a');r(1,0,1,3,'#708d58');}
 else if(type==='reed'){r(-2,-5,1,8,'#82955b');r(1,-3,1,7,'#a7b477');r(-3+sway,-6,3,2,'#65583f');}
 else if(type==='shell'){r(-2,1,6,3,'#b59a75');r(-1,-1,4,3,'#ead6b5');r(0,0,1,2,'#cfad86');}
 else if(type==='snow'){r(-3,1,8,2,'#b9ced0');r(-1,-1,6,2,'#f2f6f3');}
 else if(type==='sand'){r(-3,0,9,1,'#b99a67');r(-1,-2,6,1,'#e1c38a');}
 else {const palette=type==='mineral'?['#666a75','#b8b0c8']:type==='emberstone'?['#674a42','#bd8866']:['#777e71','#b0ad96'];r(-2,1,6,3,palette[0]);r(-1,0,4,2,palette[1]);if(seed%2===0)r(5,4,2,1,palette[0]);}
 return m;
}
function drawDetail(target,sx,sy,p,sway=0,load){if(!p)return false;if(root.CRITTERS_NATURAL_ART?.detail(target,load,sx,sy,p,sway))return true;for(const [x,y,w,h,c] of detailMarks(p,sway)){target.fillStyle=c;target.fillRect(sx+x,sy+y,w,h);}return true;}
// Phase 11.26.9: integer-pixel ambient motion, stable in projected world space.
const WIND_STEPS=Object.freeze([0,1,1,0,-1,-1,0,0]);
function windFrame(x,y,now,still=false){
 if(still)return 0;
 return WIND_STEPS[mod(Math.floor(now/180)+Math.floor(x/3)+Math.floor(y/4),8)];
}
function ambientMarks(kind,x,y,now,still=false,dark=false){
 if(still)return [];
 const seed=hash(x,y,209),frame=mod(Math.floor(now/180)+(seed>>>8)%8,8),marks=[];
 // Sparse atmospheric accents, not collectable objects or encounter indicators.
 if(kind==='rice'&&seed%5===0){const u=5+(seed>>>12)%14;marks.push([u+windFrame(x,y,now),10,7,1,'rgba(220,231,168,.28)']);}
 else if(kind==='snow'&&seed%17===0){const u=5+(seed>>>12)%20,v=3+mod(frame*2+(seed>>>20)%13,24);marks.push([u,v,1,1,'rgba(246,252,251,.65)']);}
 else if(kind==='volcanic'&&seed%23===0){const u=7+(seed>>>12)%17,v=23-frame*2;marks.push([u,v,1,2,'rgba(222,166,115,.35)']);}
 else if(dark&&(kind==='grass'||kind==='swamp'||kind==='yard')&&seed%37===0){const u=6+(seed>>>12)%18,v=8+(seed>>>20)%15;if(frame>=2&&frame<=5){marks.push([u+windFrame(x,y,now),v,2,2,'rgba(236,225,150,.65)']);}}
 return marks;
}
function drawAmbient(target,sx,sy,kind,x,y,now,still,dark){for(const [u,v,w,h,c] of ambientMarks(kind,x,y,now,still,dark)){target.fillStyle=c;target.fillRect(sx+u,sy+v,w,h);}}
const api=Object.freeze({PALETTES,materialPalette,THEME_ACCENTS,themeAccent,lightPalette,hash,edgeDepth,edgeMarks,drawVerge,treeTheme,forestPlan,entranceCanopyClearance,drawUnderstory,drawTree,treeShadowMask,treeShadowProfile,treeShadowGeometry,treeDimensions,drawTreeShadow,forestFloor,detailPlan,detailMarks,drawDetail,windFrame,ambientMarks,drawAmbient});
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_ENVIRONMENT_ART=api;
})(typeof globalThis!=='undefined'?globalThis:this);
