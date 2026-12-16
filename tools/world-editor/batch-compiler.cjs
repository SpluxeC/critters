'use strict';
// Lossless whole-draft planner. Later adapters may register more operation kinds.
// Nothing is published or discarded when a plan has blocked operations.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {auditDraft}=require('./batch-preflight.cjs'),W=require('../../hoshino-world-edits.js');
const P=require('./persistence.js');
const own=(o,k)=>Object.hasOwn(o,k),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const clone=v=>JSON.parse(JSON.stringify(v)),coord=c=>({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY});
const coords=c=>W.key(c.map,c.localX,c.localY);
const ACTION=['terrain','asset','gameplay','objectProposal'];
const PHASE={terrain:'11.32.5',forest:'11.32.4',water:'11.32.6',construction:'11.32.7',encounter:'11.32.8',object:'11.32.9',gate:'11.32.10',layered:'11.32.11',gameplay:'11.32.12'};
function partition(draft){
 auditDraft(draft);
 const ops=[];
 for(let index=0;index<draft.cells.length;index++){
  const cell=draft.cells[index];
  for(const field of ACTION)if(own(cell,field)){
   const a=cell[field];
   const kind=field==='asset'?a?.assetId?.startsWith('forest:')?'forest':a?.assetId?.startsWith('build:')?'construction':'scenery':
    field==='terrain'?a==='water'?'water':'terrain':
    field==='objectProposal'?a.action.startsWith('gate-')?'gate':'object':
    own(a,'encounter')?'encounter':'gameplay';
   ops.push({id:index+':'+field,index,field,kind,coordinate:coord(cell),value:clone(a),flags:Object.fromEntries(['structuralProposal','terrainProposal','recoveryProposal'].filter(k=>own(cell,k)).map(k=>[k,cell[k]]))});
  }
 }
 return ops;
}
function loadPublished(root){
 const read=name=>fs.readFileSync(path.join(root,name)),manifestBytes=read(W.MANIFEST),manifest=W.validateManifest(JSON.parse(manifestBytes)),batches=manifest.batches.map(b=>{
  const bytes=read(b.path);if(bytes.length!==b.bytes||hash(bytes)!==b.sha256)throw Error('Published batch digest mismatch: '+b.id);return JSON.parse(bytes);
 });
 return {manifest,batches,layers:W.buildLayers(manifest,batches),manifestBytes};
}
function verifyBase(draft,root,published){
 const names=['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json'];
 if(published.manifest.batches.length)names.push(W.MANIFEST);
 if(draft.base.length!==names.length)throw Error('Draft world layer baseline differs; reconcile against the current world');
 for(const name of names){const entry=draft.base.find(b=>b.path===name),bytes=fs.readFileSync(path.join(root,name));if(!entry||entry.bytes!==bytes.length||entry.sha256!==hash(bytes))throw Error('Baseline mismatch: '+name)}
}
function evidenceIndex(draft,evidence){
 if(!evidence)return null;
 if(evidence.format!=='critters-native-scenery-evidence'||evidence.version!==1||!W.same(evidence.draft,draft)||!Array.isArray(evidence.baselines)||!Array.isArray(evidence.assets))throw Error('Scenery evidence is not bound to this exact draft');
 const cells=new Map(),assets=new Map();
 for(const b of evidence.baselines){const k=coords(b);if(cells.has(k))throw Error('Duplicate scenery evidence');cells.set(k,b)}
 for(const a of evidence.assets){if(!a||typeof a.id!=='string'||assets.has(a.id))throw Error('Duplicate asset evidence');assets.set(a.id,a)}
 return {cells,assets};
}
function compileScenery(op,cell,evidence,published,batchId,allowLayered=false){
 if(!evidence)return {reason:'Export native scenery evidence for this exact draft'};
 const b=evidence.cells.get(coords(cell));
 if(!b||!W.same(coord(b),coord(cell))||!b.inspected)return {reason:'Native scenery has not been inspected'};
 const before=b.asset??null,a=cell.asset,prior=published.sceneryAt(cell.map,cell.localX,cell.localY),forest=!!(W.forestSpec(before?.assetId)||W.forestSpec(a?.assetId));
 if(!(forest?b.forestSafe:b.safe))return {reason:(forest?b.forestReason:b.reason)||'Native target requires structural or traversal review',phase:forest?PHASE.forest:'11.32.3'};
 if(!allowLayered&&ACTION.some(f=>f!=='asset'&&own(cell,f)))return {reason:'Combined same-cell changes require the layered adapter',phase:PHASE.layered};
 if(before===null&&a===null&&!prior)return {reason:'Erasure baseline contains no captured native scenery; reconcile the original edit'};
 if(prior&&!W.same(prior.after,before))return {reason:'Earlier published scenery differs from the evidence'};
 if([before,a].some(v=>v&&!W.forestSpec(v.assetId)&&(!v.assetId.startsWith('decor:')||v.boundary)))return {reason:'Native construction or unsupported asset needs its own adapter',phase:PHASE.construction};
 if(a&&!evidence.assets.has(a.assetId))return {reason:'Asset is not registered in native art catalog'};
 if(a?.origin==='draft'&&!evidence.assets.get(a.assetId).placeable)return {reason:'Asset is not supported for new scenery placement'};
 const normalize=(v,newAsset=false)=>{if(v===null)return null;const common={id:newAsset&&v.origin==='draft'?'published:'+batchId+':'+v.id:v.id,assetId:v.assetId,origin:'native'};return W.forestSpec(v.assetId)?{...common,boundary:!!v.boundary}:{...common,w:v.w??25,h:v.h??17}};
 const after=normalize(a,true);
 return {record:{...coord(cell),terrain:b.terrain,before:normalize(before),after,depth:!!(a&&(W.forestSpec(a.assetId)||(a.h??17)>24||b.depth&&a.origin==='native'))}};
}
function compileTerrain(cell,evidence,published,allowLayered=false){
 const b=evidence?.cells.get(coords(cell)),phase=cell.terrain==='water'||b?.terrain==='water'?PHASE.water:PHASE.terrain;
 if(!b||!W.same(coord(b),coord(cell))||!b.terrainSafe)return {reason:b?.terrainReason||'Export native terrain evidence for this exact draft',phase};
 if(!allowLayered&&ACTION.some(f=>f!=='terrain'&&own(cell,f)))return {reason:'Combined same-cell changes require the layered adapter',phase:PHASE.layered};
 if(!W.MATERIALS.includes(b.terrain)||!W.MATERIALS.includes(cell.terrain)||b.terrain===cell.terrain)return {reason:'Unsupported or unchanged terrain',phase};
 const prior=published.terrainAt(cell.map,cell.localX,cell.localY);
 if(prior&&prior.after!==b.terrain)return {reason:'Earlier published terrain differs from evidence',phase};
 return {record:{...coord(cell),before:b.terrain,after:cell.terrain}};
}
function plan(draft,{evidence=null,published=W.buildLayers({format:W.FORMAT,version:1,batches:[]},[]),batchId='batch-preview',catalog=null}={}){
 if(!/^batch-[a-z0-9-]{1,64}$/.test(batchId))throw Error('Invalid batch ID');
 const operations=partition(draft),proof=evidenceIndex(draft,evidence),results=[],scenery=[],terrain=[],extras=Object.fromEntries(W.EXTRA.map(k=>[k,[]]));
 const byId=new Map(),oldIds=new Map(),byCell=new Map();
 if(proof)for(const b of proof.cells.values())if(b.asset){if(oldIds.has(b.asset.id))throw Error('Duplicate native scenery identity in evidence');oldIds.set(b.asset.id,b)}
 const grouped=new Map();
 for(const op of operations){
  const c=draft.cells[op.index],p=proof?.cells.get(coords(c)),fields=ACTION.filter(k=>own(c,k));
  if(fields.length===2&&own(c,'terrain')&&own(c,'asset')){
   if(!grouped.has(op.index)){
    try{
     if(c.recoveryProposal||!p?.layeredScenerySafe||[c.asset,p.asset].some(a=>a&&!a.assetId.startsWith('decor:'))||c.asset&&c.asset.origin!=='draft')throw Error(p?.layeredSceneryReason||'Export compatible layered decoration evidence');
     const a=compileScenery(op,c,proof,published,batchId,true),g=compileTerrain(c,proof,published,true);
     if(a.reason||g.reason)throw Error(a.reason||g.reason);
     if(catalog&&[a.record.before,a.record.after].some(v=>v&&!catalog.has(v.assetId.slice(6))))throw Error('Missing native decoration artwork');
     const r={...coord(c),terrain:g.record.before,ground:g.record,scenery:{...a.record,terrain:g.record.after}};
     W.validateExtra('layered',r);
     if(r.scenery.after&&byId.has(r.scenery.after.id))throw Error('Duplicate compiled destination identity');
     if(r.scenery.after)byId.set(r.scenery.after.id,r.scenery);
     extras.layered.push(r);grouped.set(op.index,{status:'compiled'});
    }catch(e){grouped.set(op.index,{status:'pending',phase:PHASE.layered,reason:e.message})}
   }
   results.push({...op,...grouped.get(op.index),group:'layered:'+op.index});continue;
  }
  if(fields.length===2&&own(c,'terrain')&&own(c.gameplay||{},'encounter')&&Object.keys(c.gameplay).length===1){
   if(!grouped.has(op.index)){
    try{const r=p?.extra?.record;if(!p||!W.same(coord(p),coord(c))||p.extra?.kind!=='layered'||!r||!W.same(coord(r),coord(c))||r.ground.before!==p.terrain||r.ground.after!==c.terrain||r.habitat.source!==c.gameplay.encounter||c.recoveryProposal)throw Error(p?.extra?.reason||'Export exact layered habitat evidence');W.validateExtra('layered',r);extras.layered.push(r);grouped.set(op.index,{status:'compiled'})}
    catch(e){grouped.set(op.index,{status:'pending',phase:PHASE.layered,reason:e.message})}
   }
   results.push({...op,...grouped.get(op.index),group:'layered:'+op.index});continue;
  }
  if(op.field==='gameplay'&&['entrance','building'].includes(c.gameplay?.entity?.kind)){
   try{const r=p?.extra?.record,e=c.gameplay.entity;if(!p||p.extra?.kind!=='linked'||!r||!W.same(coord(p),coord(c))||!W.same(coord(r),coord(c))||fields.length!==1||Object.keys(c.gameplay).length!==1||c.recoveryProposal||c.terrainProposal||c.structuralProposal||r.kind!==e.kind||e.id!==(r.kind==='entrance'?r.source.id+':a':'building:'+r.source.buildingId))throw Error(p?.extra?.reason||'Export exact linked object evidence');W.validateExtra('linked',r);extras.linked.push(r);results.push({...op,status:'compiled'});}
   catch(e){results.push({...op,status:'pending',phase:PHASE.gameplay,reason:e.message})}continue;
  }
  if(op.kind==='gate'||op.field==='gameplay'&&['block','unblock'].includes(c.gameplay?.collision)){
   const kind=op.kind==='gate'?'gates':'blocks';
   try{const r=p?.extra?.record;if(!p||!W.same(coord(p),coord(c))||p.extra?.kind!==kind||!r||!W.same(coord(r),coord(c))||fields.length!==1||c.recoveryProposal||c.structuralProposal||c.terrainProposal||kind==='gates'&&!W.same(c.objectProposal,r.proposal)||kind==='blocks'&&(Object.keys(c.gameplay).length!==1||r.action!==c.gameplay.collision))throw Error(p?.extra?.reason||'Export current native checkpoint or collision evidence');W.validateExtra(kind,r);extras[kind].push(r);results.push({...op,status:'compiled'});}
   catch(e){results.push({...op,status:'pending',phase:PHASE[op.kind],reason:e.message})}continue;
  }
  if(op.field==='terrain'){const r=compileTerrain(draft.cells[op.index],proof,published);if(r.reason)results.push({...op,status:'pending',phase:r.phase,reason:r.reason});else{terrain.push(r.record);results.push({...op,kind:r.record.before==='water'||r.record.after==='water'?'water':'terrain',status:'compiled'})}continue}
  if(['construction','encounter','object','gameplay'].includes(op.kind)||op.field==='asset'&&proof?.cells.get(coords(op.coordinate))?.extra?.kind==='construction'){
   const c=draft.cells[op.index],p=proof?.cells.get(coords(c)),kind=op.field==='asset'?'construction':op.kind==='encounter'?'habitats':'objects',record=p?.extra?.record;
   let reason=p?.extra?.reason||'Export current native adapter evidence';
   try{
    if(!p||!W.same(coord(p),coord(c))||p.extra?.kind!==kind||!record||ACTION.filter(k=>own(c,k)).length!==1||c.recoveryProposal||c.terrainProposal||c.structuralProposal&&kind!=='construction')throw Error(reason);
    const r=clone(record);
    if(kind==='construction'){if(!W.same(coord(c),coord(r))||(c.asset?.assetId??null)!==r.assetId||c.asset&&c.asset.origin!=='draft'||c.asset?.boundary||(r.beforeAssetId??null)!==(p.asset?.assetId??null))throw Error('Construction proof mismatch');r.id=c.asset?'published:'+batchId+':'+c.asset.id:null}
    if(kind==='habitats'&&(!W.same(coord(c),coord(r))||Object.keys(c.gameplay).length!==1||c.gameplay.encounter!==r.source))throw Error('Habitat proof mismatch');
    if(kind==='objects'){
     const p=c.objectProposal;
     if(p?.action==='add'){if(r.action!=='add'||!W.same(p,r.object)||!W.same(coord(c),coord(r)))throw Error('New object proof mismatch')}
     else if(p){if(!['move','delete'].includes(p.action)||(r.action??'move')!==p.action||p.id!==(['sign','prop'].includes(r.source.kind)?'prop:':'npc:')+c.map+':'+r.source.id||r.map!==c.map||(p.action==='move'?(r.x!==p.x||r.y!==p.y):!W.same(coord(r),coord(c)))||r.source.x!==c.localX||r.source.y!==c.localY)throw Error('Native object proposal proof mismatch')}
     else if(['add','delete'].includes(r.action)||['sign','prop'].includes(r.source.kind)||!W.same(coord(c),coord(r))||c.gameplay?.entity?.kind!=='npc'||Object.keys(c.gameplay).length!==1||c.gameplay.entity.id!==r.source.id)throw Error('Only native resident moves supported');
    }
    W.validateExtra(kind,r);extras[kind].push(r);results.push({...op,kind:kind==='construction'?'construction':op.kind,status:'compiled',...(kind==='objects'?{nativeDestination:coord(r),residentId:r.source.id}: {})});continue;
   }catch(e){reason=e.message}
   results.push({...op,status:'pending',phase:kind==='construction'?PHASE.construction:kind==='objects'&&(op.kind==='object'||c.gameplay?.entity?.kind==='npc')?PHASE.object:PHASE[op.kind],reason});continue;
  }
  if(!['scenery','forest'].includes(op.kind)){results.push({...op,status:'pending',phase:PHASE[op.kind],reason:'Native adapter not yet connected to the complete batch compiler'});continue}
  const r=compileScenery(op,c,proof,published,batchId);
  if(r.reason){results.push({...op,status:'pending',phase:r.phase||'11.32.3',reason:r.reason});continue}
  const record=r.record;
  if(catalog&&[record.before,record.after].some(a=>a&&!W.forestSpec(a.assetId)&&!catalog.has(a.assetId.slice(6)))){results.push({...op,status:'pending',phase:'11.32.3',reason:'Missing native decoration artwork'});continue}
  if(record.after&&byId.has(record.after.id))throw Error('Duplicate compiled destination identity');
  if(record.after)byId.set(record.after.id,record);
  const result={...op,kind:W.forestSpec(record.before?.assetId)||W.forestSpec(record.after?.assetId)?'forest':'scenery',status:'compiled'};results.push(result);scenery.push(record);byCell.set(coords(c),{record,result});
 }
 // Native moves must remove their exact source in the SAME batch, preserve art
 // and dimensions, and retain the stable identity across published sections.
 for(const entry of byCell.values()){
  const {record:r,result}=entry;if(!r.after||!proof||r.after.id.startsWith('published:'+batchId+':draft:'))continue;
  if(r.before?.id===r.after.id&&(W.same(r.before,r.after)||W.forestSpec(r.before.assetId)&&W.forestSpec(r.after.assetId)&&r.before.boundary===r.after.boundary))continue;
  const old=oldIds.get(r.after.id),source=old&&byCell.get(coords(old));
  if(!old||!source||source.record.after?.id===r.after.id||old.asset.assetId!==r.after.assetId||!W.same(source.record.before,r.after)){result.status='pending';result.phase='11.32.3';result.reason='Native move lacks a matching compiled source removal or changed artwork'}
  else r.depth=!!W.forestSpec(r.after.assetId)||!!old.depth||r.after.h>24;
 }
 // Detect destination and source conflicts before writing any candidate.
 const reservations=new Map(),conflicts=new Set();
 for(const op of results.filter(o=>o.status==='compiled')){
  const k=coords(op.nativeDestination||op.coordinate),prior=reservations.get(k);if(prior&&!(op.group&&prior.group===op.group)){conflicts.add(prior);conflicts.add(op)}else if(!prior)reservations.set(k,op)
 }
 // Check moved checkpoint destinations as well as anchors; regional gates cover entire coarse cells.
 const gateOps=results.filter(o=>o.status==='compiled'&&o.kind==='gate'),gateAreas=new Map();
 for(let i=0;i<extras.gates.length;i++){const r=extras.gates[i],op=gateOps[i];for(const g of [r.before,r.after].filter(Boolean)){const k=r.map+':'+g.x+','+g.y,old=gateAreas.get(k);if(old&&old!==op){conflicts.add(old);conflicts.add(op)}gateAreas.set(k,op)}}
 for(const op of results.filter(o=>o.status==='compiled'&&o.kind!=='gate')){for(const q of [op.coordinate,op.nativeDestination].filter(Boolean)){const k=q.map+':'+(q.map==='region'?Math.floor(q.localX/25)+','+Math.floor(q.localY/25):q.localX+','+q.localY),g=gateAreas.get(k);if(g){conflicts.add(g);conflicts.add(op)}}}
 const objectOps=results.filter(o=>o.status==='compiled'&&o.residentId),moved=new Map();
 for(let i=0;i<extras.objects.length;i++){
  const r=extras.objects[i],op=objectOps[i],k=W.key(r.map,r.source.x,r.source.y),prior=reservations.get(k),old=moved.get(r.source.id);
  if(!['add','delete'].includes(r.action)){if(prior){conflicts.add(prior);conflicts.add(op)}else reservations.set(k,op);}
  if(old){conflicts.add(old);conflicts.add(op)}else moved.set(r.source.id,op);
 }
 for(const op of conflicts)if(op){op.status='pending';op.phase=PHASE.layered;op.reason='Native operation conflicts with another target or resident source'}
 // Preserve the full chart reservation of the native reciprocal facade adapter.
 try{W.linkedReservations([...published.history,{id:batchId,scenery,terrain,...extras}])}
 catch(e){const maps=new Set([...published.history.flatMap(b=>b.linked||[]),...extras.linked].map(r=>r.map));for(const op of results)if(maps.has(op.coordinate.map)&&op.status==='compiled'){op.status='pending';op.phase=PHASE.gameplay;op.reason=e.message}}
 const pending=results.filter(r=>r.status!=='compiled').length;
 return {format:'critters-complete-batch-plan',version:1,batchId,sourceRevision:draft.sourceRevision,counts:{cells:draft.cells.length,operations:operations.length,compiled:operations.length-pending,pending},operations:results,scenery:scenery.filter(r=>byCell.get(coords(r)).result.status==='compiled'),terrain,...extras,readyForCandidate:pending===0,productionReady:false};
}
function stage({root,output,draftFile,evidenceFile,batchId}){
 const bytes=fs.readFileSync(draftFile),draft=JSON.parse(bytes),published=loadPublished(root);
 verifyBase(draft,root,published);
 const world=JSON.parse(fs.readFileSync(path.join(root,'data/hoshino-world-design-09.critters.json')));
 P.validate(draft,{revision:draft.sourceRevision,manifest:draft.base},world.region.w*world.tileScale,world.region.h*world.tileScale);
 if(published.manifest.batches.some(b=>b.id===batchId))throw Error('Batch already exists');
 const catalog=new Set(JSON.parse(fs.readFileSync(path.join(root,'assets/hoshino-decoration/catalog.json'))).entries.map(e=>e.id));
 const report=plan(draft,{evidence:evidenceFile?JSON.parse(fs.readFileSync(evidenceFile)):null,published:published.layers,batchId,catalog});
 const requested=path.resolve(output),out=path.join(fs.realpathSync(path.dirname(requested)),path.basename(requested)),repo=fs.realpathSync(root);
 if(out===repo||out.startsWith(repo+path.sep))throw Error('Stage in a new folder OUTSIDE the repository');
 fs.mkdirSync(out,{recursive:false});
 fs.writeFileSync(path.join(out,'original-draft.json'),bytes,{flag:'wx'});
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,draftSha256:hash(bytes)},null,2)+'\n',{flag:'wx'});
 if(!report.readyForCandidate)return report;
 const batch={format:'critters-world-edit-batch',version:1,id:batchId,draftSha256:hash(bytes),scenery:report.scenery,terrain:report.terrain,...Object.fromEntries(W.EXTRA.map(k=>[k,report[k]]))};
 const batchBytes=Buffer.from(JSON.stringify(batch)+'\n'),descriptor={id:batchId,path:'data/world-edits/batches/'+batchId+'.json',bytes:batchBytes.length,sha256:hash(batchBytes)};
 const manifest={...published.manifest,batches:[...published.manifest.batches,descriptor]};
 W.buildLayers(manifest,[...published.batches,batch]);
 fs.mkdirSync(path.join(out,'data/world-edits/batches'),{recursive:true});
 fs.writeFileSync(path.join(out,descriptor.path),batchBytes,{flag:'wx'});
 fs.writeFileSync(path.join(out,W.MANIFEST),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 return report;
}
module.exports={partition,plan,stage,loadPublished,verifyBase};
if(require.main===module){
 const [draftFile,output,batchId,evidenceFile]=process.argv.slice(2);
 if(!draftFile||!output||!batchId)throw Error('Usage: node tools/world-editor/batch-compiler.cjs draft.json /outside/staging-folder batch-0001 [scenery-evidence.json]');
 const report=stage({root:path.resolve(__dirname,'../..'),output,draftFile,batchId,evidenceFile});console.log(JSON.stringify({counts:report.counts,readyForCandidate:report.readyForCandidate,productionReady:false}));if(!report.readyForCandidate)process.exitCode=2;
}
