// Phase 11.35.2: static two-times raster master surfaces and topology-driven overlays.
(function(root){
'use strict';
const ROOT='assets/hoshino-terrain-art/v3/',ATLAS=ROOT+'surfaces-0.png',EXTRA_ATLAS=ROOT+'surfaces-4.png',CURB_ATLAS=ROOT+'curbs-and-markings.png',SIZE=512,WIDTH=2048,HEIGHT=2048,PATCH=256;
const MATERIALS=Object.freeze(["grass","forest","path","road","plaza","sand","desert","snow","swamp","rice","rock","mountain","volcanic","water","floor","wood","wall","cavefloor","cavewall","concrete","asphalt","asphalt-marked","sidewalk","brick","cobblestone","gravel","dirt","sandstone-paving","grass-pavers","yard","stone","beach"]);
const BASES=Object.freeze({"grass":"#80ad65","forest":"#426d46","path":"#c6aa7b","road":"#aaa69a","plaza":"#beb8a5","sand":"#dec68d","desert":"#cba36a","snow":"#dce9e8","swamp":"#63866b","rice":"#9bb36b","rock":"#7c8278","mountain":"#847f77","volcanic":"#815548","water":"#468fb2","floor":"#b4a58d","wood":"#b38b60","wall":"#9c9280","cavefloor":"#827d70","cavewall":"#565650","concrete":"#b5b6ab","asphalt":"#777b77","asphalt-marked":"#777b77","sidewalk":"#c6c0ad","brick":"#b48066","cobblestone":"#96978b","gravel":"#aea28b","dirt":"#a9835c","sandstone-paving":"#d2b88d","grass-pavers":"#8ca16d","yard":"#8bad70","stone":"#a7a39a","beach":"#d7c18c"});
const EXTRA=Object.freeze(MATERIALS.slice(19,29)),ALIASES=Object.freeze({bridge:'wood',door:'wood'});
const mod=(n,m)=>((n%m)+m)%m,key=k=>ALIASES[k]||k;
function hash(x,y,s=0){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s+17,1597334677);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0}
function atlasFor(kind){const i=MATERIALS.indexOf(key(kind));return i<0?null:ROOT+'surfaces-'+Math.floor(i/4)+'.png'}
function slot(kind,variant=0){const i=MATERIALS.indexOf(key(kind));if(i<0)return null;const j=i%4,v=mod(variant,4);return {x:j%2*1024+v%2*SIZE,y:Math.floor(j/2)*1024+Math.floor(v/2)*SIZE}}
function valid(im){return !!im&&im.naturalWidth===WIDTH&&im.naturalHeight===HEIGHT}
function variant(kind,x,y){return hash(x,y,MATERIALS.indexOf(key(kind)))%4}
function plan(kind,wx,wy,w=32,h=32){
 if(!slot(kind)||![wx,wy,w,h].every(Number.isInteger)||w<=0||h<=0||w>PATCH||h>PATCH)return [];
 const out=[];for(let dy=0;dy<h;){const py=wy+dy,cy=Math.floor(py/PATCH),v=mod(py,PATCH),sh=Math.min(h-dy,PATCH-v);for(let dx=0;dx<w;){const px=wx+dx,cx=Math.floor(px/PATCH),u=mod(px,PATCH),sw=Math.min(w-dx,PATCH-u),s=slot(kind,variant(kind,cx,cy));out.push({sx:s.x+u*2,sy:s.y+v*2,w:sw,h:sh,sourceW:sw*2,sourceH:sh*2,dx,dy});dx+=sw}dy+=sh}return out;
}
function draw(target,im,kind,wx,wy,x,y,w=32,h=32){if(!valid(im))return false;const p=plan(kind,wx,wy,w,h);if(!p.length)return false;for(const a of p)target.drawImage(im,a.sx,a.sy,a.sourceW,a.sourceH,x+a.dx,y+a.dy,a.w,a.h);return true}
function verge(target,im,marks,wx,wy,x,y,load){for(const [u,v,w,h,c] of marks){const material=MATERIALS.find(k=>BASES[k]===c),source=material&&load?.(atlasFor(material));if(source&&draw(target,source,material,wx+u,wy+v,x+u,y+v,w,h))continue;target.fillStyle=c;target.fillRect(x+u,y+v,w,h)}return true}
const CARD=[[0,-1],[1,0],[0,1],[-1,0]],CORNERS=[[1,-1,0,1],[1,1,1,2],[-1,1,2,3],[-1,-1,3,0]];
const paved=k=>k==='concrete'||k==='sidewalk',join=k=>paved(k)||k==='bridge'||k==='seawall'||k==='seawall-access';
function curbPlan(kind,neighbor){if(!paved(kind))return null;const sides=CARD.map(([dx,dy])=>neighbor(dx,dy)),family=kind==='sidewalk'?20:0;let mask=0;for(let i=0;i<4;i++)if(!join(sides[i]))mask|=1<<i;const corners=[];for(let i=0;i<4;i++){const [dx,dy,a,b]=CORNERS[i];if(paved(sides[a])&&paved(sides[b])&&!join(neighbor(dx,dy)))corners.push(family+16+i)}return {mask,slot:family+mask,corners}}
function overlayValid(im){return !!im&&im.naturalWidth===512&&im.naturalHeight===384}
function blit(target,im,slot,x,y){target.drawImage(im,slot%8*64,Math.floor(slot/8)*64,64,64,x,y,32,32)}
function drawCurb(target,im,kind,x,y,neighbor){const p=curbPlan(kind,neighbor);if(!p||!overlayValid(im))return false;if(p.mask)blit(target,im,p.slot,x,y);for(const s of p.corners)blit(target,im,s,x,y);return true}
function roadPlan(x,y,neighbor){const road=k=>k==='asphalt-marked'||k==='asphalt'||k==='road',s=CARD.map(([dx,dy])=>road(neighbor(dx,dy)));if(s.filter(Boolean).length!==2||s[0]!==s[2]||s[1]!==s[3])return null;const vertical=s[0];return mod(vertical?y:x,3)===2?null:40+Number(vertical)}
function drawRoadMark(target,im,x,y,wx,wy,neighbor){if(!overlayValid(im))return false;const s=roadPlan(wx,wy,neighbor);if(s!==null)blit(target,im,s,x,y);return true}
const api={ATLAS,EXTRA_ATLAS,CURB_ATLAS,EXTRA,atlasFor,SIZE,WIDTH,HEIGHT,PATCH,MATERIALS,ALIASES,BASES,key,slot,valid,variant,plan,draw,verge,curbPlan,drawCurb,roadPlan,drawRoadMark};root.CRITTERS_TERRAIN_ART=Object.freeze(api);if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
