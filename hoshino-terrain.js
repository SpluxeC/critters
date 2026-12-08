/* Hoshino Phase 11.2: independent, lazy terrain/collision runtime. */
(function(root){
'use strict';
const SIZE=25, CHUNK=25, DIR={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
const TYPES=['water','beach','mountain','grass','volcanic','desert','forest','rock','snow','rice','swamp'];
const ROUTES=['path','wilderness','tunnel','water','bridge'];
// Phase 11.22.2: world-coordinate, seeded grass clusters. A jittered lattice
// of overlapping, asymmetric stamps gives stepped edges without per-tile noise.
// Generate only the visible chunk; neighboring chunks use identical stamps.
function grassHash(x,y){
 let h=Math.imul(x+137,374761393)^Math.imul(y-71,668265263);
 h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;
}
function grassMask(cx,cy){
 const out=new Uint8Array(CHUNK*CHUNK),ox=cx*CHUNK,oy=cy*CHUNK;
 const stepX=12,stepY=10,reach=9;
 for(let gy=Math.floor((oy-reach)/stepY);gy<=Math.floor((oy+CHUNK-1+reach)/stepY);gy++)
 for(let gx=Math.floor((ox-reach)/stepX);gx<=Math.floor((ox+CHUNK-1+reach)/stepX);gx++){
  const h=grassHash(gx,gy);
  if(h%7===0)continue;
  const mx=gx*stepX+2+(h>>>3)%7,my=gy*stepY+1+(h>>>9)%7;
  const rx=3+(h>>>15)%4,ry=2+(h>>>19)%3;
  for(let dy=-ry;dy<=ry;dy++){
   const taper=Math.floor(Math.abs(dy)*rx/(ry+2));
   const left=rx-taper-((h>>>(24+(dy+ry)%5))&1);
   const right=rx-taper+((h>>>(19+(dy+ry)%6))&1);
   const shift=dy<0?((h>>>29)&1):dy>0?-((h>>>30)&1):0;
   const ly=my+dy-oy;if(ly<0||ly>=CHUNK)continue;
   for(let dx=-left;dx<=right;dx++){
    const lx=mx+dx+shift-ox;if(lx>=0&&lx<CHUNK)out[ly*CHUNK+lx]=1;
   }
  }
 }
 return out;
}
function create(blueprint,{maxChunks=32}={}){
 if(blueprint?.format!=='critters-region-blueprint'||blueprint.version!==4||blueprint.tileScale!==SIZE)throw Error('Unsupported Hoshino blueprint');
 const r=blueprint.region,w=r.w*SIZE,h=r.h*SIZE;
 if(!Number.isInteger(r.w)||!Number.isInteger(r.h)||r.w<1||r.h<1||r.terrain.length!==r.w*r.h||r.terrain.some(t=>!TYPES.includes(t)))throw Error('Invalid terrain grid');
 if(!Number.isInteger(maxChunks)||maxChunks<1||maxChunks>256)throw Error('Invalid chunk budget');
 const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<w&&y<h;
 const cellInside=(x,y)=>inside(x*SIZE,y*SIZE);
 const key=(x,y)=>x+','+y;
 const routeCells=new Map(),cache=new Map(),gateCells=new Map();
 // Preserve clear arrival/interaction space around authored regional markers.
 const protectedCenters=new Set([...(r.places||[]),...(r.npcs||[]),...(r.interactive||[]),...(r.gates||[])].map(p=>key(p.x,p.y)));
 // Reserve whole marker cells and their immediate neighbors; this also keeps
 // authored NPC patrols, facility approaches and existing gate interactions clear.
 const borderProtected=new Set();
 for(const p of [...(r.places||[]),...(r.npcs||[]),...(r.interactive||[]),...(r.gates||[]),...(r.npcs||[]).flatMap(n=>n.patrol||[])]){
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)borderProtected.add(key(p.x+dx,p.y+dy));
 }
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
 const cutterZones=new Set(r.cutterZones||[]);
 const portalLinks=r.portalLinks||[];
 const caves=portalLinks.map(link=>{
  const route=routesById.get(link.routeId);
  if(!route||route.type!=='tunnel'||route.name!==link.name)throw Error('Invalid authored portal '+link.name);
  const ends=[link.a,link.b].map(({x,y})=>{
   const place=(r.places||[]).find(p=>p.type==='cave'&&p.x===x&&p.y===y);
   if(!place)throw Error('Missing cave endpoint '+link.name);
   return {placeId:place.id,x,y};
  });
  if(!blueprint.details?.[ends[0].placeId])throw Error('Missing shared cave detail '+link.name);
  return {id:route.id,name:route.name,detailId:ends[0].placeId,ends,requirement:link.requirement,minBadges:link.minBadges||0,routeRequirement:route.requirement||''};
 });
 if(r.portalLinks&&caves.length!==r.routes.filter(a=>a.type==='tunnel').length)throw Error('Incomplete authored portal links');
 const caveAllowed=(c,cap)=>meets(c.requirement,cap)&&meets(c.routeRequirement,cap)&&(!c.minBadges||cap.badges>=c.minBadges);
 function caveEntrance(placeId,cap={}){
  const cave=caves.find(c=>c.ends.some(e=>e.placeId===placeId));
  if(!cave||!caveAllowed(cave,cap))return null;
  return {routeId:cave.id,detailId:cave.detailId,entranceId:placeId,exitIds:[...new Set(cave.ends.map(e=>e.placeId))]};
 }
 function caveExit(routeId,placeId,cap={}){
  const cave=caves.find(c=>c.id===routeId);
  const end=cave?.ends.find(e=>e.placeId===placeId);
  return end&&caveAllowed(cave,cap)?{...end}:null;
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
  if(route.oneWay)throw Error('Unsupported one-way route '+route.name);
  if((route.width??1)!==1)throw Error('Unsupported planner route width '+route.name);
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
  return {x,y,terrain,restriction,level:e?.level??0,elevationKind:e?.kind||null,direction:e?.direction||null,zone:r.progressionZones[k]??null,authoredElevation:authoredElevation?{...authoredElevation}:null,cutter:cutterZones.has(k),encounterConfig:r.encounterConfig?.[k]||null,routeIds:routes.map(a=>a.id),bridge:routes.some(a=>a.type==='bridge'),path:routes.some(a=>a.type==='path'),waterRoute:routes.some(a=>a.type==='water'),encounter:r.encounters[k]||null};
 }
 // Width 1 at planner resolution becomes a five-game-tile corridor.
 // Join adjacent route cells at their shared edge, including independently
 // authored connecting routes. Keep the base biome on either side.
 const footprint=(c,kind,lx,ly)=>{
  if(!c[kind])return false;
  const half=2,center=12,nearX=Math.abs(lx-center)<=half,nearY=Math.abs(ly-center)<=half;
  if(nearX&&nearY)return true;
  const adjacent=(dx,dy)=>{
   const x=c.x+dx,y=c.y+dy;
   return cellInside(x,y)&&(routeCells.has(key(x,y))||caves.some(q=>q.ends.some(e=>e.x===x&&e.y===y)));
  };
  return nearY&&(lx<center?adjacent(-1,0):adjacent(1,0))||nearX&&(ly<center?adjacent(0,-1):adjacent(0,1));
 };
 // Phase 11.22.3: solid, corner-attached natural masses. Keep a wide
 // cardinal cross in every affected cell so boundaries cannot sever the
 // authored centerline, create enclosed pockets or require a one-way hop.
 function borderMask(c,k,overlays){
  const out=new Uint8Array(CHUNK*CHUNK);
  if(borderProtected.has(k)||c.restriction||c.cutter||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute)return out;
  const adjacent=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
   const x=c.x+dx,y=c.y+dy;if(cellInside(x,y))adjacent.push({terrain:r.terrain[y*r.w+x],route:routeCells.has(key(x,y))});
  }
  const nearRoute=c.routeIds.length>0||adjacent.some(a=>a.route);
  if(!nearRoute)return out;
  const rocky=['rock','mountain','volcanic'].includes(c.terrain);
  const wooded=c.terrain==='forest'||c.terrain==='grass'&&adjacent.some(a=>a.terrain==='forest');
  const cliff=rocky||c.level>0&&['grass','snow'].includes(c.terrain)&&adjacent.some(a=>['rock','mountain'].includes(a.terrain));
  if(!wooded&&!cliff)return out;
  for(let corner=0;corner<4;corner++){
   const h=grassHash(c.x*4+corner+501,c.y-811);
   if(h%5===0)continue;
   const width=5+h%4,depth=5+(h>>>5)%4;
   for(let v=0;v<depth;v++){
    const span=width-Math.floor(v*(2+(h>>>11)%3)/depth);
    for(let u=0;u<span;u++){
     const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
     if(!overlays[i])out[i]=wooded?1:2;
    }
   }
  }
  return out;
 }
 // Phase 11.22.4: small directional drops on the sides of land routes.
 // Each strip has a clear one-tile approach/landing and a walk-around at
 // both ends. It never occupies the main centerline or authored stairs.
 const ledgeDirs=['N','E','S','W'];
 function ledgeMask(c,k,overlays,borders){
  const out=new Uint8Array(CHUNK*CHUNK);
  if(borderProtected.has(k)||c.restriction||c.cutter||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||!c.routeIds.length)return out;
  const land=['grass','forest','snow','rice','swamp','desert','beach'].includes(c.terrain)||c.terrain==='rock'&&c.routeIds.some(id=>routesById.get(id)?.type==='wilderness');
  if(!land||!c.routeIds.some(id=>['path','wilderness'].includes(routesById.get(id)?.type)))return out;
  const h=grassHash(c.x+1709,c.y-2411);if(h%3!==0)return out;
  // A three-tile strip parallel to the central corridor, never across it.
  // Coordinates keep the full bypass rectangle outside corner obstructions.
  const candidates=[[5,10,1,0],[17,10,1,0],[5,14,1,0],[17,14,1,0],[10,5,0,1],[10,17,0,1],[14,5,0,1],[14,17,0,1]];
  for(let j=0;j<candidates.length;j++){
   const [x,y,tx,ty]=candidates[(h+j)%candidates.length],nx=ty,ny=tx;
   let clear=true;
   for(let u=-1;u<=3;u++)for(let v=-1;v<=1;v++){
    const i=(y+ty*u+ny*v)*CHUNK+x+tx*u+nx*v;
    if(overlays[i]||borders[i])clear=false;
   }
   if(!clear)continue;
   const dir=tx?((h>>>8)&1?'N':'S'):((h>>>8)&1?'E':'W');
   for(let u=0;u<3;u++)out[(y+ty*u)*CHUNK+x+tx*u]=ledgeDirs.indexOf(dir)+1;
   break;
  }
  return out;
 }
 function chunk(cx,cy){
  if(!cellInside(cx,cy))return null;
  const k=key(cx,cy);if(cache.has(k)){const v=cache.get(k);cache.delete(k);cache.set(k,v);return v}
  const c=cell(cx,cy),tiles=new Uint8Array(CHUNK*CHUNK);
  // Terrain IDs are compact; bridge/path are overlays, not replacement biomes.
  tiles.fill(TYPES.indexOf(c.terrain));
  const overlays=new Uint8Array(CHUNK*CHUNK);
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++)overlays[y*CHUNK+x]=footprint(c,'bridge',x,y)?2:footprint(c,'path',x,y)?1:0;
  // Never expand the authored habitat or change collision, elevation or route metadata.
  const eligible=c.encounter==='land'&&c.terrain!=='water'&&!c.restriction&&!c.cutter&&!['stairs','cliff'].includes(c.elevationKind)
   &&(!['rock','mountain','volcanic'].includes(c.terrain)||c.terrain==='rock'&&c.routeIds.some(id=>routesById.get(id)?.type==='wilderness'));
  const landGrass=eligible?grassMask(cx,cy):new Uint8Array(CHUNK*CHUNK);
  const protectedCenter=protectedCenters.has(k),borders=borderMask(c,k,overlays),ledges=ledgeMask(c,k,overlays,borders);
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
   const i=y*CHUNK+x;
   if(ledges[i]||borders[i]||overlays[i]||protectedCenter&&Math.abs(x-12)<=6&&Math.abs(y-12)<=6)landGrass[i]=0;
  }
  const result={cx,cy,originX:cx*SIZE,originY:cy*SIZE,width:CHUNK,height:CHUNK,cell:c,tiles,overlays,landGrass,borders,ledges};
  cache.set(k,result);if(cache.size>maxChunks)cache.delete(cache.keys().next().value);return result;
 }
 function tile(x,y){
  if(!inside(x,y))return null;
  const ch=chunk(Math.floor(x/SIZE),Math.floor(y/SIZE)),c=ch.cell,o=ch.overlays[(y%SIZE)*SIZE+x%SIZE];
  return {...c,x,y,cellX:c.x,cellY:c.y,bridge:o===2,path:o===1,overlay:o===2?'bridge':o===1?'path':null,landGrass:ch.landGrass[(y%SIZE)*SIZE+x%SIZE]===1,naturalBorder:[null,'forest','cliff'][ch.borders[(y%SIZE)*SIZE+x%SIZE]],ledgeDirection:ledgeDirs[ch.ledges[(y%SIZE)*SIZE+x%SIZE]-1]||null};
 }
 function passable(t,cap={}){
  if(!t||t.naturalBorder||t.ledgeDirection||t.restriction==='boundary'||t.restriction==='land'||t.elevationKind==='cliff')return false;
  if(gateAt(t.cellX??t.x,t.cellY??t.y).some(g=>!(/admission$/i.test(g.name))&&!meets(g.requirement,cap)))return false;
  const routes=t.routeIds.map(id=>routesById.get(id)).filter(Boolean);
  // Shared junctions remain available when at least one surface route is open.
  if(routes.length&&!routes.some(a=>meets(a.requirement,cap)))return false;
  if(t.zone!==null&&(!Number.isInteger(cap.badges)||cap.badges<t.zone)&&t.zone>0)return false;
  if(t.cutter&&!meets('Vegetation cutter learned',cap))return false;
  if(t.bridge)return true;
  // Water restriction marks the swimming boundary, even for a mounted player.
  if(t.restriction==='water')return false;
  if(t.terrain==='water')return cap.waterCritter===true&&cap.saddle===true;
  if(t.terrain==='mountain'||t.terrain==='volcanic'||t.terrain==='rock'){
   const cx=t.cellX??t.x,cy=t.cellY??t.y;
   const mouth=caves.find(c=>c.ends.some(e=>e.x===cx&&e.y===cy));
   // Only the authored mouth cell is accessible, never the illustrated tunnel corridor.
   return t.path||t.terrain==='rock'&&routes.some(a=>a.type==='wilderness')||t.elevationKind==='stairs'||!!(mouth&&caveAllowed(mouth,cap));
  }
  return true;
 }
 function elevationStep(a,b,dx,dy){
  const al=a?.level??0,bl=b?.level??0;
  if(a?.kind==='cliff'||b?.kind==='cliff'||a?.elevationKind==='cliff'||b?.elevationKind==='cliff')return false;
  if(al===bl)return true;
  if(Math.abs(al-bl)!==1)return false;
  const uphill=bl>al,ux=uphill?dx:-dx,uy=uphill?dy:-dy;
  return [a,b].some(t=>(t?.kind||t?.elevationKind)==='stairs'&&DIR[t.direction]?.[0]===ux&&DIR[t.direction]?.[1]===uy);
 }
 // Coarse elevation is intentionally unchanged: these are local low drops.
 // Validate all three tiles, reject uphill/side entry and any gate bypass.
 function ledgeHop(a,m,b,dx,dy,cap={}){
  if(!a||!m||!b||Math.abs(dx)+Math.abs(dy)!==1||!Number.isInteger(dx)||!Number.isInteger(dy))return false;
  const dir=DIR[m.ledgeDirection];
  if(!dir||dir[0]!==dx||dir[1]!==dy||m.x!==a.x+dx||m.y!==a.y+dy||b.x!==m.x+dx||b.y!==m.y+dy)return false;
  if([a,m,b].some(t=>t.cellX!==m.cellX||t.cellY!==m.cellY||t.level!==m.level||t.terrain==='water'||t.overlay||t.connectorIds?.length||t.restriction||t.cutter||['stairs','cliff'].includes(t.elevationKind)))return false;
  return passable(a,cap)&&passable({...m,ledgeDirection:null},cap)&&passable(b,cap);
 }
 function canStep(x,y,nx,ny,cap={}){
  if(Math.abs(nx-x)+Math.abs(ny-y)!==1)return false;
  const a=tile(x,y),b=tile(nx,ny);
  if(!passable(a,cap)||!passable(b,cap))return false;
  return elevationStep(a,b,nx-x,ny-y);
 }
 function visibleChunks(x,y,viewW,viewH){
  if(![x,y,viewW,viewH].every(Number.isFinite)||viewW<=0||viewH<=0)throw Error('Invalid viewport');
  const out=[],x0=Math.max(0,Math.floor(x/SIZE)),y0=Math.max(0,Math.floor(y/SIZE)),x1=Math.min(r.w-1,Math.floor((x+viewW-1)/SIZE)),y1=Math.min(r.h-1,Math.floor((y+viewH-1)/SIZE));
  if(Math.max(0,x1-x0+1)*Math.max(0,y1-y0+1)>maxChunks)throw Error('Viewport exceeds chunk budget');
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++)out.push(chunk(cx,cy));return out;
 }
 return {meets,elevationStep,placeAccess,caveEntrance,caveExit,caves:()=>caves.map(c=>({...c,ends:c.ends.map(e=>({...e}))})),width:w,height:h,cellSize:SIZE,chunkSize:CHUNK,terrainTypes:TYPES.slice(),cell,tile,chunk,canStep,ledgeHop,passable,visibleChunks,cacheSize:()=>cache.size,clearCache:()=>cache.clear()};
}
root.CRITTERS_HOSHINO_TERRAIN={create};
})(typeof window==='undefined'?globalThis:window);
