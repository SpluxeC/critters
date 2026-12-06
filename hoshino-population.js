/* Phase 11.5 — authored population, independent patrol timing and stable encounter IDs. */
(function(root){
'use strict';
const DIR={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
const FACE={N:'up',S:'down',E:'right',W:'left'};
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const full={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
function create(blueprint,nav,terrain,legendaryVisible=()=>false){
 const maps=new Map(),objects=new Map();
 // Reevaluate story/capture state for every actor query, including collision.
 const visibleActors=out=>out.filter(n=>!n.legendarySpeciesId||legendaryVisible(n));
 const regionalPoint=(p,dx=0,dy=0)=>({x:p.x*25+12+dx,y:p.y*25+12+dy});
 function list(map){
  if(maps.has(map))return visibleActors(maps.get(map));
  const raw=map==='region'?blueprint.region.npcs:nav.mapDetail(map)?.npcs;
  const out=[];maps.set(map,out);
  for(const n of raw||[]){
   // Only runtime-bound legendary markers may become visible actors.
   if(n.type.startsWith('legendary')&&!n.legendarySpeciesId)continue;
   let home={x:n.x,y:n.y};
   if(map==='region'){
    const offset=[[4,0],[-4,0],[0,4],[0,-4],[5,3],[-5,-3],[3,-5],[-3,5]];
    const blocked=nav.position();
    const choices=offset.map(([dx,dy])=>regionalPoint(n,dx,dy));
    home=choices.find(q=>terrain.passable(terrain.tile(q.x,q.y),full)&&!out.some(a=>a.x===q.x&&a.y===q.y)&&!(blocked.map===map&&blocked.x===q.x&&blocked.y===q.y))||regionalPoint(n,4,0);
   }
   const h=hash(n.id),patrol=(n.patrol||[]).map(p=>map==='region'?regionalPoint(p,home.x-(n.x*25+12),home.y-(n.y*25+12)):{x:p.x,y:p.y});
   const kind=n.type==='healer'?'center':n.type==='shopkeeper'?'shop':n.type==='trainer'?'routetrainer':n.type;
   out.push({...n,...home,home,patrol,kind,face:FACE[n.facing]||'down',sprite:h%4,seed:h,nextAt:0,patrolIndex:0});
  }
  return visibleActors(out);
 }
 function props(map){
  if(objects.has(map))return objects.get(map);
  const raw=map==='region'?blueprint.region.interactive:nav.mapDetail(map)?.interactive;
  const result=(raw||[]).filter(o=>o.type!=='door').map(o=>map==='region'?{...o,...regionalPoint(o,-4,2)}:{...o});
  objects.set(map,result);return result;
 }
 nav.setActorProvider(list);
 function walk(a,map,x,y,cap,now){
  const dx=x-a.x,dy=y-a.y;
  const moves=Math.abs(dx)>=Math.abs(dy)?[[Math.sign(dx),0],[0,Math.sign(dy)]]:[[0,Math.sign(dy)],[Math.sign(dx),0]];
  for(const [vx,vy] of moves){
   if(!vx&&!vy||!nav.actorStep(map,a.x,a.y,a.x+vx,a.y+vy,cap,a.id))continue;
   a.x+=vx;a.y+=vy;a.face=vx>0?'right':vx<0?'left':vy>0?'down':'up';a.walkStart=now;a.walking=true;return true;
  }
  return false;
 }
 function tick(now,cap,skip){
  const p=nav.position();
  for(const a of list(p.map)){
   if(a.walking&&now-a.walkStart>180)a.walking=false;
   if(a.id===skip||a.routine==='stationary'||!a.patrol.length||Math.abs(a.x-p.x)+Math.abs(a.y-p.y)>48)continue;
   if(!a.nextAt){a.nextAt=now+300+a.seed%1700;continue;}
   if(now<a.nextAt)continue;
   const points=[...a.patrol,a.home],target=points[a.patrolIndex%points.length];
   if(a.x===target.x&&a.y===target.y){a.patrolIndex++;a.nextAt=now+650+a.seed%1200;continue;}
   const moved=walk(a,p.map,target.x,target.y,cap,now);
   a.nextAt=now+(moved?240+a.seed%260:850+a.seed%550);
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
 return {actors:()=>list(nav.position().map),props:()=>props(nav.position().map),tick,walk,sight};
}
root.CRITTERS_HOSHINO_POPULATION={create,hash};
})(typeof window==='undefined'?globalThis:window);
