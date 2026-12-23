/* Permanent world edit layers. Shared by the game, editor and batch compiler. */
(function(root){
'use strict';
const MANIFEST='data/world-edits/manifest.json',FORMAT='critters-world-edits',VERSION=1,MAX=250000;
const own=(o,k)=>Object.hasOwn(o,k),key=(map,x,y)=>map+':'+x+','+y;
const clone=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const digestPattern=/^[a-f0-9]{64}$/;
const batchId=/^batch-[a-z0-9-]{1,64}$/;
const Buildings=()=>typeof module==='object'&&module.exports?require('./tools/world-editor/building.js'):root.CrittersBuilding;
function validateManifest(m){
 if(!m||m.format!==FORMAT||m.version!==VERSION||!Array.isArray(m.batches)||m.batches.length>10000)throw Error('Invalid world edits manifest');
 if(m.firstMap!==undefined){const f=m.firstMap;
  if(!f||f.id!=='batch-first-map'||f.format!=='critters-packed-first-map'||f.version!==1||!digestPattern.test(f.originalSha256)||f.packed?.path!=='preview/packed.txt'||f.metadata?.path!=='preview/metadata.txt'||!digestPattern.test(f.packed.sha256)||!digestPattern.test(f.metadata.sha256))throw Error('Invalid first map release descriptor');
 }
 if(m.secondMap!==undefined){const d=m.secondMap;if(!m.firstMap||!d||d.id!=='batch-second-map'||d.path!=='data/world-edits/second-map/release.txt'||d.originalSha256!=='6e2e7540060d272d6dd09ce978374853d8358c315cc08785a32f6744c8fe29d7'||!digestPattern.test(d.sha256)||!Number.isSafeInteger(d.bytes)||d.bytes<1||d.bytes>64*1024*1024)throw Error('Invalid second map release descriptor');}
 const advanced=m.advancedBatches??[];if(!Array.isArray(advanced)||advanced.length>1000)throw Error('Invalid advanced edits manifest');const advancedIds=new Set();for(const d of advanced){if(!d||!/^advanced-[a-z0-9-]{1,64}$/.test(d.id)||advancedIds.has(d.id)||d.path!=='data/world-edits/advanced/'+d.id+'.json'||!digestPattern.test(d.sha256)||!Number.isSafeInteger(d.bytes)||d.bytes<1||d.bytes>64*1024*1024)throw Error('Invalid advanced batch descriptor');advancedIds.add(d.id);}
 const interior=m.interiorBatches??[];if(!Array.isArray(interior)||interior.length>1000)throw Error('Invalid interior manifest');
 const interiorIds=new Set();for(const d of interior){if(!d||!/^interior-[a-z0-9-]{1,64}$/.test(d.id)||interiorIds.has(d.id)||d.path!=='data/world-edits/interiors/'+d.id+'.json'||!digestPattern.test(d.sha256)||!Number.isSafeInteger(d.bytes)||d.bytes<1||d.bytes>64*1024*1024)throw Error('Invalid interior batch descriptor');interiorIds.add(d.id);}
 const ids=new Set(m.firstMap?[m.firstMap.id]:[]);
 for(const b of m.batches){
  if(!b||!batchId.test(b.id)||ids.has(b.id)||b.path!=='data/world-edits/batches/'+b.id+'.json'||!digestPattern.test(b.sha256)||!Number.isSafeInteger(b.bytes)||b.bytes<=0)throw Error('Invalid world edit batch descriptor');ids.add(b.id);
 }
 return clone(m);
}
function validateAsset(a){
 if(a===null)return;
 if(!a||typeof a.id!=='string'||!a.id||a.id.length>500||!/^decor:[a-z0-9-]+$/.test(a.assetId)||a.origin!=='native'||a.boundary||!Number.isFinite(a.w)||!Number.isFinite(a.h)||a.w<=0||a.h<=0||a.w>128||a.h>128||Object.keys(a).some(k=>!['id','assetId','origin','w','h'].includes(k)))throw Error('Invalid compiled decoration');
}
const MATERIALS=['grass','yard','path','road','plaza','stone','concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers','forest','sand','desert','snow','swamp','rice','rock','mountain','volcanic','water','floor','wood','wall','cavefloor','cavewall','beach','bridge','door'];
const forestSpec=id=>{const m=/^forest:tree:([a-z-]+)(:small)?$/.exec(id||'');if(m)return {tree:true,theme:m[1],small:!!m[2],solid:true};const n=/^forest:understory:(leafy-shrub|snow-shrub|fern-cluster|wildflower-grass|flower-cluster|moss-rock|cattails)$/.exec(id||'');return n?{naturalId:n[1],solid:['leafy-shrub','snow-shrub'].includes(n[1])}:null};
function validateSceneryAsset(a){
 if(a===null||!forestSpec(a.assetId))return validateAsset(a);
 if(typeof a.id!=='string'||!a.id||a.id.length>500||a.origin!=='native'||typeof a.boundary!=='boolean'||a.boundary&&!forestSpec(a.assetId).solid||Object.keys(a).some(k=>!['id','assetId','origin','boundary'].includes(k)))throw Error('Invalid compiled forest asset');
}
function validateTerrainRecord(r){
 if(!r||typeof r.map!=='string'||!r.map||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||r.map==='region'&&(r.x!==r.localX||r.y!==r.localY)||!MATERIALS.includes(r.before)||!MATERIALS.includes(r.after)||r.before===r.after)throw Error('Invalid terrain edit');
}
const HABITAT_LAND=['grass','yard','snow','sand','beach','swamp','rice','desert'];
function validProfile(v){
 if(v===null)return true;
 return !!v&&['land','water'].includes(v.kind)&&v.config&&Number.isFinite(v.config.rate)&&v.config.rate>0&&v.config.rate<=100&&Array.isArray(v.config.entries)&&v.config.entries.length>0;
}
function validateEncounterRecord(r){
 if(!r||typeof r.map!=='string'||!r.map||r.map.startsWith('interior:')||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||r.map==='region'&&(r.x!==r.localX||r.y!==r.localY)||![...HABITAT_LAND,'water'].includes(r.terrain)||!validProfile(r.before)||!validProfile(r.after)||typeof r.source!=='string'||(r.source==='none')!==(r.after===null)||r.source!=='none'&&!/^.+:\d+,\d+$/.test(r.source)||r.after&&(r.after.kind==='water')!==(r.terrain==='water'))throw Error('Invalid encounter edit');
 return r;
}
function profileSource(blueprint,id){
 if(id==='none')return null;
 const i=id.lastIndexOf(':'),map=id.slice(0,i),k=id.slice(i+1),m=map==='region'?blueprint.region:blueprint.details[map];
 const result={kind:m?.encounters?.[k],config:m?.encounterConfig?.[k]};
 if(!validProfile(result))throw Error('Native encounter profile changed: '+id);
 return clone(result);
}
function encounterRecord(r,source,ctx){
 const v=physicalTarget(r,ctx);
 if(![...HABITAT_LAND,'water'].includes(v.material)||v.nativeForest||v.t.overlay||v.t.naturalBorder||v.t.worldEditBlocked||v.m?.editorWorldBlocks?.[v.k]||v.m?.hinodeLandscape?.placements?.[v.k]||v.m?.hinodeLandscape?.materials?.[v.k]||v.m?.kind==='interior'||v.m?.kind==='cave')throw Error('Protected encounter target');
 const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}};
 if(!ctx.nav.valid(v.p,cap))throw Error('Encounter target is not traversable');
 const config=v.p.map==='region'?v.t.encounterConfig:v.m?.encounterConfig?.[v.k];
 const before=v.habitat?{kind:v.habitat,config:clone(config)}:null;
 const after=ctx.profileSnapshots?.has(source)?clone(ctx.profileSnapshots.get(source)):profileSource(ctx.blueprint,source);
 const record={x:r.x,y:r.y,map:r.map,localX:r.localX,localY:r.localY,terrain:v.material,source,before,after};
 return validateEncounterRecord(record);
}
function applyEncounters(records,ctx){
 // Resolve every source against the pre-batch world, even if this batch erases it.
 const prepared=records.map(r=>{
  const expected=encounterRecord(r,r.source,ctx);
  if(!same(r,expected))throw Error('Encounter evidence baseline changed: '+key(r.map,r.localX,r.localY));
  return {r,v:physicalTarget(r,ctx)};
 });
 for(const {r,v} of prepared){
  const profile=r.after;
  if(v.p.map==='region'){
   ctx.surface.setWorldEditTile(v.p.x,v.p.y,{...v.t,landGrass:profile?.kind==='land',encounter:profile?.kind||null,encounterConfig:profile?clone(profile.config):null});
  }else{
   v.m.encounters??={};v.m.encounterConfig??={};
   if(profile){v.m.encounters[v.k]=profile.kind;v.m.encounterConfig[v.k]=clone(profile.config)}
   else{delete v.m.encounters[v.k];delete v.m.encounterConfig[v.k]}
  }
 }
 for(const {r,v} of prepared){
  const raw=ctx.surface.sample(r.x,r.y),actual=ctx.habitatRule(raw.tile,v.m,v.p.x,v.p.y);
  const cfg=v.p.map==='region'?raw.tile.encounterConfig:v.m.encounterConfig?.[v.k];
  if(actual!==(r.after?.kind||null)||r.after&&!same(cfg,r.after.config))throw Error('Native encounter postcondition failed: '+key(r.map,r.localX,r.localY));
 }
}

const CARD=[[0,-1],[1,0],[0,1],[-1,0]],TOPOLOGY={CARD};
const INITIAL={badges:0,storyFlags:{},puzzles:{},defeated:{}};
const EARLY={...INITIAL,badges:1,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true};
const FULL={...EARLY,badges:8,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true}};
const CAPS=[INITIAL,EARLY,FULL];
function chartConnectivity(m,map,nav,cap,topology){
 const w=m.w,h=m.h;if(w*h>20000)throw Error('Chart exceeds traversal verification budget');
 const nodes=new Set(),edges=new Map(),reverse=new Map(),k=(x,y)=>y*w+x;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(nav.valid({map,x,y},cap)){const id=k(x,y);nodes.add(id);edges.set(id,[]);reverse.set(id,[])}
 for(const id of nodes){const x=id%w,y=Math.floor(id/w);
  for(const [dx,dy] of topology.CARD){
   let nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;
   const a=m.editorWorldConstruction?.[nx+','+ny]||m.editorConstruction?.[nx+','+ny];
   if(a?.family==='ledge'){
    if(topology.CARD[['N','E','S','W'].indexOf(a.direction)]?.join(',')!==[dx,dy].join(',')||(m.elevation?.[x+','+y]?.level||0)!==a.level)continue;
    nx+=dx;ny+=dy;if(nx<0||ny<0||nx>=w||ny>=h||(m.elevation?.[nx+','+ny]?.level||0)!==a.level-1)continue;
   }else if(!nav.localElevationStep(map,x,y,nx,ny))continue;
   const n=k(nx,ny);if(!nodes.has(n))continue;edges.get(id).push(n);reverse.get(n).push(id);
  }
 }
 const seen=new Set(),order=[];
 for(const root of nodes){if(seen.has(root))continue;seen.add(root);const stack=[[root,0]];while(stack.length){const top=stack[stack.length-1],out=edges.get(top[0]);if(top[1]<out.length){const next=out[top[1]++];if(!seen.has(next)){seen.add(next);stack.push([next,0])}}else{order.push(top[0]);stack.pop()}}}
 const labels=new Map();let serial=0;
 for(const root of order.reverse()){if(labels.has(root))continue;serial++;const queue=[root];labels.set(root,serial);for(let i=0;i<queue.length;i++)for(const n of reverse.get(queue[i]))if(!labels.has(n)){labels.set(n,serial);queue.push(n)}}
 return {labels,edges};
}

