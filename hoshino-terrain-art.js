// Phase 11.30.8: static, world-space material artwork; no runtime texture generation.
(function(root){
'use strict';
const ATLAS='assets/hoshino-terrain-art/v1/material-atlas.png',SIZE=240,WIDTH=960,HEIGHT=1200;
const BASE_MATERIALS=Object.freeze(["grass","forest","path","road","plaza","sand","desert","snow","swamp","rice","rock","mountain","volcanic","water","floor","wood","wall","cavefloor","cavewall"]);
const EXTRA=Object.freeze(['concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers']),EXTRA_ATLAS='assets/hoshino-terrain-art/v2/extended-materials.svg';
 const MATERIALS=Object.freeze([...BASE_MATERIALS,...EXTRA]);
 const atlasFor=kind=>EXTRA.includes(kind)?EXTRA_ATLAS:ATLAS;
 const ALIASES=Object.freeze({yard:'grass',stone:'road',beach:'sand',bridge:'wood',door:'wood'});
const BASES=Object.freeze({"grass":"#80ad65","forest":"#426d46","path":"#d0b487","road":"#aaa69a","plaza":"#beb8a5","sand":"#dec68d","desert":"#cba36a","snow":"#dce9e8","swamp":"#63866b","rice":"#9bb36b","rock":"#7c8278","mountain":"#847f77","volcanic":"#815548","water":"#468fb2","floor":"#b4a58d","wood":"#b38b60","wall":"#9c9280","cavefloor":"#827d70","cavewall":"#565650"});
const mod=(n,m)=>((n%m)+m)%m;
function key(kind){return ALIASES[kind]||kind;}
function slot(kind){const i=(EXTRA.includes(kind)?EXTRA:BASE_MATERIALS).indexOf(key(kind));return i<0?null:{x:i%4*SIZE,y:Math.floor(i/4)*SIZE};}
function valid(im){return !!im&&im.naturalWidth===WIDTH&&im.naturalHeight===HEIGHT;}
function plan(kind,wx,wy,w=32,h=32){
 const s=slot(kind);if(!s||!Number.isInteger(wx)||!Number.isInteger(wy)||!Number.isInteger(w)||!Number.isInteger(h)||w<=0||h<=0||w>SIZE||h>SIZE)return [];
 const a=mod(wx,SIZE),b=mod(wy,SIZE),u=Math.min(w,SIZE-a),v=Math.min(h,SIZE-b),out=[];
 for(const [px,sw,dx] of [[a,u,0],[0,w-u,u]])for(const [py,sh,dy] of [[b,v,0],[0,h-v,v]])if(sw&&sh)out.push({sx:s.x+px,sy:s.y+py,w:sw,h:sh,dx,dy});
 return out;
}
function draw(target,im,kind,wx,wy,x,y,w=32,h=32){
 if(!valid(im))return false;const p=plan(kind,wx,wy,w,h);if(!p.length)return false;
 for(const a of p)target.drawImage(im,a.sx,a.sy,a.w,a.h,x+a.dx,y+a.dy,a.w,a.h);
 return true;
}
// Use the exact same world-space pixels as the neighboring material, rather
// than a flat painted fringe. The existing irregular edge masks own geometry.
function verge(target,im,marks,wx,wy,x,y){
 if(!valid(im))return false;
 for(const [u,v,w,h,c] of marks){
  const material=BASE_MATERIALS.find(k=>BASES[k]===c);
  if(material&&draw(target,im,material,wx+u,wy+v,x+u,y+v,w,h))continue;
  target.fillStyle=c;target.fillRect(x+u,y+v,w,h);
 }
 return true;
}
root.CRITTERS_TERRAIN_ART=Object.freeze({ATLAS,EXTRA_ATLAS,EXTRA,atlasFor,SIZE,WIDTH,HEIGHT,MATERIALS,ALIASES,BASES,key,slot,valid,plan,draw,verge});
})(typeof window!=='undefined'?window:globalThis);
