'use strict';
// Stage a candidate production loader, never overwrite the checkout.
const crypto=require('node:crypto');
const MATERIALS=new Set(['grass','yard','path','road','plaza','stone']);
const ANCHOR='  return {blueprint,terrain,settlements,overlay,layout,surface};';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
function normalizePlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>10000)throw Error('Expected 1–10000 terrain edits');
 const seen=new Set();
 return plan.map(o=>{
  if(!o||Object.keys(o).sort().join(',')!=='after,before,map,x,y'||typeof o.map!=='string'||o.map==='region'||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<0||o.y<0||!MATERIALS.has(o.before)||!MATERIALS.has(o.after)||o.before===o.after)throw Error('Unsupported terrain operation');
  const k=o.map+':'+o.x+','+o.y;if(seen.has(k))throw Error('Duplicate terrain operation');seen.add(k);
  return {map:o.map,x:o.x,y:o.y,before:o.before,after:o.after};
 }).sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// This function is embedded into the candidate loader. Do not close over Node dependencies.
function applyNativeTerrain(blueprint,terrain,settlements,surface,layout,ops,createNav,visualTile){
 const materials=new Set(['grass','yard','path','road','plaza','stone']),charts=new Set(layout.charts().map(c=>c.id)),seen=new Set(),pending=[];
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
 const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 for(const o of ops){
  const m=blueprint.details[o.map],k=o.x+','+o.y,id=o.map+':'+k;
  if(seen.has(id)||!charts.has(o.map)||!m||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<2||o.y<2||o.x>=m.w-2||o.y>=m.h-2||!materials.has(o.before)||!materials.has(o.after)||o.before===o.after)throw Error('Compiled terrain invalid: '+id);
  seen.add(id);
  const p={map:o.map,x:o.x,y:o.y},world=surface.project(p),raw=world&&surface.sample(world.x,world.y);
  if(!raw||raw.position.map!==o.map||raw.position.x!==o.x||raw.position.y!==o.y||raw.tile!==o.before||m.terrain[o.y*m.w+o.x]!==o.before||visualTile({nav,surface},raw)!==o.before||
   !nav.valid(p,cap)||surface.localOverride(o.map,o.x,o.y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||
   nav.endpoints(o.map).some(e=>Math.abs(e.x-o.x)+Math.abs(e.y-o.y)<=2)||
   (m.places||[]).some(b=>o.x>=b.x-1&&o.x<b.x+b.w+1&&o.y>=b.y-1&&o.y<b.y+b.h+1)||
   [...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.x===o.x&&n.y===o.y))throw Error('Compiled terrain baseline changed or protected: '+id);
  pending.push({m,i:o.y*m.w+o.x,o,p,world});
 }
 try{
  for(const q of pending)q.m.terrain[q.i]=q.o.after;
  for(const q of pending){const raw=surface.sample(q.world.x,q.world.y);if(raw?.tile!==q.o.after||visualTile({nav,surface},raw)!==q.o.after||!nav.valid(q.p,cap))throw Error('Compiled terrain postcondition failed: '+q.o.map+':'+q.o.x+','+q.o.y)}
 }catch(e){for(const q of pending)q.m.terrain[q.i]=q.o.before;throw e}
}
function compile(source,plan){
 if(typeof source!=='string'||((source.includes('/* CRITTERS_EDITOR_TERRAIN_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_CONSTRUCTION_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_FOREST_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_GAMEPLAY_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_ENTRANCE_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_UNIFIED_CANDIDATE */')||source.includes('/* CRITTERS_EDITOR_REGIONAL_CANDIDATE */')))))))||source.includes('/* CRITTERS_EDITOR_ASSET_CANDIDATE */'))||source.split(ANCHOR).length!==2)throw Error('Native loader anchor changed or candidate already present');
 const operations=normalizePlan(plan);
 const injection='  /* CRITTERS_EDITOR_TERRAIN_CANDIDATE */\n  ('+applyNativeTerrain.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,hoshinoProjectedVisualTile);\n';
 const candidate=source.replace(ANCHOR,()=>injection+ANCHOR);
 new (require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:digest(source),candidateSha256:digest(candidate)};
}
module.exports={compile,normalizePlan,applyNativeTerrain,ANCHOR};