function checkpointMargin(blueprint,t,x,y){
 const gates=(blueprint.region.gates||[]).filter(g=>g.x===t.cellX&&g.y===t.cellY);
 return gates.length>0&&!t.overlay&&!t.path&&!t.bridge&&!t.waterRoute&&gates.every(g=>Math.abs(x-(g.x*25+12))+Math.abs(y-(g.y*25+12))>1);
}
function regionalForestGuard(blueprint,terrain,surface,nav,plants,caps){
 const key=(x,y)=>x+','+y,dirs=[[0,-1],[1,0],[0,1],[-1,0]],blocked=new Map(plants.filter(o=>o.boundary).map(o=>[key(o.x,o.y),o]));
 const markers=new Set([...(blueprint.region.places||[]),...(blueprint.region.interactive||[]),...(blueprint.region.npcs||[]),...(blueprint.region.npcs||[]).flatMap(n=>n.patrol||[])].map(o=>key(o.x,o.y)));
 const endpoints=nav.endpoints('region'),cache=new Map();
 const read=(x,y)=>{const k=key(x,y);if(!cache.has(k)){if(cache.size>=200000)throw Error('Regional forest proof exceeds sample budget; split the draft');cache.set(k,surface.sample(x,y))}return cache.get(k)};
 const safe=t=>t&&['grass','yard','snow','sand','desert','rice','swamp','beach'].includes(t.terrain)&&!t.overlay&&!t.path&&!t.bridge&&!t.waterRoute&&!t.naturalBorder&&!t.restriction&&!t.cutter&&!t.elevationKind&&!t.level&&!t.ledgeDirection&&!t.encounter&&!t.encounterConfig&&!t.landGrass&&!t.connectorIds?.length&&!t.settlementBoundaryTheme&&!t.editorConstruction&&!t.editorGroundMaterial&&!markers.has(key(t.cellX,t.cellY));
 for(const o of plants){
  const p={map:'region',x:o.x,y:o.y},r=read(o.x,o.y);
  if(r?.position.map!=='region'||!safe(r.tile)||((blueprint.region.gates||[]).some(g=>g.x===r.tile.cellX&&g.y===r.tile.cellY)?!checkpointMargin(blueprint,r.tile,o.x,o.y)||!caps.some(c=>nav.valid(p,c)):!caps.every(c=>nav.valid(p,c)))||endpoints.some(e=>Math.abs(e.x-o.x)<=3&&Math.abs(e.y-o.y)<=4))throw Error('Protected regional forest target '+key(o.x,o.y));
  for(let dy=-3;dy<=3;dy++)for(let dx=-2;dx<=2;dx++){const n=read(o.x+dx,o.y+dy);if(n?.position.map!=='region'||!n.tile||n.tile.connectorIds?.length||n.tile.ledgeDirection||n.tile.settlementBoundaryTheme)throw Error('Regional forest touches protected chart or connector buffer')}
 }
 const seen=new Set();
 for(const [id,origin] of blocked){
  if(seen.has(id))continue;seen.add(id);const group=[origin];
  for(let i=0;i<group.length;i++)for(const [dx,dy] of dirs){const k=key(group[i].x+dx,group[i].y+dy);if(blocked.has(k)&&!seen.has(k)){seen.add(k);group.push(blocked.get(k))}}
  const minX=Math.min(...group.map(o=>o.x))-12,maxX=Math.max(...group.map(o=>o.x))+12,minY=Math.min(...group.map(o=>o.y))-12,maxY=Math.max(...group.map(o=>o.y))+12;
  if((maxX-minX+1)*(maxY-minY+1)>20000)throw Error('Regional boundary patch exceeds detour proof budget; split the draft');
  for(const cap of caps){
   const passCache=new Map(),pass=(x,y)=>{const k=key(x,y);if(!passCache.has(k)){const r=read(x,y);passCache.set(k,r?.position.map==='region'&&!r.tile?.ledgeDirection&&nav.valid(r.position,cap))}return passCache.get(k)};
   const step=(x,y,nx,ny)=>pass(x,y)&&pass(nx,ny)&&terrain.elevationStep(read(x,y).tile,read(nx,ny).tile,nx-x,ny-y)&&terrain.elevationStep(read(nx,ny).tile,read(x,y).tile,x-nx,y-ny);
   const neighbors=new Map();
   for(const o of group)for(const [dx,dy] of dirs){const x=o.x+dx,y=o.y+dy,k=key(x,y);if(!blocked.has(k)&&step(o.x,o.y,x,y))neighbors.set(k,{x,y})}
   // A checkpoint that is still locked at this progression stage has no
   // accessible planted cells to disconnect. Check it when unlocked instead.
   if(!group.some(o=>pass(o.x,o.y)))continue;
   if(!neighbors.size)throw Error('Regional forest removes an isolated accessible area');
   const start=neighbors.values().next().value,queue=[start],visited=new Set([key(start.x,start.y)]);
   let remaining=neighbors.size-1;
   for(let i=0;i<queue.length&&remaining;i++)for(const [dx,dy] of dirs){const x=queue[i].x+dx,y=queue[i].y+dy,k=key(x,y);if(x<minX||x>maxX||y<minY||y>maxY||blocked.has(k)||visited.has(k)||!step(queue[i].x,queue[i].y,x,y))continue;visited.add(k);queue.push({x,y});if(neighbors.has(k))remaining--}
   if(remaining)throw Error('Regional forest disconnects existing route access or exceeds bounded detour proof');
  }
 }
 return blocked;
}

