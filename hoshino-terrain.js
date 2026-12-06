/* Hoshino Phase 11.2: independent, lazy terrain/collision runtime. */
(function(root){
'use strict';
const SIZE=25, CHUNK=25, DIR={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
const TYPES=['water','beach','mountain','grass','volcanic','desert','forest','rock','snow','rice','swamp'];
const ROUTES=['path','wilderness','tunnel','water','bridge'];
function create(blueprint,{maxChunks=32}={}){
 if(blueprint?.format!=='critters-region-blueprint'||blueprint.version!==4||blueprint.tileScale!==SIZE)throw Error('Unsupported Hoshino blueprint');
 const r=blueprint.region,w=r.w*SIZE,h=r.h*SIZE;
 if(!Number.isInteger(r.w)||!Number.isInteger(r.h)||r.w<1||r.h<1||r.terrain.length!==r.w*r.h||r.terrain.some(t=>!TYPES.includes(t)))throw Error('Invalid terrain grid');
 if(!Number.isInteger(maxChunks)||maxChunks<1||maxChunks>256)throw Error('Invalid chunk budget');
 const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<w&&y<h;
 const cellInside=(x,y)=>inside(x*SIZE,y*SIZE);
 const key=(x,y)=>x+','+y;
 const routeCells=new Map(),cache=new Map(),gateCells=new Map();
 const gateAt=(x,y)=>gateCells.get(key(x,y))||[];
 for(const g of r.gates||[]){if(!cellInside(g.x,g.y))throw Error('Gate outside region '+g.name);const k=key(g.x,g.y);if(!gateCells.has(k))gateCells.set(k,[]);gateCells.get(k).push(g);}
 function meets(requirement,cap={}){
  if(!requirement)return true;
  if(requirement.includes(' + ')&&requirement!=='Water Critter + saddle')return requirement.split(' + ').every(q=>meets(q,cap));
  const trial=/^Paragon trial ([1-4]) completed$/.exec(requirement);
  if(trial)return cap.paragonCleared?.includes('paragon-'+trial[1])===true;
  const defeated=/^(eclipse-hq-(?:guard|research|commander)) defeated$/.exec(requirement);
  if(defeated)return cap.defeated?.[defeated[1]]===true;
  if(requirement==='First Critter received')return cap.starterReceived===true;
  if(requirement==='Paragon registered')return cap.paragonRegistered===true;
  if(requirement==='homestead owned')return cap.homesteadOwned===true;
  if(['ruinsOpened','archiveOpened'].includes(requirement))return cap.puzzles?.[requirement]===true;
  if(['eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved'].includes(requirement))return cap.storyFlags?.[requirement]===true;
  if(requirement==='Tutorial complete; Badge 1; regionalHistoryRevealed (both ancient tablets)')return cap.introComplete===true&&cap.badges>=1&&cap.storyFlags?.regionalHistoryRevealed===true;
  const badge=/^Badge (\d+)$/.exec(requirement);
  if(badge)return Number.isInteger(cap.badges)&&cap.badges>=Number(badge[1]);
  if(requirement==='Starter received and rival battle completed')return cap.starterReceived===true&&cap.rivalBattleCompleted===true;
  if(requirement==='Vegetation cutter learned')return Number.isInteger(cap.badges)&&cap.badges>=1&&cap.vegetationCutter===true;
  if(requirement==='Water Critter + saddle')return cap.waterCritter===true&&cap.saddle===true;
  return false;
 }
 const routesById=new Map(r.routes.map(route=>[route.id,route]));
 const placeById=new Map((r.places||[]).map(p=>[p.id,p]));
 const caveSpecs={'Route 4':[[27,98],[32,100],'Vegetation cutter learned'],'Route 30':[[29,64],[29,64],'Badge 3'],'Route 32':[[57,39],[40,25],'Badge 4'],'Route 36':[[68,21],[71,35],'Badge 5'],'Route 41':[[140,62],[155,68],'Badge 5'],'Route 53':[[102,90],[97,89],'Badge 6'],'Route 65':[[151,32],[157,30],'Badge 8']};
 const caves=r.routes.filter(a=>a.type==='tunnel'&&caveSpecs[a.name]).map(a=>{
  const [first,last,requirement]=caveSpecs[a.name];
  const ends=[first,last].map(([x,y])=>{
   const place=(r.places||[]).find(p=>p.type==='cave'&&p.x===x&&p.y===y);
   if(!place)throw Error('Missing cave endpoint '+a.name);
   return {placeId:place.id,x,y};
  });
  if(!blueprint.details?.[ends[0].placeId])throw Error('Missing shared cave detail '+a.name);
  return {id:a.id,name:a.name,detailId:ends[0].placeId,ends,requirement};
 });
 function caveEntrance(placeId,cap={}){
  const cave=caves.find(c=>c.ends.some(e=>e.placeId===placeId));
  if(!cave||!meets(cave.requirement,cap))return null;
  return {routeId:cave.id,detailId:cave.detailId,entranceId:placeId,exitIds:[...new Set(cave.ends.map(e=>e.placeId))]};
 }
 function caveExit(routeId,placeId,cap={}){
  const cave=caves.find(c=>c.id===routeId);
  const end=cave?.ends.find(e=>e.placeId===placeId);
  return end&&meets(cave.requirement,cap)?{...end}:null;
 }
 function placeAccess(placeId,cap={}){
  const p=placeById.get(placeId);if(!p)return false;
  if(p.type==='cave')return caveEntrance(placeId,cap)!==null;
  return gateAt(p.x,p.y).every(g=>meets(g.requirement,cap));
 }
 // Rasterize only route metadata at planner resolution; underground routes
 // remain portal metadata and never create a surface crossing.
 for(const route of r.routes){
  if(!ROUTES.includes(route.type)||!route.points.length)throw Error('Invalid route '+route.name);
  for(const p of route.points)if(!cellInside(p.x,p.y))throw Error('Route outside region '+route.name);
  if(route.type==='tunnel')continue;
  function mark(x,y){const k=key(x,y);if(!routeCells.has(k))routeCells.set(k,[]);const a=routeCells.get(k);if(!a.includes(route))a.push(route)}
  mark(route.points[0].x,route.points[0].y);
  for(let i=1;i<route.points.length;i++){
   let {x,y}=route.points[i-1],{x:ex,y:ey}=route.points[i],dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1,err=dx+dy;
   while(true){mark(x,y);if(x===ex&&y===ey)break;const e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}}
  }
 }
 function cell(x,y){
  if(!cellInside(x,y))return null;
  const k=key(x,y),terrain=r.terrain[y*r.w+x],authoredElevation=r.elevation[k],restriction=r.restrictions[k]||null,routes=routeCells.get(k)||[];
  // Route 64 approaches the Route 65 cave from the north: ascending is south.
  // Preserve the authored heights and correct only the two reversed stairs.
  const e=x===151&&(y===31||y===32)&&authoredElevation?.kind==='stairs'?{...authoredElevation,direction:'S'}:authoredElevation;
  return {x,y,terrain,restriction,level:e?.level??0,elevationKind:e?.kind||null,direction:e?.direction||null,zone:r.progressionZones[k]??null,routeIds:routes.map(a=>a.id),bridge:routes.some(a=>a.type==='bridge'),path:routes.some(a=>a.type==='path'),waterRoute:routes.some(a=>a.type==='water'),encounter:r.encounters[k]||null};
 }
 function chunk(cx,cy){
  if(!cellInside(cx,cy))return null;
  const k=key(cx,cy);if(cache.has(k)){const v=cache.get(k);cache.delete(k);cache.set(k,v);return v}
  const c=cell(cx,cy),tiles=new Uint8Array(CHUNK*CHUNK);
  // Terrain IDs are compact; bridge/path are overlays, not replacement biomes.
  tiles.fill(TYPES.indexOf(c.terrain));
  const result={cx,cy,originX:cx*SIZE,originY:cy*SIZE,width:CHUNK,height:CHUNK,cell:c,tiles};
  cache.set(k,result);if(cache.size>maxChunks)cache.delete(cache.keys().next().value);return result;
 }
 function tile(x,y){
  if(!inside(x,y))return null;
  const c=chunk(Math.floor(x/SIZE),Math.floor(y/SIZE)).cell;
  return {...c,x,y,cellX:c.x,cellY:c.y,overlay:c.bridge?'bridge':c.path?'path':null};
 }
 function passable(t,cap={}){
  if(!t||t.restriction==='boundary'||t.restriction==='land'||t.elevationKind==='cliff')return false;
  if(gateAt(t.cellX??t.x,t.cellY??t.y).some(g=>!(/admission$/i.test(g.name))&&!meets(g.requirement,cap)))return false;
  const routes=t.routeIds.map(id=>routesById.get(id)).filter(Boolean);
  // Shared junctions remain available when at least one surface route is open.
  if(routes.length&&!routes.some(a=>meets(a.requirement,cap)))return false;
  if(t.zone!==null&&(!Number.isInteger(cap.badges)||cap.badges<t.zone)&&t.zone>0)return false;
  if(t.bridge)return true;
  // Water restriction marks the swimming boundary, even for a mounted player.
  if(t.restriction==='water')return false;
  if(t.terrain==='water')return cap.waterCritter===true&&cap.saddle===true;
  if(t.terrain==='mountain'||t.terrain==='volcanic'||t.terrain==='rock'){
   const cx=t.cellX??t.x,cy=t.cellY??t.y;
   const mouth=caves.find(c=>c.ends.some(e=>e.x===cx&&e.y===cy));
   // Only the authored mouth cell is accessible, never the illustrated tunnel corridor.
   return t.path||t.terrain==='rock'&&routes.some(a=>a.type==='wilderness')||t.elevationKind==='stairs'||!!(mouth&&meets(mouth.requirement,cap));
  }
  return true;
 }
 function canStep(x,y,nx,ny,cap={}){
  if(Math.abs(nx-x)+Math.abs(ny-y)!==1)return false;
  const a=tile(x,y),b=tile(nx,ny);
  if(!passable(a,cap)||!passable(b,cap))return false;
  if(a.level===b.level)return true;
  if(Math.abs(a.level-b.level)!==1)return false;
  const uphill=b.level>a.level,dx=uphill?nx-x:x-nx,dy=uphill?ny-y:y-ny;
  return [a,b].some(t=>t.elevationKind==='stairs'&&DIR[t.direction]?.[0]===dx&&DIR[t.direction]?.[1]===dy);
 }
 function visibleChunks(x,y,viewW,viewH){
  if(![x,y,viewW,viewH].every(Number.isFinite)||viewW<=0||viewH<=0)throw Error('Invalid viewport');
  const out=[],x0=Math.max(0,Math.floor(x/SIZE)),y0=Math.max(0,Math.floor(y/SIZE)),x1=Math.min(r.w-1,Math.floor((x+viewW-1)/SIZE)),y1=Math.min(r.h-1,Math.floor((y+viewH-1)/SIZE));
  if(Math.max(0,x1-x0+1)*Math.max(0,y1-y0+1)>maxChunks)throw Error('Viewport exceeds chunk budget');
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)out.push(chunk(cx,cy));return out;
 }
 return {meets,placeAccess,caveEntrance,caveExit,caves:()=>caves.map(c=>({...c,ends:c.ends.map(e=>({...e}))})),width:w,height:h,cellSize:SIZE,chunkSize:CHUNK,terrainTypes:TYPES.slice(),cell,tile,chunk,canStep,passable,visibleChunks,cacheSize:()=>cache.size,clearCache:()=>cache.clear()};
}
root.CRITTERS_HOSHINO_TERRAIN={create};
})(typeof window==='undefined'?globalThis:window);
