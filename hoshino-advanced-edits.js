/* Independent collision and NPC behavior release layers. */
(function(root){
'use strict';
const clone=o=>JSON.parse(JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),K=(map,x,y)=>map+':'+x+','+y,DIR=[[0,-1],[1,0],[0,1],[-1,0]];
const own=(o,k)=>Object.hasOwn(o||{},k),optional=['dialogue','minBadge','maxBadge','stepMs','waitMs'];
const FULL={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}};
function validate(b,id){
 if(!b||b.format!=='critters-advanced-world-batch'||b.version!==1||b.id!==id||!Array.isArray(b.operations)||!b.operations.length||b.operations.length>250000)throw Error('Invalid collision/NPC batch');
 const seen=new Set();for(const o of b.operations){
  if(typeof o.map!=='string'||o.map.startsWith('interior:')||!o.map||!['collision','npc'].includes(o.type))throw Error('Invalid exterior operation');
  const k=o.type==='collision'?K(o.map,o.x,o.y):o.map+':npc:'+o.id;if(seen.has(k))throw Error('Duplicate advanced operation');seen.add(k);
  if(o.type==='collision'&&(!Number.isInteger(o.x)||!Number.isInteger(o.y)||!['open','block','native'].includes(o.mode)))throw Error('Invalid collision override');
  if(o.type==='npc'&&(typeof o.id!=='string'||!['N','E','S','W'].includes(o.facing)||!['stationary','loop','pingpong'].includes(o.routine)||!Array.isArray(o.patrol)||o.patrol.length>256||o.routine==='stationary'&&o.patrol.length||o.routine!=='stationary'&&!o.patrol.length||o.patrol.some(p=>!Number.isInteger(p?.x)||!Number.isInteger(p?.y))))throw Error('Invalid NPC behavior');
  if(o.type==='npc'){
   if(own(o,'dialogue')&&(typeof o.dialogue!=='string'||o.dialogue.length>1500))throw Error('Invalid NPC dialogue');
   for(const k of ['minBadge','maxBadge'])if(own(o,k)&&(!Number.isInteger(o[k])||o[k]<0||o[k]>8))throw Error('Invalid NPC badge range');
   if(own(o,'minBadge')!==own(o,'maxBadge')||own(o,'minBadge')&&o.minBadge>o.maxBadge)throw Error('Invalid NPC visibility range');
   for(const [k,min,max] of [['stepMs',180,2000],['waitMs',0,10000]])if(own(o,k)&&(!Number.isInteger(o[k])||o[k]<min||o[k]>max))throw Error('Invalid NPC timing');
  }
 }
 return b;
}
function collisionTarget(ctx,p){
 const {surface,nav,blueprint}=ctx,world=surface.project(p),raw=world&&surface.sample(world.x,world.y),m=p.map==='region'?null:nav.mapDetail(p.map),k=p.x+','+p.y,t=raw?.tile;
 if(!raw||!same(raw.position,p)||nav.endpoints(p.map).some(e=>e.x===p.x&&e.y===p.y)||surface.localOverride(p.map,p.x,p.y)||m?.gates?.some(g=>g.x===p.x&&g.y===p.y)||m?.hinodeSpatial?.privateCells?.[k]||m?.elevation?.[k]||m?.restrictions?.[k]==='water'||t==='water'||t?.terrain==='water'||t?.bridge||t?.connectorIds?.length||t?.ledgeDirection||t?.elevationKind||t?.restriction&&t.restriction!=='boundary'||m?.editorWorldConstruction?.[k]?.family==='ledge')return null;
 return {world,raw,m,k,mode:m?m.editorCollision?.[k]||'native':t.editorCollision||'native'};
}
function setCollision(ctx,p,mode){
 const v=collisionTarget(ctx,p);if(!v)throw Error('Collision tile is a doorway, seam, water, elevation or protected progression feature');
 if(v.m){v.m.editorCollision??={};if(mode==='native')delete v.m.editorCollision[v.k];else v.m.editorCollision[v.k]=mode;}
 else{const t={...v.raw.tile};if(mode==='native')delete t.editorCollision;else t.editorCollision=mode;ctx.surface.setWorldEditTile(v.world.x,v.world.y,t);}
}
function actor(ctx,map,id){const m=map==='region'?ctx.blueprint.region:ctx.nav.mapDetail(map);return m?.npcs?.find(n=>n.id===id)||null;}
function ordinary(n){return !!n&&n.type==='resident'&&!n.quest&&!n.requirement&&!n.constructionVisibility&&!n.constructionDialogue&&!n.legendarySpeciesId&&!n.storyAction&&!n.gymAction&&!n.ambientDialogue&&!/researcher|caretaker|rival|mom|mother|father|professor/i.test(n.name||'');}
function checkActor(n,o){if(!n)throw Error('Native NPC identity missing: '+o.id);if(['dialogue','minBadge','maxBadge'].some(k=>own(o,k))&&!ordinary(n))throw Error('Story, service and construction NPC dialogue/visibility is protected');}
function applyActor(n,o,map){
 checkActor(n,o);n.facing=o.facing;n.routine=o.routine;if(map==='region')n.editorFinePatrol=clone(o.patrol);else n.patrol=clone(o.patrol);
 if(own(o,'dialogue'))n.editorDialogue=o.dialogue;
 if(own(o,'minBadge'))n.editorBadgeVisibility={min:o.minBadge,max:o.maxBadge};
 if(own(o,'stepMs'))n.editorStepMs=o.stepMs;if(own(o,'waitMs'))n.editorWaitMs=o.waitMs;
}
function apply(batches,ctx){
 const reports=[];
 for(const b of batches){
  validate(b,b.id);
  for(const o of b.operations.filter(o=>o.type==='collision')){const p={map:o.map,x:o.x,y:o.y};setCollision(ctx,p,o.mode);}
  for(const o of b.operations.filter(o=>o.type==='npc')){
   const n=actor(ctx,o.map,o.id);checkActor(n,o);
   for(const p of o.patrol){const q={map:o.map,x:p.x,y:p.y};if(!ctx.surface.project(q)||!ctx.nav.valid(q,FULL,n.id)||ctx.nav.endpoints(o.map).some(e=>e.x===p.x&&e.y===p.y))throw Error('NPC movement waypoint is blocked: '+o.id+' '+p.x+','+p.y);}
   applyActor(n,o,o.map);
  }
  reports.push({id:b.id,operations:b.operations.length});
 }
 return reports;
}
// Optional owner export: verify the exact world baseline before any write, and
// restore every modified collision cell and NPC if validation fails.
async function loadOwner(ctx){
 const r=await fetch('hoshino-collision-npc-draft.json?v=11.34.8',{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw Error('NPC draft unavailable');
 const d=await r.json();if(d?.format!=='critters-advanced-world-draft'||d.version!==1||!Array.isArray(d.base)||d.base.length<2||d.base.length>3||!Array.isArray(d.operations))throw Error('Invalid owner NPC draft');
 const allowed=new Set(['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json','data/world-edits/manifest.json']),seen=new Set();
 for(const f of d.base){if(!allowed.has(f.path)||seen.has(f.path)||!Number.isSafeInteger(f.bytes)||!/^[0-9a-f]{64}$/.test(f.sha256))throw Error('Invalid NPC source proof');seen.add(f.path);
  const pinned=root.CRITTERS_PINNED_WORLD_EDITS?.[f.path],bytes=typeof pinned==='string'?new TextEncoder().encode(pinned):new Uint8Array(await fetch(f.path,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Missing baseline '+f.path);return r.arrayBuffer()}));const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');if(bytes.length!==f.bytes||hash!==f.sha256)throw Error('NPC baseline changed '+f.path);
 }
 if(!seen.has('data/hoshino-world-design-09.critters.json')||!seen.has('data/hoshino-world-connectors.json'))throw Error('Incomplete NPC baseline');
 if(!d.operations.length)return {operations:0};
 const b={format:'critters-advanced-world-batch',version:1,id:'owner-npc-draft',operations:d.operations};validate(b,b.id);
 const rollback=[];
 try{
  for(const o of b.operations){if(o.type==='collision'){const p={map:o.map,x:o.x,y:o.y},v=collisionTarget(ctx,p);if(!v)throw Error('Protected collision target');if(v.m){const had=own(v.m.editorCollision,v.k),old=v.m.editorCollision?.[v.k];rollback.push(()=>{if(had)(v.m.editorCollision??={})[v.k]=old;else delete v.m.editorCollision?.[v.k]})}else{const t=clone(v.raw.tile);rollback.push(()=>ctx.surface.setWorldEditTile(v.world.x,v.world.y,t));}}
   else{const n=actor(ctx,o.map,o.id);checkActor(n,o);const before=clone(n);rollback.push(()=>{for(const k of Object.keys(n))delete n[k];Object.assign(n,before)})}}
  apply([b],ctx);return {operations:b.operations.length};
 }catch(e){for(const undo of rollback.reverse())undo();throw e}
}
const api={validate,collisionTarget,setCollision,actor,apply,FULL,ordinary,checkActor,loadOwner};if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_ADVANCED_EDITS=api;
})(typeof window==='undefined'?globalThis:window);