// Compare retained cells only: the authorized blocker or moved actor may open
// or close its own cell, but must not split or join the surrounding networks.
function compareRetained(before,after){
 const forward=new Map(),reverse=new Map();
 for(const [id,b] of after.labels){
  const a=before.labels.get(id);if(a===undefined)continue;
  if(forward.has(a)&&forward.get(a)!==b||reverse.has(b)&&reverse.get(b)!==a)throw Error('World edit changes retained chart connectivity');
  forward.set(a,b);reverse.set(b,a);
 }
 for(const [id,targets] of after.edges)for(const n of targets){const a=before.labels.get(id),b=before.labels.get(n);if(a!==undefined&&b!==undefined&&a!==b&&!before.edges.get(id)?.includes(n))throw Error('World edit opens an unapproved directed crossing')}
}
function graphBaselines(records,ctx){
 const maps=new Set(records.map(r=>r.map).filter(m=>m!=='region')),out=new Map();
 for(const map of maps){const m=ctx.blueprint.details[map];out.set(map,CAPS.map(c=>chartConnectivity(m,map,ctx.nav,c,TOPOLOGY)))}
 return out;
}
function checkGraphs(baseline,ctx){for(const [map,graphs] of baseline){const m=ctx.blueprint.details[map];CAPS.forEach((c,i)=>compareRetained(graphs[i],chartConnectivity(m,map,ctx.nav,c,TOPOLOGY)))}}
function fenceSpec(id){
 const m=/^build:fence:(brown|white)(?::gate:(horizontal|vertical):(open|closed))?$/.exec(id||'');
 return m?{family:'fence',style:m[1],axis:m[2]||null,gate:m[2]?m[2]+'-'+m[3]:null,blocking:m[3]!=='open'}:null;
}
function bridgeSpec(id){const m=/^build:bridge:(3|5):(ew|ns):([0-4]):(start|mid-a|mid-b|mid-c|end)$/.exec(id||'');if(!m||+m[3]>=+m[1])return null;const width=+m[1],lane=+m[3];return {family:'bridge',width,bridgeAxis:m[2],lane,part:m[4],axis:m[2]==='ew'?'horizontal':'vertical',blocking:lane===0||lane===width-1};}
function bridgeCells(a,b,width,axis='auto'){if(![a.x,a.y,b.x,b.y].every(Number.isInteger)||![3,5].includes(width))throw Error('Invalid bridge width or coordinates');if(axis==='auto')axis=Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?'ew':'ns';if(!['ew','ns'].includes(axis))throw Error('Invalid bridge axis');const ew=axis==='ew',first=Math.min(ew?a.x:a.y,ew?b.x:b.y),last=Math.max(ew?a.x:a.y,ew?b.x:b.y),center=ew?a.y:a.x,len=last-first+1;if(len<2||len>2000||len*width>10000)throw Error('Bridge needs 2–2000 strips (max 10,000 cells)');const cells=[];for(let i=0;i<len;i++)for(let lane=0;lane<width;lane++){const part=i===0?'start':i===len-1?'end':['mid-a','mid-b','mid-c'][(i-1)%3],cross=center-Math.floor(width/2)+lane;cells.push({x:ew?first+i:cross,y:ew?cross:first+i,assetId:'build:bridge:'+width+':'+axis+':'+lane+':'+part})}return cells;}
function bridgeGroup(x,y,read){const s=read(x,y);if(s?.family!=='bridge')return null;const ew=s.bridgeAxis==='ew',dx=ew?1:0,dy=ew?0:1,compatible=a=>a?.family==='bridge'&&a.width===s.width&&a.bridgeAxis===s.bridgeAxis&&a.lane===s.lane;let sx=x,sy=y,ex=x,ey=y,n=0;while(read(sx,sy)?.part!=='start'){if(++n>2000||!compatible(read(sx-dx,sy-dy)))throw Error('Incomplete bridge start');sx-=dx;sy-=dy}n=0;while(read(ex,ey)?.part!=='end'){if(++n>2000||!compatible(read(ex+dx,ey+dy)))throw Error('Incomplete bridge end');ex+=dx;ey+=dy}const offset=Math.floor(s.width/2)-s.lane,a={x:sx+dy*offset,y:sy+dx*offset},b={x:ex+dy*offset,y:ey+dx*offset},cells=bridgeCells(a,b,s.width,s.bridgeAxis);for(const p of cells){const t=read(p.x,p.y),w=bridgeSpec(p.assetId);if(!t||t.family!=='bridge'||t.width!==w.width||t.bridgeAxis!==w.bridgeAxis||t.lane!==w.lane||t.part!==w.part)throw Error('Incomplete or inconsistent bridge footprint')}return {a,b,width:s.width,axis:s.bridgeAxis,cells};}
function validateBridgeGroups(points,read){const seen=new Set();for(const p of points){const k=p.x+','+p.y;if(seen.has(k)||read(p.x,p.y)?.family!=='bridge')continue;const group=bridgeGroup(p.x,p.y,read);for(const q of group.cells)seen.add(q.x+','+q.y)}return seen.size;}
const WALL_DIRS=['n','e','s','w'],WALL_CORNERS=['ne','se','sw','nw'],WALL_CARD=[[0,-1],[1,0],[0,1],[-1,0]],WALL_DIAG=[[1,-1],[1,1],[-1,1],[-1,-1]];
function seawallSpec(id){const m=/^build:seawall:(straight|outer|inner|stairs|lip|cap):(n|e|s|w|ne|se|sw|nw)(?::(start|end))?$/.exec(id||'');if(!m)return null;const [,kind,side,end]=m,corner=['outer','inner'].includes(kind);if(corner?!WALL_CORNERS.includes(side)||end:!WALL_DIRS.includes(side)||(kind==='cap')!==!!end)return null;return {family:'seawall',wallKind:kind,waterSide:side,end:end||null,blocking:!['stairs','lip'].includes(kind)};}
function seawallPlan(neighbor,orientation='auto',mode='wall'){
 const wet=WALL_CARD.map(([dx,dy])=>neighbor(dx,dy)==='water'),indices=wet.flatMap((v,i)=>v?[i]:[]),diagonal=WALL_DIAG.map(([dx,dy])=>neighbor(dx,dy)==='water');
 if(!['wall','stairs','lip'].includes(mode))throw Error('Unknown seawall mode');
 if(orientation!=='auto'){const i=WALL_DIRS.indexOf(orientation);if(i<0||!wet[i]||indices.length!==1)throw Error('Choose the sole water-facing side or use Auto for a corner');return 'build:seawall:'+(mode==='wall'?'straight':mode)+':'+orientation;}
 if(indices.length===1)return 'build:seawall:'+(mode==='wall'?'straight':mode)+':'+WALL_DIRS[indices[0]];
 if(mode!=='wall')throw Error('Access and coping require a straight shoreline');
 if(indices.length===2){const i=WALL_CORNERS.findIndex((_,i)=>wet[i]&&wet[(i+1)%4]);if(i>=0)return 'build:seawall:outer:'+WALL_CORNERS[i];}
 if(indices.length===0&&diagonal.filter(Boolean).length===1)return 'build:seawall:inner:'+WALL_CORNERS[diagonal.indexOf(true)];
 throw Error('Seawall requires an unambiguous land-side shoreline');
}
function seawallMatches(s,neighbor){if(s?.family!=='seawall')return false;try{const mode=['stairs','lip'].includes(s.wallKind)?s.wallKind:'wall',plan=seawallSpec(seawallPlan(neighbor,'auto',mode));return plan.waterSide===s.waterSide&&(s.wallKind==='cap'?plan.wallKind==='straight':s.wallKind===plan.wallKind)}catch(e){return false}}
function seawallArt(s,neighbor){if(s?.wallKind!=='straight')return s;const i=WALL_DIRS.indexOf(s.waterSide),[dx,dy]=WALL_CARD[(i+1)%4],a=neighbor(-dx,-dy),b=neighbor(dx,dy),connected=v=>v?.family==='seawall'&&v.waterSide.includes(s.waterSide)||v?.family==='seawall'&&v.wallKind==='inner';if(connected(a)===connected(b))return s;return {...s,wallKind:'cap',end:connected(a)?'end':'start'};}
const WALL_LAND=['grass','yard','path','road','plaza','stone','sand','beach','snow','desert','concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers'];
function constructionSpec(id){
 const seawall=seawallSpec(id);if(seawall)return seawall;
 const bridge=bridgeSpec(id);if(bridge)return bridge;
 const fence=fenceSpec(id);if(fence)return fence;
 if(id==='build:pond')return {family:'pond',blocking:true,axis:null};
 let a=/^build:raised:([1-3])$/.exec(id||'');if(a)return {family:'raised',level:+a[1],blocking:false,axis:null};
 a=/^build:(cliff|ledge|stairs):(N|E|S|W):([1-3])$/.exec(id||'');
 return a?{family:a[1],direction:a[2],level:+a[3],blocking:a[1]!=='stairs',axis:a[1]==='cliff'?null:'NS'.includes(a[2])?'horizontal':'vertical'}:null;
}
function validFence(a){
 return a===null||!!a&&typeof a.id==='string'&&!!a.id&&a.id.length<=500&&constructionSpec(a.assetId)&&a.origin==='native'&&Object.keys(a).sort().join(',')==='assetId,id,origin';
}
function validateConstructionRecord(r){
 const bridge=!!(bridgeSpec(r?.before?.assetId)||bridgeSpec(r?.after?.assetId)||seawallSpec(r?.before?.assetId)||seawallSpec(r?.after?.assetId));
 if(!r||typeof r.map!=='string'||!r.map||r.map.startsWith('interior:')||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||r.map==='region'&&(r.x!==r.localX||r.y!==r.localY)||!validFence(r.before)||!validFence(r.after)||r.before===null&&r.after===null)throw Error('Invalid persistent construction operation');
 if(bridge?!MATERIALS.includes(r.terrain):(!['grass','yard','water'].includes(r.terrain)||r.terrain==='water'&&constructionSpec(r.before?.assetId)?.family!=='pond'))throw Error('Invalid construction substrate');
 return r;
}
function propertyFence(m,map,x,y){const f=m?.residentialYards?.fences?.[x+','+y];return f?{...fenceSpec('build:fence:'+f.style),asset:{id:'native-structure:'+map+':'+x+','+y,assetId:'build:fence:'+f.style,origin:'native'},mask:f.mask,property:f.property,nativeProperty:true}:null}
function currentFence(v){return v.p.map==='region'?v.t.worldEditConstruction:v.m?.editorWorldConstruction?.[v.k]||propertyFence(v.m,v.p.map,v.p.x,v.p.y)}
function constructionRecord(r,asset,ctx){
 const raw=ctx.surface.sample(r.x,r.y),p=raw?.position,prior=p&&(p.map==='region'?raw.tile?.worldEditConstruction:ctx.blueprint.details[p.map]?.editorWorldConstruction?.[p.x+','+p.y]);
 const bridge=!!bridgeSpec(asset?.assetId)||prior?.family==='bridge';
 const v=physicalTarget(r,ctx,{construction:true,bridge}),old=currentFence(v);
 const wall=seawallSpec(asset?.assetId),oldWall=old?.family==='seawall';
 if(wall||oldWall){if((asset&&!wall)||(old&&!oldWall)||!WALL_LAND.includes(v.material)||v.nativeForest||v.habitat||v.m?.kind==='interior'||v.m?.kind==='cave'||v.m?.editorCollision?.[v.k]||v.m?.editorWorldRuleBlocks?.[v.k]||v.t.worldEditRuleBlock||v.m?.hinodeLandscape?.placements?.[v.k]||v.m?.residentialYards?.fences?.[v.k]||(!old&&(v.m?.editorWorldBlocks?.[v.k]||v.t.worldEditBlocked)))throw Error('Protected seawall target');if(wall&&!seawallMatches(wall,(dx,dy)=>{const raw=ctx.surface.sample(r.x+dx,r.y+dy);return raw?ctx.visualKind(raw):null}))throw Error('Seawall orientation does not match shoreline');return validateConstructionRecord({x:r.x,y:r.y,map:r.map,localX:r.localX,localY:r.localY,terrain:v.material,before:old?clone(old.asset):null,after:asset?{id:asset.id,assetId:asset.assetId,origin:'native'}:null});}
 if(bridge){
  const allowed=['grass','yard','water','path','road','plaza','stone','sand','beach','snow','desert','concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers'];
  const blocked=v.nativeForest||(v.habitat&&v.habitat!=='water')||v.m?.kind==='cave'||v.m?.kind==='interior'||v.m?.editorCollision?.[v.k]||v.m?.editorWorldRuleBlocks?.[v.k]||v.t.worldEditRuleBlock||v.m?.hinodeLandscape?.placements?.[v.k]||v.m?.residentialYards?.fences?.[v.k]||(!old&&(v.m?.editorWorldBlocks?.[v.k]||v.t.worldEditBlocked||!allowed.includes(v.material)))||(old&&old.family!=='bridge')||(asset&&!bridgeSpec(asset.assetId));
  if(blocked)throw Error('Protected bridge target');
  return validateConstructionRecord({x:r.x,y:r.y,map:r.map,localX:r.localX,localY:r.localY,terrain:v.material,before:old?clone(old.asset):null,after:asset?{id:asset.id,assetId:asset.assetId,origin:'native'}:null});
 }
 if(!['grass','yard'].includes(v.material)&&!(v.material==='water'&&old?.family==='pond')||v.nativeForest||v.habitat||v.t.overlay||v.t.naturalBorder||v.m?.kind==='cave'||v.m?.kind==='interior'||v.m?.hinodeLandscape?.placements?.[v.k]||v.m?.hinodeLandscape?.materials?.[v.k]||v.m?.editorWorldBlocks?.[v.k]&&!old||v.t.worldEditBlocked&&!old||!old&&!CAPS.every(c=>ctx.nav.valid(v.p,c)))throw Error('Protected fence target');
 const spec=constructionSpec(asset?.assetId);
 if(asset&&!spec||spec?.family==='ledge'&&r.map==='region'&&spec.level!==1)throw Error('Unsupported construction family or regional ledge level');
 if(old?.property&&spec&&spec.family!=='fence')throw Error('Property fence must remain a fence');
 if(old?.property&&asset&&asset.id!==old.asset.id)throw Error('Property fence edits must retain the native segment identity');
 const before=old?clone(old.asset):null,after=asset?{id:asset.id,assetId:asset.assetId,origin:'native'}:null;
 return validateConstructionRecord({x:r.x,y:r.y,map:r.map,localX:r.localX,localY:r.localY,terrain:v.material,before,after});
}
function fenceNeighbor(a,b,i){
 const axis=i%2?'horizontal':'vertical';
 return a&&b&&a.family===b.family&&(!a.axis||a.axis===axis)&&(!b.axis||b.axis===axis)&&(a.family==='fence'?a.style===b.style:a.level===b.level&&(a.family==='cliff'||a.direction===b.direction));
}
function fenceAt(ctx,map,x,y){
 if(map==='region'){
  const raw=ctx.surface.sample(x,y);return raw?.position.map==='region'?raw.tile?.worldEditConstruction:null;
 }
 const m=ctx.blueprint.details[map];return m?.editorWorldConstruction?.[x+','+y]||propertyFence(m,map,x,y);
}
function applyConstruction(records,ctx){
 if(!records.length)return;
 const prepared=records.map(r=>{const expected=constructionRecord(r,r.after,ctx);if(!same(r,expected))throw Error('Fence evidence baseline changed');return {r,v:physicalTarget(r,ctx,{construction:true,bridge:!!bridgeSpec(r.after?.assetId)||!!bridgeSpec(r.before?.assetId)})}});
 const graphs=graphBaselines(records,ctx);
 const newBlocks=prepared.filter(({r})=>r.map==='region'&&r.after&&!r.before&&!bridgeSpec(r.after.assetId)&&constructionSpec(r.after.assetId)?.blocking);
 const changed=new Map(records.map(r=>[key(r.map,r.localX,r.localY),r.after?constructionSpec(r.after.assetId):null]));for(const map of new Set(records.map(r=>r.map))){const list=records.filter(r=>r.map===map).flatMap(r=>[{x:r.localX,y:r.localY},...CARD.map(([dx,dy])=>({x:r.localX+dx,y:r.localY+dy}))]);validateBridgeGroups(list,(x,y)=>changed.has(key(map,x,y))?changed.get(key(map,x,y)):fenceAt(ctx,map,x,y));}
 if(newBlocks.length)regionalForestGuard(ctx.blueprint,ctx.terrain,ctx.surface,ctx.nav,newBlocks.map(({r})=>({x:r.x,y:r.y,boundary:true})),CAPS);
 const affected=new Map();
 for(const {r,v} of prepared){
  const old=currentFence(v),a=r.after?{...constructionSpec(r.after.assetId),asset:clone(r.after),mask:0,baseMaterial:old?.baseMaterial||v.material,...(old?.property?{property:old.property}:{})}:null;
  if(v.p.map==='region'){
   const base=old?.baseTile||{...v.t};delete base.worldEditConstruction;
   const next={...base,worldEditConstruction:a,worldEditBlocked:!!a?.blocking};
   if(a){a.baseTile=base;if(a.family==='bridge'){next.terrain='bridge';next.worldEditMaterial='bridge';next.bridge=true;next.overlay='bridge';next.landGrass=false;next.encounter=null;next.encounterConfig=null;}else if(a.family==='pond'){next.terrain='water';next.worldEditMaterial='water';next.landGrass=false}else if(['cliff','raised','stairs'].includes(a.family)){next.elevationKind=a.family==='raised'?'high':a.family;next.level=a.level;next.direction=a.direction||null;next.authoredElevation=null;next.landGrass=false}else if(a.family==='ledge')next.ledgeDirection=a.direction;}
   ctx.surface.setWorldEditTile(v.p.x,v.p.y,next);
  }
  else{
   (v.m.editorWorldConstruction??=Object.create(null))[v.k]=a;
   (v.m.editorWorldBlocks??=Object.create(null))[v.k]=!!a?.blocking;
   if(old&&old.family!=='fence'&&old.family!=='seawall'){delete v.m.elevation[v.k];v.m.terrain[v.p.y*v.m.w+v.p.x]=old.baseMaterial;delete v.m.editorWorldMaterials?.[v.k]}
   if(a?.family==='bridge'){v.m.terrain[v.p.y*v.m.w+v.p.x]='bridge';(v.m.editorWorldMaterials??={})[v.k]='bridge';}else if(a?.family==='pond'){v.m.terrain[v.p.y*v.m.w+v.p.x]='water';(v.m.editorWorldMaterials??={})[v.k]='water'}else if(a&&['cliff','raised','stairs'].includes(a.family))v.m.elevation[v.k]={kind:a.family==='raised'?'high':a.family,level:a.level,direction:a.direction||'N'};
   if(old?.property){const yards=v.m.residentialYards;delete yards.fences[v.k];if(a?.blocking)yards.fences[v.k]={x:v.p.x,y:v.p.y,property:old.property,style:a.style,mask:0};const lot=yards.lots?.find(l=>l.id===old.property);if(lot&&!a)lot.fence=lot.fence.filter(k=>k!==v.k)}
  }
  for(const [dx,dy] of [[0,0],...CARD]){const x=v.p.x+dx,y=v.p.y+dy;affected.set(key(r.map,x,y),{map:r.map,x,y})}
 }
 // Recompute all touched joins, including neighbors from earlier batches.
 for(const {map,x,y} of affected.values()){
  const a=fenceAt(ctx,map,x,y);if(!a)continue;
  let mask=0;
  for(let i=0;i<4;i++){
   const [dx,dy]=CARD[i],n=fenceAt(ctx,map,x+dx,y+dy);
   if(n&&a.family===n.family&&a.family!=='bridge'&&a.family!=='seawall'){if(a.property!==n.property){if(a.property&&n.property)continue;throw Error('Joining distinct property or public fence networks requires property review')}if(fenceNeighbor(a,n,i))mask|=1<<i;else if(a.family==='fence'||['raised','cliff'].includes(a.family)&&a.level!==n.level)throw Error('Incompatible adjacent construction joins')}
  }
  if(a.gate&&mask!==(a.axis==='horizontal'?10:5))throw Error('Fence gate requires compatible fence ends');
  const updated={...a,mask};
  if(map==='region'){const t=ctx.surface.sample(x,y).tile;ctx.surface.setWorldEditTile(x,y,{...t,worldEditConstruction:updated})}
  else{const m=ctx.blueprint.details[map],k=x+','+y;if(m.editorWorldConstruction?.[k])m.editorWorldConstruction[k]=updated;if(m.residentialYards?.fences?.[k])m.residentialYards.fences[k]={...m.residentialYards.fences[k],mask}}
 }
 validateConstructionTraversal(ctx,prepared,affected);
 for(const {r,v} of prepared)if(!(bridgeSpec(r.before?.assetId)&&!r.after)&&CAPS.some(c=>ctx.nav.valid(v.p,c)===!!constructionSpec(r.after?.assetId)?.blocking))throw Error('Native construction collision postcondition failed');
 checkGraphs(graphs,ctx);
}
// Validate actual installed geometry, including surviving neighbors from earlier
// batches. Each raised component needs a usable stair and ledges must have
// a real landing. Native regional ledges retain the low-drop semantics.
function validateConstructionTraversal(ctx,prepared,affected){
 const read=(map,x,y)=>fenceAt(ctx,map,x,y),level=(map,x,y)=>map==='region'?ctx.surface.sample(x,y)?.tile?.level||0:ctx.blueprint.details[map].elevation?.[x+','+y]?.level||0;
 const clear=(map,x,y)=>{const w=ctx.surface.project({map,x,y});if(!w)return false;const raw=ctx.surface.sample(w.x,w.y),a=read(map,x,y);return raw?.position.map===map&&raw.position.x===x&&raw.position.y===y&&(!a||a.family==='raised')&&CAPS.every(cap=>ctx.nav.valid({map,x,y},cap))&&!ctx.nav.endpoints(map).some(e=>Math.abs(e.x-x)+Math.abs(e.y-y)<=1)};
 const seen=new Set();
 for(const {map,x,y} of affected.values()){
  const a=read(map,x,y);if(!a)continue;
  if(['stairs','ledge'].includes(a.family)){
   const [dx,dy]=CARD[['N','E','S','W'].indexOf(a.direction)],sign=a.family==='stairs'?1:-1,ux=x+sign*dx,uy=y+sign*dy,lx=x-sign*dx,ly=y-sign*dy;
   if(!clear(map,ux,uy)||!clear(map,lx,ly))throw Error('Construction requires clear upper and lower approaches');
   if(map==='region'&&a.family==='ledge'){
    const m=ctx.surface.sample(x,y).tile,u=ctx.surface.sample(ux,uy).tile,d=ctx.surface.sample(lx,ly).tile;
    if(!ctx.terrain.ledgeHop(u,m,d,dx,dy,FULL))throw Error('Regional ledge cannot complete its native downhill hop');
   }else if(read(map,ux,uy)?.family!=='raised'||level(map,ux,uy)!==a.level||level(map,lx,ly)!==a.level-1)throw Error('Traversal requires explicit upper platform and safe lower landing');
  }
  if(a.family==='raised'&&!seen.has(key(map,x,y))){
   let stair=false;const queue=[{x,y}];seen.add(key(map,x,y));
   for(let i=0;i<queue.length;i++)for(const [dx,dy] of CARD){const q=queue[i],nx=q.x+dx,ny=q.y+dy,b=read(map,nx,ny),k=key(map,nx,ny);if(b?.family==='stairs'&&b.level===a.level){const d=CARD[['N','E','S','W'].indexOf(b.direction)];if(nx+d[0]===q.x&&ny+d[1]===q.y)stair=true}if(b?.family==='raised'&&b.level===a.level&&!seen.has(k)){seen.add(k);queue.push({x:nx,y:ny})}}
   if(!stair)throw Error('Raised ground requires a connected staircase');
  }
 }
}
// Ambient residents and plain signs only. Preserve the native record verbatim
// except for position; progression actors, furniture, rewards and linked doors
// need their own reviewed adapters.
function objectSource(m,kind,id){
 const list=kind==='npc'?m?.npcs:m?.interactive;
 return list?.find(o=>o.id===id)||null;
}
function safeObject(kind,o){
 if(!o||o.quest||o.team||o.sight||o.legendarySpeciesId||o.destination)return false;
 if(kind==='npc')return !o.requirement&&!o.item&&!o.storyFlag&&!o.flag&&o.type==='resident'&&!(o.patrol||[]).length&&(!o.routine||o.routine==='stationary');
 return kind==='prop'&&['sign','furniture','container','hidden','resource','other','switch'].includes(o.type)&&typeof o.id==='string'&&!!o.id;
}
function deletableProp(o){return safeObject('prop',o)&&['sign','furniture','other'].includes(o.type)&&o.repeatable===true&&!o.item&&!o.requirement&&!o.storyFlag&&!o.flag&&!o.quest&&!o.script&&!o.event&&!o.trigger&&!o.reward&&!o.rewards;}
function deletableResident(o){return safeObject('npc',o)&&!o.sceneDecoration&&!o.reward&&!o.rewards&&!o.event&&!o.script&&!o.shop&&!o.service&&!o.trigger&&!o.interactionFlag&&!o.dialogueFlag&&!o.trainerId&&!o.battle&&!o.gift&&!o.flags&&!o.condition&&!o.conditions&&!o.onInteract&&!o.dialogueTree}
function validateObjectRecord(r){
 if(!r||typeof r.map!=='string'||!r.map||r.map==='region'||r.map.startsWith('interior:')||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||!['npc','prop'].includes(r.kind)||!['proposal','gameplay'].includes(r.mode)||typeof r.sourceId!=='string'||!r.sourceId||!safeObject(r.kind,r.before)||r.before.id!==r.sourceId||!['x','y'].every(k=>Number.isInteger(r.before[k])&&r.before[k]>=0)||!r.sourceWorld||!['x','y'].every(k=>Number.isInteger(r.sourceWorld[k])&&r.sourceWorld[k]>=0))throw Error('Invalid native object record');
 if(r.after===null){if(r.mode!=='proposal'||r.destWorld!==null||(r.kind==='npc'?!deletableResident(r.before):!deletableProp(r.before)))throw Error('Only independent decorative objects and ambient residents may be deleted')}
 else if(!r.destWorld||!['x','y'].every(k=>Number.isInteger(r.destWorld[k])&&r.destWorld[k]>=0&&Number.isInteger(r.after[k])&&r.after[k]>=0)||!same(r.after,{...r.before,x:r.after.x,y:r.after.y})||r.after.x===r.before.x&&r.after.y===r.before.y)throw Error('Native object move changes identity or content');
 return r;
}
function objectRecord(c,kind,id,mode,dest,ctx){
 const m=ctx.blueprint.details[c.map],o=objectSource(m,kind,id);
 if(!m||m.kind==='cave'||m.kind==='interior'||!safeObject(kind,o))throw Error('Protected or unsupported native scene object');
 const sourceWorld=ctx.surface.project({map:c.map,x:o.x,y:o.y}),k=o.x+','+o.y;
 if(!sourceWorld||ctx.nav.endpoints(c.map).some(e=>Math.abs(e.x-o.x)+Math.abs(e.y-o.y)<=1)||m.hinodeSpatial?.privateCells?.[k]||m.restrictions?.[k]||m.elevation?.[k])throw Error('Protected native object source');
 let after=null,destWorld=null;
 if(dest){
  const raw=ctx.surface.sample(dest.x,dest.y),p=raw?.position;
  if(!p||p.map!==c.map)throw Error('Object must stay on its original chart');
  const v=physicalTarget({map:c.map,x:dest.x,y:dest.y,localX:p.x,localY:p.y},ctx);
  if(!['grass','yard','path','road','plaza','stone'].includes(v.material)||v.habitat||v.nativeForest||v.m?.editorWorldBlocks?.[v.k]||v.m?.editorWorldConstruction?.[v.k]||v.m?.hinodeLandscape?.placements?.[v.k]||v.m?.hinodeLandscape?.materials?.[v.k]||!CAPS.every(cap=>ctx.nav.valid(p,cap)))throw Error('Object destination is protected or not walkable');
  after={...clone(o),x:p.x,y:p.y};destWorld={x:dest.x,y:dest.y};
 }
 const anchor=mode==='gameplay'?destWorld:sourceWorld;
 const anchorLocal=mode==='gameplay'?after:o;
 if(!anchor||c.x!==anchor.x||c.y!==anchor.y||c.localX!==anchorLocal.x||c.localY!==anchorLocal.y)throw Error('Object anchor no longer matches native identity');
 return validateObjectRecord({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY,kind,sourceId:id,mode,before:clone(o),after,sourceWorld:{x:sourceWorld.x,y:sourceWorld.y},destWorld});
}
function applyObjects(records,ctx){
 if(!records.length)return;
 const prepared=records.map(r=>{const expected=objectRecord(r,r.kind,r.sourceId,r.mode,r.destWorld,ctx);if(!same(r,expected))throw Error('Native object evidence baseline changed');return r});
 const destinations=new Set(),ids=new Set();
 for(const r of prepared){if(ids.has(r.sourceId))throw Error('Duplicate native object edit');ids.add(r.sourceId);if(r.destWorld){const k=r.destWorld.x+','+r.destWorld.y;if(destinations.has(k))throw Error('Duplicate native object destination');destinations.add(k)}}
 const graphs=graphBaselines(records,ctx);
 for(const r of prepared){const m=ctx.blueprint.details[r.map],field=r.kind==='npc'?'npcs':'interactive';m[field]=m[field].flatMap(o=>o.id!==r.sourceId?[o]:r.after?[clone(r.after)]:[])}
 for(const r of prepared){const m=ctx.blueprint.details[r.map],o=objectSource(m,r.kind,r.sourceId);if(!same(o,r.after))throw Error('Native object postcondition failed');if(o&&!CARD.some(([dx,dy])=>CAPS.every(c=>ctx.nav.valid({map:r.map,x:o.x+dx,y:o.y+dy},c))))throw Error('Moved object has no accessible interaction approach')}
 checkGraphs(graphs,ctx);
}


