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
function validateManifest(m){
 if(!m||m.format!==FORMAT||m.version!==VERSION||!Array.isArray(m.batches)||m.batches.length>10000)throw Error('Invalid world edits manifest');
 const ids=new Set();
 for(const b of m.batches){
  if(!b||!batchId.test(b.id)||ids.has(b.id)||b.path!=='data/world-edits/batches/'+b.id+'.json'||!digestPattern.test(b.sha256)||!Number.isSafeInteger(b.bytes)||b.bytes<=0)throw Error('Invalid world edit batch descriptor');ids.add(b.id);
 }
 return clone(m);
}
function validateAsset(a){
 if(a===null)return;
 if(!a||typeof a.id!=='string'||!a.id||a.id.length>500||!/^decor:[a-z0-9-]+$/.test(a.assetId)||a.origin!=='native'||a.boundary||!Number.isFinite(a.w)||!Number.isFinite(a.h)||a.w<=0||a.h<=0||a.w>128||a.h>128||Object.keys(a).some(k=>!['id','assetId','origin','w','h'].includes(k)))throw Error('Invalid compiled decoration');
}
const MATERIALS=['grass','yard','path','road','plaza','stone','forest','sand','desert','snow','swamp','rice','rock','mountain','volcanic','water','floor','wood','wall','cavefloor','cavewall','beach','bridge','door'];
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
 const after=profileSource(ctx.blueprint,source);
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
function validateBatch(b,id){
 if(!b||b.format!=='critters-world-edit-batch'||b.version!==VERSION||b.id!==id||!digestPattern.test(b.draftSha256)||!Array.isArray(b.scenery)||!Array.isArray(b.terrain??[])||!Array.isArray(b.encounters??[])||b.scenery.length+(b.terrain?.length||0)+(b.encounters?.length||0)===0||b.scenery.length+(b.terrain?.length||0)+(b.encounters?.length||0)>MAX*3)throw Error('Invalid compiled world batch '+id);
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
 return b;
}
function buildLayers(manifest,batches){
 const m=validateManifest(manifest),scenery=new Map(),ground=new Map(),habitats=new Map();
 if(batches.length!==m.batches.length)throw Error('Incomplete world edit batch list');
 for(let i=0;i<batches.length;i++){
  const b=validateBatch(batches[i],m.batches[i].id);
  // Compare against the preceding batch, retaining explicit null tombstones.
  for(const r of b.scenery){const k=key(r.map,r.localX,r.localY),old=scenery.get(k);if(old&&!same(old.after,r.before))throw Error('World scenery baseline conflict at '+k)}
  for(const r of b.scenery)scenery.set(key(r.map,r.localX,r.localY),clone(r));
  for(const r of b.terrain||[]){const k=key(r.map,r.localX,r.localY),old=ground.get(k);if(old&&old.after!==r.before)throw Error('World terrain baseline conflict at '+k);ground.set(k,clone(r))}
  for(const r of b.encounters||[]){const k=key(r.map,r.localX,r.localY),old=habitats.get(k);if(old&&!same(old.after,r.before))throw Error('World encounter baseline conflict at '+k);habitats.set(k,clone(r))}
 }
 const identities=new Set();
 for(const r of scenery.values())if(r.after){if(identities.has(r.after.id))throw Error('Duplicate published scenery identity');identities.add(r.after.id)}
 return Object.freeze({sceneryAt:(map,x,y)=>scenery.get(key(map,x,y))||null,scenery:[...scenery.values()],terrainAt:(map,x,y)=>ground.get(key(map,x,y))||null,terrain:[...ground.values()],encounterAt:(map,x,y)=>habitats.get(key(map,x,y))||null,encounters:[...habitats.values()],history:batches.map(clone),batches:m.batches.map(b=>b.id)});
}
async function load({fetcher=fetch,hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('')}={}){
 const read=async p=>{if(root.CRITTERS_PINNED_WORLD_EDITS){if(!own(root.CRITTERS_PINNED_WORLD_EDITS,p))throw Error('World layer not pinned: '+p);return new TextEncoder().encode(root.CRITTERS_PINNED_WORLD_EDITS[p])}const response=await fetcher(p,{cache:'no-store'});if(!response.ok)throw Error('World edits unavailable: '+p);return new Uint8Array(await response.arrayBuffer())};
 const parse=bytes=>JSON.parse(new TextDecoder().decode(bytes));
 const manifest=validateManifest(parse(await read(MANIFEST))),batches=[];
 for(const desc of manifest.batches){const bytes=await read(desc.path);if(bytes.byteLength!==desc.bytes||await hash(bytes)!==desc.sha256)throw Error('World edit digest mismatch: '+desc.id);batches.push(parse(bytes))}
 return buildLayers(manifest,batches);
}
// Phase 11.32.3 only changes visual scenery on native walkable, unprotected tiles.
// Structural and water changes require their own collision/traversal adapters.
function assertSceneryTarget(r,{surface,nav,blueprint,visualKind,habitatRule}){
 const raw=surface.sample(r.x,r.y),p=raw?.position,t=raw?.tile,m=p?.map==='region'?null:blueprint.details[p?.map],k=r.localX+','+r.localY;
 const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY||visualKind(raw)!==r.terrain||!['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(r.terrain)||!nav.valid(p,cap)||habitatRule(t,m,p.x,p.y)||surface.localOverride(p.map,p.x,p.y)||t.overlay&&t.overlay!=='path'||t.bridge||t.waterRoute||t.naturalBorder||t.restriction||t.cutter||t.elevationKind||t.level||t.ledgeDirection||t.connectorIds?.length||m?.restrictions?.[k]||m?.elevation?.[k]||m?.residentialYards?.fences?.[k]||m?.hinodeLandscape?.solids?.[k]||m?.hinodeSpatial?.privateCells?.[k]||nav.endpoints(p.map).some(e=>e.x===p.x&&e.y===p.y&&e.kind!=='settlement')||(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)||[...(m?.interactive||[]),...(m?.npcs||[]),...(m?.gates||[]),...(m?.npcs||[]).flatMap(o=>o.patrol||[])].some(o=>o.x===p.x&&o.y===p.y))throw Error('Published scenery conflicts with protected world tile '+r.map+':'+k);
 return true;
}
// Physical changes retain native route requirements, elevation and seam rules.
// The renderer consumes the same material and collision records as navigation.
const LAND=['grass','yard','path','road','plaza','stone','sand','desert','snow','swamp','rice','beach','floor','wood','cavefloor'];
const BLOCKED=['forest','rock','mountain','volcanic','wall','cavewall'];
function physicalTarget(r,ctx,{forest=false,terrain=false}={}){
 const {surface,nav,blueprint,visualKind,habitatRule}=ctx,raw=surface.sample(r.x,r.y),p=raw?.position,t=raw?.tile,m=p?.map==='region'?null:blueprint.details[p?.map],k=r.localX+','+r.localY;
 if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY)throw Error('World coordinate mismatch');
 const material=visualKind(raw),nativeForest=!!(t.naturalBorder==='forest'||typeof t==='string'&&t==='forest'||t.worldEditForest||m?.editorWorldForests?.[k]);
 const endpoints=nav.endpoints(p.map);
 if(surface.localOverride(p.map,p.x,p.y)||t.bridge||t.waterRoute||t.connectorIds?.length||t.ledgeDirection||t.elevationKind||t.level||t.cutter||t.restriction||t.naturalBorder&&!(forest&&t.naturalBorder==='forest')&&!(terrain&&t.naturalBorder==='pond')||t.waterfall||t.waterfallDirection||m?.restrictions?.[k]||m?.elevation?.[k]||m?.hinodeLandscape?.solids?.[k]||m?.hinodeSpatial?.privateCells?.[k]||m?.residentialYards?.fences?.[k]||endpoints.some(e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y)<=1)||(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+(o.w||1)&&p.y>=o.y&&p.y<o.y+(o.h||1))||[...(m?.interactive||[]),...(m?.npcs||[]),...(m?.gates||[]),...(m?.npcs||[]).flatMap(o=>o.patrol||[])].some(o=>o.x===p.x&&o.y===p.y))throw Error('Protected physical tile');
 if(p.map==='region'&&t.overlay&&t.overlay!=='path')throw Error('Protected regional overlay');
 if(p.map==='region'&&(blueprint.region?.gates||[]).some(g=>g.x===t.cellX&&g.y===t.cellY))throw Error('Protected regional checkpoint');
 const habitat=habitatRule(t,m,p.x,p.y);
 return {raw,p,t,m,k,material,nativeForest,habitat};
}
function assertForestTarget(r,ctx){
 const v=physicalTarget(r,ctx,{forest:true}),b=r.before,a=r.after;
 if(v.material!==r.terrain||!forestSpec(b?.assetId)&&!forestSpec(a?.assetId))throw Error('Forest baseline changed');
 if(v.habitat)throw Error('Remove encounter habitat before forest changes');
 if(v.nativeForest&&!b?.boundary)throw Error('Unidentified native obstacle');
 if(!v.nativeForest&&!LAND.includes(v.material))throw Error('Forest requires compatible ground');
 if(v.p.map==='region'&&v.t.overlay==='path'&&a?.boundary)throw Error('Blocking forest cannot close authored route overlay before traversal review');
 return v;
}
function assertTerrainTarget(r,ctx){
 const v=physicalTarget(r,ctx,{terrain:true});
 if(v.material!==r.before||v.nativeForest)throw Error('Terrain baseline changed or contains a forest boundary');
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
  for(const r of batch.encounters||[]){const k=key(r.map,r.localX,r.localY);if(occupied.has(k)||groundCells.has(k)||currentScenery.get(k)?.after)throw Error('Layered encounter operation requires combined adapter')}
  applyEncounters(batch.encounters||[],ctx);
  for(const r of batch.terrain||[]){
   if(occupied.has(key(r.map,r.localX,r.localY)))throw Error('Layered operation requires combined adapter');
   const prior=currentScenery.get(key(r.map,r.localX,r.localY));if(prior?.after)throw Error('Terrain change beneath published scenery requires combined adapter');
   const v=assertTerrainTarget(r,ctx);setMaterial(v,r.after,BLOCKED.includes(r.after));
   if((r.after==='water'&&(nav.valid(v.p,dry)||!nav.valid(v.p,wet)))||(BLOCKED.includes(r.after)&&nav.valid(v.p,wet)))throw Error('Terrain collision postcondition failed');
  }
  for(const r of batch.scenery){
   currentScenery.set(key(r.map,r.localX,r.localY),r);
   if(!forestSpec(r.before?.assetId)&&!forestSpec(r.after?.assetId)){assertSceneryTarget(r,ctx);continue}
   const v=assertForestTarget(r,ctx),blocked=!!r.after?.boundary;
   // Removing a native forest exposes its original biome, not an arbitrary route.
   const material=v.nativeForest?(LAND.includes(v.material)?v.material:typeof v.t==='object'&&LAND.includes(v.t.terrain)?v.t.terrain:'grass'):v.material;
   setMaterial(v,material,blocked,blocked);
   if(blocked&&nav.valid(v.p,wet))throw Error('Forest boundary collision postcondition failed');
  }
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
const api={MANIFEST,FORMAT,VERSION,MAX,MATERIALS,forestSpec,key,same,validateManifest,validateBatch,buildLayers,load,assertSceneryTarget,assertForestTarget,assertTerrainTarget,applyPhysical,aquaticTarget,validateEncounterRecord,encounterRecord,applyEncounters};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_WORLD_EDITS=api;
})(typeof window==='undefined'?globalThis:window);
