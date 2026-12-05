// Phase 10.8: settlement exteriors and paired local/regional entrances.
import {ElevationCollision} from './elevation.mjs';
import {routeRequirement} from './routes.mjs';
const townTypes=new Set(['village','town','city']);
const buildings=new Set(['home','center','shop','gym','lab','public']);
const inside=(p,x,y)=>x>=p.x&&y>=p.y&&x<p.x+p.w&&y<p.y+p.h;
const key=(x,y)=>x+','+y;
const endpointKey=(id,x,y)=>JSON.stringify([id,x,y]);
const tone={home:'#5c716b',center:'#a85b59',shop:'#4c7297',gym:'#766e49',lab:'#647e8d',public:'#79736a'};
export const EXTERIOR_ASSETS={home:'assets/house-sage-porch.png',lab:'assets/lab-blue.png'};
export class SettlementWorld extends ElevationCollision{
 constructor(world){super(world);this.settlements=new Map();this.links=[];this.ends=new Map();const rid=world.pack.region;
  for(const p of world.anchors(rid).places){if(!townTypes.has(p.type))continue;const map=p.detailId,m=world.map(map);if(!m)throw Error('Missing settlement '+p.name);const doors=m.meta.interactive.filter(o=>o.type==='door'),b=m.places.filter(o=>buildings.has(o.type));const cells=new Map(),doorKeys=new Set(doors.map(o=>key(o.x,o.y)));
   for(const o of b)for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)if(!doorKeys.has(key(x,y)))cells.set(key(x,y),o);
   const entry={name:p.name,anchor:p,map,buildings:b,doors,occupied:cells,landmarks:m.places.filter(o=>o.type==='landmark')};this.settlements.set(map,entry);
   const boundary=doors.filter(o=>o.x<=1||o.y<=1||o.x>=m.meta.w-2||o.y>=m.meta.h-2);
   const scale=world.dimensions(rid).scale,half=Math.floor(scale/2),used=new Set();const badge=world.sourceCell(rid,p.x,p.y).progressionZones??0;
   for(const o of boundary){const side=[['W',o.x],['E',m.meta.w-1-o.x],['N',o.y],['S',m.meta.h-1-o.y]].sort((a,b)=>a[1]-b[1])[0][0];const offset={W:[-half+2,0],E:[half-2,0],N:[0,-half+2],S:[0,half-2]}[side];let rx=p.world.x+offset[0],ry=p.world.y+offset[1];while(used.has(key(rx,ry))){if(side==='W'||side==='E')ry++;else rx++}used.add(key(rx,ry));const explicit=String(o.destination).match(/after Badge (\d+)/i),minBadges=Math.max(badge,explicit?+explicit[1]:0,p.name==='Town'&&/Route 6 approach/.test(o.destination)?1:0);const tutorial=p.type==='village'&&p.x===24&&p.y===89;const link={id:p.id+'/'+o.id,name:p.name,door:o.destination,side,minBadges,tutorial,requirement:o.requirement||'',region:{map:rid,x:rx,y:ry},local:{map,x:o.x,y:o.y}};this.links.push(link);for(const [from,to] of [[link.region,link.local],[link.local,link.region]]){const k=endpointKey(from.map,from.x,from.y);if(this.ends.has(k))throw Error('Duplicate settlement endpoint');this.ends.set(k,{link,from,to})}}
  }
 }
 inspect(id,x,y,state={}){const r=super.inspect(id,x,y,state);if(!r.ok)return r;const a=this.world.worldToAuthored(id,x,y),b=this.settlements.get(id)?.occupied.get(key(a.x,a.y));return b?{...r,ok:false,mode:'blocked',reason:'building:'+b.name}:r}
 endpoint(id,p){return p?this.ends.get(endpointKey(id,p.x,p.y))||null:null}
 transition(id,p,state={}){const e=this.endpoint(id,p);if(!e)return {ok:false,reason:'stand-on-settlement-entrance'};const l=e.link;if(!Number.isInteger(state.badges)||state.badges<l.minBadges)return {ok:false,reason:'requires Badge '+l.minBadges};if(l.tutorial&&state.tutorialComplete!==true)return {ok:false,reason:'requires completed tutorial'};if(!routeRequirement(l.requirement,state))return {ok:false,reason:'requires '+l.requirement};for(const q of [e.from,e.to]){const r=this.inspect(q.map,q.x,q.y,state);if(!r.ok)return {ok:false,reason:'unsafe-transition:'+r.reason}}return {ok:true,map:e.to.map,position:{x:e.to.x,y:e.to.y},name:l.name}}
 buildingAt(id,x,y){const s=this.settlements.get(id);return s?.buildings.find(b=>inside(b,x,y))||null}
 draw(ctx,id,x,y,zoom,width,height,images={}){const s=this.settlements.get(id);ctx.save();const rect=(l,t,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(l,t,w,h)};if(s){for(const b of s.buildings){const l=Math.round((b.x-x)*zoom),t=Math.round((b.y-y)*zoom),w=Math.round((b.x+b.w-x)*zoom)-l,h=Math.round((b.y+b.h-y)*zoom)-t;if(l+w<0||t+h<0||l>width||t>height)continue;const c=tone[b.type],roof=h*.62;ctx.save();ctx.beginPath();ctx.rect(l,t,w,h);ctx.clip();rect(l,t,w,h,'#38352d');rect(l+1,t+roof,w-2,h-roof,'#d5c6a8');const image=images[b.type];if(image){ctx.drawImage(image,l,t,w,h)}else{rect(l+1,t+1,w-2,roof,c);rect(l+1,t+roof*.46,w-2,Math.max(1,zoom*.17),'#b4b0a0');rect(l+1,t+roof-2,w-2,2,'#373a38');for(let k=1;k<=2;k++)rect(l+w*k/3-zoom*.35,t+roof+zoom*.3,zoom*.7,Math.max(1,(h-roof)*.35),'#63848b');}if(b.type!=='home'&&w>36){ctx.font=Math.max(8,Math.min(13,zoom*1.4))+'px system-ui';ctx.textAlign='center';ctx.fillStyle='#f8eee0';ctx.fillText(({center:'CRITTER CENTER',shop:'SHOP',gym:'GYM',lab:'LAB',public:'HALL'})[b.type],l+w/2,t+roof*.40,w-4)}ctx.restore();}
   for(const o of s.doors){const b=s.buildings.find(b=>inside(b,o.x,o.y)||inside(b,o.x,o.y-1));if(!b)continue;const l=Math.round((o.x-x)*zoom),t=Math.round((o.y-y)*zoom);rect(l,t,zoom,zoom,'#b89464');rect(l+zoom*.18,t+zoom*.08,zoom*.64,zoom*.84,'#49392d');}
   for(const b of s.landmarks){const l=(b.x-x)*zoom,t=(b.y-y)*zoom;ctx.strokeStyle='#cbb68c';ctx.lineWidth=1;ctx.strokeRect(l,t,b.w*zoom,b.h*zoom)}
  }
  for(const e of this.ends.values())if(e.from.map===id){const px=(e.from.x+.5-x)*zoom,py=(e.from.y+.5-y)*zoom;if(px<0||px>width||py<0||py>height)continue;const r=Math.max(4,Math.min(9,zoom));rect(px-r,py-r,r*2,r*2,'#304e45');ctx.strokeStyle='#f5e0a0';ctx.lineWidth=1.5;ctx.strokeRect(px-r,py-r,2*r,2*r);ctx.fillStyle='#f5e0a0';ctx.font='10px system-ui';ctx.textAlign='left';ctx.fillText(id===this.world.pack.region?e.link.name:e.link.door,px+r+3,py+3)}ctx.restore()}
}
export async function loadExteriorImages(resolve=p=>new URL('../'+p,import.meta.url).href){const out={};await Promise.all(Object.entries(EXTERIOR_ASSETS).map(async([type,path])=>{try{const im=new Image();im.src=resolve(path);await im.decode();out[type]=im}catch{}}));return out}