const REQS=['First Critter received','Starter received and rival battle completed',...Array.from({length:8},(_,i)=>'Badge '+(i+1)),'Vegetation cutter learned','Water Critter + saddle','Paragon registered','homestead owned','ruinsOpened','archiveOpened','eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved','Tutorial complete; Badge 1; regionalHistoryRevealed (both ancient tablets)',...Array.from({length:4},(_,i)=>'Paragon trial '+(i+1)+' completed'),'eclipse-hq-guard defeated','eclipse-hq-research defeated','eclipse-hq-commander defeated'];
const knownRequirement=q=>typeof q==='string'&&q.length<=300&&(REQS.includes(q)||q.split(' + ').every(s=>REQS.includes(s)));
const coordinates=c=>({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY});
function validCoord(c){return c&&typeof c.map==='string'&&!!c.map&&['x','y','localX','localY'].every(k=>Number.isInteger(c[k])&&c[k]>=0)&&(c.map!=='region'||c.x===c.localX&&c.y===c.localY)}
function validateRuleRecord(r){
 const validGate=g=>g===null||g&&g.oneWay===false&&g.id===r.id&&typeof g.id==='string'&&!!g.id&&(g.editorWorldGate===true?g.id.startsWith('editor-gate:'):!g.id.startsWith('editor-gate:'))&&typeof g.name==='string'&&g.name.trim()&&g.name.length<=100&&knownRequirement(g.requirement)&&['x','y'].every(k=>Number.isInteger(g[k])&&g[k]>=0);
 if(!validCoord(r)||r.map==='region'&&r.kind!=='gate'||r.map.startsWith('interior:')||!['gate','block'].includes(r.kind))throw Error('Invalid native rule coordinate');
 if(r.kind==='block'){if(r.before!==false||r.after!==true||!['grass','yard','path','road','plaza','stone'].includes(r.terrain))throw Error('Invalid collision rule')}
 else if(!validGate(r.before)||!validGate(r.after)||!['gate-add','gate-update','gate-delete'].includes(r.action)||r.action==='gate-add'&&(r.before!==null||!r.after)||r.action==='gate-update'&&(!r.before||!r.after)||r.action==='gate-delete'&&(!r.before||r.after!==null)||r.after&&(!r.destination||!['x','y'].every(k=>Number.isInteger(r.destination[k])&&r.destination[k]>=0))||!r.after&&r.destination!==null)throw Error('Invalid gate rule');
 if(r.kind==='gate'&&r.map==='region'&&([r.before,r.after].some(g=>g&&/admission$/i.test(g.name))||r.before&&(Math.floor(r.x/25)!==r.before.x||Math.floor(r.y/25)!==r.before.y)||r.after&&(Math.floor(r.destination.x/25)!==r.after.x||Math.floor(r.destination.y/25)!==r.after.y)))throw Error('Regional checkpoint coordinate or admission mismatch');
 if(r.kind==='gate'&&(r.action==='gate-add'&&r.after.editorWorldGate!==true||r.before&&r.after&&!same(r.after,{...r.before,name:r.after.name,x:r.after.x,y:r.after.y,requirement:r.after.requirement})))throw Error('Gate edit changes protected native identity or metadata');
 return r;
}
function ruleTarget(c,ctx,ignoreGate=null){
 const v=physicalTarget(c,ctx,{ignoreGate});
 if(v.p.map==='region'||v.m.kind==='cave'||v.m.kind==='interior'||v.p.x<2||v.p.y<2||v.p.x>=v.m.w-2||v.p.y>=v.m.h-2||!['grass','yard','path','road','plaza','stone'].includes(v.material)||v.nativeForest||v.habitat||v.m.editorWorldBlocks?.[v.k]||v.m.hinodeLandscape?.placements?.[v.k]||v.m.hinodeLandscape?.materials?.[v.k]||!ignoreGate&&!CAPS.every(cap=>ctx.nav.valid(v.p,cap)))throw Error('Protected gameplay rule target');
 return v;
}
function blockRecord(c,ctx){const v=ruleTarget(c,ctx);return validateRuleRecord({...coordinates(c),kind:'block',terrain:v.material,before:false,after:true})}
function regionalGateCell(x,y,ctx,{whole=false}={}){
 const {surface,terrain,blueprint}=ctx,r=blueprint.region,s=terrain.cellSize;
 if(s!==25||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=r.w||y>=r.h)throw Error('Regional gate outside coarse world');
 if([...(r.places||[]),...(r.npcs||[]),...(r.interactive||[]),...(r.npcs||[]).flatMap(n=>n.patrol||[])].some(o=>o.x===x&&o.y===y))throw Error('Linked regional location requires its dedicated progression adapter');
 if(!terrain.cell(x,y)?.routeIds?.length)throw Error('Checkpoint must be on an existing authored surface route');
 let available=0;
 for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++){const raw=surface.sample(x*s+dx,y*s+dy);if(raw?.position.map!=='region'){if(whole)throw Error('Regional checkpoint touches a chart');continue}const t=raw.tile;if(t.connectorIds?.length||t.worldEditConstruction||t.worldEditMaterial||t.worldEditBlocked){if(whole)throw Error('Regional checkpoint touches a connector or other world edit');continue}if(terrain.passable(t,FULL,true))available++}
 if(!available)throw Error('Regional checkpoint has no native traversable approach');
}
function regionalGateRecord(c,p,ctx){
 const r=ctx.blueprint.region,raw=ctx.surface.sample(c.x,c.y),add=p.action==='gate-add',del=p.action==='gate-delete',sx=Math.floor(c.x/25),sy=Math.floor(c.y/25);
 if(raw?.position.map!=='region'||raw.position.x!==c.x||raw.position.y!==c.y)throw Error('Regional gate projection changed');
 const id=add?'editor-gate:region:'+c.localX+','+c.localY:p.id.slice('gate:region:'.length),old=(r.gates||[]).find(g=>g.id===id)||null;
 if(add?(p.id!=='gate-draft:'+c.x+','+c.y||old):p.id!=='gate:region:'+id||!old||old.oneWay!==false||old.x!==sx||old.y!==sy||/admission$/i.test(old.name))throw Error('Protected or changed regional gate');
 let after=null,destination=null;
 if(!del){const q=ctx.surface.sample(p.x,p.y)?.position,x=Math.floor(p.x/25),y=Math.floor(p.y/25);if(q?.map!=='region'||!knownRequirement(p.requirement)||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||/admission$/i.test(p.name)||r.gates.some(g=>g.id!==id&&g.x===x&&g.y===y))throw Error('Invalid regional gate target or requirement');
  regionalGateCell(x,y,ctx,{whole:add||x!==sx||y!==sy});
  after=old?{...clone(old),name:p.name,x,y,requirement:p.requirement}:{id,type:'editor',name:p.name,x,y,requirement:p.requirement,notes:'Permanent editor gate',oneWay:false,direction:'',editorWorldGate:true};destination={x:p.x,y:p.y};
 }
 if(old)regionalGateCell(sx,sy,ctx,{whole:del||after.x!==sx||after.y!==sy});
 return validateRuleRecord({...coordinates(c),kind:'gate',id,action:p.action,before:old?clone(old):null,after,destination});
}
function verifyRegionalGateRecord(r,ctx,caps=CAPS){
 const {terrain,surface,blueprint}=ctx,gates=blueprint.region.gates;
 if(!same(gates.find(g=>g.id===r.id)||null,r.after))throw Error('Regional gate identity mismatch');
 const cells=new Map([r.before,r.after].filter(Boolean).map(g=>[g.x+','+g.y,g]));
 for(const q of cells.values())for(let dy=0;dy<25;dy++)for(let dx=0;dx<25;dx++){
  const raw=surface.sample(q.x*25+dx,q.y*25+dy);if(raw?.position.map!=='region'||raw.tile.connectorIds?.length)continue;
  for(const cap of caps){const expected=terrain.passable(raw.tile,cap,true)&&gates.filter(g=>g.x===q.x&&g.y===q.y&&!/admission$/i.test(g.name)).every(g=>terrain.meets(g.requirement,cap));if(!!terrain.passable(raw.tile,cap)!==!!expected)throw Error('Regional checkpoint capability mismatch')}
 }
 return true;
}
function gateRecord(c,p,ctx){
 if(!validCoord(c)||!p||!['gate-add','gate-update','gate-delete'].includes(p.action))throw Error('Invalid native checkpoint proposal');
 if(c.map==='region')return regionalGateRecord(c,p,ctx);
 const m=ctx.blueprint.details[c.map],add=p.action==='gate-add',del=p.action==='gate-delete';
 if(!m)throw Error('Unknown gate map');
 const id=add?'editor-gate:'+c.map+':'+c.localX+','+c.localY:p.id.slice(('gate:'+c.map+':').length),old=(m.gates||[]).find(g=>g.id===id)||null;
 if(add?(p.id!=='gate-draft:'+c.x+','+c.y||old):p.id!=='gate:'+c.map+':'+id||!old||old.oneWay!==false||old.x!==c.localX||old.y!==c.localY)throw Error('Gate identity or one-way rule is protected');
 const authored=!!old&&!old.editorWorldGate,samePosition=!!old&&!del&&p.x===c.x&&p.y===c.y;
 if(!authored||!samePosition)ruleTarget(c,ctx,old?.id);
 let after=null,destination=null;
 if(!del){
  const q=ctx.surface.sample(p.x,p.y)?.position;
  if(q?.map!==c.map||!knownRequirement(p.requirement)||typeof p.name!=='string'||!p.name.trim()||p.name.length>100)throw Error('Invalid gate target or requirement');
  if(!authored||!samePosition)ruleTarget({map:c.map,x:p.x,y:p.y,localX:q.x,localY:q.y},ctx,old&&old.x===q.x&&old.y===q.y?id:null);
  after=old?{...clone(old),name:p.name,x:q.x,y:q.y,requirement:p.requirement}:{id,type:'editor',name:p.name,x:q.x,y:q.y,requirement:p.requirement,notes:'Permanent editor gate',oneWay:false,direction:'',editorWorldGate:true};destination={x:p.x,y:p.y};
 }
 return validateRuleRecord({...coordinates(c),kind:'gate',id,action:p.action,before:old?clone(old):null,after,destination});
}
function applyRules(records,ctx){
 if(!records.length)return;
 const cells=new Set(),ids=new Set();
 for(const r of records){
  validateRuleRecord(r);
  const p=r.kind==='gate'?{action:r.action,id:r.action==='gate-add'?'gate-draft:'+r.x+','+r.y:'gate:'+r.map+':'+r.id,...(r.after?{name:r.after.name,requirement:r.after.requirement,...r.destination}:{})}:null;
  if(!same(r,p?gateRecord(r,p,ctx):blockRecord(r,ctx)))throw Error('Rule baseline changed');
  if(p){if(ids.has(r.id))throw Error('Duplicate gate');ids.add(r.id)}
  for(const k of new Set(r.map==='region'?[r.before,r.after].filter(Boolean).map(g=>'coarse-gate:'+g.x+','+g.y):[key(r.map,r.localX,r.localY),...(p&&r.after?[key(r.map,r.after.x,r.after.y)]:[])])){if(cells.has(k))throw Error('Overlapping gameplay rules');cells.add(k)}
 }
 const graphs=graphBaselines(records,ctx);
 for(const r of records){const m=r.map==='region'?ctx.blueprint.region:ctx.blueprint.details[r.map];if(r.kind==='block'){(m.editorWorldBlocks??={})[r.localX+','+r.localY]=true;(m.editorWorldRuleBlocks??={})[r.localX+','+r.localY]=true}else{m.gates=m.gates.filter(g=>g.id!==r.id);if(r.after)m.gates.push(clone(r.after))}}
 if(records.some(r=>r.map==='region'))ctx.terrain.refreshGateIndex();
 for(const r of records){if(r.map==='region'){verifyRegionalGateRecord(r,ctx);continue}const m=ctx.blueprint.details[r.map];if(r.kind==='block'){if(CAPS.some(c=>ctx.nav.valid({map:r.map,x:r.localX,y:r.localY},c)))throw Error('Collision postcondition failed')}else{if(!same(m.gates.find(g=>g.id===r.id)||null,r.after))throw Error('Gate identity postcondition failed');if(r.after)for(const c of CAPS)if(!!ctx.nav.valid({map:r.map,x:r.after.x,y:r.after.y},c)!==!!ctx.terrain.meets(r.after.requirement,c))throw Error('Gate requirement postcondition failed')}}
 checkGraphs(graphs,ctx);
}
function validateLayeredRecord(r){
 if(!validCoord(r)||!['water',...HABITAT_LAND].includes(r.beforeTerrain)||r.beforeTerrain===r.afterTerrain)throw Error('Invalid combined terrain baseline');
 validateEncounterRecord({...coordinates(r),terrain:r.afterTerrain,before:r.before,after:r.after,source:r.source});
 if(r.before&&(r.before.kind==='water')!==(r.beforeTerrain==='water'))throw Error('Invalid previous habitat');
 return r;
}
function layeredRecord(c,material,source,ctx){
 const v=physicalTarget(c,ctx,{terrain:true});
 if(v.nativeForest||v.t.overlay||v.t.naturalBorder||v.t.worldEditBlocked||v.m?.editorWorldBlocks?.[v.k]||v.m?.hinodeLandscape?.placements?.[v.k]||v.m?.hinodeLandscape?.materials?.[v.k]||v.m?.kind==='cave'||v.m?.kind==='interior'||!ctx.nav.valid(v.p,FULL))throw Error('Protected combined habitat target');
 const config=v.p.map==='region'?v.t.encounterConfig:v.m?.encounterConfig?.[v.k];
 return validateLayeredRecord({...coordinates(c),beforeTerrain:v.material,afterTerrain:material,before:v.habitat?{kind:v.habitat,config:clone(config)}:null,after:ctx.profileSnapshots?.has(source)?clone(ctx.profileSnapshots.get(source)):profileSource(ctx.blueprint,source),source});
}
function applyLayered(records,ctx){
 const prepared=records.map(r=>{if(!same(r,layeredRecord(r,r.afterTerrain,r.source,ctx)))throw Error('Combined baseline changed');return {r,v:physicalTarget(r,ctx,{terrain:true})}});
 for(const {r,v} of prepared){const p=r.after;
  if(v.p.map==='region')ctx.surface.setWorldEditTile(v.p.x,v.p.y,{...v.t,terrain:r.afterTerrain,worldEditMaterial:r.afterTerrain,worldEditBlocked:false,worldEditForest:false,naturalBorder:null,landGrass:p?.kind==='land',encounter:p?.kind||null,encounterConfig:p?clone(p.config):null});
  else{v.m.terrain[v.p.y*v.m.w+v.p.x]=r.afterTerrain;(v.m.editorWorldMaterials??={})[v.k]=r.afterTerrain;v.m.encounters??={};v.m.encounterConfig??={};if(p){v.m.encounters[v.k]=p.kind;v.m.encounterConfig[v.k]=clone(p.config)}else{delete v.m.encounters[v.k];delete v.m.encounterConfig[v.k]}}
 }
 for(const {r,v} of prepared){const raw=ctx.surface.sample(r.x,r.y),hab=ctx.habitatRule(raw.tile,v.m,v.p.x,v.p.y),cfg=v.p.map==='region'?raw.tile.encounterConfig:v.m.encounterConfig?.[v.k];if(ctx.visualKind(raw)!==r.afterTerrain||hab!==(r.after?.kind||null)||r.after&&!same(cfg,r.after.config)||!ctx.nav.valid(v.p,FULL)||r.afterTerrain==='water'&&ctx.nav.valid(v.p,{...FULL,waterCritter:false,saddle:false}))throw Error('Combined habitat postcondition failed')}
}

