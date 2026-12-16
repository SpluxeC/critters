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
 function refreshGates(){gateCells.clear();for(const g of r.gates||[]){if(!cellInside(g.x,g.y))throw Error('Gate outside region '+g.name);const k=key(g.x,g.y);if(!gateCells.has(k))gateCells.set(k,[]);gateCells.get(k).push(g);}}
 refreshGates();
 function meets(requirement,cap={}){
  if(!requirement)return true;
  if(requirement.includes(' + ')&&requirement!=='Water Critter + saddle')return requirement.replaceAll('Water Critter + saddle','Water Critter and saddle').split(' + ').every(q=>meets(q==='Water Critter and saddle'?'Water Critter + saddle':q,cap));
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
 // Phase 11.22.14: derive uphill stair directions from actual consecutive
 // route cells, not nearby parallel segments or decorative tunnel polylines.
 const authoredRouteEdges=new Set(),routeStairDirections=new Map();
 const edgeKey=(ax,ay,bx,by)=>[key(ax,ay),key(bx,by)].sort().join('|');
 function recordRouteEdge(ax,ay,bx,by){
  if(Math.abs(bx-ax)+Math.abs(by-ay)!==1)return;
  authoredRouteEdges.add(edgeKey(ax,ay,bx,by));
  const a=r.elevation[key(ax,ay)],b=r.elevation[key(bx,by)],diff=(b?.level||0)-(a?.level||0);
  if(Math.abs(diff)!==1||a?.kind==='cliff'||b?.kind==='cliff')return;
  const dx=(bx-ax)*diff,dy=(by-ay)*diff,dir=Object.keys(DIR).find(d=>DIR[d][0]===dx&&DIR[d][1]===dy);
  for(const [k,e] of [[key(ax,ay),a],[key(bx,by),b]])if(e?.kind==='stairs'){
   if(!routeStairDirections.has(k))routeStairDirections.set(k,new Set());
   routeStairDirections.get(k).add(dir);
  }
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
   while(true){mark(x,y);if(x===ex&&y===ey)break;const ax=x,ay=y,e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}recordRouteEdge(ax,ay,x,y)}
  }
 }
 function cell(x,y){
  if(!cellInside(x,y))return null;
  const k=key(x,y),terrain=r.terrain[y*r.w+x],authoredElevation=r.elevation[k],restriction=r.restrictions[k]||null,routes=routeCells.get(k)||[];
  // Route 64 approaches the Route 65 cave from the north: ascending is south.
  // Preserve the authored heights and correct only the two reversed stairs.
  const directions=routeStairDirections.get(k);
  const corrected=authoredElevation?.kind==='stairs'&&directions?.size===1?[...directions][0]:authoredElevation?.direction;
  const e=x===151&&(y===31||y===32)&&authoredElevation?.kind==='stairs'?{...authoredElevation,direction:'S'}:authoredElevation?.kind==='stairs'?{...authoredElevation,direction:corrected}:authoredElevation;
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
 // Phase 11.22.5: authored opening-route motif sequence at actual planner cells.
 // Each motif uses the 25-tile coordinate system and retains a clear seam
 // cross. No changes to route IDs, source habitat authorizations or gates.
 const openingDesign=new Map([
  ['24,91','avenue'],['24,92','gateway'],
  ['24,93','entryMeadow'],['24,94','fork'],['25,94','grassBend'],['26,94','grove'],['27,94','grassBend'],
  ['27,95','ledgeSouth'],['27,96','fork'],['26,96','meadow'],['25,96','grassBend'],['24,96','grove'],['23,96','meadow'],['22,96','grassBend'],
  ['21,96','fork'],['21,97','grove'],['21,98','ledgeSouth'],['21,99','fork'],['20,99','grassBend'],['20,100','grove'],
  ['20,101','fork'],['21,101','meadow'],['22,101','trainerClearing'],['23,101','fork'],['23,100','ledgeNorth'],['23,99','grove'],
  ['23,98','fork'],['24,98','meadow'],['25,98','grassBend'],['26,98','caveApproach'],['26,99','caveApproach'],['26,100','meadow'],
  ['26,101','grove'],['26,102','ledgeSouth'],['26,103','fork'],['27,103','grassBend'],['28,103','fork'],['28,104','grove'],['28,105','meadow'],['28,106','ledgeSouth'],['28,107','grassBend'],['28,108','gateway'],
  ['33,106','avenue'],['33,107','roadBend'],['33,108','roadBend'],['32,108','roadGrove'],['31,108','roadMeadow'],['30,108','roadBend'],
  ['30,109','roadBend'],['29,109','roadGrove'],['28,109','gateway'],['27,109','roadMeadow'],['26,109','roadGrove'],['25,109','roadBend'],
  ['24,109','roadBend'],['24,110','roadBend'],['23,110','roadGrove'],['22,110','roadMeadow'],['21,110','gateway'],['20,110','gateway'],
  ['20,118','gateway'],['20,119','roadGrove'],['20,120','roadBend'],['21,120','roadMeadow'],['22,120','roadGrove'],['23,120','roadBend'],
  ['24,120','roadMeadow'],['25,120','roadGrove'],['26,120','roadBend'],['27,120','roadBend'],['27,121','gateway'],['27,122','roadGrove'],['27,123','gateway'],
  ['27,98','caveMouth'],['32,100','caveMouth'],['33,100','hiddenGateway'],['34,100','hiddenGrove'],['35,100','hiddenBend'],['35,99','trainerClearing'],['35,98','hiddenBend'],['36,98','hiddenGrove'],['37,98','hiddenGateway'],['37,97','ruinsClearing']
 ]);
 function openingRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const motif=openingDesign.get(k);if(!motif)return null;
  if(c.restriction||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||!['grass','forest'].includes(c.terrain))return null;
  // Marker cells retain generous clearance; gate/cutter flags are never removed.
  const protectedCell=borderProtected.has(k),marker=protectedCenters.has(k);
  borders.fill(0);ledges.fill(0);
  if(eligible)grass.fill(0);
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  const tree=(x,y,i)=>{if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16)&&!marker)borders[i]=1;};
  const patch=(x0,y0,x1,y1,flip=0)=>{
   if(!eligible)return;
   rect(x0,y0,x1,y1,(x,y,i)=>{
    if(overlays[i]||borders[i]||marker&&Math.abs(x-12)<=6&&Math.abs(y-12)<=6)return;
    if((x===x0&&y===y0)||(x===x1&&y===y1)||(flip&&x===x1&&y===y0))return;
    grass[i]=1;
   });
  };
  // Deliberate varied corner outlines; cross and all authored overlays stay clear.
  if(!protectedCell||!marker){
   const shapes={
    avenue:[[0,0,5,7],[19,0,24,7],[0,17,5,24],[19,17,24,24]],
    gateway:[[0,0,6,7],[18,17,24,24]],
    fork:[[0,0,7,5],[18,0,24,6],[0,18,5,24]],
    grove:[[0,0,7,7],[17,0,24,7],[0,17,7,24],[17,17,24,24]],
    grassBend:[[0,0,7,7],[17,17,24,24]],
    meadow:[[0,0,4,5],[20,19,24,24]],
    roadBend:[[0,0,7,7],[17,17,24,24]],
    roadGrove:[[0,0,7,7],[17,0,24,7],[0,17,7,24]],
    roadMeadow:[[0,0,5,5],[19,18,24,24]],
    hiddenGateway:[[0,0,7,7],[17,17,24,24]],
    hiddenGrove:[[0,0,7,7],[17,0,24,7],[0,17,7,24],[17,17,24,24]],
    hiddenBend:[[0,0,7,6],[17,17,24,24]],
    ledgeSouth:[[0,0,7,7],[17,17,24,24]],
    ledgeNorth:[[17,0,24,7],[0,17,7,24]],
    caveApproach:[[0,0,6,6],[19,17,24,24]]
   };
   // Keep exact marker/patrol cells clear; neighboring cells may frame
   // the route, but the central cross and all path overlays stay intact.
   const patrolCell=(r.npcs||[]).some(n=>(n.patrol||[]).some(p=>p.x===c.x&&p.y===c.y));
   if(!marker&&!patrolCell)for(const shape of shapes[motif]||[])rect(...shape,tree);
   // Continuous side walls along non-route-facing edges. Leave a gap at
   // the middle of each seam and preserve a broad walking alternative.
   if(!protectedCell&&['grove','hiddenGrove','hiddenBend','roadGrove','grassBend'].includes(motif)){
    if(!routeCells.has(key(c.x-1,c.y)))rect(0,4,3,20,(x,y,i)=>{if(!overlays[i]&&(y<10||y>14))borders[i]=1;});
    if(!routeCells.has(key(c.x+1,c.y)))rect(21,4,24,20,(x,y,i)=>{if(!overlays[i]&&(y<10||y>14))borders[i]=1;});
    if(!routeCells.has(key(c.x,c.y-1)))rect(4,0,20,3,(x,y,i)=>{if(!overlays[i]&&(x<10||x>14))borders[i]=1;});
    if(!routeCells.has(key(c.x,c.y+1)))rect(4,21,20,24,(x,y,i)=>{if(!overlays[i]&&(x<10||x>14))borders[i]=1;});
   }
  }
  if(motif==='caveMouth'){
   // Rock wings frame the portal while the center/arrival lane stays clear.
   // These authored portal cells retain their existing cutter checks.
   for(const r of [[3,3,7,7],[17,3,21,7]])rect(...r,(x,y,i)=>{if(!overlays[i])borders[i]=2;});
  }
  if(['entryMeadow','meadow','trainerClearing','gateway'].includes(motif)){
   patch(2,9,8,13,1);patch(17,16,22,21);patch(10,3,14,6);
  }else if(['fork','grassBend','grove','hiddenGrove','hiddenBend','hiddenGateway'].includes(motif)){
   patch(7,2,15,8,1);patch(3,10,10,15);patch(14,14,22,19,1);patch(8,20,14,24);
   if(motif==='grassBend')patch(9,10,16,14,1);
  }else if(motif==='ledgeSouth'||motif==='ledgeNorth'){
   patch(3,9,9,15);patch(15,12,22,19,1);
   if(!protectedCell&&!c.cutter){
    const dir=motif==='ledgeSouth'?'S':'N',y=10,x=5;
    let clear=true;rect(x-1,y-1,x+3,y+1,(a,b,i)=>{if(overlays[i]||borders[i])clear=false;});
    if(clear)for(let u=0;u<3;u++)ledges[y*CHUNK+x+u]=ledgeDirs.indexOf(dir)+1;
   }
  }else if(motif==='caveApproach')patch(2,10,7,13);
  // Road motifs retain the original connected path core, with short, irregular
  // shoulder flares instead of changing the baked route geometry.
  if(c.path&&!protectedCell&&['avenue','roadBend','roadGrove','roadMeadow','gateway'].includes(motif)){
   const north=routeCells.has(key(c.x,c.y-1)),south=routeCells.has(key(c.x,c.y+1));
   const east=routeCells.has(key(c.x+1,c.y)),west=routeCells.has(key(c.x-1,c.y));
   if(north||south)rect(9,8,15,16,(x,y,i)=>{if(!borders[i]&&(y>=10&&y<=14||x===10||x===14))overlays[i]=1;});
   if(east||west)rect(8,9,16,15,(x,y,i)=>{if(!borders[i]&&(x>=10&&x<=14||y===10||y===14))overlays[i]=1;});
  }
  return motif;
 }
 // Phase 11.22.6: southern forest and coast, Routes 6–19.
 // Route-specific profiles follow the authored raster, not a second world map.
 // Each sequence alternates enclosed sections and clearings; local turns rotate
 // the shoulders. Water and bridge footprints never receive new obstacles.
 const southernProfiles={
  'Route 6':['southAvenue','southGrove','southBend','southPocket','southGrove'],
  'Route 7':['terraceGrove','terraceGrass','terraceLedge','terraceFork','terraceGrass'],
  'Route 8':['saddleChannel'],
  'Route 9':['ridgePassage','ridgeGrass','ridgeGrove','ridgeFork'],
  'Route 10':['reedbankRoad','terraceRoad','reedbankClearing'],
  'Route 11':['meadowRoad','meadowPocket','forestTransition'],
  'Route 12':['riverBridge'],
  'Route 13':['forestCorridor','forestMeadow','forestReturn','forestBend'],
  'Route 14':['coastBridge'],
  'Route 15':['duneRoad','dunePocket','coastBend'],
  'Route 16':['cityBridge'],
  'Route 17':['gymPier'],
  'Route 18':['coastWoodland','coastGrove','woodlandBend','woodlandClearing'],
  'Route 19':['shoreRock','shorePocket','shoreBend','shoreMeadow']
 };
 const southernCells=new Map(),southernCounts=new Map();
 for(const [k,rs] of routeCells){
  for(const route of rs){
   const profile=southernProfiles[route.name];if(!profile)continue;
   const index=southernCounts.get(route.id)||0;southernCounts.set(route.id,index+1);
   // At shared junctions, favor the bridge/water geometry, then the first road.
   const old=southernCells.get(k);
   if(!old||['bridge','water'].includes(route.type))southernCells.set(k,{route,motif:profile[index%profile.length],index});
  }
 }
 // Route 8 has no dry tiles. Frame the banks on adjacent, unclaimed land
 // instead of filling the channel or moving its saddle-only crossing.
 for(const [k,d] of [...southernCells]){
  if(d.route.name!=='Route 8')continue;
  const [x,y]=k.split(',').map(Number);
  for(const [dx,dy] of Object.values(DIR)){
   const nx=x+dx,ny=y+dy,nk=key(nx,ny);
   if(cellInside(nx,ny)&&!routeCells.has(nk)&&!openingDesign.has(nk)&&['grass','forest','beach'].includes(r.terrain[ny*r.w+nx])&&!southernCells.has(nk))
    southernCells.set(nk,{route:d.route,motif:'saddleBank',index:d.index,bank:true});
  }
 }
 function southernRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=southernCells.get(k);if(!d)return null;
  const {route,motif,index}=d;
  if(c.restriction||c.cutter||borderProtected.has(k)||['stairs','cliff'].includes(c.elevationKind))return motif;
  if(c.terrain==='water'||c.waterRoute)return motif;
  if(!['grass','forest','beach'].includes(c.terrain))return motif;
  // Bridge landfalls retain the original footprint and never add a dry bypass.
  // All new blockers occupy the four corners; the nine-wide cross is clear.
  const bridge=c.bridge||route.type==='bridge';
  const neighbors=Object.values(DIR).map(([dx,dy])=>routeCells.has(key(c.x+dx,c.y+dy)));
  const vertical=neighbors[0]||neighbors[1],horizontal=neighbors[2]||neighbors[3];
  const turn=vertical&&horizontal;
  const coastal=['duneRoad','dunePocket','coastBend','shoreRock','shorePocket','shoreBend','shoreMeadow','coastWoodland','saddleBank','riverBridge','coastBridge','cityBridge','gymPier'].includes(motif);
  const clearing=/Pocket|Meadow|Clearing|Fork|Avenue|Grass/.test(motif);
  const wooded=c.terrain==='forest'||!coastal&&c.terrain==='grass';
  const rocky=c.terrain==='beach'||motif==='saddleBank'||motif==='shoreRock'||motif==='coastBridge'||c.level>0&&/terrace|ridge/.test(motif);
  const shape=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  borders.fill(0);ledges.fill(0);
  const seed=grassHash(c.x*17+index,c.y*13+index);
  for(let corner=0;corner<4;corner++){
   // Unequal, tapered masses with occasional open shoulders; bends have a
   // wider outside corner and alternating clearings instead of repeated boxes.
   if(clearing&&((corner+index)%3!==0)||bridge&&((corner+index)%2!==0))continue;
   const width=clearing?4+(seed>>>corner)%3:6+(seed>>>(corner*3))%3;
   const depth=turn?7+(corner+index)%2:width;
   const rock=rocky&&(!wooded||(corner+index)%3===0);
   for(let v=0;v<depth;v++){
    const span=width-Math.floor(v*(2+(corner+index)%2)/depth);
    for(let u=0;u<span;u++){
     const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
     if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=rock?2:1;
    }
   }
  }
  if(!bridge&&!clearing&&wooded){
   // Forest walls hug the unused sides of the route, taper into corner masses,
   // and leave the seam crossing unobstructed even at independently authored joins.
   const wall=(x,y,i)=>{if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=1;};
   if(!neighbors[3])shape(0,0,3,7,wall);
   if(!neighbors[2])shape(21,17,24,24,wall);
   if(!neighbors[0])shape(0,0,7,3,wall);
   if(!neighbors[1])shape(17,21,24,24,wall);
  }
  if(eligible&&!bridge){
   grass.fill(0);
   const patch=(x0,y0,x1,y1)=>shape(x0,y0,x1,y1,(x,y,i)=>{
    if(overlays[i]||borders[i]||x===x0&&y===y0||x===x1&&y===y1||((index&1)&&x===x1&&y===y0))return;
    grass[i]=1;
   });
   if(route.name==='Route 7'){
    patch(3,8,10,14);patch(14,14,21,19);patch(9,2,15,6);
    if(motif==='terraceGrass')patch(8,9,16,15);
    if(motif==='terraceFork')patch(8,19,16,24);
   }else if(route.name==='Route 9'){
    patch(2,9,8,16);patch(16,8,22,13);patch(9,17,15,22);
    if(motif==='ridgeGrass'||motif==='ridgeFork')patch(9,8,16,14);
   }else{
    // Never introduce encounter authorization on otherwise safe roads.
    patch(3,8,9,14);patch(15,15,21,20);
   }
  }
  if(!bridge&&c.path&&motif!=='dunePocket'){
   // Small road shoulders, not changes to the connected five-tile core.
   const widen=motif==='southBend'||motif==='forestBend'||motif==='coastBend'||motif==='shoreBend'||motif==='woodlandBend'||motif==='meadowPocket'||motif==='terraceRoad';
   if(widen){
    const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
    if(vertical)shape(index%2?9:15,10,index%2?9:15,14,shoulder);
    if(horizontal)shape(10,index%2?9:15,14,index%2?9:15,shoulder);
   }
  }
  if(!bridge&&(motif==='terraceLedge'||motif==='forestReturn')){
   // A side drop only; verify a full walk-around and legal approaches.
   const candidates=[[5,10,1,0],[17,14,1,0],[10,5,0,1],[14,17,0,1]];
   for(const [x,y,tx,ty] of candidates){
    let clear=true;
    for(let u=-1;u<=3;u++)for(let v=-1;v<=1;v++){
     const i=(y+ty*u+tx*v)*CHUNK+x+tx*u+ty*v;
     if(overlays[i]||borders[i])clear=false;
    }
    if(!clear)continue;
    const dir=tx?(index%2?'N':'S'):(index%2?'E':'W');
    for(let u=0;u<3;u++)ledges[(y+ty*u)*CHUNK+x+tx*u]=ledgeDirs.indexOf(dir)+1;
    break;
   }
  }
  return motif;
 }
 // Phase 11.22.7: eastern crossing, forest loop and Kirisawa wetlands.
 const easternProfiles={
  'Route 20':['easternChannel','openWater','easternChannel'],
  'Route 21':['shoreArrival','landingGrove','landingMeadow','landingBend'],
  'Route 22':['forestEntry','forestGrass','forestDrop','forestPocket','forestPassage'],
  'Route 23':['marshTransition','marshBend','marshGrove','marshPool'],
  'Route 24':['wetlandBank','wetlandBend','wetlandPool','kirisawaApproach']
 };
 const easternCells=new Map(),easternCounts=new Map();
 for(const [k,rs] of routeCells)for(const route of rs){
  const profile=easternProfiles[route.name];if(!profile)continue;
  const index=easternCounts.get(route.id)||0;easternCounts.set(route.id,index+1);
  if(!easternCells.has(k))easternCells.set(k,{route,motif:profile[index%profile.length],index});
 }
 // The aquatic route is unchanged; only unclaimed dry bank cells can be framed.
 for(const [k,d] of [...easternCells]){
  if(d.route.name!=='Route 20')continue;
  const [x,y]=k.split(',').map(Number);
  for(const [dx,dy] of Object.values(DIR)){
   const nx=x+dx,ny=y+dy,nk=key(nx,ny);
   if(cellInside(nx,ny)&&!routeCells.has(nk)&&!easternCells.has(nk)&&!southernCells.has(nk)&&['grass','beach','forest'].includes(r.terrain[ny*r.w+nx]))
    easternCells.set(nk,{route:d.route,motif:'easternBank',index:d.index});
  }
 }
 function easternRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=easternCells.get(k);if(!d)return null;
  const {route,index}=d;let {motif}=d;
  if(c.restriction||c.cutter||borderProtected.has(k)||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||c.terrain==='water')return motif;
  if(!['grass','forest','beach','swamp'].includes(c.terrain))return motif;
  const swamp=c.terrain==='swamp',wild=route.name==='Route 22';
  const n=routeCells.has(key(c.x,c.y-1)),s=routeCells.has(key(c.x,c.y+1)),e=routeCells.has(key(c.x+1,c.y)),w=routeCells.has(key(c.x-1,c.y));
  const vert=n&&s&&!e&&!w,horiz=e&&w&&!n&&!s;
  // Two specific straight forest passages get full-width grass bands.
  // Crossing the cell from its opposite seams cannot avoid grass, but the
  // regional loop still permits detours and optional exploration.
  const crossing=wild&&eligible&&((k==='136,128'&&vert)||(k==='141,127'&&vert)||(k==='140,129'&&horiz));
  if(crossing)motif='forestCrossing';
  borders.fill(0);ledges.fill(0);
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  const seed=grassHash(c.x*23+index,c.y*19-index);
  const open=/Arrival|Meadow|Pocket|Approach/.test(motif);
  for(let corner=0;corner<4;corner++){
   if(open&&(corner+index)%2)continue;
   const width=open?4+((seed>>>corner)%3):6+((seed>>>(corner*3))%3);
   const depth=5+((seed>>>(corner*4+3))%4);
   // Wetland pools are blocked visual detail, not new aquatic habitat.
   // Use the existing swamp biome underneath to keep legacy save recovery.
   const pool=swamp&&((corner+index)%3===0||motif.includes('Pool')&&(corner+index)%2===0);
   const kind=pool?3:motif==='easternBank'||c.level>0&&(corner+index)%2===0?2:1;
   for(let v=0;v<depth;v++){
    const span=width-Math.floor(Math.abs(v-(pool?Math.floor(depth/2):0))*2/depth);
    for(let u=0;u<span;u++){
     const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
     if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=kind;
    }
   }
  }
  if(wild&&!open&&!crossing){
   // Dense side walls leave a central passage and preserve every seam center.
   if(vert){
    rect(0,8,3,16,(x,y,i)=>{if(!overlays[i])borders[i]=1;});
    rect(21,8,24,16,(x,y,i)=>{if(!overlays[i])borders[i]=1;});
   }else if(horiz){
    rect(8,0,16,3,(x,y,i)=>{if(!overlays[i])borders[i]=1;});
    rect(8,21,16,24,(x,y,i)=>{if(!overlays[i])borders[i]=1;});
   }
  }
  if(eligible){
   grass.fill(0);
   const patch=(x0,y0,x1,y1)=>rect(x0,y0,x1,y1,(x,y,i)=>{
    if(!overlays[i]&&!borders[i]&&!(x===x0&&y===y0)&&!(x===x1&&y===y1))grass[i]=1;
   });
   patch(3,8,10,14);patch(14,14,21,20);patch(9,2,15,7);
   if(motif==='forestGrass'||motif==='forestPassage')patch(8,10,16,16);
   if(crossing){
    // Every passable tile in the cross-section is grass. Blockers remain solid.
    if(vert)rect(0,10,24,14,(x,y,i)=>{if(!borders[i]&&!overlays[i])grass[i]=1;});
    if(horiz)rect(10,0,14,24,(x,y,i)=>{if(!borders[i]&&!overlays[i])grass[i]=1;});
   }
  }
  if(c.path&&/Bend|Transition|Bank/.test(motif)){
   const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
   if(n||s)rect(index%2?9:15,10,index%2?9:15,14,shoulder);
   if(e||w)rect(10,index%2?9:15,14,index%2?9:15,shoulder);
  }
  if(wild&&!crossing&&motif==='forestDrop'){
   for(const [x,y,tx,ty] of [[5,10,1,0],[17,14,1,0],[10,5,0,1],[14,17,0,1]]){
    let clear=true;
    for(let u=-1;u<=3;u++)for(let v=-1;v<=1;v++){
     const i=(y+ty*u+tx*v)*CHUNK+x+tx*u+ty*v;if(overlays[i]||borders[i])clear=false;
    }
    if(!clear)continue;
    const dir=tx?(index%2?'N':'S'):(index%2?'E':'W');
    for(let u=0;u<3;u++)ledges[(y+ty*u)*CHUNK+x+tx*u]=ledgeDirs.indexOf(dir)+1;
    break;
   }
  }
  return motif;
 }
 // Phase 11.22.8: Ishimine woodland, switchbacks and rocky ridges.
 const mountainProfiles={
  'Route 25':['venomGrove','venomGrass','venomFork','venomClearing'],
  'Route 26':['woodlandSwitchback','woodlandPocket','rockSwitchback','cliffBend','ridgeShoulder'],
  'Route 27':['ishimineRidge','ishimineReturn','ishimineView','ishimineBend'],
  'Route 28':['badgeRidge','layeredCliff','mountainView','mountainBend'],
  'Route 29':['mineApproach','mineBend','mineClearing'],
  'Route 31':['tunnelApproach','tunnelRidge','tunnelClearing']
 };
 const mountainCells=new Map(),mountainCounts=new Map();
 for(const [k,rs] of routeCells)for(const route of rs){
  const profile=mountainProfiles[route.name];if(!profile)continue;
  const index=mountainCounts.get(route.id)||0;mountainCounts.set(route.id,index+1);
  if(!mountainCells.has(k))mountainCells.set(k,{route,motif:profile[index%profile.length],index});
 }
 function mountainRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=mountainCells.get(k);if(!d)return null;
  const {route,motif,index}=d;
  if(c.restriction||c.cutter||borderProtected.has(k)||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||!['grass','forest','rock','mountain'].includes(c.terrain))return motif;
  const rocky=['rock','mountain'].includes(c.terrain),open=/Clearing|Pocket|View|Fork/.test(motif);
  const n=routeCells.has(key(c.x,c.y-1)),s=routeCells.has(key(c.x,c.y+1)),e=routeCells.has(key(c.x+1,c.y)),w=routeCells.has(key(c.x-1,c.y));
  const seed=grassHash(c.x*31+index,c.y*23-index);
  borders.fill(0);ledges.fill(0);
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  // Staggered cliff shelves and tree masses outside the clear nine-tile cross.
  for(let corner=0;corner<4;corner++){
   if(open&&(corner+index)%3!==0)continue;
   const width=(open?4:6)+(seed>>>(corner*4))%3,depth=(open?4:6)+(seed>>>(corner*4+2))%3;
   const kind=rocky||c.level>0&&(corner+index)%3===0?2:1;
   for(let v=0;v<depth;v++)for(let u=0;u<width-Math.floor(v*2/depth);u++){
    const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
    if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=kind;
   }
  }
  if(eligible&&route.name==='Route 25'){
   grass.fill(0);
   const patch=(x0,y0,x1,y1)=>rect(x0,y0,x1,y1,(x,y,i)=>{
    if(!borders[i]&&!overlays[i]&&!(x===x0&&y===y0)&&!(x===x1&&y===y1))grass[i]=1;
   });
   patch(3,8,10,15);patch(15,13,22,19);
   if(motif==='venomGrass'||motif==='venomFork')patch(9,9,16,15);
   if(motif==='venomGrove')patch(9,2,15,6);
  }
  // Only explicit path overlays are walkable on rock. Add connected
  // shoulder/viewpoint pockets without touching the original route core.
  if(c.path){
   const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
   if(n||s)rect(index%2?7:15,10,index%2?9:17,14,shoulder);
   if(e||w)rect(10,index%2?7:15,14,index%2?9:17,shoulder);
   if(motif==='ishimineReturn'&&rocky){
    const side=index%2?1:-1,lo=side===1?15:7,hi=side===1?17:9,mid=side===1?16:8;
    rect(lo,9,hi,15,shoulder);
    // Optional low drop on a side spur, with both walk-around ends reserved.
    for(let y=11;y<=13;y++)ledges[y*CHUNK+mid]=ledgeDirs.indexOf(side===1?'E':'W')+1;
   }
  }
  return motif;
 }
 // Phase 11.22.9: volcanic foothills, high ridge, eastern descent and Aonagi.
 const volcanicProfiles={
  'Route 33':['highSwitchback','highDrop','highView','highCliff'],
  'Route 34':['ashTransition','ashBend','ashPocket','ashRidge'],
  'Route 35':['fireGateRidge','fireView','fireCliff'],
  'Route 37':['descentCliff','descentDrop','descentBend','descentLanding'],
  'Route 38':['easternBasin','basinChannel','openBasin'],
  'Route 39':['aonagiGrove','aonagiBend','aonagiClearing','aonagiPocket']
 };
 const volcanicCells=new Map(),volcanicCounts=new Map();
 for(const [k,rs] of routeCells)for(const route of rs){
  const profile=volcanicProfiles[route.name];if(!profile)continue;
  const index=volcanicCounts.get(route.id)||0;volcanicCounts.set(route.id,index+1);
  if(!volcanicCells.has(k)||route.type==='water')volcanicCells.set(k,{route,motif:profile[index%profile.length],index});
 }
 // Only unclaimed dry banks can receive basin border detail. Never alter water.
 for(const [k,d] of [...volcanicCells]){
  if(d.route.name!=='Route 38')continue;
  const [x,y]=k.split(',').map(Number);
  for(const [dx,dy] of Object.values(DIR)){
   const nx=x+dx,ny=y+dy,nk=key(nx,ny);
   if(cellInside(nx,ny)&&!routeCells.has(nk)&&!volcanicCells.has(nk)&&['rock','mountain','forest','grass','beach'].includes(r.terrain[ny*r.w+nx]))volcanicCells.set(nk,{route:d.route,motif:'basinBank',index:d.index});
  }
 }
 function volcanicRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=volcanicCells.get(k);if(!d)return null;
  const {route,motif,index}=d;
  if(c.restriction||c.cutter||borderProtected.has(k)||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||c.terrain==='water')return motif;
  if(!['forest','grass','beach','rock','mountain','volcanic'].includes(c.terrain))return motif;
  const rocky=['rock','mountain','volcanic'].includes(c.terrain),bank=motif==='basinBank',wooded=c.terrain==='forest'||c.terrain==='grass'&&!bank;
  const open=/View|Pocket|Clearing|Landing/.test(motif);
  const n=routeCells.has(key(c.x,c.y-1)),s=routeCells.has(key(c.x,c.y+1)),e=routeCells.has(key(c.x+1,c.y)),w=routeCells.has(key(c.x-1,c.y));
  const seed=grassHash(c.x*37+index,c.y*29-index);
  borders.fill(0);ledges.fill(0);
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  for(let corner=0;corner<4;corner++){
   if(open&&(corner+index)%3===1)continue;
   const width=(open?4:7)+(seed>>>(corner*4))%2,depth=(open?5:7)+(seed>>>(corner*4+2))%2;
   const kind=rocky||bank&&!wooded?2:1;
   for(let v=0;v<depth;v++)for(let u=0;u<width-Math.floor(v*(2+(corner+index)%2)/depth);u++){
    const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
    if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=kind;
   }
  }
  // Aonagi forest masses close unused shoulders while leaving the seam cross.
  if(route.name==='Route 39'&&!open){
   const wall=(x,y,i)=>{if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=1;};
   if(!n)rect(0,0,7,3,wall);if(!s)rect(17,21,24,24,wall);
   if(!w)rect(0,17,3,24,wall);if(!e)rect(21,0,24,7,wall);
  }
  // Connected shoulder flares do not replace the authored path core.
  if(c.path&&!bank){
   const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
   if(n||s)rect(index%2?7:15,10,index%2?9:17,14,shoulder);
   if(e||w)rect(10,index%2?7:15,14,index%2?9:17,shoulder);
   if(rocky&&['highDrop','descentDrop'].includes(motif)){
    const side=index%2?1:-1,lo=side===1?15:7,hi=side===1?17:9,mid=side===1?16:8;
    rect(lo,9,hi,15,shoulder);
    for(let y=11;y<=13;y++)ledges[y*CHUNK+mid]=ledgeDirs.indexOf(side===1?'E':'W')+1;
   }
  }
  return motif;
 }
 // Phase 11.22.10: elevated forest, glacier ridge, Yukimine and terrace descent.
 const alpineProfiles={
  'Route 40':['canopyPass','canopyGrass','canopyDrop','canopyFork','canopyClearing'],
  'Route 42':['alpinePass','alpineGrass','snowGrass','alpineFork'],
  'Route 43':['yukiminePines','snowBend','snowPocket','snowbankRoad'],
  'Route 44':['snowTerrace','snowDrop','snowView','snowRidge'],
  'Route 45':['terraceDescent','terraceBend','terracePocket','terraceRidge']
 };
 const alpineCells=new Map(),alpineCounts=new Map();
 for(const [k,rs] of routeCells)for(const route of rs){
  const profile=alpineProfiles[route.name];if(!profile)continue;
  const index=alpineCounts.get(route.id)||0;alpineCounts.set(route.id,index+1);
  // At the shared Route 42/44 junction, preserve the wilderness classification.
  if(!alpineCells.has(k)||route.type==='wilderness')alpineCells.set(k,{route,motif:profile[index%profile.length],index});
 }
 const alpineTrail=(c,x,y)=>c.terrain==='mountain'&&c.routeIds.some(id=>routesById.get(id)?.name==='Route 42')&&(Math.abs(x-12)<=4||Math.abs(y-12)<=4);
 function alpineRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=alpineCells.get(k);if(!d)return null;
  const {route,motif,index}=d;
  if(c.restriction||c.cutter||borderProtected.has(k)||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||!['forest','grass','mountain','rock','snow','rice'].includes(c.terrain))return motif;
  const rocky=['rock','mountain'].includes(c.terrain),snow=c.terrain==='snow',open=/Fork|Clearing|Pocket|View/.test(motif);
  const n=routeCells.has(key(c.x,c.y-1)),s=routeCells.has(key(c.x,c.y+1)),e=routeCells.has(key(c.x+1,c.y)),w=routeCells.has(key(c.x-1,c.y));
  const seed=grassHash(c.x*43+index,c.y*37-index);
  borders.fill(0);ledges.fill(0);
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  for(let corner=0;corner<4;corner++){
   if(open&&(corner+index)%3===1)continue;
   const width=(open?4:7)+(seed>>>(corner*4))%2,depth=(open?5:7)+(seed>>>(corner*4+2))%2;
   const kind=rocky||snow&&(corner+index)%3!==0||c.terrain==='rice'||c.level>0&&(corner+index)%4===0?2:1;
   for(let v=0;v<depth;v++)for(let u=0;u<width-Math.floor(v*(2+(corner+index)%2)/depth);u++){
    const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
    if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=kind;
   }
  }
  if(eligible&&['Route 40','Route 42'].includes(route.name)){
   grass.fill(0);
   const patch=(x0,y0,x1,y1)=>rect(x0,y0,x1,y1,(x,y,i)=>{
    if(borders[i]||overlays[i]||rocky&&!alpineTrail(c,x,y)||x===x0&&y===y0||x===x1&&y===y1)return;
    grass[i]=1;
   });
   if(route.name==='Route 40'){
    patch(3,8,11,15);patch(14,13,22,19);patch(9,2,15,6);
    if(motif==='canopyGrass'||motif==='canopyFork')patch(9,10,16,15);
   }else{
    patch(8,2,16,8);patch(2,9,10,15);patch(14,10,22,15);patch(9,17,15,22);
    if(motif==='snowGrass'||motif==='alpineGrass')patch(9,9,16,16);
   }
  }
  if(c.path){
   const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
   if(n||s)rect(index%2?8:15,10,index%2?9:16,14,shoulder);
   if(e||w)rect(10,index%2?8:15,14,index%2?9:16,shoulder);
  }
  // Non-path low drops on traversable forest/snow; preserve legal bypasses.
  if(!rocky&&['canopyDrop','snowDrop'].includes(motif)){
   for(const [x,y,tx,ty] of [[5,10,1,0],[17,14,1,0],[10,5,0,1],[14,17,0,1]]){
    let clear=true;
    for(let u=-1;u<=3;u++)for(let v=-1;v<=1;v++){
     const i=(y+ty*u+tx*v)*CHUNK+x+tx*u+ty*v;
     if(overlays[i]||borders[i])clear=false;
    }
    if(!clear)continue;
    const dir=tx?(index%2?'N':'S'):(index%2?'E':'W');
    for(let u=0;u<3;u++)ledges[(y+ty*u)*CHUNK+x+tx*u]=ledgeDirs.indexOf(dir)+1;
    break;
   }
  }
  return motif;
 }
 // Phase 11.22.11: terraced rice basins, Kazehara and the wind cave approach.
 const basinProfiles={
  'Route 46':['paddyTerrace','paddyIrrigation','paddyBend','paddyView'],
  'Route 47':['basinCrossing','basinLanding'],
  'Route 48':['basinShortcut','basinNarrows'],
  'Route 49':['fieldTerrace','fieldBend','fieldIrrigation','fieldView'],
  'Route 50':['kazeharaFields','kazeharaIrrigation','kazeharaBend','kazeharaView'],
  'Route 51':['returnChannel','returnLanding','returnBasin'],
  'Route 52':['windCaveApproach','windGrass','windGrassPocket','windClearing']
 };
 const basinCells=new Map(),basinCounts=new Map();
 for(const [k,rs] of routeCells)for(const route of rs){
  const profile=basinProfiles[route.name];if(!profile)continue;
  const index=basinCounts.get(route.id)||0;basinCounts.set(route.id,index+1);
  if(!basinCells.has(k))basinCells.set(k,{route,motif:profile[index%profile.length],index});
 }
 // Banks are only on unclaimed dry cells adjoining authored swim routes.
 // Never redraw a water cell or open a shortcut across the existing boundary.
 for(const [k,d] of [...basinCells]){
  if(d.route.type!=='water')continue;
  const [x,y]=k.split(',').map(Number);
  for(const [dx,dy] of Object.values(DIR)){
   const nx=x+dx,ny=y+dy,nk=key(nx,ny);
   if(cellInside(nx,ny)&&!routeCells.has(nk)&&!basinCells.has(nk)&&['grass','rice','rock','forest','beach','mountain'].includes(r.terrain[ny*r.w+nx]))
    basinCells.set(nk,{route:d.route,motif:'riceBasinBank',index:d.index});
  }
 }
 // The wind cave approach's actors reserve whole cells. Its two encounter
 // cells may still use asymmetric verge grass outside the central 13x13.
 // Frame the approach from unclaimed flanks, never the portal/actor cells.
 for(const [k,d] of [...basinCells]){
  if(d.route.name!=='Route 52')continue;
  const [x,y]=k.split(',').map(Number);
  for(const dx of [-2,2]){
   const nx=x+dx,nk=key(nx,y);
   if(cellInside(nx,y)&&!routeCells.has(nk)&&!basinCells.has(nk)&&['grass','rock','forest','mountain'].includes(r.terrain[y*r.w+nx]))
    basinCells.set(nk,{route:d.route,motif:'windCaveFlank',index:d.index});
  }
 }
 function basinRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=basinCells.get(k);if(!d)return null;
  const {route,motif,index}=d;
  if(c.restriction||c.cutter||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||c.terrain==='water')return motif;
  if(borderProtected.has(k)){
   if(eligible&&route.name==='Route 52'&&motif!=='windCaveFlank'){
    grass.fill(0);
    for(const [x0,y0,x1,y1] of (index%2?[[2,3,5,14],[19,11,23,20]]:[[2,8,5,20],[19,3,22,14]]))
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(!(x===x0&&y===y0)&&!(x===x1&&y===y1))grass[y*CHUNK+x]=1;
   }
   return motif;
  }
  const bank=motif==='riceBasinBank',rice=c.terrain==='rice',open=/View|Clearing|Pocket/.test(motif);
  const flank=motif==='windCaveFlank';
  if(!bank&&!flank&&!['grass','rice'].includes(c.terrain))return motif;
  const seed=grassHash(c.x*41+index,c.y*31-index);
  const n=routeCells.has(key(c.x,c.y-1)),s=routeCells.has(key(c.x,c.y+1)),e=routeCells.has(key(c.x+1,c.y)),w=routeCells.has(key(c.x-1,c.y));
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  borders.fill(0);ledges.fill(0);
  for(let corner=0;corner<4;corner++){
   if(open&&(corner+index)%3===1)continue;
   const width=(open?4:6)+(seed>>>(corner*4))%3,depth=(open?4:6)+(seed>>>(corner*4+2))%2;
   const waterFacing=(dx,dy)=>cellInside(c.x+dx,c.y+dy)&&r.terrain[(c.y+dy)*r.w+c.x+dx]==='water';
   if(bank&&!waterFacing(corner&1?1:-1,0)&&!waterFacing(0,corner&2?1:-1))continue;
   const kind=rice||flank||bank&&c.terrain!=='forest'||c.level>0&&(corner+index)%3===0?2:1;
   for(let v=0;v<depth;v++)for(let u=0;u<width-Math.floor(v*2/depth);u++){
    const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
    if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=kind;
   }
  }
  // Shallow irrigation pools are decorative collision borders, not swim habitat.
  // Inset one small channel within a rice corner, leaving the seam cross free.
  if(rice&&!bank&&/Irrigation/.test(motif)){
   const flip=index%2===1;
   rect(flip?18:2,2,flip?22:6,5,(x,y,i)=>{if(!overlays[i])borders[i]=3;});
  }
  if(c.path&&!bank){
   const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
   if(n||s)rect(index%2?7:15,10,index%2?9:17,14,shoulder);
   if(e||w)rect(10,index%2?7:15,14,index%2?9:17,shoulder);
  }
  if(eligible&&!flank&&route.name==='Route 52'){
   grass.fill(0);
   const patch=(x0,y0,x1,y1)=>rect(x0,y0,x1,y1,(x,y,i)=>{
    if(!borders[i]&&!overlays[i]&&!(x===x0&&y===y0)&&!(x===x1&&y===y1))grass[i]=1;
   });
   patch(3,8,11,15);patch(14,13,22,19);
   if(motif==='windGrass'||motif==='windGrassPocket')patch(9,2,15,7);
  }
  return motif;
 }
 // Phase 11.22.12: ancient desert and the final Ascension Pass.
 const summitProfiles={
  'Route 54':['ancientRock','ancientGrass','ancientNarrows','ancientPocket'],
  'Route 55':['desertRidge','desertDunes','desertBend','desertView'],
  'Ascension Pass':['summitCliff','summitDrop','summitBend','summitView','summitRidge']
 };
 const summitCells=new Map(),summitCounts=new Map();
 for(const [k,rs] of routeCells)for(const route of rs){
  const profile=summitProfiles[route.name.trim()];if(!profile)continue;
  const index=summitCounts.get(route.id)||0;summitCounts.set(route.id,index+1);
  if(!summitCells.has(k))summitCells.set(k,{route,motif:profile[index%profile.length],index});
 }
 function summitRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=summitCells.get(k);if(!d)return null;
  const {route,motif,index}=d;
  if(c.restriction||c.cutter||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||!['rock','desert','grass'].includes(c.terrain))return motif;
  const ancient=route.name==='Route 54',summit=route.name.trim()==='Ascension Pass',open=/Pocket|View/.test(motif);
  const protectedCell=borderProtected.has(k);
  const seed=grassHash(c.x*47+index,c.y*41-index);
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  if(!protectedCell){
   borders.fill(0);ledges.fill(0);
   for(let corner=0;corner<4;corner++){
    if(open&&(corner+index)%3===0)continue;
    const width=(open?5:7)+(seed>>>(corner*4))%3,depth=(open?4:7)+(seed>>>(corner*4+2))%2;
    const kind=c.terrain==='grass'&&!summit&&(corner+index)%3===0?1:2;
    for(let v=0;v<depth;v++)for(let u=0;u<width-Math.floor(v*(2+(corner+index)%3)/depth);u++){
     const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
     if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=kind;
    }
   }
   if(c.path){
    const n=routeCells.has(key(c.x,c.y-1)),s=routeCells.has(key(c.x,c.y+1)),e=routeCells.has(key(c.x+1,c.y)),w=routeCells.has(key(c.x-1,c.y));
    const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
    if(n||s)rect(index%2?7:15,10,index%2?9:17,14,shoulder);
    if(e||w)rect(10,index%2?7:15,14,index%2?9:17,shoulder);
   }
   // Low drops never occupy the road or an authored stair. Both ends have
   // an ordinary walking bypass, and ledgeHop still checks all route gates.
   if(summit&&motif==='summitDrop'&&c.terrain!=='rock'){
    for(const [x,y,tx,ty] of [[5,10,1,0],[17,14,1,0],[10,5,0,1],[14,17,0,1],[5,14,1,0],[14,5,0,1]]){
     let clear=true;
     for(let u=-1;u<=3;u++)for(let v=-1;v<=1;v++){
      const i=(y+ty*u+tx*v)*CHUNK+x+tx*u+ty*v;
      if(overlays[i]||borders[i])clear=false;
     }
     if(!clear)continue;
     const dir=tx?(index%2?'N':'S'):(index%2?'E':'W');
     for(let u=0;u<3;u++)ledges[(y+ty*u)*CHUNK+x+tx*u]=ledgeDirs.indexOf(dir)+1;
     break;
    }
   }
  }
  if(ancient&&eligible){
   grass.fill(0);
   const patch=(x0,y0,x1,y1)=>rect(x0,y0,x1,y1,(x,y,i)=>{
    if(!borders[i]&&!overlays[i]&&!(x===x0&&y===y0)&&!(x===x1&&y===y1))grass[i]=1;
   });
   if(protectedCell){
    patch(2,5,5,15);patch(19,11,23,20);
   }else{
    patch(3,8,11,15);patch(14,13,22,19);patch(9,2,15,6);
    if(motif==='ancientGrass'||motif==='ancientNarrows')patch(9,10,16,15);
   }
  }
  return motif;
 }
 // Phase 11.22.13: optional coastal branches and legendary sanctuary approaches.
 const sanctuaryProfiles={
  'Route 57':['homesteadGrove','homesteadMeadow','homesteadBend','homesteadClearing'],
  'Route 58':['westernSwim','westernNarrows','westernLanding'],
  'Route 59':['rockLanding','rockGrass','rockApproach'],
  'Route 60':['sanctuaryGrove','sanctuaryMarsh','sanctuaryGrass','sanctuaryClearing'],
  'Route 60 channel bridge':['sanctuaryBridge'],
  'Route 61':['sanctuaryRidge','sanctuarySwitchback','sanctuaryView'],
  'Route 62':['ancientSpur','ancientSpurGrass','ancientSpurPocket'],
  'Route 63':['islandSwim','islandChannel','islandLanding'],
  'Route 64':['islandBeach','islandDunes','islandCaveApproach']
 };
 const sanctuaryCells=new Map(),sanctuaryCounts=new Map();
 for(const [k,rs] of routeCells)for(const route of rs){
  const profile=sanctuaryProfiles[route.name];if(!profile)continue;
  const index=sanctuaryCounts.get(route.id)||0;sanctuaryCounts.set(route.id,index+1);
  if(!sanctuaryCells.has(k)||route.type==='bridge')sanctuaryCells.set(k,{route,motif:profile[index%profile.length],index});
 }
 // Frame swim routes from dry, unclaimed shore cells only. Never fill water
 // or alter a walking bridge, the authored water boundary or swimming gates.
 for(const [k,d] of [...sanctuaryCells]){
  if(d.route.type!=='water')continue;
  const [x,y]=k.split(',').map(Number);
  for(const [dx,dy] of Object.values(DIR)){
   const nx=x+dx,ny=y+dy,nk=key(nx,ny);
   if(cellInside(nx,ny)&&!routeCells.has(nk)&&!sanctuaryCells.has(nk)&&['grass','forest','beach','rock','desert','mountain'].includes(r.terrain[ny*r.w+nx]))
    sanctuaryCells.set(nk,{route:d.route,motif:d.route.name==='Route 58'?'westernBank':'islandBank',index:d.index,bank:true});
  }
 }
 function sanctuaryRouteDetail(c,k,overlays,grass,borders,ledges,eligible){
  const d=sanctuaryCells.get(k);if(!d)return null;
  const {route,motif,index,bank}=d;
  if(c.restriction||c.cutter||['stairs','cliff'].includes(c.elevationKind)||c.bridge||c.waterRoute||c.terrain==='water')return motif;
  const protectedCell=borderProtected.has(k),open=/Meadow|Clearing|Pocket|View|Landing/.test(motif);
  const rocky=['rock','mountain','desert','beach'].includes(c.terrain);
  const seed=grassHash(c.x*53+index,c.y*43-index);
  const rect=(x0,y0,x1,y1,fn)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)fn(x,y,y*CHUNK+x);};
  if(!protectedCell){
   borders.fill(0);ledges.fill(0);
   const waterFacing=(dx,dy)=>cellInside(c.x+dx,c.y+dy)&&r.terrain[(c.y+dy)*r.w+c.x+dx]==='water';
   for(let corner=0;corner<4;corner++){
    if(open&&(corner+index)%3===0)continue;
    if(bank&&!waterFacing(corner&1?1:-1,0)&&!waterFacing(0,corner&2?1:-1))continue;
    const width=(open?4:7)+(seed>>>(corner*4))%3,depth=(open?4:6)+(seed>>>(corner*4+2))%3;
    const kind=rocky||bank&&c.terrain!=='forest'||c.level>0&&(corner+index)%3===0?2:1;
    for(let v=0;v<depth;v++)for(let u=0;u<width-Math.floor(v*(2+(corner+index)%2)/depth);u++){
     const x=corner&1?24-u:u,y=corner&2?24-v:v,i=y*CHUNK+x;
     if(!overlays[i]&&(x<8||x>16)&&(y<8||y>16))borders[i]=kind;
    }
   }
   // Inset, blocked marsh pools are scenery, not added aquatic encounters.
   if(!bank&&c.terrain==='swamp'&&motif==='sanctuaryMarsh'){
    const x0=index%2?18:2;
    rect(x0,18,x0+4,22,(x,y,i)=>{if(!overlays[i])borders[i]=3;});
   }
   if(c.path&&!bank){
    const shoulder=(x,y,i)=>{if(!borders[i]&&!overlays[i])overlays[i]=1;};
    if(routeCells.has(key(c.x,c.y-1))||routeCells.has(key(c.x,c.y+1)))rect(index%2?7:15,10,index%2?9:17,14,shoulder);
    if(routeCells.has(key(c.x-1,c.y))||routeCells.has(key(c.x+1,c.y)))rect(10,index%2?7:15,14,index%2?9:17,shoulder);
   }
   // Preserve the established legal optional ledge generator on land.
   if(!bank&&['Route 57','Route 60','Route 62'].includes(route.name))ledges.set(ledgeMask(c,k,overlays,borders));
  }
  if(!bank&&eligible&&['Route 57','Route 59','Route 60','Route 62'].includes(route.name)){
   grass.fill(0);
   const patch=(x0,y0,x1,y1)=>rect(x0,y0,x1,y1,(x,y,i)=>{
    if(!overlays[i]&&!borders[i]&&!ledges[i]&&!(x===x0&&y===y0)&&!(x===x1&&y===y1))grass[i]=1;
   });
   if(protectedCell){patch(2,5,5,15);patch(19,11,23,20);}
   else if(index%2){patch(3,8,11,15);patch(14,13,22,19);patch(9,2,15,6);}
   else{patch(3,13,10,20);patch(14,5,22,12);patch(9,17,15,23);}
   if(!protectedCell&&/Grass/.test(motif))patch(9,9,16,15);
  }
  return motif;
 }
 // Phase 11.27.3: connected forest walls frame the authored route network.
 // Keep the broad protected marker zones, special motifs, and every original
 // route-facing seam. Only ADD obstacles; never clear an authored boundary.
 function forestCorridor(c,k,overlays,grass,borders,ledges,motif){
  if(!['grass','forest'].includes(c.terrain)||borderProtected.has(k)||c.restriction||c.cutter||c.bridge||c.waterRoute||['stairs','cliff'].includes(c.elevationKind))return;
  if(!c.routeIds.some(id=>['path','wilderness'].includes(routesById.get(id)?.type)))return;
  // Retain the designed one-way shortcut cells and their full landing areas.
  if(ledges.some(Boolean))return;
  const adjacent=(dx,dy)=>routeCells.has(key(c.x+dx,c.y+dy))||protectedCenters.has(key(c.x+dx,c.y+dy));
  const west=adjacent(-1,0),east=adjacent(1,0),north=adjacent(0,-1),south=adjacent(0,1);
  // Diagonal authored connections have no cardinal seam in the planner.
  // Preserve the old access pattern rather than risk severing these routes.
  if([[-1,-1],[1,-1],[-1,1],[1,1]].some(([dx,dy])=>adjacent(dx,dy)&&!adjacent(dx,0)&&!adjacent(0,dy)))return;
  const seed=grassHash(c.x+812,c.y-349),clearing=/meadow|clearing|fork|gateway|camp|junction/i.test(motif||'')||seed%7===0;
  const half=clearing?5:2;
  const standards=root.CRITTERS_BOUNDARY_STANDARDS;
  if(standards&&!standards.validWidth(clearing?'clearing':'main',half*2+1))return;
  const open=new Uint8Array(CHUNK*CHUNK),next=borders.slice();
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
   const i=y*CHUNK+x,dx=x-12,dy=y-12;
   const center=Math.abs(dx)<=half&&Math.abs(dy)<=half;
   const arm=Math.abs(dy)<=2&&(dx<0?west:east)||Math.abs(dx)<=2&&(dy<0?north:south);
   // Wilderness uses unpaved corridors. Keep adjacent authored habitat
   // patches inside clearings and along the route, not behind solid trees.
   const verge=!!grass[i]&&((Math.abs(dx)<=3&&(dy<0?north:south))||(Math.abs(dy)<=3&&(dx<0?west:east)));
   open[i]=Number(center||arm||verge||overlays[i]);
   if(!open[i]&&!next[i]&&(!standards||standards.mayPlace(c,{mainCorridor:false})))next[i]=1;
  }
  // Never discard the final encounter patch in an authored land habitat.
  if(grass.some(Boolean)&&!grass.some((v,i)=>v&&!next[i]&&!overlays[i]))return;
  const center={x:12,y:12},ends=[[west,0,12],[east,24,12],[north,12,0],[south,12,24]].filter(a=>a[0]).map(a=>({x:a[1],y:a[2]}));
  if(standards&&standards.reviewMask({width:CHUNK,height:CHUNK,blocked:next,protectedCells:[center,...ends],connections:ends.map(p=>[center,p])}).length)return;
  // Independently preserve centerline even when tests load terrain standalone.
  if(next[12*CHUNK+12]||ends.some(p=>next[p.y*CHUNK+p.x]))return;
  borders.set(next);
 }
 // Phase 11.27.4: continuous cliff masses around rocky routes and alpine trails.
 // Do not alter elevation levels, stair directions, route overlays or cave mouths.
 function mountainCorridor(c,k,overlays,grass,borders,ledges,motif){
  const rocky=['mountain','rock'].includes(c.terrain),alpine=c.terrain==='snow'&&c.routeIds.some(id=>routesById.get(id)?.name==='Route 42');
  if(!rocky&&!alpine||borderProtected.has(k)||c.restriction||c.cutter||c.bridge||c.waterRoute||['stairs','cliff'].includes(c.elevationKind)||ledges.some(Boolean))return false;
  if(!c.routeIds.some(id=>['path','wilderness'].includes(routesById.get(id)?.type)))return false;
  const adjacent=(dx,dy)=>routeCells.has(key(c.x+dx,c.y+dy))||protectedCenters.has(key(c.x+dx,c.y+dy));
  if([[-1,-1],[1,-1],[-1,1],[1,1]].some(([dx,dy])=>adjacent(dx,dy)&&!adjacent(dx,0)&&!adjacent(0,dy)))return false;
  const west=adjacent(-1,0),east=adjacent(1,0),north=adjacent(0,-1),south=adjacent(0,1);
  const seed=grassHash(c.x+1901,c.y-731),clearing=/view|pocket|clearing|fork/i.test(motif||'')||seed%9===0,half=clearing?4:2;
  const standards=root.CRITTERS_BOUNDARY_STANDARDS;
  if(standards&&!standards.validWidth(clearing?'clearing':'main',2*half+1))return false;
  const next=borders.slice();
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
   const i=y*CHUNK+x,dx=x-12,dy=y-12;
   // The five-tile core joins every existing cardinal route seam. Wider
   // shoulders are deliberate viewpoints, never new passability on rock.
   const center=Math.abs(dx)<=half&&Math.abs(dy)<=half;
   const arm=Math.abs(dy)<=2&&(dx<0?west:east)||Math.abs(dx)<=2&&(dy<0?north:south);
   const habitat=grass[i]&&(Math.abs(dx)<=3&&(dy<0?north:south)||Math.abs(dy)<=3&&(dx<0?west:east));
   if(center||arm||habitat||overlays[i]||next[i])continue;
   if(!standards||standards.mayPlace(c,{}))next[i]=2;
  }
  if(grass.some(Boolean)&&!grass.some((v,i)=>v&&!next[i]&&!overlays[i]))return false;
  const center={x:12,y:12},ends=[[west,0,12],[east,24,12],[north,12,0],[south,12,24]].filter(a=>a[0]).map(a=>({x:a[1],y:a[2]}));
  // Validate the candidate against actual mountain movement rules, not just
  // the visual mask. Preserve previous layouts when a path has no legal core.
  const blocked=next.map((v,i)=>Number(!!v||!overlays[i]&&c.terrain==='mountain'&&!alpineTrail(c,i%CHUNK,Math.floor(i/CHUNK))||!overlays[i]&&c.terrain==='rock'&&!c.routeIds.some(id=>routesById.get(id)?.type==='wilderness')));
  if(blocked[312]||ends.some(p=>blocked[p.y*CHUNK+p.x]))return false;
  if(standards&&standards.reviewMask({width:CHUNK,height:CHUNK,blocked,protectedCells:[center,...ends],connections:ends.map(p=>[center,p])}).length)return false;
  borders.set(next);return true;
 }
 // Phase 11.27.5: navigable coastal passages and visible reef barriers.
 // Preserve all protected landfalls, bridge decks, gates and authored water habitat.
 function coastalCorridor(c,k,overlays,grass,borders,ledges,motif){
  const water=c.terrain==='water'&&c.waterRoute,beach=c.terrain==='beach'&&c.routeIds.some(id=>['path','wilderness'].includes(routesById.get(id)?.type));
  if(!water&&!beach||borderProtected.has(k)||c.restriction||c.cutter||c.bridge||['stairs','cliff'].includes(c.elevationKind)||ledges.some(Boolean))return false;
  const adjacent=(dx,dy)=>routeCells.has(key(c.x+dx,c.y+dy))||protectedCenters.has(key(c.x+dx,c.y+dy));
  if([[-1,-1],[1,-1],[-1,1],[1,1]].some(([dx,dy])=>adjacent(dx,dy)&&!adjacent(dx,0)&&!adjacent(0,dy)))return false;
  const west=adjacent(-1,0),east=adjacent(1,0),north=adjacent(0,-1),south=adjacent(0,1);
  const seed=grassHash(c.x+2813,c.y-927),wide=/landing|basin|pocket|meadow|clearing/i.test(motif||'')||seed%7===0;
  const half=wide?5:water?3:2,armHalf=water?3:2,standards=root.CRITTERS_BOUNDARY_STANDARDS;
  const next=borders.slice();
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
   const i=y*CHUNK+x,dx=x-12,dy=y-12;
   const center=Math.abs(dx)<=half&&Math.abs(dy)<=half;
   const arm=Math.abs(dy)<=armHalf&&(dx<0?west:east)||Math.abs(dx)<=armHalf&&(dy<0?north:south);
   const habitat=grass[i]&&(Math.abs(dx)<=3&&(dy<0?north:south)||Math.abs(dy)<=3&&(dx<0?west:east));
   if(center||arm||habitat||overlays[i]||next[i])continue;
   if(!standards||standards.mayPlace(c,{}))next[i]=water?4:2;
  }
  if(grass.some(Boolean)&&!grass.some((v,i)=>v&&!next[i]&&!overlays[i]))return false;
  const center={x:12,y:12},ends=[[west,0,12],[east,24,12],[north,12,0],[south,12,24]].filter(a=>a[0]).map(a=>({x:a[1],y:a[2]}));
  if(next[312]||ends.some(p=>next[p.y*CHUNK+p.x]))return false;
  if(standards&&standards.reviewMask({width:CHUNK,height:CHUNK,blocked:next,protectedCells:[center,...ends],connections:ends.map(p=>[center,p])}).length)return false;
  borders.set(next);return true;
 }
 // Phase 11.27.6: biome-specific corridors through marshes, rice basins,
 // deserts and volcanic fields. Preserve all authored travel surfaces.
 function specialtyCorridor(c,k,overlays,grass,borders,ledges,motif){
  if(!['swamp','rice','desert','volcanic'].includes(c.terrain)||borderProtected.has(k)||c.restriction||c.cutter||c.bridge||c.waterRoute||['stairs','cliff'].includes(c.elevationKind)||ledges.some(Boolean))return false;
  if(!c.routeIds.some(id=>['path','wilderness'].includes(routesById.get(id)?.type)))return false;
  const adjacent=(dx,dy)=>routeCells.has(key(c.x+dx,c.y+dy))||protectedCenters.has(key(c.x+dx,c.y+dy));
  if([[-1,-1],[1,-1],[-1,1],[1,1]].some(([dx,dy])=>adjacent(dx,dy)&&!adjacent(dx,0)&&!adjacent(0,dy)))return false;
  const west=adjacent(-1,0),east=adjacent(1,0),north=adjacent(0,-1),south=adjacent(0,1);
  const seed=grassHash(c.x+3947,c.y-1201),wide=/view|pocket|clearing|fork|landing/i.test(motif||'')||seed%8===0;
  const half=wide?5:2,standards=root.CRITTERS_BOUNDARY_STANDARDS,next=borders.slice();
  if(standards&&!standards.validWidth(wide?'clearing':'main',half*2+1))return false;
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
   const i=y*CHUNK+x,dx=x-12,dy=y-12;
   const center=Math.abs(dx)<=half&&Math.abs(dy)<=half;
   const arm=Math.abs(dy)<=2&&(dx<0?west:east)||Math.abs(dx)<=2&&(dy<0?north:south);
   const habitat=grass[i]&&(Math.abs(dx)<=3&&(dy<0?north:south)||Math.abs(dy)<=3&&(dx<0?west:east));
   if(center||arm||habitat||overlays[i]||next[i])continue;
   // Wetland pools remain non-swimmable scenery. Rice terraces and desert
   // rock shelves use visible cliff collision, never invisible barriers.
   if(!standards||standards.mayPlace(c,{}))next[i]=c.terrain==='swamp'?3:2;
  }
  if(grass.some(Boolean)&&!grass.some((v,i)=>v&&!next[i]&&!overlays[i]))return false;
  const center={x:12,y:12},ends=[[west,0,12],[east,24,12],[north,12,0],[south,12,24]].filter(a=>a[0]).map(a=>({x:a[1],y:a[2]}));
  const blocked=next.map((v,i)=>Number(!!v||c.terrain==='volcanic'&&!overlays[i]));
  if(blocked[312]||ends.some(p=>blocked[p.y*CHUNK+p.x]))return false;
  if(standards&&standards.reviewMask({width:CHUNK,height:CHUNK,blocked,protectedCells:[center,...ends],connections:ends.map(p=>[center,p])}).length)return false;
  borders.set(next);return true;
 }
 // Phase 11.27.8: irregular shoulders, enclosed side pockets and off-route
 // boundary masses. Use deterministic world coordinates and preserve the
 // original authored mask as well as the centerline and every route seam.
 function explorationShape(c,k,overlays,grass,borders,ledges,original){
  const kinds={grass:1,forest:1,rice:2,swamp:3,desert:2,beach:2,snow:2,rock:2,mountain:2,volcanic:2,water:4};
  const kind=kinds[c.terrain];if(!kind||borderProtected.has(k)||c.restriction||c.cutter||c.bridge||['stairs','cliff'].includes(c.elevationKind)||ledges.some(Boolean))return null;
  const seed=grassHash(c.x+5333,c.y-1667),standards=root.CRITTERS_BOUNDARY_STANDARDS;
  if(standards&&!standards.mayPlace(c,{}))return null;
  const adjacent=(dx,dy)=>routeCells.has(key(c.x+dx,c.y+dy))||protectedCenters.has(key(c.x+dx,c.y+dy));
  // Only close unused, unmarked land bordering a route. Keep existing habitats
  // and protected landmarks intact. A dense barrier fills the off-route cell;
  // legacy saves on these tiles must recover to an accessible nearby route.
  if(!c.routeIds.length){
   if(c.encounter||c.encounterConfig||!Object.values(DIR).some(([dx,dy])=>adjacent(dx,dy))||['water','rock','mountain','volcanic'].includes(c.terrain))return null;
   for(let i=0;i<625;i++)if(!overlays[i]&&!borders[i])borders[i]=kind;
   return 'offRouteMass';
  }
  if(!c.routeIds.some(id=>['path','wilderness','water'].includes(routesById.get(id)?.type)))return null;
  if([[-1,-1],[1,-1],[-1,1],[1,1]].some(([dx,dy])=>adjacent(dx,dy)&&!adjacent(dx,0)&&!adjacent(0,dy)))return null;
  // Alter only the new corridor geometry, not older authored ledges or cliffs.
  if(borders.filter(Boolean).length<280)return null;
  const next=borders.slice(),dirs=[[0,-1],[1,0],[0,1],[-1,0]],arms=dirs.filter(([dx,dy])=>adjacent(dx,dy));
  const natural=(x,y)=>y*25+x,canOpen=(x,y)=>x>1&&x<23&&y>1&&y<23&&!original[natural(x,y)]&&!overlays[natural(x,y)]&&(c.terrain!=='mountain'||alpineTrail(c,x,y))&&(c.terrain!=='volcanic')&&(c.terrain!=='rock'||c.routeIds.some(id=>routesById.get(id)?.type==='wilderness'));
  // Offset shoulder recesses on alternating sides, with rounded stepped
  // ends. The paved core stays untouched; wilderness gains winding edges.
  for(let a=0;a<arms.length;a++){
   const [dx,dy]=arms[a],side=((seed>>>(a*3))&1)?1:-1;
   for(let u=3;u<=9;u++){
    const spread=u===3||u===9?3:u===4||u===8?4:5;
    for(let v=3;v<=spread;v++){const x=12+dx*u-dy*v*side,y=12+dy*u+dx*v*side;if(canOpen(x,y))next[natural(x,y)]=0;}
   }
  }
  // Give wooded routes unequal, rounded shoulders on both sides. Only
  // release newly generated forest cells adjoining existing open ground;
  // the authored border, protected habitat and full seam width stay intact.
  if(kind===1)for(let a=0;a<arms.length;a++){
   const [dx,dy]=arms[a],primary=((seed>>>(a*3))&1)?1:-1;
   for(const side of [primary,-primary]){
    const center=side===primary?6:5+(seed>>>(a+7))%4,reach=side===primary?6:4+(seed>>>(a+12))%2;
    for(let v=3;v<=reach;v++)for(let u=3;u<=9;u++){
     const width=Math.max(2,reach-Math.floor(Math.abs(u-center)*.85));
     if(v>width)continue;
     const x=12+dx*u-dy*v*side,y=12+dy*u+dx*v*side,i=natural(x,y);
     if(canOpen(x,y)&&next[i]===1&&dirs.some(([i,j])=>!next[natural(x+i,y+j)]))next[i]=0;
    }
   }
  }
  // A short, three-wide optional branch ends in a bounded 5x5 pocket.
  // Only add one per selected cell; the route itself remains the obvious exit.
  let branch=false;
  if(seed%4===0&&!['water','mountain','volcanic'].includes(c.terrain)){
   const [dx,dy]=dirs[(seed>>>7)%4],side=(seed&16)?1:-1;
   const points=[];
   for(let u=3;u<=7;u++)for(let v=-1;v<=1;v++)points.push([12+dx*u-dy*v,12+dy*u+dx*v]);
   for(let u=7;u<=11;u++)for(let v=0;v<=4;v++)points.push([12+dx*u-dy*v*side,12+dy*u+dx*v*side]);
   if(points.every(([x,y])=>canOpen(x,y))){for(const [x,y] of points)next[natural(x,y)]=0;branch=true;}
  }
  const center={x:12,y:12},ends=arms.map(([dx,dy])=>({x:12+dx*12,y:12+dy*12}));
  if(standards&&standards.reviewMask({width:25,height:25,blocked:next,protectedCells:[center,...ends],connections:ends.map(p=>[center,p])}).length)return null;
  borders.set(next);return branch?'sidePocket':'irregularShoulder';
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
  const eligible=c.encounter==='land'&&c.terrain!=='water'&&!c.restriction&&(!c.cutter||openingDesign.has(k)&&c.routeIds.some(id=>routesById.get(id)?.name==='Route 5'))&&!['stairs','cliff'].includes(c.elevationKind)
   &&(!['rock','mountain','volcanic'].includes(c.terrain)||c.terrain==='rock'&&c.routeIds.some(id=>routesById.get(id)?.type==='wilderness')||c.terrain==='mountain'&&c.routeIds.some(id=>routesById.get(id)?.name==='Route 42'));
  const landGrass=eligible?grassMask(cx,cy):new Uint8Array(CHUNK*CHUNK);
  const protectedCenter=protectedCenters.has(k),borders=borderMask(c,k,overlays),ledges=ledgeMask(c,k,overlays,borders);
  const routeDesign=openingRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??southernRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??easternRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??mountainRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??volcanicRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??alpineRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??basinRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??summitRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible)??sanctuaryRouteDetail(c,k,overlays,landGrass,borders,ledges,eligible);
  const originalBorders=borders.slice();
  forestCorridor(c,k,overlays,landGrass,borders,ledges,routeDesign);
  const mountainGuided=mountainCorridor(c,k,overlays,landGrass,borders,ledges,routeDesign);
  const coastalGuided=coastalCorridor(c,k,overlays,landGrass,borders,ledges,routeDesign);
  const specialtyGuided=specialtyCorridor(c,k,overlays,landGrass,borders,ledges,routeDesign);
  const explorationDesign=explorationShape(c,k,overlays,landGrass,borders,ledges,originalBorders);
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){
   const i=y*CHUNK+x;
   if(c.terrain==='mountain'&&!alpineTrail(c,x,y)||ledges[i]||borders[i]||overlays[i]||protectedCenter&&Math.abs(x-12)<=6&&Math.abs(y-12)<=6)landGrass[i]=0;
  }
  const result={cx,cy,originX:cx*SIZE,originY:cy*SIZE,width:CHUNK,height:CHUNK,cell:c,tiles,overlays,landGrass,borders,ledges,routeDesign,mountainGuided,coastalGuided,specialtyGuided,explorationDesign};
  cache.set(k,result);if(cache.size>maxChunks)cache.delete(cache.keys().next().value);return result;
 }
 function tile(x,y){
  if(!inside(x,y))return null;
  const ch=chunk(Math.floor(x/SIZE),Math.floor(y/SIZE)),c=ch.cell,o=ch.overlays[(y%SIZE)*SIZE+x%SIZE];
  return {...c,x,y,routeDesign:ch.routeDesign,explorationDesign:ch.explorationDesign,cellX:c.x,cellY:c.y,alpineTrail:alpineTrail(c,x%SIZE,y%SIZE),bridge:o===2,path:o===1,overlay:o===2?'bridge':o===1?'path':null,landGrass:ch.landGrass[(y%SIZE)*SIZE+x%SIZE]===1,naturalBorder:[null,'forest','cliff','pond','reef'][ch.borders[(y%SIZE)*SIZE+x%SIZE]],ledgeDirection:ledgeDirs[ch.ledges[(y%SIZE)*SIZE+x%SIZE]-1]||null};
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
   return t.path||t.terrain==='mountain'&&t.alpineTrail&&routes.some(a=>a.name==='Route 42')||t.terrain==='rock'&&routes.some(a=>a.type==='wilderness')||t.elevationKind==='stairs'||!!(mouth&&caveAllowed(mouth,cap));
  }
  return true;
 }
 function elevationStep(a,b,dx,dy){
  const al=a?.level??0,bl=b?.level??0;
  if(a?.kind==='cliff'||b?.kind==='cliff'||a?.elevationKind==='cliff'||b?.elevationKind==='cliff')return false;
  if(al===bl)return true;
  if(Math.abs(al-bl)!==1)return false;
  const uphill=bl>al,ux=uphill?dx:-dx,uy=uphill?dy:-dy;
  const stairs=t=>(t?.kind||t?.elevationKind)==='stairs';
  if([a,b].every(t=>Number.isInteger(t?.cellX)&&Number.isInteger(t?.cellY))){
   const adjacent=b.cellX-a.cellX===dx&&b.cellY-a.cellY===dy;
   if(adjacent&&authoredRouteEdges.has(edgeKey(a.cellX,a.cellY,b.cellX,b.cellY)))return [a,b].some(stairs);
   // Do not extend corrected route-only stair directions into unrelated
   // terrain. Retain existing non-route edges and the authored island mouth fix.
   return [a,b].some(t=>{
    const direction=t.cellX===151&&(t.cellY===31||t.cellY===32)?t.direction:t.authoredElevation?.direction||t.direction;
    return stairs(t)&&DIR[direction]?.[0]===ux&&DIR[direction]?.[1]===uy;
   });
  }
  return [a,b].some(t=>stairs(t)&&DIR[t.direction]?.[0]===ux&&DIR[t.direction]?.[1]===uy);
 }
 // Coarse elevation is intentionally unchanged: these are local low drops.
 // Validate all three tiles, reject uphill/side entry and any gate bypass.
 function ledgeHop(a,m,b,dx,dy,cap={}){
  if(!a||!m||!b||Math.abs(dx)+Math.abs(dy)!==1||!Number.isInteger(dx)||!Number.isInteger(dy))return false;
  const dir=DIR[m.ledgeDirection];
  if(!dir||dir[0]!==dx||dir[1]!==dy||m.x!==a.x+dx||m.y!==a.y+dy||b.x!==m.x+dx||b.y!==m.y+dy)return false;
  if([a,m,b].some(t=>t.cellX!==m.cellX||t.cellY!==m.cellY||t.level!==m.level||t.terrain==='water'||(t.overlay&&!(['ishimineReturn','highDrop','descentDrop'].includes(m.routeDesign)&&[a,m,b].every(q=>q.routeDesign===m.routeDesign&&q.overlay==='path')))||t.connectorIds?.length||t.restriction||t.cutter||['stairs','cliff'].includes(t.elevationKind)))return false;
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
 return {meets,refreshGates,elevationStep,placeAccess,caveEntrance,caveExit,caves:()=>caves.map(c=>({...c,ends:c.ends.map(e=>({...e}))})),width:w,height:h,cellSize:SIZE,chunkSize:CHUNK,terrainTypes:TYPES.slice(),cell,tile,chunk,canStep,ledgeHop,passable,visibleChunks,cacheSize:()=>cache.size,clearCache:()=>cache.clear()};
}
root.CRITTERS_HOSHINO_TERRAIN={create};
})(typeof window==='undefined'?globalThis:window);
