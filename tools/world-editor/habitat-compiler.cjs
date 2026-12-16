'use strict';
// Compile a separate candidate loader; never overwrite the production checkout.
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs');
const MARK='/* CRITTERS_EDITOR_HABITAT_CANDIDATE */';
const LAND=['grass','yard','snow','sand','beach','swamp','rice','desert'];
function normalizeHabitatPlan(plan){
 const ops=Array.isArray(plan)?plan:plan?.format==='critters-native-habitat-plan'&&plan.version===1?plan.operations:null;
 if(!Array.isArray(ops)||!ops.length||ops.length>250000)throw Error('Expected 1–250000 habitat cells');
 const seen=new Set();
 return ops.map(o=>{
  if(!o||Object.keys(o).sort().join(',')!=='after,before,encounter,map,x,y'||typeof o.map!=='string'||!o.map||o.map.startsWith('interior:')||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<0||o.y<0||![...LAND,'water'].includes(o.before)||![...LAND,'water'].includes(o.after)||o.before!==o.after&&o.before!=='water'&&o.after!=='water'||o.encounter!==null&&o.encounter!=='none'&&(typeof o.encounter!=='string'||!/^.+:\d+,\d+$/.test(o.encounter))||o.before===o.after&&o.encounter===null)throw Error('Invalid habitat operation');
  const k=o.map+':'+o.x+','+o.y;if(seen.has(k))throw Error('Duplicate habitat target');seen.add(k);return {...o};
 });
}
// Embedded in the isolated candidate loader, after derived maps have been built.
// Regional changes override only exact fine-grid cells, not the planner's 25x25 cells.
function applyNativeHabitat(blueprint,terrain,settlements,surface,layout,ops,createNav,visualTile,habitatRule){
 const land=['grass','yard','snow','sand','beach','swamp','rice','desert'],key=(x,y)=>x+','+y,charts=new Set(layout.charts().map(c=>c.id));
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
 const dry={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}},wet={...dry,waterCritter:true,saddle:true};
 const sample=surface.sample.bind(surface),regionalTile=surface.regionalTile.bind(surface),regionalPassable=surface.regionalPassable.bind(surface);
 const regional=new Map(),pending=[],seen=new Set();
 const copied=v=>JSON.parse(JSON.stringify(v)),visualKind=v=>typeof v==='string'?v:v?.overlay||v?.terrain;
 function resolve(id){
  if(id===null||id==='none')return null;
  const i=id.lastIndexOf(':'),map=id.slice(0,i),k=id.slice(i+1),m=map==='region'?blueprint.region:blueprint.details[map],kind=m?.encounters?.[k],config=m?.encounterConfig?.[k];
  if(!['land','water'].includes(kind)||!config||!Number.isFinite(config.rate)||config.rate<=0||config.rate>100||!config.entries?.length)throw Error('Habitat source changed: '+id);
  return {kind,config:copied(config)};
 }
 for(const o of ops){
  const p={map:o.map,x:o.x,y:o.y},w=surface.project(p),raw=w&&sample(w.x,w.y),t=raw?.tile,m=o.map==='region'?blueprint.region:blueprint.details[o.map],k=key(o.x,o.y),id=o.map+':'+k;
  if(!m||seen.has(id)||!raw||raw.position.map!==o.map||raw.position.x!==o.x||raw.position.y!==o.y||(!charts.has(o.map)&&o.map!=='region')||visualKind(visualTile({nav,surface},raw))!==o.before||o.map==='region'&&t.terrain!==o.before||o.map!=='region'&&t!==o.before)throw Error('Habitat baseline changed: '+id);
  seen.add(id);
  // Do not open a protected border, connector, bridge, cliff, gate, building or route requirement.
  const mx=o.map==='region'?t.cellX:o.x,my=o.map==='region'?t.cellY:o.y;
  if(t.bridge||t.overlay||t.connectorIds?.length||t.naturalBorder||t.restriction||t.cutter||t.ledgeDirection||t.elevationKind||t.level||surface.localOverride(o.map,o.x,o.y)||o.map!=='region'&&(m.restrictions?.[k]||m.elevation?.[k]||m.hinodeSpatial?.privateCells?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.residentialYards?.fences?.[k])||
   nav.endpoints(o.map).some(e=>Math.abs(e.x-o.x)+Math.abs(e.y-o.y)<=2)||
   (m.places||[]).some(b=>mx>=b.x&&mx<b.x+(b.w||1)&&my>=b.y&&my<b.y+(b.h||1))||
   [...(m.gates||[]),...(m.npcs||[]),...(m.interactive||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(b=>b.x===mx&&b.y===my))throw Error('Protected habitat target: '+id);
  const oldRule=habitatRule(t,o.map==='region'?null:m,o.x,o.y);
  const oldConfig=o.map==='region'?t.encounterConfig:m.encounterConfig?.[k];
  const chosen=o.encounter==='none'?null:o.encounter!==null?resolve(o.encounter):oldRule?{kind:oldRule,config:oldConfig}:null;
  if(chosen&&(chosen.kind==='water'&&o.after!=='water'||chosen.kind==='land'&&!land.includes(o.after)))throw Error('Choose compatible habitat or erase it first: '+id);
  // Capture originals for rollback. Habitat profile sources are resolved before any writes.
  if(o.map==='region')regional.set(k,{...t,terrain:o.after,landGrass:chosen?.kind==='land',encounter:chosen?.kind||null,encounterConfig:chosen?.config||null});
  else pending.push({m,k,o,oldTerrain:m.terrain[o.y*m.w+o.x],oldEncounter:m.encounters?.[k],oldConfig:m.encounterConfig?.[k],chosen});
 }
 const original={sample:surface.sample,regionalTile:surface.regionalTile,regionalPassable:surface.regionalPassable};
 try{
  for(const a of pending){const {m,k,o,chosen}=a;m.terrain[o.y*m.w+o.x]=o.after;m.encounters??={};m.encounterConfig??={};if(chosen){m.encounters[k]=chosen.kind;m.encounterConfig[k]=chosen.config}else{delete m.encounters[k];delete m.encounterConfig[k]}}
  surface.regionalTile=(x,y)=>regional.get(key(x,y))||regionalTile(x,y);
  surface.sample=(x,y)=>{const r=sample(x,y),t=regional.get(key(x,y));return t&&r?.position.map==='region'?{...r,tile:t}:r};
  surface.regionalPassable=(x,y,cap)=>{const t=regional.get(key(x,y));return t?terrain.passable(t,cap):regionalPassable(x,y,cap)};
  // Postconditions use native navigation and native habitat rules, not visual approximations.
  for(const o of ops){const p={map:o.map,x:o.x,y:o.y},w=surface.project(p),r=w&&surface.sample(w.x,w.y),m=o.map==='region'?null:blueprint.details[o.map],t=r?.tile;
   if(!r||visualKind(visualTile({nav,surface},r))!==o.after||o.after==='water'&&nav.valid(p,dry)||o.encounter==='none'&&habitatRule(t,m,o.x,o.y)!==null||o.encounter&&o.encounter!=='none'&&habitatRule(t,m,o.x,o.y)!==(o.after==='water'?'water':'land'))throw Error('Habitat candidate postcondition failed: '+o.map+':'+key(o.x,o.y));
   // Mount capability is checked using the native rules; access gates may still block this water.
   if(o.after==='water'&&o.map==='region'&&nav.valid(p,wet)!==terrain.passable(t,wet))throw Error('Native water traversal mismatch');
  }
 }catch(e){Object.assign(surface,original);for(const a of pending){const {m,k,o}=a;m.terrain[o.y*m.w+o.x]=a.oldTerrain;if(a.oldEncounter===undefined)delete m.encounters[k];else m.encounters[k]=a.oldEncounter;if(a.oldConfig===undefined)delete m.encounterConfig[k];else m.encounterConfig[k]=a.oldConfig}throw e}
 return {regional:regional.size,local:pending.length};
}
function compileHabitat(source,plan){
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_[A-Z_]+_CANDIDATE \*\//.test(source)||source.split(ANCHOR).length!==2)throw Error('Native loader anchor changed or candidate already present');
 const operations=normalizeHabitatPlan(plan),injection='  '+MARK+'\n  ('+applyNativeHabitat.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,hoshinoProjectedVisualTile,hoshinoHabitatRule);\n';
 const candidate=source.replace(ANCHOR,()=>injection+ANCHOR);
 new(require('node:vm').Script)(candidate);
 const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate),productionReady:false};
}
module.exports={MARK,normalizeHabitatPlan,applyNativeHabitat,compileHabitat};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),[input,plan,output]=process.argv.slice(2);
 if(!input||!plan||!output||path.resolve(input)===path.resolve(output))throw Error('Usage: node habitat-compiler.cjs game.js habitat-plan.json candidate-game.js');
 const result=compileHabitat(fs.readFileSync(input,'utf8'),JSON.parse(fs.readFileSync(plan,'utf8')));
 fs.writeFileSync(output,result.candidate,{flag:'wx'});console.log(JSON.stringify({operations:result.operations.length,sourceSha256:result.sourceSha256,candidateSha256:result.candidateSha256,productionReady:false}));
}
