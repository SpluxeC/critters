'use strict';
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs'),{chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs');
const MARK='/* CRITTERS_EDITOR_ENTRANCE_CANDIDATE */',hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function normalizeEntrancePlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>1000)throw Error('Expected 1–1000 entrance edits');
 const ids=new Set(),lots=new Set(),cells=new Set();
 return plan.map(o=>{
  const s=o?.source;
  if(!o||Object.keys(o).sort().join(',')!=='map,source,terrain,x,y'||typeof o.map!=='string'||!o.map||o.map==='region'||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<1||o.y<1||!['grass','yard','path','road','plaza','stone','wall','floor'].includes(o.terrain)||!s||Object.keys(s).sort().join(',')!=='buildingId,exitId,id,map,x,y'||![s.id,s.exitId,s.buildingId,s.map].every(v=>typeof v==='string'&&v.length>0)||s.id===s.exitId||!Number.isInteger(s.x)||!Number.isInteger(s.y)||s.x<1||s.y!==o.y||Math.abs(s.x-o.x)!==1)throw Error('Entrance must move one tile sideways on its own front facade');
  const k=o.map+':'+o.x+','+o.y,l=o.map+':'+s.buildingId;
  if(ids.has(s.id)||ids.has(s.exitId)||lots.has(l)||cells.has(k))throw Error('Duplicate entrance identity, building or destination');
  ids.add(s.id);ids.add(s.exitId);lots.add(l);cells.add(k);
  return {map:o.map,x:o.x,y:o.y,terrain:o.terrain,source:{id:s.id,exitId:s.exitId,buildingId:s.buildingId,map:s.map,x:s.x,y:s.y}};
 }).sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// Remap a single replaced threshold in the graph, preserving all other cells.
// Graph edge changes within the same native strong component are allowed.
const {remapEntranceGraph,applyNativeEntrances}=require('../../hoshino-world-edits.js');
function compileEntrances(source,plan){
 if(Array.isArray(plan)&&plan.length&&plan.every(o=>Number.isInteger(o.source?.w)))return require('./building-compiler.cjs').compileBuildings(source,plan);
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_(?:TERRAIN|ASSET|CONSTRUCTION|FOREST|GAMEPLAY|ENTRANCE|UNIFIED|REGIONAL)_CANDIDATE \*\//.test(source)||source.split(ANCHOR).length!==2)throw Error('Native loader anchor changed or candidate already present');
 const operations=normalizeEntrancePlan(plan),insertion='  '+MARK+'\n  await ('+applyNativeEntrances.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,window.CRITTERS_TOWN_ART,'+chartConnectivity.toString()+','+compareChartConnectivity.toString()+','+remapEntranceGraph.toString()+');\n';
 const candidate=source.replace(ANCHOR,()=>insertion+ANCHOR);new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
module.exports={normalizeEntrancePlan,applyNativeEntrances,remapEntranceGraph,compileEntrances,MARK};
