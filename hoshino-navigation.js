/* Hoshino navigation session: owns coordinates independently of legacy save data. */
(function(root){
'use strict';
function create(blueprint,terrain,settlements,initial){
 const portals=settlements.portals();
 const caves=terrain.caves().flatMap(c=>[...new Map(c.ends.map(e=>[e.placeId,e])).values()].map(e=>{
  const detail=blueprint.details[c.detailId];
  const door=detail.interactive.find(i=>i.type==='door'&&i.destination.includes('('+e.x+','+e.y+')'));
  if(!door)throw Error('Missing authored cave doorway '+e.placeId);
  return {id:door.id,placeId:e.placeId,detailId:c.detailId,routeId:c.id,local:{x:door.x,y:door.y},regional:{x:e.x*25+12,y:e.y*25+12}};
 }));
 const links=[...portals.map(p=>({...p,detailId:p.placeId,kind:'settlement'})),...caves.map(p=>({...p,kind:'cave'}))];
 const byId=new Map(links.map(p=>[p.id,p]));
 const localMap=id=>blueprint.details[id];
 const localPassable=(id,x,y,cap)=>{
  const m=localMap(id);if(!m||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=m.w||y>=m.h)return false;
  const t=m.terrain[y*m.w+x],k=x+','+y;
  if(['wall','cavewall','forest','rock'].includes(t)||['boundary','land','water'].includes(m.restrictions[k])||m.elevation[k]?.kind==='cliff')return false;
  if(t==='water'&&!(cap.waterCritter&&cap.saddle))return false;
  return !m.gates.some(g=>g.x===x&&g.y===y&&!terrain.meets(g.requirement,cap));
 };
 const localTile=(id,x,y)=>{const m=localMap(id);return m&&x>=0&&y>=0&&x<m.w&&y<m.h?m.terrain[y*m.w+x]:null;};
 let pos={...initial};
 function valid(p,cap){return p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&(p.map==='region'?terrain.passable(terrain.tile(p.x,p.y),cap):localPassable(p.map,p.x,p.y,cap));}
 function step(dx,dy,cap={}){
  if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
  const next={map:pos.map,x:pos.x+dx,y:pos.y+dy};
  if(pos.map==='region'?!terrain.canStep(pos.x,pos.y,next.x,next.y,cap):!localPassable(pos.map,next.x,next.y,cap))return false;
  pos=next;return true;
 }
 function options(){return links.filter(p=>pos.map==='region'?p.regional.x===pos.x&&p.regional.y===pos.y:p.detailId===pos.map&&p.local.x===pos.x&&p.local.y===pos.y).map(p=>({id:p.id,kind:p.kind,detailId:p.detailId}));}
 function transition(id,cap={}){
  const p=byId.get(id);if(!p||!options().some(o=>o.id===id))return false;
  let next;
  if(p.kind==='settlement'){
   if(pos.map==='region'){const q=settlements.enter(id,pos.x,pos.y,cap);if(q)next={map:q.detailId,x:q.x,y:q.y};}
   else {const q=settlements.leave(p.placeId,id,cap);if(q)next={map:'region',x:q.x,y:q.y};}
  }else{
   if(pos.map==='region'&&terrain.caveEntrance(p.placeId,cap))next={map:p.detailId,...p.local};
   else if(pos.map===p.detailId&&terrain.caveExit(p.routeId,p.placeId,cap))next={map:'region',...p.regional};
  }
  if(!next||!valid(next,cap))return false;
  pos=next;return true;
 }
 function restore(candidate,cap={}){
  if(!candidate||!valid(candidate,cap))return false;
  if(candidate.map!=='region'&&!links.some(p=>p.detailId===candidate.map))return false;
  pos={map:candidate.map,x:candidate.x,y:candidate.y};return true;
 }
 function tile(x,y){return pos.map==='region'?terrain.tile(x,y):localTile(pos.map,x,y);}
 return {position:()=>({...pos}),restore,step,options,transition,tile,valid,links:()=>JSON.parse(JSON.stringify(links))};
}
root.CRITTERS_HOSHINO_NAVIGATION={create};
})(typeof window==='undefined'?globalThis:window);
