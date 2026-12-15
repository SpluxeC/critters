'use strict';
// Native walkable ground-decoration adapter; no production file writes.
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs');
const IDS=['flower-cluster','wildflower-grass','fern-cluster','leafy-shrub','cattails','lily-cluster','shore-debris','rope-coil','snow-shrub','moss-rock'];
const DRAW_ANCHOR="    if(landscape?.layer==='ground')benchmark.draw(ctx,landscape.id,x*S-ox,y*S-oy,S,30,24);";
const DRAW_LINE="    if(compiledGround){const a=compiledGround.after;if(a)benchmark.draw(ctx,a.assetId.slice(6),x*S-ox,y*S-oy,S,a.w,a.h);continue;}";
const MARK='/* CRITTERS_EDITOR_ASSET_CANDIDATE */';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function normalizeAssetPlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>10000)throw Error('Expected 1–10000 decoration edits');
 const coords=new Set(),old=new Map(),next=new Map();
 function asset(a,base,o){
  if(a===null)return null;
  if(!a||Object.keys(a).sort().join(',')!=='assetId,h,id,origin,w'||typeof a.assetId!=='string'||!IDS.includes(a.assetId.slice(6))||!a.assetId.startsWith('decor:')||!['native','draft'].includes(a.origin)||typeof a.id!=='string'||a.id.length>300||!Number.isInteger(a.w)||!Number.isInteger(a.h)||a.w!==25||a.h!==17)throw Error('Unsupported ground decoration');
  if(base&&(a.origin!=='native'||a.id!=='native:'+o.map+':'+o.x+','+o.y+':'+a.assetId.slice(6)))throw Error('Invalid native decoration identity');
  if(a.origin==='draft'&&!/^draft:[1-9][0-9]*$/.test(a.id))throw Error('Invalid draft decoration identity');
  return {id:a.id,assetId:a.assetId,origin:a.origin,w:a.w,h:a.h};
 }
 const out=plan.map(o=>{
  if(!o||Object.keys(o).sort().join(',')!=='after,before,map,terrain,x,y'||typeof o.map!=='string'||o.map==='region'||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<2||o.y<2||!['grass','yard'].includes(o.terrain))throw Error('Unsupported decoration coordinate');
  const key=o.map+':'+o.x+','+o.y;if(coords.has(key))throw Error('Duplicate decoration coordinate');coords.add(key);
  const before=asset(o.before,true,o),after=asset(o.after,false,o);
  if(!before&&!after||before&&after&&before.id===after.id)throw Error('No decoration change');
  if(before){if(old.has(before.id))throw Error('Duplicate native identity');old.set(before.id,before)}
  if(after){if(next.has(after.id))throw Error('Duplicate destination identity');next.set(after.id,after)}
  if(before&&after?.origin==='draft'&&before.assetId===after.assetId)throw Error('Redundant native decoration replacement');
  return {map:o.map,x:o.x,y:o.y,terrain:o.terrain,before,after};
 });
 for(const a of next.values())if(a.origin==='native'){const b=old.get(a.id);if(!b||a.assetId!==b.assetId||a.w!==b.w||a.h!==b.h)throw Error('Native move must clear its original identity and preserve artwork');}
 return out.sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// Embedded in the candidate loader; all prerequisites explicitly supplied.
async function applyNativeDecor(blueprint,terrain,settlements,surface,layout,ops,createNav,benchmark,settlementDecor,visualTile){
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),charts=new Set(layout.charts().map(c=>c.id)),cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 const ids=new Set(),seen=new Set(),pending=[];
 for(const o of ops){
  const m=blueprint.details[o.map],k=o.x+','+o.y,p={map:o.map,x:o.x,y:o.y},w=surface.project(p),raw=w&&surface.sample(w.x,w.y);
  if(!charts.has(o.map)||!m||o.x<2||o.y<2||o.x>=m.w-2||o.y>=m.h-2||!['grass','yard'].includes(o.terrain)||raw?.position.map!==o.map||raw.position.x!==o.x||raw.position.y!==o.y||raw.tile!==o.terrain||visualTile({nav,surface},raw)!==o.terrain||m.terrain[o.y*m.w+o.x]!==o.terrain||!nav.valid(p,cap)||surface.localOverride(o.map,o.x,o.y)||m.editorGroundDecor||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||nav.endpoints(o.map).some(e=>Math.abs(e.x-o.x)+Math.abs(e.y-o.y)<=2)||(m.places||[]).some(b=>o.x>=b.x-1&&o.x<b.x+b.w+1&&o.y>=b.y-1&&o.y<b.y+b.h+1)||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.x===o.x&&n.y===o.y))throw Error('Compiled decoration target changed or protected: '+o.map+':'+k);
  const key=o.map+':'+k;if(seen.has(key))throw Error('Duplicate compiled decoration cell');seen.add(key);
  const scope=benchmark.scope(p,raw.tile),expanded=settlementDecor.scope(p,m);
  if(scope!=='village'&&!expanded)throw Error('Unsupported native decoration scope');
  const decor=scope==='village'?(!m.hinodeLandscape||m.hinodeLandscape.legacyKeep[k]?benchmark.localPlacement(m,o.x,o.y):null):settlementDecor.placement(o.map,m,o.x,o.y);
  const id=decor?.layer==='ground'?decor.id:null;
  if(id!==(o.before?.assetId.slice(6)||null)||decor?.layer==='depth')throw Error('Compiled decoration baseline changed: '+key);
  if(o.after)ids.add(o.after.assetId.slice(6));pending.push({m,k,after:o.after});
 }
 if(ids.size&&!await benchmark.loadArt([...ids]))throw Error('Compiled decoration atlas unavailable');
 // No terrain, occupancy, endpoints or collision are mutated.
 for(const p of pending){if(!p.m.editorGroundDecor)p.m.editorGroundDecor=Object.create(null);p.m.editorGroundDecor[p.k]=Object.freeze({after:p.after&&Object.freeze({...p.after})});}
}
function compileAssets(source,plan){
 if(typeof source!=='string'||source.includes(MARK)||(source.includes('/* CRITTERS_EDITOR_TERRAIN_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_CONSTRUCTION_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_FOREST_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_GAMEPLAY_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_ENTRANCE_CANDIDATE */')||(source.includes('/* CRITTERS_EDITOR_UNIFIED_CANDIDATE */')||source.includes('/* CRITTERS_EDITOR_REGIONAL_CANDIDATE */')))))))||source.split(ANCHOR).length!==2||source.split(DRAW_ANCHOR).length!==2)throw Error('Native renderer/loader anchor changed or candidate already present');
 const operations=normalizeAssetPlan(plan);
 const injection='  '+MARK+'\n  await ('+applyNativeDecor.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,window.CRITTERS_DECOR_BENCHMARK,window.CRITTERS_SETTLEMENT_DECOR,hoshinoProjectedVisualTile);\n';
 const draw="    const compiledGround=local?.editorGroundDecor?.[k];\n"+DRAW_LINE+"\n";
 const candidate=source.replace(ANCHOR,()=>injection+ANCHOR).replace(DRAW_ANCHOR,()=>draw+DRAW_ANCHOR);
 new (require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
module.exports={compileAssets,normalizeAssetPlan,applyNativeDecor,DRAW_ANCHOR,DRAW_LINE,MARK};
