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
function validateBatch(b,id){
 if(!b||b.format!=='critters-world-edit-batch'||b.version!==VERSION||b.id!==id||!digestPattern.test(b.draftSha256)||!Array.isArray(b.scenery)||!Array.isArray(b.terrain??[])||b.scenery.length+(b.terrain?.length||0)===0||b.scenery.length+(b.terrain?.length||0)>MAX*2)throw Error('Invalid compiled world batch '+id);
 const seen=new Set(),ids=new Set();
 for(const r of b.scenery){
  if(!r||typeof r.map!=='string'||!r.map||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||typeof r.terrain!=='string'||!own(r,'before')||!own(r,'after')||typeof r.depth!=='boolean')throw Error('Invalid compiled scenery coordinate');
  if(r.map==='region'&&(r.x!==r.localX||r.y!==r.localY))throw Error('Invalid regional projection');
  const k=key(r.map,r.localX,r.localY);if(seen.has(k))throw Error('Duplicate scenery cell');seen.add(k);
  validateSceneryAsset(r.before);validateSceneryAsset(r.after);
  if(r.after){if(ids.has(r.after.id))throw Error('Duplicate destination scenery identity');ids.add(r.after.id)}
 }
 const terrainSeen=new Set();for(const r of b.terrain||[]){validateTerrainRecord(r);const k=key(r.map,r.localX,r.localY);if(terrainSeen.has(k))throw Error('Duplicate terrain cell');terrainSeen.add(k)}
 return b;
}
function buildLayers(manifest,batches){
 const m=validateManifest(manifest),scenery=new Map(),ground=new Map();
 if(batches.length!==m.batches.length)throw Error('Incomplete world edit batch list');
 for(let i=0;i<batches.length;i++){
  const b=validateBatch(batches[i],m.batches[i].id);
  // Compare against the preceding batch, retaining explicit null tombstones.
  for(const r of b.scenery){const k=key(r.map,r.localX,r.localY),old=scenery.get(k);if(old&&!same(old.after,r.before))throw Error('World scenery baseline conflict at '+k)}
  for(const r of b.scenery)scenery.set(key(r.map,r.localX,r.localY),clone(r));
  for(const r of b.terrain||[]){const k=key(r.map,r.localX,r.localY),old=ground.get(k);if(old&&old.after!==r.before)throw Error('World terrain baseline conflict at '+k);ground.set(k,clone(r))}
 }
 const identities=new Set();
 for(const r of scenery.values())if(r.after){if(identities.has(r.after.id))throw Error('Duplicate published scenery identity');identities.add(r.after.id)}
 return Object.freeze({sceneryAt:(map,x,y)=>scenery.get(key(map,x,y))||null,scenery:[...scenery.values()],terrainAt:(map,x,y)=>ground.get(key(map,x,y))||null,terrain:[...ground.values()],history:batches.map(clone),batches:m.batches.map(b=>b.id)});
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
const api={MANIFEST,FORMAT,VERSION,MAX,MATERIALS,forestSpec,key,same,validateManifest,validateBatch,buildLayers,load,assertSceneryTarget};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_WORLD_EDITS=api;
})(typeof window==='undefined'?globalThis:window);
