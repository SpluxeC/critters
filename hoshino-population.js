/* Phase 11.5 — authored population, independent patrol timing and stable encounter IDs. */
(function(root){
'use strict';
const DIR={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
const FACE={N:'up',S:'down',E:'right',W:'left'};
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const full={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
function create(blueprint,nav,terrain,legendaryVisible=()=>false,constructionStage=()=>4,badgeCount=()=>constructionStage()){
 const maps=new Map(),objects=new Map(),placements=new Map();
 // Reevaluate story/capture state for every actor query, including collision.
 const visibleActors=out=>out.filter(n=>(!n.editorBadgeVisibility||badgeCount()>=n.editorBadgeVisibility.min&&badgeCount()<=n.editorBadgeVisibility.max)&&(!n.legendarySpeciesId||legendaryVisible(n))&&(!n.constructionVisibility||constructionStage()>=n.constructionVisibility.min&&constructionStage()<=n.constructionVisibility.max));
 const regionalPoint=(p,dx=0,dy=0)=>({x:p.x*25+12+dx,y:p.y*25+12+dy});
 const reserved=new Set([...nav.links().map(l=>l.regional),...nav.buildingLinks().map(l=>l.a).filter(p=>p.map==='region')].map(p=>p.x+','+p.y));
 const explicit=blueprint.region.editorWorldActorPositions||{},used=new Set([...reserved,...Object.values(explicit).map(p=>p.x+','+p.y)]);
 const surface=nav.surface;
 const at=(x,y)=>surface?surface.locate(x,y)?.map==='region'&&surface.regionalPassable(x,y,full):terrain.passable(terrain.tile(x,y),full);
 const free=(x,y)=>!surface||surface.locate(x,y)?.map==='region'&&!surface.regionalTile(x,y)?.connectorIds?.length;
 const adjacent=q=>Object.values(DIR).some(([dx,dy])=>at(q.x+dx,q.y+dy)&&!used.has((q.x+dx)+','+(q.y+dy)));
 function place(p,preferred,actor){
  if(actor&&explicit[p.id]){const home={...explicit[p.id]};if(surface?.locate(home.x,home.y)?.map!=='region'||reserved.has(home.x+','+home.y))throw Error('Invalid published regional actor destination '+p.id);placements.set(p.id,{source:{x:p.x,y:p.y},runtime:home,actor,exception:''});return home;}
  const offsets=[...preferred];
  for(let d=0;d<=24;d++)for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++)if(Math.abs(x)+Math.abs(y)===d)offsets.push([x,y]);
  const candidates=offsets.map(([dx,dy])=>regionalPoint(p,dx,dy));
  const available=q=>!used.has(q.x+','+q.y)&&free(q.x,q.y);
  let home=candidates.find(q=>available(q)&&at(q.x,q.y)&&adjacent(q));
  let exception='';
  // Preserve inaccessible authored markers at an interaction edge, without changing terrain.
  if(!home){home=candidates.find(q=>available(q)&&adjacent(q));exception='adjacent interaction only; authored terrain blocks standing';}
  // Preserve source IDs while moving markers outside projected settlement footprints.
  if(!home&&surface){
   outer:for(let d=13;d<=100;d++)for(let dx=-d;dx<=d;dx++)for(const dy of new Set([d-Math.abs(dx),Math.abs(dx)-d])){
    const q=regionalPoint(p,dx,dy);if(available(q)&&at(q.x,q.y)&&adjacent(q)){home=q;exception='relocated outside projected settlement';break outer;}
   }
  }
  if(!home)throw Error('No in-cell interaction position for '+p.name+' '+p.id);
  used.add(home.x+','+home.y);
  placements.set(p.id,{source:{x:p.x,y:p.y},runtime:{...home},actor,exception});
  return home;
 }
 for(const o of blueprint.region.interactive||[])if(o.type!=='door')place(o,[[-4,2],[-4,0],[4,0],[0,4],[0,-4]],false);
 for(const n of blueprint.region.npcs||[])place(n,[[4,0],[-4,0],[0,4],[0,-4],[5,3],[-5,-3],[3,-5],[-3,5]],true);
 function list(map){
  if(maps.has(map))return visibleActors(maps.get(map));
  const raw=map==='region'?blueprint.region.npcs:nav.mapDetail(map)?.npcs;
  const out=[];maps.set(map,out);
  for(const n of raw||[]){
   // Only runtime-bound legendary markers may become visible actors.
   if(n.type.startsWith('legendary')&&!n.legendarySpeciesId)continue;
   let home={x:n.x,y:n.y};
   if(map==='region')home={...placements.get(n.id).runtime};
   const h=hash(n.id),patrol=map==='region'&&n.editorFinePatrol?n.editorFinePatrol.map(p=>({...p})):(n.patrol||[]).map(p=>map==='region'?regionalPoint(p,home.x-(n.x*25+12),home.y-(n.y*25+12)):{x:p.x,y:p.y});
   const kind=n.type==='healer'?'center':n.type==='shopkeeper'?'shop':n.type==='trainer'?'routetrainer':n.type;
   out.push({...n,...home,home,patrol,kind,face:FACE[n.facing]||'down',sprite:h%4,seed:h,nextAt:0,patrolIndex:0});
  }
  return visibleActors(out);
 }
 function props(map){
  if(objects.has(map))return objects.get(map);
  const raw=map==='region'?blueprint.region.interactive:nav.mapDetail(map)?.interactive;
  const result=(raw||[]).filter(o=>o.type!=='door').map(o=>map==='region'?{...o,...placements.get(o.id).runtime}:{...o});
  objects.set(map,result);return result;
 }
 nav.setActorProvider(list);
 function walk(a,map,x,y,cap,now){
  const dx=x-a.x,dy=y-a.y;
  const moves=Math.abs(dx)>=Math.abs(dy)?[[Math.sign(dx),0],[0,Math.sign(dy)]]:[[0,Math.sign(dy)],[Math.sign(dx),0]];
  for(const [vx,vy] of moves){
   if(!vx&&!vy||!nav.actorStep(map,a.x,a.y,a.x+vx,a.y+vy,cap,a.id))continue;
   a.walkDistance=(a.walkDistance||0)+(a.walking?Math.hypot(a.x-a.fromX,a.y-a.fromY):0);a.fromX=a.x;a.fromY=a.y;a.x+=vx;a.y+=vy;a.face=vx>0?'right':vx<0?'left':vy>0?'down':'up';a.walkStart=now;a.walkDuration=Math.min(220,a.editorStepMs??220);a.walking=true;return true;
  }
  return false;
 }
 function tick(now,cap,skip){
  const p=nav.position();
  for(const a of list(p.map)){
   if(a.walking&&now-a.walkStart>=a.walkDuration){a.walkDistance=(a.walkDistance||0)+Math.hypot(a.x-a.fromX,a.y-a.fromY);a.walking=false;}
   if(a.id===skip||placements.get(a.id)?.exception?.startsWith('adjacent interaction only')||a.routine==='stationary'||!a.patrol.length||Math.abs(a.x-p.x)+Math.abs(a.y-p.y)>48)continue;
   if(!a.nextAt){a.nextAt=now+300+a.seed%1700;continue;}
   if(now<a.nextAt)continue;
   const points=a.routine==='pingpong'?[...a.patrol,...a.patrol.slice(0,-1).reverse(),a.home]:[...a.patrol,a.home],target=points[a.patrolIndex%points.length];
   if(a.x===target.x&&a.y===target.y){a.patrolIndex++;a.nextAt=now+(a.editorWaitMs??(650+a.seed%1200));continue;}
   const moved=walk(a,p.map,target.x,target.y,cap,now);
   a.nextAt=now+(moved?(a.editorStepMs??(240+a.seed%260)):850+a.seed%550);
  }
 }
 function sight(a,p,cap){
  if(a.type!=='trainer'||a.quest||!a.sight)return false;
  const facing=Object.keys(FACE).find(k=>FACE[k]===a.face),v=DIR[facing];if(!v)return false;
  const dx=p.x-a.x,dy=p.y-a.y,distance=dx*v[0]+dy*v[1];
  if(distance<1||distance>Math.max(3,Math.min(5,a.sight+2))||dx*v[1]!==dy*v[0])return false;
  for(let i=1;i<distance;i++)if(!nav.valid({map:p.map,x:a.x+i*v[0],y:a.y+i*v[1]},cap,a.id))return false;
  return true;
 }
 return {actors:(map=nav.position().map)=>list(map),allActors:(map=nav.position().map)=>{list(map);return maps.get(map)||[];},props:(map=nav.position().map)=>props(map),placements:()=>[...placements].map(([id,p])=>({id,...p,source:{...p.source},runtime:{...p.runtime}})),tick,walk,sight};
}
root.CRITTERS_HOSHINO_POPULATION={create,hash};
})(typeof window==='undefined'?globalThis:window);
