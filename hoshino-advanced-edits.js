/* Independent collision and NPC behavior release layers. */
(function(root){
'use strict';
const clone=o=>JSON.parse(JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),K=(map,x,y)=>map+':'+x+','+y,DIR=[[0,-1],[1,0],[0,1],[-1,0]];
const FULL={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}};
function validate(b,id){
 if(!b||b.format!=='critters-advanced-world-batch'||b.version!==1||b.id!==id||!Array.isArray(b.operations)||!b.operations.length||b.operations.length>250000)throw Error('Invalid collision/NPC batch');
 const seen=new Set();for(const o of b.operations){
  if(typeof o.map!=='string'||o.map.startsWith('interior:')||!o.map||!['collision','npc'].includes(o.type))throw Error('Invalid exterior operation');
  const k=o.type==='collision'?K(o.map,o.x,o.y):o.map+':npc:'+o.id;if(seen.has(k))throw Error('Duplicate advanced operation');seen.add(k);
  if(o.type==='collision'&&(!Number.isInteger(o.x)||!Number.isInteger(o.y)||!['open','block','native'].includes(o.mode)))throw Error('Invalid collision override');
  if(o.type==='npc'&&(typeof o.id!=='string'||!['N','E','S','W'].includes(o.facing)||!['stationary','loop'].includes(o.routine)||!Array.isArray(o.patrol)||o.patrol.length>256||o.routine==='stationary'&&o.patrol.length||o.routine==='loop'&&!o.patrol.length||o.patrol.some(p=>!Number.isInteger(p?.x)||!Number.isInteger(p?.y))))throw Error('Invalid NPC behavior');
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
function apply(batches,ctx){
 const reports=[];
 for(const b of batches){
  validate(b,b.id);
  for(const o of b.operations.filter(o=>o.type==='collision')){const p={map:o.map,x:o.x,y:o.y};setCollision(ctx,p,o.mode);}
  for(const o of b.operations.filter(o=>o.type==='npc')){
   const n=actor(ctx,o.map,o.id);if(!n)throw Error('Native NPC identity missing: '+o.id);
   for(const p of o.patrol){const q={map:o.map,x:p.x,y:p.y};if(!ctx.surface.project(q)||!ctx.nav.valid(q,FULL,n.id)||ctx.nav.endpoints(o.map).some(e=>e.x===p.x&&e.y===p.y))throw Error('NPC movement waypoint is blocked: '+o.id+' '+p.x+','+p.y);}
   n.facing=o.facing;n.routine=o.routine;if(o.map==='region')n.editorFinePatrol=clone(o.patrol);else n.patrol=clone(o.patrol);
  }
  reports.push({id:b.id,operations:b.operations.length});
 }
 return reports;
}
const api={validate,collisionTarget,setCollision,actor,apply,FULL};if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_ADVANCED_EDITS=api;
})(typeof window==='undefined'?globalThis:window);
