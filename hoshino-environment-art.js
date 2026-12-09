/* Phase 11.26.1–3: original environment refinement, anchored to Kyle's themed art. */
(function(root){
'use strict';
const CARD=[[0,-1],[1,0],[0,1],[-1,0]], LAND=new Set(['grass','yard','forest','snow','rice','swamp','desert','sand','beach','rock','mountain','volcanic']);
const HARD=new Set(['path','road','stone','plaza']);
const PALETTES=Object.freeze({
 grass:['#79a568','#69945a','#91b978'],forest:['#496e48','#385b3d','#658650'],
 path:['#c5ae87','#ad9672','#d8c29a'],road:['#aaa493','#8b8678','#c7beaa'],
 plaza:['#b9b5a4','#99968a','#d1cabb'],sand:['#d7c18c','#c4ab78','#e3d0a2'],
 desert:['#c8a76e','#b79865','#d7b980'],snow:['#dce7e6','#c2d5d6','#f1f5f3'],
 swamp:['#617c69','#506c59','#78937a'],rice:['#8ba76a','#729058','#b1bf84'],
 rock:['#777b75','#676c67','#91958c'],mountain:['#827d75','#6f6b65','#9b9386'],volcanic:['#79564a','#62463f','#967266']
});
const alias=k=>({yard:'grass',stone:'road',beach:'sand'})[k]||k;
function hash(x,y,s=0){let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1597334677);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;}
const mod=(x,n)=>((x%n)+n)%n;
function edgeDepth(along,line,hard=false){
 // A shared world-space interpolated profile, not a fresh random sequence per tile.
 const knot=Math.floor(along/12),f=mod(along,12)/12;
 const a=hash(knot,line,31)%5,b=hash(knot+1,line,31)%5;
 return (hard?1:3)+Math.round((a+(b-a)*f)*(hard?.5:1.25));
}
function edgeMarks(kind,x,y,neighbor){
 if(!HARD.has(kind))return [];
 const out=[],hard=kind!=='path';
 for(let side=0;side<4;side++){
  const [dx,dy]=CARD[side],adj=neighbor(dx,dy),colors=PALETTES[alias(adj)];
  if(!LAND.has(adj)||!colors)continue;
  const horiz=side%2===0,line=horiz?(y+(side===2?1:0))*32:(x+(side===1?1:0))*32;
  for(let t=0;t<32;t+=2){
   const depth=edgeDepth((horiz?x:y)*32+t,line,hard),u=side===1?32-depth:side===3?0:t,v=side===2?32-depth:side===0?0:t;
   out.push([u,v,horiz?2:depth,horiz?depth:2,colors[0]]);
   const rim=hash((horiz?x:y)*32+t,line,8)%5===0;
   if(rim)out.push([side===1?u:side===3?depth-1:t,side===2?v:side===0?depth-1:t,horiz?2:1,horiz?1:2,colors[1]]);
  }
 }
 // Round inside corners where two connected path cells meet a diagonal land cell.
 // No decoration extends into the central walkable corridor or a non-land material.
 if(!hard)for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
  const adj=neighbor(dx,dy),colors=PALETTES[alias(adj)];
  if(!LAND.has(adj)||!colors||!HARD.has(neighbor(dx,0))||!HARD.has(neighbor(0,dy)))continue;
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
 const seed=hash(x,y,92),edge=neighbors.some(n=>!n),dense=neighbors.filter(Boolean).length;
 // All edge cells receive a canopy; internal cells use varied staggered spacing.
 const tree=edge||dense<4||seed%5!==0;
 return {tree,theme:treeTheme(theme,biome,seed),width:edge?44+seed%5:48+seed%7,height:edge?52+((seed>>>5)%7):58+((seed>>>5)%7),dx:((seed>>>12)%5)-2,understory:edge||seed%3===0,seed};
}
function drawUnderstory(target,sx,sy,p,biome){
 const colors=biome==='snow'?['#a4bec0','#dce7e6','#769797']:['#385b3d','#527b49','#82a464'];
 const rect=(x,y,w,h,c)=>{target.fillStyle=c;target.fillRect(sx+x,sy+y,w,h);};
 // Low leaf litter and shrub clusters stay wholly within the blocked forest cell.
 for(let i=0;i<3;i++){const x=3+hash(p.seed,i,4)%21,y=18+hash(i,p.seed,7)%9;rect(x,y,8,3,colors[0]);rect(x+1,y-2,5,3,colors[1]);rect(x+2,y-3,2,2,colors[2]);}
}
function drawTree(target,load,p,sx,sy,townArt){
 const path=townArt?.asset(p.theme,'tree'),im=path&&load(path);if(!im||!im.naturalWidth||!im.naturalHeight)return false;
 const scale=Math.min(p.width/im.naturalWidth,p.height/im.naturalHeight),w=Math.max(1,Math.round(im.naturalWidth*scale)),h=Math.max(1,Math.round(im.naturalHeight*scale));
 target.save();target.imageSmoothingEnabled=false;target.drawImage(im,sx+16+p.dx-Math.floor(w/2),sy+32-h,w,h);target.restore();return true;
}
const api=Object.freeze({PALETTES,hash,edgeDepth,edgeMarks,drawVerge,treeTheme,forestPlan,drawUnderstory,drawTree});
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_ENVIRONMENT_ART=api;
})(typeof globalThis!=='undefined'?globalThis:this);