function remapEntranceGraph(graph,aliases){
 const labels=new Map(),edges=new Map(),id=n=>aliases.get(n)??n;
 for(const [n,l] of graph.labels){const k=id(n);if(labels.has(k))throw Error('Entrance graph alias collides');labels.set(k,l)}
 for(const [n,out] of graph.edges)edges.set(id(n),out.map(id));
 return {labels,edges};
}
async function applyNativeEntrances(blueprint,terrain,settlements,surface,layout,ops,createNav,town,chartGraph,compareGraph,remapGraph){
 const initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},caps=[initial,{...initial,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true},{...initial,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true}}];
 const create=()=>createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),before=create(),charts=new Set(layout.charts().map(c=>c.id)),groups=new Map(),seen=new Set(),topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]};
 const key=(x,y)=>x+','+y,same=(a,b)=>a?.map===b?.map&&a?.x===b?.x&&a?.y===b?.y;
 const protectedAt=(m,map,x,y,ignore)=>{const k=key(x,y);return !!(surface.localOverride(map,x,y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.id!==ignore&&n.x===x&&n.y===y))};
 for(const o of ops){
  const m=blueprint.details[o.map],s=o.source,b=m?.places?.find(b=>b.id===s.buildingId),l=before.buildingLinks().find(l=>l.id===s.id),d=m?.interactive?.find(d=>d.id===s.id&&d.type==='door'),target={map:o.map,x:o.x,y:o.y},old={map:o.map,x:s.x,y:s.y},p={map:o.map,x:o.x,y:o.y+1},oldApproach={map:o.map,x:s.x,y:s.y+1};
  if(!charts.has(o.map)||!m?.approvedLayout||!b?.interior||!['home','shop','center','public'].includes(b.type)||b.name==='Player home'||b.name==='Personal Home'||!l||l.kind!=='building'||l.rear||l.requirement||!same(l.a,old)||l.b.map!==s.map||l.exitId!==s.exitId||l.b.map!=='interior:'+b.id||!d||d.requirement||d.x!==s.x||d.y!==s.y||s.y!==b.y+b.h-1||o.y!==s.y||o.x<b.x+1||o.x>=b.x+b.w-1||Math.abs(o.x-s.x)!==1||!m.facadeCollision?.[b.id]||m.terrain[s.y*m.w+s.x]!=='door'||m.terrain[o.y*m.w+o.x]!==o.terrain||seen.has(s.id)||m.editorEntrances)throw Error('Protected or changed native entrance');
  if(before.buildingLinks().some(q=>q.id!==l.id&&(q.a.map===o.map&&q.a.x>=b.x&&q.a.x<b.x+b.w&&q.a.y>=b.y&&q.a.y<=b.y+b.h||q.b.map===l.b.map))||before.endpoints(o.map).some(e=>e.id!==l.id&&(same({map:o.map,...e},target)||same({map:o.map,...e},p)))||protectedAt(m,o.map,s.x,s.y,d.id)||protectedAt(m,o.map,o.x,o.y)||protectedAt(m,o.map,p.x,p.y)||protectedAt(m,o.map,oldApproach.x,oldApproach.y))throw Error('Entrance or approach overlaps protected native data');
  if(!caps.every(c=>before.valid(old,c)&&before.valid(oldApproach,c)&&before.valid(p,c)&&!before.valid(target,c)&&before.localElevationStep(o.map,oldApproach.x,oldApproach.y,old.x,old.y)))throw Error('Entrance requires a solid facade socket and two safe approaches');
  if(!before.endpoints(l.b.map).some(e=>e.id===s.exitId&&e.x===l.b.x&&e.y===l.b.y))throw Error('Missing reciprocal native doorway');
  // Existing save coordinates are preserved by the unchanged map IDs; old
  // threshold saves still require separate migration review before release.
  let u=groups.get(o.map);if(!u){u={m,map:o.map,changes:[],original:{terrain:m.terrain,interactive:m.interactive,facadeCollision:m.facadeCollision},graphs:caps.map(c=>chartGraph(m,o.map,before,c,topology))};groups.set(o.map,u)}
  u.changes.push({o,b,l,d,target,old,p,oldApproach});seen.add(s.id);
 }
 try{
  for(const u of groups.values()){
   const m=u.m;m.terrain=m.terrain.slice();m.interactive=m.interactive.map(d=>({...d}));m.editorEntrances=Object.create(null);
   for(const q of u.changes){const {o,d,old,target}=q,n=m.interactive.find(v=>v.id===d.id);
    m.terrain[old.y*m.w+old.x]=o.terrain;m.terrain[target.y*m.w+target.x]='door';n.x=target.x;n.y=target.y;
    m.editorEntrances[key(target.x,target.y)]=Object.freeze({...o,returnPoint:{...q.l.b}});
   }
   // Recompute collision from the actual remapped facade artwork; reject
   // missing art and changes to unrelated building masks.
   await town.prepareCollision({details:{[u.map]:m}});
   const changed=new Set(u.changes.map(q=>q.b.id));
   for(const [id,mask] of Object.entries(u.original.facadeCollision))if(!changed.has(id)&&JSON.stringify(mask)!==JSON.stringify(m.facadeCollision?.[id]))throw Error('Unrelated facade collision changed');
   for(const q of u.changes)if(!m.facadeCollision?.[q.b.id])throw Error('Updated facade collision artwork unavailable');
  }
  const after=create();
  for(const u of groups.values()){
   const aliases=new Map(u.changes.map(q=>[q.target.y*u.m.w+q.target.x,q.old.y*u.m.w+q.old.x]));
   for(let i=0;i<caps.length;i++){
    const cap=caps[i],g=chartGraph(u.m,u.map,after,cap,topology),remapped=remapGraph(g,aliases),original=u.graphs[i];
    if(remapped.labels.size!==original.labels.size||[...original.labels.keys()].some(n=>!remapped.labels.has(n)))throw Error('Facade relocation changed unrelated walkable cells');
    compareGraph(original,remapped);
    for(const q of u.changes){
     const l=after.buildingLinks().find(l=>l.id===q.l.id);
     if(!l||!same(l.a,q.target)||!same(l.b,q.l.b)||l.exitId!==q.l.exitId||l.requirement!==q.l.requirement||after.valid(q.old,cap)||!after.valid(q.target,cap))throw Error('Native facade/reciprocal link mismatch');
     const session=create();if(!session.restore(q.p,cap)||!session.step(0,-1,cap)||!same(session.position(),q.target)||!session.transition(l.id,cap)||!same(session.position(),l.b)||!session.transition(l.exitId,cap)||!same(session.position(),q.target)||!session.step(0,1,cap)||!same(session.position(),q.p))throw Error('Native entrance and return traversal failed');
    }
   }
  }
 }catch(e){for(const u of groups.values()){Object.assign(u.m,u.original);delete u.m.editorEntrances}throw e}
}
function compareChartConnectivity(before,after){
 const forward=new Map(),reverse=new Map();
 for(const [id,b] of after.labels){const a=before.labels.get(id);if(!a)throw Error('Traversal opens a previously blocked tile');if(forward.has(a)&&forward.get(a)!==b)throw Error('Traversal disconnects previously connected settlement ground');if(reverse.has(b)&&reverse.get(b)!==a)throw Error('Traversal merges previously separated settlement ground');forward.set(a,b);reverse.set(b,a)}
 for(const [id,targets] of after.edges)for(const n of targets){const a=before.labels.get(id),b=before.labels.get(n);if(a!==b&&!before.edges.get(id)?.includes(n))throw Error('Traversal creates a new directed crossing between native components')}
 return true;
}

