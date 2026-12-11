/* Continuous outdoor world foundation. Pure coordinate projection; no source edits.
 * Settlement-local coordinates remain stable for saves, actors and interior links.
 * This module is not yet the production navigation authority. */
(function(root){
'use strict';
function create(blueprint,terrain,settlements){
 const scale=terrain.cellSize,ports=settlements.portals(),ids=[...new Set(ports.map(p=>p.placeId))];
 const charts=ids.map(id=>{
  const p=blueprint.region.places.find(p=>p.id===id),m=blueprint.details[id];
  if(!p||!m||m.kind==='interior')throw Error('Invalid outdoor chart '+id);
  return {id,name:p.name,x:p.x*scale+Math.floor(scale/2)-Math.floor(m.w/2),y:p.y*scale+Math.floor(scale/2)-Math.floor(m.h/2),w:m.w,h:m.h};
 });
 const contains=(c,x,y)=>x>=c.x&&y>=c.y&&x<c.x+c.w&&y<c.y+c.h;
 const byId=new Map(charts.map(c=>[c.id,c]));
 const locate=(x,y)=>{if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=terrain.width||y>=terrain.height)return null;const c=charts.find(c=>contains(c,x,y));return c?{map:c.id,x:x-c.x,y:y-c.y}:{map:'region',x,y};};
 function project(p){const c=byId.get(p.map);return c?{x:c.x+p.x,y:c.y+p.y}:p.map==='region'?{x:p.x,y:p.y}:null;}
 function visible(x,y,w,h){return charts.filter(c=>c.x<x+w&&c.x+c.w>x&&c.y<y+h&&c.y+c.h>y).map(c=>({...c}));}
 for(const c of charts){
  if(c.x<0||c.y<0||c.x+c.w>terrain.width||c.y+c.h>terrain.height)throw Error('Outdoor chart outside world '+c.name);
  if(charts.some(d=>d!==c&&d.x<c.x+c.w&&d.x+d.w>c.x&&d.y<c.y+c.h&&d.y+d.h>c.y))throw Error('Outdoor chart overlap '+c.name);
 }
 const connections=ports.map(p=>{
  const c=byId.get(p.placeId),m=blueprint.details[p.placeId],a=p.local;
  const sides=[[a.x,-1,0],[m.w-1-a.x,1,0],[a.y,0,-1],[m.h-1-a.y,0,1]].sort((a,b)=>a[0]-b[0]);
  const [distance,dx,dy]=sides[0],inside=[];
  for(let i=0;i<=distance;i++){const x=a.x+i*dx,y=a.y+i*dy;inside.push({x,y,terrain:m.terrain[y*m.w+x],restriction:m.restrictions[x+','+y]||null});}
  const exterior={x:c.x+a.x+(distance+1)*dx,y:c.y+a.y+(distance+1)*dy};
  return {id:p.id,placeId:p.placeId,routeId:p.routeId,requirements:[...p.requirements],inside,exterior,regional:{...p.regional},outward:{dx,dy},regionalOwner:locate(p.regional.x,p.regional.y)?.map,waterGap:inside.some(t=>t.terrain==='water')};
 });
 // Do not silently carve roads or invent a bridge. A later routing pass must
 // resolve each connector against authored terrain, elevation and gate rules.
 function sample(x,y){const p=locate(x,y);if(!p)return null;if(p.map==='region')return {position:p,tile:terrain.tile(x,y)};const m=blueprint.details[p.map];return {position:p,tile:m.terrain[p.y*m.w+p.x]};}
 function localInfo(map,x,y){const m=blueprint.details[map];if(!m||x<0||y<0||x>=m.w||y>=m.h)return null;const k=x+','+y;return {terrain:m.terrain[y*m.w+x],restriction:m.restrictions?.[k]||null,elevation:m.elevation?.[k]||null,encounter:!!(m.encounters?.[k]||m.encounterConfig?.[k]),occupied:(m.places||[]).some(p=>!['gate','landmark'].includes(p.type)&&x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h)||(m.interactive||[]).some(p=>p.type!=='door'&&p.x===x&&p.y===y)||(m.npcs||[]).some(p=>p.x===x&&p.y===y||(p.patrol||[]).some(q=>q.x===x&&q.y===y)),theme:m.settlementTheme||null,boundaryDepth:Math.min(x,y,m.w-1-x,m.h-1-y)};}
 return {localInfo,charts:()=>charts.map(c=>({...c})),project,locate,visible,sample,connections:()=>JSON.parse(JSON.stringify(connections))};
}
root.CRITTERS_HOSHINO_WORLD_LAYOUT={create};
})(typeof window==='undefined'?globalThis:window);