function validateEntranceRecord(r){
 const s=r?.source;
 if(!validCoord(r)||r.map==='region'||r.map.startsWith('interior:')||!['grass','yard','path','road','plaza','stone','wall','floor'].includes(r.terrain)||!s||Object.keys(s).sort().join(',')!=='buildingId,exitId,id,map,x,y'||![s.id,s.exitId,s.buildingId,s.map].every(v=>typeof v==='string'&&v.length>0)||s.id===s.exitId||s.map!=='interior:'+s.buildingId||!Number.isInteger(s.x)||s.x<1||s.y!==r.localY||Math.abs(s.x-r.localX)!==1)throw Error('Invalid native entrance record');
 return r;
}
function entranceCells(r){return [key(r.map,r.localX,r.localY),key(r.map,r.source.x,r.source.y),key(r.map,r.localX,r.localY+1),key(r.map,r.source.x,r.source.y+1)]}
function checkRegionalGateReservations(batches){
 const affected=new Set();for(const b of batches)for(const r of b.rules||[])if(r.map==='region')for(const g of [r.before,r.after].filter(Boolean))affected.add(g.x+','+g.y);
 if(!affected.size)return;
 for(const b of batches)for(const r of [...b.scenery,...(b.terrain||[]),...(b.encounters||[]),...(b.construction||[]),...(b.layered||[])])if(r.map==='region'&&affected.has(Math.floor(r.x/25)+','+Math.floor(r.y/25)))throw Error('Physical edit overlaps regional checkpoint cell; reconcile layers');
}
function checkEntranceReservations(batches){
 const cells=new Set(),ids=new Set(),lots=new Set();
 for(const b of batches)for(const r of b.entrances||[]){const lot=r.map+':'+r.source.buildingId;if(ids.has(r.source.id)||lots.has(lot))throw Error('Repeated entrance change requires baseline reconciliation');ids.add(r.source.id);lots.add(lot);for(const k of entranceCells(r)){if(cells.has(k))throw Error('Entrance footprint overlaps another doorway');cells.add(k)}}
 if(!cells.size)return;
 for(const b of batches){
  for(const r of [...b.scenery,...(b.terrain||[]),...(b.encounters||[]),...(b.construction||[]),...(b.layered||[])])if(cells.has(key(r.map,r.localX,r.localY)))throw Error('World edit overlaps a protected entrance threshold or approach');
  for(const r of b.objects||[])for(const p of [r.before,r.after].filter(Boolean))if(cells.has(key(r.map,p.x,p.y)))throw Error('Object overlaps a protected entrance threshold or approach');
  for(const r of b.rules||[])for(const k of [key(r.map,r.localX,r.localY),...(r.kind==='gate'&&r.after?[key(r.map,r.after.x,r.after.y)]:[])])if(cells.has(k))throw Error('Rule overlaps a protected entrance threshold or approach');
 }
}
async function applyEntrances(layers,{blueprint,terrain,settlements,surface,layout,createNav,town}){
 if(!layers.entrances.length)return;
 for(const r of layers.entrances){const p=surface.sample(r.x,r.y)?.position;if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY)throw Error('Entrance projection changed')}
 await applyNativeEntrances(blueprint,terrain,settlements,surface,layout,layers.entrances.map(r=>({map:r.map,x:r.localX,y:r.localY,source:r.source,terrain:r.terrain})),createNav,town,chartConnectivity,compareChartConnectivity,remapEntranceGraph);
}
// Saves on a replaced threshold are recovered to the original exterior
// approach only; no transition, map change or new progression capability.
function recoverEntrance(nav,p,cap){
 if(!p||p.map==='region')return false;const m=nav.mapDetail(p.map),r=Object.values(m?.editorEntrances||{}).find(e=>e.source.x===p.x&&e.source.y===p.y);
 if(!r)return false;const q={map:p.map,x:p.x,y:p.y+1};
 return !!(nav.valid(q,cap)&&nav.restore(q,cap));
}
function validateBatch(b,id){
 if(!b||b.format!=='critters-world-edit-batch'||b.version!==VERSION||b.id!==id||!digestPattern.test(b.draftSha256)||!Array.isArray(b.scenery)||!Array.isArray(b.terrain??[])||!Array.isArray(b.encounters??[])||!Array.isArray(b.construction??[])||!Array.isArray(b.objects??[])||!Array.isArray(b.rules??[])||!Array.isArray(b.layered??[])||!Array.isArray(b.entrances??[])||!Array.isArray(b.buildings??[])||[b.scenery,b.terrain,b.encounters,b.construction,b.objects,b.rules,b.layered,b.entrances,b.buildings].reduce((n,a)=>n+(a?.length||0),0)===0||[b.scenery,b.terrain,b.encounters,b.construction,b.objects,b.rules,b.layered,b.entrances,b.buildings].reduce((n,a)=>n+(a?.length||0),0)>MAX*4)throw Error('Invalid compiled world batch '+id);
 const seen=new Set(),ids=new Set();
 for(const r of b.scenery){
  if(!r||typeof r.map!=='string'||!r.map||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||typeof r.terrain!=='string'||!own(r,'before')||!own(r,'after')||typeof r.depth!=='boolean')throw Error('Invalid compiled scenery coordinate');
  if(r.map==='region'&&(r.x!==r.localX||r.y!==r.localY))throw Error('Invalid regional projection');
  const k=key(r.map,r.localX,r.localY);if(seen.has(k))throw Error('Duplicate scenery cell');seen.add(k);
  validateSceneryAsset(r.before);validateSceneryAsset(r.after);
  if(r.after){if(ids.has(r.after.id))throw Error('Duplicate destination scenery identity');ids.add(r.after.id)}
 }
 const terrainSeen=new Set();for(const r of b.terrain||[]){validateTerrainRecord(r);const k=key(r.map,r.localX,r.localY);if(terrainSeen.has(k))throw Error('Duplicate terrain cell');terrainSeen.add(k)}
 const habitatSeen=new Set();for(const r of b.encounters||[]){validateEncounterRecord(r);const k=key(r.map,r.localX,r.localY);if(habitatSeen.has(k))throw Error('Duplicate encounter cell');habitatSeen.add(k)}
 const buildSeen=new Set(),objectSeen=new Set();for(const r of b.construction||[]){validateConstructionRecord(r);const k=key(r.map,r.localX,r.localY);if(buildSeen.has(k))throw Error('Duplicate construction cell');buildSeen.add(k)}
 for(const r of b.objects||[]){validateObjectRecord(r);if(objectSeen.has(r.sourceId))throw Error('Duplicate native object');objectSeen.add(r.sourceId)}
 const rs=new Set(),ls=new Set();for(const r of b.rules||[]){validateRuleRecord(r);const k=key(r.map,r.localX,r.localY);if(rs.has(k))throw Error('Duplicate rule');rs.add(k)}
 for(const r of b.layered||[]){validateLayeredRecord(r);const k=key(r.map,r.localX,r.localY);if(ls.has(k)||terrainSeen.has(k)||habitatSeen.has(k)||seen.has(k)||buildSeen.has(k))throw Error('Overlapping layered edit');ls.add(k)}
 const es=new Set();for(const r of b.entrances||[]){validateEntranceRecord(r);if(es.has(r.source.id))throw Error('Duplicate entrance identity');es.add(r.source.id)}
 checkEntranceReservations([b]);checkRegionalGateReservations([b]);checkBuildingReservations([b]);
 return b;
}
function checkBuildingReservations(batches){
 const lots=new Set(),names=new Set();
 for(const batch of batches){
  const edited=new Set();for(const type of ['scenery','terrain','encounters','construction','objects','rules','layered','entrances'])for(const r of batch[type]||[]){edited.add(key(r.map,r.localX,r.localY));if(type==='objects'||type==='rules'){for(const p of [r.before,r.after])if(p&&Number.isInteger(p.x)&&Number.isInteger(p.y))edited.add(key(r.map,p.x,p.y));}if(type==='entrances'){for(const p of [{x:r.localX,y:r.localY+1},{x:r.source.x,y:r.source.y},{x:r.source.x,y:r.source.y+1}])edited.add(key(r.map,p.x,p.y));}}
  for(const k of edited)if(lots.has(k))throw Error('World edit overlaps a permanent building footprint or approach');
  for(const r of batch.buildings||[]){Buildings().validateRecord(r);const n=r.map+':'+r.proposal.name.toLowerCase();if(names.has(n))throw Error('Duplicate new building name');names.add(n);for(const q of Buildings().reservedCells(r)){const k=key(q.map,q.x,q.y);if(lots.has(k)||edited.has(k))throw Error('New building footprint overlaps another edit');lots.add(k);}}
 }
}
function buildLayers(manifest,batches){
 const m=validateManifest(manifest),scenery=new Map(),ground=new Map(),habitats=new Map(),construction=new Map(),objects=new Map(),rules=new Map();
 if(batches.length!==m.batches.length)throw Error('Incomplete world edit batch list');
 for(let i=0;i<batches.length;i++){
  const b=validateBatch(batches[i],m.batches[i].id);
  // Compare against the preceding batch, retaining explicit null tombstones.
  for(const r of b.scenery){const k=key(r.map,r.localX,r.localY),old=scenery.get(k);if(old&&!same(old.after,r.before))throw Error('World scenery baseline conflict at '+k)}
  for(const r of b.scenery)scenery.set(key(r.map,r.localX,r.localY),clone(r));
  for(const r of b.terrain||[]){const k=key(r.map,r.localX,r.localY),old=ground.get(k);if(old&&old.after!==r.before)throw Error('World terrain baseline conflict at '+k);ground.set(k,clone(r))}
  for(const r of b.encounters||[]){const k=key(r.map,r.localX,r.localY),old=habitats.get(k);if(old&&!same(old.after,r.before))throw Error('World encounter baseline conflict at '+k);habitats.set(k,clone(r))}
  for(const r of b.construction||[]){const k=key(r.map,r.localX,r.localY),old=construction.get(k);if(old&&!same(old.after,r.before))throw Error('World construction baseline conflict at '+k);construction.set(k,clone(r))}
  for(const r of b.objects||[]){const old=objects.get(r.sourceId);if(old&&!same(old.after,r.before))throw Error('World object baseline conflict');objects.set(r.sourceId,clone(r))}
  for(const r of b.rules||[]){const k=r.kind==='gate'?'gate:'+r.id:'block:'+key(r.map,r.localX,r.localY),old=rules.get(k);if(old&&!same(old.after,r.before))throw Error('Gameplay rule baseline conflict');rules.set(k,clone(r))}
  for(const r of b.layered||[]){const k=key(r.map,r.localX,r.localY),old=ground.get(k),hab=habitats.get(k);if(old&&old.after!==r.beforeTerrain||hab&&!same(hab.after,r.before))throw Error('Layered baseline conflict');ground.set(k,{...coordinates(r),before:r.beforeTerrain,after:r.afterTerrain});habitats.set(k,{...coordinates(r),terrain:r.afterTerrain,before:r.before,after:r.after,source:r.source})}
 }
 checkEntranceReservations(batches);checkRegionalGateReservations(batches);checkBuildingReservations(batches);
 const identities=new Set();
 for(const r of scenery.values())if(r.after){if(identities.has(r.after.id))throw Error('Duplicate published scenery identity');identities.add(r.after.id)}
 for(const r of construction.values())if(r.after){if(identities.has(r.after.id))throw Error('Duplicate published construction identity');identities.add(r.after.id)}
 return Object.freeze({sceneryAt:(map,x,y)=>scenery.get(key(map,x,y))||null,scenery:[...scenery.values()],terrainAt:(map,x,y)=>ground.get(key(map,x,y))||null,terrain:[...ground.values()],encounterAt:(map,x,y)=>habitats.get(key(map,x,y))||null,encounters:[...habitats.values()],constructionAt:(map,x,y)=>construction.get(key(map,x,y))||null,construction:[...construction.values()],objectById:id=>objects.get(id)||null,objects:[...objects.values()],rules:[...rules.values()],entrances:batches.flatMap(b=>b.entrances||[]).map(clone),buildings:batches.flatMap(b=>b.buildings||[]).map(clone),ruleAt:id=>rules.get(id)||null,history:batches.map(clone),batches:m.batches.map(b=>b.id)});
}
async function load({fetcher=fetch,hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('')}={}){
 const read=async p=>{if(root.CRITTERS_PINNED_WORLD_EDITS){if(!own(root.CRITTERS_PINNED_WORLD_EDITS,p))throw Error('World layer not pinned: '+p);return new TextEncoder().encode(root.CRITTERS_PINNED_WORLD_EDITS[p])}const response=await fetcher(p,{cache:'no-store'});if(!response.ok)throw Error('World edits unavailable: '+p);return new Uint8Array(await response.arrayBuffer())};
 const parse=bytes=>JSON.parse(new TextDecoder().decode(bytes));
 const manifest=validateManifest(parse(await read(MANIFEST))),batches=[];
 for(const desc of manifest.batches){const bytes=await read(desc.path);if(bytes.byteLength!==desc.bytes||await hash(bytes)!==desc.sha256)throw Error('World edit digest mismatch: '+desc.id);batches.push(parse(bytes))}
 const layers=buildLayers(manifest,batches),interiorBatches=[];
 for(const d of manifest.interiorBatches||[]){const bytes=await read(d.path);if(bytes.byteLength!==d.bytes||await hash(bytes)!==d.sha256)throw Error('Interior batch digest mismatch: '+d.id);if(!root.CRITTERS_INTERIOR_EDITS)throw Error('Interior release runtime unavailable');interiorBatches.push(root.CRITTERS_INTERIOR_EDITS.validateBatch(parse(bytes),d.id));}
 const advancedBatches=[];for(const d of manifest.advancedBatches||[]){const bytes=await read(d.path);if(bytes.byteLength!==d.bytes||await hash(bytes)!==d.sha256)throw Error('Advanced batch digest mismatch: '+d.id);advancedBatches.push(root.CRITTERS_ADVANCED_EDITS.validate(parse(bytes),d.id));}
 const extras={...(interiorBatches.length?{interiorBatches}:{}),...(advancedBatches.length?{advancedBatches}:{})};
 if(!manifest.firstMap)return Object.freeze({...layers,...extras});
 if(!root.CRITTERS_FIRST_MAP_PREVIEW?.loadRelease)throw Error('First map release runtime unavailable');
 const firstMap=await root.CRITTERS_FIRST_MAP_PREVIEW.loadRelease(manifest.firstMap,read,hash);
 const secondMap=manifest.secondMap?await root.CRITTERS_SECOND_MAP.loadRelease(manifest.secondMap,read,hash):null;
 return Object.freeze({...layers,...extras,firstMap,...(secondMap?{secondMap}:{})});
}
// The approved packed baseline is installed first; later native batches
// override only their explicit records. Retain first-map tombstones and IDs.
function mergeFirstMap(first, later){
 if(!first)return later;
 const join=(a,b,id)=>[...new Map([...a,...b].map(r=>[id(r),r])).values()];
 const coord=r=>key(r.map,r.localX,r.localY);
 const scenery=join(first.scenery,later.scenery,coord),terrain=join(first.terrain,later.terrain,coord),encounters=join(first.encounters,later.encounters,coord),construction=join(first.construction,later.construction,coord),objects=join(first.objects,later.objects,r=>r.sourceId);
 const lookup=rows=>{const m=new Map(rows.map(r=>[coord(r),r]));return (map,x,y)=>m.get(key(map,x,y))||null;};
 const byId=new Map(objects.map(r=>[r.sourceId,r]));
 return Object.freeze({...later,scenery,terrain,encounters,construction,objects,sceneryAt:lookup(scenery),terrainAt:lookup(terrain),encounterAt:lookup(encounters),constructionAt:lookup(construction),objectById:id=>byId.get(id)||null,batches:['batch-first-map',...later.batches],firstMapReport:first.report});
}
// Phase 11.32.3 only changes visual scenery on native walkable, unprotected tiles.
// Structural and water changes require their own collision/traversal adapters.
function assertSceneryTarget(r,{surface,nav,blueprint,visualKind,habitatRule}){
 const raw=surface.sample(r.x,r.y),p=raw?.position,t=raw?.tile,m=p?.map==='region'?null:blueprint.details[p?.map],k=r.localX+','+r.localY;
 const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY||visualKind(raw)!==r.terrain||!['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(r.terrain)||!nav.valid(p,cap)||t.worldEditConstruction||m?.editorWorldConstruction?.[k]||habitatRule(t,m,p.x,p.y)||surface.localOverride(p.map,p.x,p.y)||t.overlay&&t.overlay!=='path'||t.bridge||t.waterRoute||t.naturalBorder||t.restriction||t.cutter||t.elevationKind||t.level||t.ledgeDirection||t.connectorIds?.length||m?.restrictions?.[k]||m?.elevation?.[k]||m?.residentialYards?.fences?.[k]||m?.hinodeLandscape?.solids?.[k]||m?.hinodeSpatial?.privateCells?.[k]||nav.endpoints(p.map).some(e=>e.x===p.x&&e.y===p.y&&e.kind!=='settlement')||(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)||[...(m?.interactive||[]),...(m?.npcs||[]),...(m?.gates||[]),...(m?.npcs||[]).flatMap(o=>o.patrol||[])].some(o=>o.x===p.x&&o.y===p.y))throw Error('Published scenery conflicts with protected world tile '+r.map+':'+k);
 return true;
}
// Physical changes retain native route requirements, elevation and seam rules.
// The renderer consumes the same material and collision records as navigation.
const LAND=['grass','yard','path','road','plaza','stone','sand','desert','snow','swamp','rice','beach','floor','wood','cavefloor'];
const BLOCKED=['forest','rock','mountain','volcanic','wall','cavewall'];
function physicalTarget(r,ctx,{forest=false,terrain=false,construction=false,bridge=false,ignoreGate=null,checkpointPlant=false}={}){
 const {surface,nav,blueprint,visualKind,habitatRule}=ctx,raw=surface.sample(r.x,r.y),p=raw?.position,t=raw?.tile,m=p?.map==='region'?null:blueprint.details[p?.map],k=r.localX+','+r.localY;
 if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY)throw Error('World coordinate mismatch');
 const existingBuild=construction&&(p.map==='region'?t.worldEditConstruction:m?.editorWorldConstruction?.[k]),material=visualKind(raw),nativeForest=!!(t.naturalBorder==='forest'||typeof t==='string'&&t==='forest'||t.worldEditForest||m?.editorWorldForests?.[k]);
 const endpoints=nav.endpoints(p.map);
 if(!construction&&(t.worldEditConstruction||m?.editorWorldConstruction?.[k]))throw Error('Protected published construction');
 if(surface.localOverride(p.map,p.x,p.y)||t.bridge&&!(bridge&&existingBuild?.family==='bridge')||t.waterRoute||t.connectorIds?.length||!existingBuild&&(t.ledgeDirection||t.elevationKind||t.level)||t.cutter||t.restriction||t.naturalBorder&&!(forest&&t.naturalBorder==='forest')&&!(terrain&&t.naturalBorder==='pond')||t.waterfall||t.waterfallDirection||m?.restrictions?.[k]||!existingBuild&&m?.elevation?.[k]||m?.hinodeLandscape?.solids?.[k]||m?.hinodeSpatial?.privateCells?.[k]||!construction&&m?.residentialYards?.fences?.[k]||endpoints.some(e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y)<=1)||(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+(o.w||1)&&p.y>=o.y&&p.y<o.y+(o.h||1))||[...(m?.interactive||[]),...(m?.npcs||[]),...(m?.gates||[]).filter(g=>g.id!==ignoreGate),...(m?.npcs||[]).flatMap(o=>o.patrol||[])].some(o=>o.x===p.x&&o.y===p.y))throw Error('Protected physical tile');
 if(p.map==='region'&&t.overlay&&t.overlay!=='path'&&!(bridge&&existingBuild?.family==='bridge'&&t.overlay==='bridge'))throw Error('Protected regional overlay');
 if(p.map==='region'&&(blueprint.region?.gates||[]).some(g=>g.x===t.cellX&&g.y===t.cellY)&&!(checkpointPlant&&checkpointMargin(blueprint,t,r.x,r.y)))throw Error('Protected regional checkpoint');
 const habitat=habitatRule(t,m,p.x,p.y);
 return {raw,p,t,m,k,material,nativeForest,habitat};
}
function assertForestTarget(r,ctx){
 const b=r.before,a=r.after,v=physicalTarget(r,ctx,{forest:true,checkpointPlant:!!a?.boundary&&!b?.boundary});
 if(v.material!==r.terrain||!forestSpec(b?.assetId)&&!forestSpec(a?.assetId))throw Error('Forest baseline changed');
 if(v.habitat)throw Error('Remove encounter habitat before forest changes');
 if(v.m?.editorWorldRuleBlocks?.[v.k]||v.t.worldEditRuleBlock)throw Error('Remove explicit collision rule before changing forest');
 if(v.nativeForest&&!b?.boundary)throw Error('Unidentified native obstacle');
 if(!v.nativeForest&&!LAND.includes(v.material))throw Error('Forest requires compatible ground');
 if(v.p.map==='region'&&v.t.overlay==='path'&&a?.boundary)throw Error('Blocking forest cannot close authored route overlay before traversal review');
 return v;
}
function assertTerrainTarget(r,ctx){
 const v=physicalTarget(r,ctx,{terrain:true});
 if(v.material!==r.before||v.nativeForest)throw Error('Terrain baseline changed or contains a forest boundary');
 if(v.m?.editorWorldRuleBlocks?.[v.k]||v.t.worldEditRuleBlock)throw Error('Remove explicit collision rule before changing terrain');
 if(!MATERIALS.includes(r.after)||['bridge','door'].includes(r.after)||['bridge','door'].includes(r.before))throw Error('Bridge and doorway materials require their linked construction adapter');
 if(v.p.map==='region'&&v.t.overlay==='path'&&(r.after==='water'||BLOCKED.includes(r.after)))throw Error('Cannot block authored route overlay');
 if(v.habitat&&(v.habitat==='water'?r.after!=='water':!['grass','yard','snow','sand','beach','swamp','rice','desert','cavefloor'].includes(r.after)))throw Error('Incompatible habitat: erase encounters first');
 return v;
}
function applyPhysical(layers,ctx){
 const {surface,nav,blueprint,terrain}=ctx;
 const currentScenery=new Map();
 const wet={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}},dry={...wet,waterCritter:false,saddle:false};
 const setMaterial=(v,material,blocked,forest=false)=>{
  if(v.p.map==='region'){
   const t={...v.t,terrain:material,worldEditMaterial:material,worldEditBlocked:!!blocked,worldEditForest:!!forest,naturalBorder:null};
   surface.setWorldEditTile(v.p.x,v.p.y,t);
  }else{
   v.m.terrain[v.p.y*v.m.w+v.p.x]=material;
   (v.m.editorWorldMaterials??=Object.create(null))[v.k]=material;
   (v.m.editorWorldBlocks??=Object.create(null))[v.k]=!!blocked;
   (v.m.editorWorldForests??=Object.create(null))[v.k]=!!forest;
  }
 };
 for(const batch of layers.history){
  // Same-cell combinations are deliberately held for 11.32.11.
  const occupied=new Set(batch.scenery.map(r=>key(r.map,r.localX,r.localY)));
  const groundCells=new Set((batch.terrain||[]).map(r=>key(r.map,r.localX,r.localY)));
  const byGround=new Map((batch.terrain||[]).map(r=>[key(r.map,r.localX,r.localY),r])),pairedScenery=new Set(),pairedRules=new Set();
  for(const r of batch.scenery){const k=key(r.map,r.localX,r.localY),t=byGround.get(k);if(!t)continue;
   const localForest=r.map!=='region'&&!r.before&&!!forestSpec(r.after?.assetId)&&['grass','yard','sand','snow'].includes(t.after);
   if(!['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(t.before)||!['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(t.after)||r.terrain!==t.after||!localForest&&[r.before,r.after].some(a=>a&&!a.assetId.startsWith('decor:')))throw Error('Unsupported terrain/scenery combination');
   if(localForest)assertForestTarget({...r,terrain:t.before},ctx);else assertSceneryTarget({...r,terrain:t.before},ctx);
   pairedScenery.add(k);
  }
  for(const r of batch.rules||[]){const k=key(r.map,r.localX,r.localY),t=byGround.get(k);if(!t)continue;
   if(r.kind!=='block'||occupied.has(k)||r.terrain!==t.after||!['grass','yard','path','road','plaza','stone'].includes(t.after))throw Error('Unsupported terrain/rule combination');
   blockRecord(r,ctx);pairedRules.add(k);
  }
  for(const r of batch.encounters||[]){const k=key(r.map,r.localX,r.localY);if(occupied.has(k)||groundCells.has(k)||currentScenery.get(k)?.after)throw Error('Layered encounter operation requires combined adapter')}
  const changed=new Set([...occupied,...groundCells,...(batch.encounters||[]).map(r=>key(r.map,r.localX,r.localY))]);
  for(const r of batch.construction||[]){const k=key(r.map,r.localX,r.localY);if(changed.has(k)||currentScenery.get(k)?.after)throw Error('Layered construction operation requires combined adapter');changed.add(k)}
  for(const r of batch.objects||[]){for(const p of [r.before,r.after].filter(Boolean)){const k=key(r.map,p.x,p.y);if(changed.has(k)||currentScenery.get(k)?.after)throw Error('Object overlaps another world edit');changed.add(k)}}
  for(const r of batch.layered||[]){const k=key(r.map,r.localX,r.localY);if(changed.has(k)||currentScenery.get(k)?.after)throw Error('Layered operation overlaps another edit');changed.add(k)}
  for(const r of batch.rules||[]){for(const k of new Set([key(r.map,r.localX,r.localY),...(r.kind==='gate'&&r.after?[r.map==='region'?key('region',r.destination.x,r.destination.y):key(r.map,r.after.x,r.after.y)]:[])])){if(changed.has(k)&&!(r.kind==='block'&&pairedRules.has(k))||currentScenery.get(k)?.after)throw Error('Rule overlaps another edit');changed.add(k)}}
  const snapshots=new Map();for(const r of [...(batch.encounters||[]),...(batch.layered||[])])if(!snapshots.has(r.source))snapshots.set(r.source,profileSource(ctx.blueprint,r.source));
  const replay={...ctx,profileSnapshots:snapshots};
  const physicalScenery=batch.scenery.filter(r=>forestSpec(r.before?.assetId)||forestSpec(r.after?.assetId));
  const chartProof=graphBaselines([...physicalScenery,...(batch.terrain||[]),...(batch.layered||[]),...(batch.construction||[]),...(batch.objects||[]),...(batch.rules||[])],ctx);
  const regionalPlants=physicalScenery.filter(r=>r.map==='region'&&r.after?.boundary&&!r.before?.boundary).map(r=>({x:r.x,y:r.y,boundary:true}));
  if(regionalPlants.length)regionalForestGuard(blueprint,terrain,surface,nav,regionalPlants,CAPS);
  applyEncounters(batch.encounters||[],replay);
  applyLayered(batch.layered||[],replay);
  applyRules((batch.rules||[]).filter(r=>!pairedRules.has(key(r.map,r.localX,r.localY))),ctx);
  applyConstruction(batch.construction||[],ctx);
  applyObjects(batch.objects||[],ctx);
  for(const r of batch.terrain||[]){
   const k=key(r.map,r.localX,r.localY);if(occupied.has(k)&&!pairedScenery.has(k))throw Error('Layered operation requires combined adapter');
   const prior=currentScenery.get(k);if(prior?.after&&!pairedScenery.has(k))throw Error('Terrain change beneath published scenery requires combined adapter');
   const v=assertTerrainTarget(r,ctx);setMaterial(v,r.after,BLOCKED.includes(r.after));
   if((r.after==='water'&&(nav.valid(v.p,dry)||!nav.valid(v.p,wet)))||(BLOCKED.includes(r.after)&&nav.valid(v.p,wet)))throw Error('Terrain collision postcondition failed');
  }
  applyRules((batch.rules||[]).filter(r=>pairedRules.has(key(r.map,r.localX,r.localY))),ctx);
  for(const r of batch.scenery){
   currentScenery.set(key(r.map,r.localX,r.localY),r);
   if(!forestSpec(r.before?.assetId)&&!forestSpec(r.after?.assetId)){assertSceneryTarget(r,ctx);continue}
   const v=assertForestTarget(r,ctx),blocked=!!r.after?.boundary;
   // Removing a native forest exposes its original biome, not an arbitrary route.
   const material=v.nativeForest?(LAND.includes(v.material)?v.material:typeof v.t==='object'&&LAND.includes(v.t.terrain)?v.t.terrain:'grass'):v.material;
   setMaterial(v,material,blocked,blocked);
   if(blocked&&nav.valid(v.p,wet))throw Error('Forest boundary collision postcondition failed');
  }
  checkGraphs(chartProof,ctx);
 }
 return true;
}
// Fishing adapters query the same fine-grid water and habitat data as swimming.
// Rod inventory, casting UI and encounter activation are owned by gameplay.
function aquaticTarget(raw,detail,habitatRule){
 if(!raw?.tile||!raw.position)return null;
 const t=raw.tile,p=raw.position,k=p.x+','+p.y;
 if((typeof t==='string'?t:t.terrain)!=='water'||t.overlay||t.bridge||t.naturalBorder||t.restriction||detail?.restrictions?.[k]||habitatRule(t,detail,p.x,p.y)!=='water')return null;
 const config=typeof t==='object'?t.encounterConfig:detail?.encounterConfig?.[k];
 return config&&Number.isFinite(config.rate)&&config.rate>0&&Array.isArray(config.entries)&&config.entries.length?{position:{...p},config:clone(config)}:null;
}
const api={MANIFEST,FORMAT,VERSION,MAX,MATERIALS,forestSpec,validateBridgeGroups,seawallSpec,seawallMatches,key,same,validateManifest,validateBatch,buildLayers,load,mergeFirstMap,assertSceneryTarget,assertForestTarget,assertTerrainTarget,applyPhysical,aquaticTarget,validateEncounterRecord,encounterRecord,applyEncounters,fenceSpec,constructionSpec,validateConstructionRecord,constructionRecord,applyConstruction,validateObjectRecord,objectRecord,applyObjects,knownRequirement,validateRuleRecord,blockRecord,gateRecord,applyRules,verifyRegionalGateRecord,validateLayeredRecord,layeredRecord,applyLayered,validateEntranceRecord,applyEntrances,recoverEntrance,remapEntranceGraph,applyNativeEntrances};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_WORLD_EDITS=api;
})(typeof window==='undefined'?globalThis:window);
