'use strict';
// Lossless whole-draft planner. Later adapters may register more operation kinds.
// Nothing is published or discarded when a plan has blocked operations.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {auditDraft}=require('./batch-preflight.cjs'),W=require('../../hoshino-world-edits.js');
const P=require('./persistence.js'),Buildings=require('./building.js');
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
    field==='objectProposal'?a.action==='building-add'?'building':a.action.startsWith('gate-')?'gate':'object':
    own(a,'encounter')?'encounter':a.entity?.kind==='npc'?'object':a.entity?.kind==='entrance'?'entrance':'gameplay';
   ops.push({id:index+':'+field,index,field,kind,coordinate:coord(cell),value:clone(a),flags:Object.fromEntries(['structuralProposal','terrainProposal','recoveryProposal'].filter(k=>own(cell,k)).map(k=>[k,cell[k]]))});
  }
 }
 return ops;
}
// The owner approved this exact original file, not arbitrary later drafts.
// Approval is an independent state; it never implies a successful native replay.
function ownerApproval(root,bytes,draft){
 const file=path.join(root,'data/world-edits/approvals/first-draft.json');
 if(!fs.existsSync(file))return null;
 const a=JSON.parse(fs.readFileSync(file,'utf8'));
 if(a.draftSha256!==hash(bytes))return null;
 if(a.format!=='critters-map-owner-approval'||a.version!==1||a.decision!=='approved'||a.scope!=='all-original-operations'||a.cells!==draft.cells.length||a.operations!==partition(draft).length)throw Error('Invalid owner approval receipt');
 return a;
}
function annotateApproval(report,approval){
 if(!approval)return report;
 return {...report,ownerApproval:approval,designApproval:{approved:report.counts.operations,awaitingApproval:0},operations:report.operations.map(op=>({...op,designApproval:'approved',nativeStatus:op.status==='compiled'?'compiled-awaiting-replay':'technical-resolution-required'}))};
}
function loadPublished(root){
 const read=name=>fs.readFileSync(path.join(root,name)),manifestBytes=read(W.MANIFEST),manifest=W.validateManifest(JSON.parse(manifestBytes)),batches=manifest.batches.map(b=>{
  const bytes=read(b.path);if(bytes.length!==b.bytes||hash(bytes)!==b.sha256)throw Error('Published batch digest mismatch: '+b.id);return JSON.parse(bytes);
 });
 if(manifest.firstMap){
  const z=require('node:zlib'),P=require('../../preview/runtime.js'),f=manifest.firstMap,bytes=z.inflateSync(Buffer.from(read(f.packed.path).toString(),'base64')),meta=z.inflateSync(Buffer.from(read(f.metadata.path).toString(),'base64'));
  if(hash(bytes)!==f.packed.sha256||hash(meta)!==f.metadata.sha256||f.packed.sha256!==P.packedSha256||f.metadata.sha256!==P.metadataSha256)throw Error('Published first map digest mismatch');
  const c=P.decode(bytes,JSON.parse(meta));if(c.originalSha256!==f.originalSha256)throw Error('Published first map original identity mismatch');
  for(const e of c.base){const data=read(e.path);if(data.length!==e.bytes||hash(data)!==e.sha256)throw Error('Published first map base mismatch');}
 }
 for(const d of manifest.interiorBatches||[]){const bytes=read(d.path);if(bytes.length!==d.bytes||hash(bytes)!==d.sha256)throw Error('Published interior batch digest mismatch: '+d.id);require('../../hoshino-interior-edits.js').validateBatch(JSON.parse(bytes),d.id);}
 for(const d of manifest.advancedBatches||[]){const bytes=read(d.path);if(bytes.length!==d.bytes||hash(bytes)!==d.sha256)throw Error('Advanced batch digest mismatch');require('../../hoshino-advanced-edits.js').validate(JSON.parse(bytes),d.id);}
 return {manifest,batches,layers:W.buildLayers(manifest,batches),manifestBytes};
}
function verifyBase(draft,root,published){
 const names=['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json'];
 if(published.manifest.batches.length||published.manifest.firstMap||published.manifest.interiorBatches?.length||published.manifest.advancedBatches?.length)names.push(W.MANIFEST);
 if(draft.base.length!==names.length)throw Error('Draft world layer baseline differs; reconcile against the current world');
 for(const name of names){const entry=draft.base.find(b=>b.path===name),bytes=fs.readFileSync(path.join(root,name));if(!entry||entry.bytes!==bytes.length||entry.sha256!==hash(bytes))throw Error('Baseline mismatch: '+name)}
}
function evidenceIndex(draft,evidence){
 if(!evidence)return null;
 if(evidence.format!=='critters-native-scenery-evidence'||evidence.version!==1||!evidence.draft||!Array.isArray(evidence.baselines)||!Array.isArray(evidence.assets))throw Error('Scenery evidence is not bound to this exact draft');
 const exact=W.same(evidence.draft,draft);
 const revisionOnly=!exact&&/^hosted-[a-f0-9]{64}$/.test(draft.sourceRevision||'')&&/^hosted-[a-f0-9]{64}$/.test(evidence.draft.sourceRevision||'')&&draft.base.length>0&&W.same({...evidence.draft,sourceRevision:draft.sourceRevision},draft);
 if(!exact&&!revisionOnly)throw Error('Scenery evidence is not bound to this exact draft');
 const cells=new Map(),assets=new Map();
 for(const b of evidence.baselines){const k=coords(b);if(cells.has(k))throw Error('Duplicate scenery evidence');cells.set(k,b)}
 for(const a of evidence.assets){if(!a||typeof a.id!=='string'||assets.has(a.id))throw Error('Duplicate asset evidence');assets.set(a.id,a)}
 return {cells,assets,...(revisionOnly?{evidenceSourceRevision:evidence.draft.sourceRevision}:{})};
}
const sceneryGroundPair=(cell,b)=>own(cell,'terrain')&&own(cell,'asset')&&ACTION.filter(k=>own(cell,k)).length===2&&!!b&&b.terrain!==cell.terrain&&['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(b.terrain)&&['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(cell.terrain)&&([b.asset,cell.asset].every(a=>!a||a.assetId?.startsWith('decor:')&&!a.boundary)||cell.map!=='region'&&!b.asset&&!!W.forestSpec(cell.asset?.assetId)&&['grass','yard','sand','snow'].includes(cell.terrain))&&!!(b.asset||cell.asset);
const blockGroundPair=(cell,b)=>own(cell,'terrain')&&ACTION.filter(k=>own(cell,k)).length===2&&cell.gameplay?.collision==='block'&&Object.keys(cell.gameplay).length===1&&!!b&&b.terrain!==cell.terrain&&['grass','yard','path','road','plaza','stone'].includes(cell.terrain)&&!b.asset;
function compileScenery(op,cell,evidence,published,batchId){
 if(!evidence)return {reason:'Export native scenery evidence for this exact draft'};
 const b=evidence.cells.get(coords(cell));
 if(!b||!W.same(coord(b),coord(cell))||!b.inspected)return {reason:'Native scenery has not been inspected'};
 const before=b.asset??null,a=cell.asset,prior=published.sceneryAt(cell.map,cell.localX,cell.localY),forest=!!(W.forestSpec(before?.assetId)||W.forestSpec(a?.assetId));
 if(!(forest?b.forestSafe:b.safe))return {reason:(forest?b.forestReason:b.reason)||'Native target requires structural or traversal review',phase:forest?PHASE.forest:'11.32.3'};
 if(ACTION.some(f=>f!=='asset'&&own(cell,f))&&!sceneryGroundPair(cell,b))return {reason:'Combined same-cell changes require the layered adapter',phase:PHASE.layered};
 if(before===null&&a===null&&!prior)return {reason:'Erasure baseline contains no captured native scenery; reconcile the original edit'};
 if(prior&&!W.same(prior.after,before))return {reason:'Earlier published scenery differs from the evidence'};
 if([before,a].some(v=>v&&!W.forestSpec(v.assetId)&&(!v.assetId.startsWith('decor:')||v.boundary)))return {reason:'Native construction or unsupported asset needs its own adapter',phase:PHASE.construction};
 if(a&&!evidence.assets.has(a.assetId))return {reason:'Asset is not registered in native art catalog'};
 if(sceneryGroundPair(cell,b)&&a&&Array.isArray(evidence.assets.get(a.assetId).terrain)&&!evidence.assets.get(a.assetId).terrain.includes(cell.terrain))return {reason:'Decoration is not compatible with the selected ground material',phase:PHASE.layered};
 if(a?.origin==='draft'&&!evidence.assets.get(a.assetId).placeable)return {reason:'Asset is not supported for new scenery placement'};
 const normalize=(v,newAsset=false)=>{if(v===null)return null;const common={id:newAsset&&v.origin==='draft'?'published:'+batchId+':'+v.id:v.id,assetId:v.assetId,origin:'native'};return W.forestSpec(v.assetId)?{...common,boundary:!!v.boundary}:{...common,w:v.w??25,h:v.h??17}};
 const after=normalize(a,true);
 return {record:{...coord(cell),terrain:sceneryGroundPair(cell,b)?cell.terrain:b.terrain,before:normalize(before),after,depth:!!(a&&(W.forestSpec(a.assetId)||(a.h??17)>24||b.depth&&a.origin==='native'))}};
}
// Keep the exact native decoration identity when an explicit ground repaint
// leaves an existing compatible decoration untouched. Material-sensitive art
// may otherwise disappear as the procedural renderer changes its placement.
function retainedDecoration(cell,b,evidence){
 if(!b?.inspected||!b.asset||!b.asset.assetId?.startsWith('decor:')||b.asset.boundary||b.asset.origin!=='native'||ACTION.filter(f=>own(cell,f)).length!==1||!['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(b.terrain))return null;
 const art=evidence.assets.get(b.asset.assetId);
 if(!art?.terrain?.includes(cell.terrain))return null;
 const a={id:b.asset.id,assetId:b.asset.assetId,origin:'native',w:b.asset.w??25,h:b.asset.h??17};
 return {...coord(cell),terrain:cell.terrain,before:a,after:clone(a),depth:!!(b.depth||a.h>24)};
}
function compileTerrain(cell,evidence,published){
 const b=evidence?.cells.get(coords(cell)),phase=cell.terrain==='water'||b?.terrain==='water'?PHASE.water:PHASE.terrain;
 if(!b||!W.same(coord(b),coord(cell))||!b.terrainSafe)return {reason:b?.terrainReason||'Export native terrain evidence for this exact draft',phase};
 if(ACTION.some(f=>f!=='terrain'&&own(cell,f))&&!sceneryGroundPair(cell,b)&&!blockGroundPair(cell,b))return {reason:'Combined same-cell changes require the layered adapter',phase:PHASE.layered};
 if(!W.MATERIALS.includes(b.terrain)||!W.MATERIALS.includes(cell.terrain)||b.terrain===cell.terrain)return {reason:'Unsupported or unchanged terrain',phase};
 const retained=retainedDecoration(cell,b,evidence);
 if(b.asset&&!sceneryGroundPair(cell,b)&&!retained)return {reason:'Terrain beneath existing scenery requires an explicit retained or erased asset record',phase:PHASE.layered};
 const prior=published.terrainAt(cell.map,cell.localX,cell.localY);
 if(prior&&prior.after!==b.terrain)return {reason:'Earlier published terrain differs from evidence',phase};
 return {record:{...coord(cell),before:b.terrain,after:cell.terrain},retained};
}
function compileEncounter(cell,evidence,published){
 const b=evidence?.cells.get(coords(cell));
 if(ACTION.some(f=>f!=='gameplay'&&own(cell,f))||Object.keys(cell.gameplay).length!==1)return {reason:'Combined encounter edits require the layered adapter',phase:PHASE.layered};
 if(!b||!W.same(coord(b),coord(cell))||!b.encounterRecord)return {reason:b?.encounterReason||'Export native encounter evidence for this exact draft',phase:PHASE.encounter};
 const r=b.encounterRecord;
 try{W.validateEncounterRecord(r)}catch(e){return {reason:e.message,phase:PHASE.encounter}}
 if(!W.same(coord(r),coord(cell))||r.source!==cell.gameplay.encounter||r.terrain!==b.terrain)return {reason:'Encounter evidence mismatch',phase:PHASE.encounter};
 const prior=published.encounterAt(cell.map,cell.localX,cell.localY);
 if(prior&&!W.same(prior.after,r.before))return {reason:'Earlier published encounter differs from evidence',phase:PHASE.encounter};
 return {record:clone(r)};
}
function compileConstruction(cell,evidence,published,batchId){
 const b=evidence?.cells.get(coords(cell)),r=b?.constructionRecord;
 if(ACTION.some(f=>f!=='asset'&&own(cell,f)))return {reason:'Combined construction requires the layered adapter',phase:PHASE.layered};
 if(!r||!W.same(coord(b),coord(cell))||!W.same(coord(r),coord(cell)))return {reason:b?.constructionReason||'Export native construction evidence',phase:PHASE.construction};
 try{W.validateConstructionRecord(r)}catch(e){return {reason:e.message,phase:PHASE.construction}}
 if(r.terrain!==b.terrain||r.after?.assetId!==cell.asset?.assetId||r.after?.id!==cell.asset?.id||r.before?.assetId!==b.asset?.assetId||r.before?.id!==b.asset?.id)return {reason:'Construction evidence mismatch',phase:PHASE.construction};
 const prior=published.constructionAt(cell.map,cell.localX,cell.localY);
 if(prior&&!W.same(prior.after,r.before))return {reason:'Earlier published construction differs from evidence',phase:PHASE.construction};
 const record=clone(r);if(record.after&&cell.asset.origin==='draft')record.after.id='published:'+batchId+':'+record.after.id;
 return {record};
}
function compileObject(cell,evidence,published){
 const b=evidence?.cells.get(coords(cell)),r=b?.objectRecord;
 if(ACTION.filter(f=>own(cell,f)).length!==1)return {reason:'Combined object edits require the layered adapter',phase:PHASE.layered};
 if(!r||!W.same(coord(b),coord(cell))||!W.same(coord(r),coord(cell)))return {reason:b?.objectReason||'Export native object identity and destination evidence',phase:PHASE.object};
 try{W.validateObjectRecord(r)}catch(e){return {reason:e.message,phase:PHASE.object}}
 const p=cell.objectProposal,g=cell.gameplay;
 if(p&&(r.mode!=='proposal'||p.id!==r.kind+':'+cell.map+':'+r.sourceId||!['move','delete'].includes(p.action)||(p.action==='delete')!==(r.after===null)||p.action==='move'&&(p.x!==r.destWorld?.x||p.y!==r.destWorld?.y))||g&&(r.mode!=='gameplay'||Object.keys(g).length!==1||g.entity?.kind!=='npc'||g.entity.id!==r.sourceId||r.kind!=='npc'||r.destWorld?.x!==cell.x||r.destWorld?.y!==cell.y))return {reason:'Object evidence does not match requested edit',phase:PHASE.object};
 const prior=published.objectById(r.sourceId);
 if(prior&&!W.same(prior.after,r.before))return {reason:'Earlier published object differs from evidence',phase:PHASE.object};
 return {record:clone(r)};
}
function compileLayered(c,proof,published){
 const e=proof?.cells.get(coords(c)),r=e?.layeredRecord;
 if(!r||!W.same(coord(c),coord(e))||!W.same(coord(c),coord(r)))return {reason:e?.layeredReason||'Export combined native habitat/terrain evidence'};
 try{W.validateLayeredRecord(r)}catch(e){return {reason:e.message}}
 if(r.beforeTerrain!==e.terrain||r.afterTerrain!==c.terrain||r.source!==c.gameplay.encounter)return {reason:'Combined evidence mismatch'};
 const old=published.terrainAt(c.map,c.localX,c.localY),hab=published.encounterAt(c.map,c.localX,c.localY);
 if(old&&old.after!==r.beforeTerrain||hab&&!W.same(hab.after,r.before))return {reason:'Published layered baseline differs'};
 return {record:clone(r)};
}
function compileRule(c,proof,published){
 const e=proof?.cells.get(coords(c)),r=e?.ruleRecord;
 if(ACTION.filter(k=>own(c,k)).length!==1&&!blockGroundPair(c,e)||!r||!W.same(coord(c),coord(e))||!W.same(coord(c),coord(r)))return {reason:e?.ruleReason||'Export native gameplay rule evidence'};
 try{W.validateRuleRecord(r)}catch(e){return {reason:e.message}}
 const p=c.objectProposal,g=c.gameplay;
 if(r.kind==='block'){if(!g||Object.keys(g).length!==1||g.collision!=='block'||r.terrain!==e.terrain)return {reason:'Collision evidence mismatch'}}
 else if(!p||p.action!==r.action||p.id!==(r.action==='gate-add'?'gate-draft:'+c.x+','+c.y:'gate:'+c.map+':'+r.id)||r.after&&(r.after.name!==p.name||r.after.requirement!==p.requirement||r.destination.x!==p.x||r.destination.y!==p.y))return {reason:'Gate evidence mismatch'};
 const prior=published.ruleAt(r.kind==='gate'?'gate:'+r.id:'block:'+coords(c));if(prior&&!W.same(prior.after,r.before))return {reason:'Published rule differs'};
 return {record:blockGroundPair(c,e)&&r.kind==='block'?{...clone(r),terrain:c.terrain}:clone(r)};
}
function plan(draft,{evidence=null,published=W.buildLayers({format:W.FORMAT,version:1,batches:[]},[]),batchId='batch-preview',catalog=null}={}){
 if(!/^batch-[a-z0-9-]{1,64}$/.test(batchId))throw Error('Invalid batch ID');
 const operations=partition(draft),proof=evidenceIndex(draft,evidence),results=[],scenery=[],terrain=[],encounters=[],construction=[],objects=[],rules=[],layered=[],entrances=[],buildings=[],combined=new Map();
 const byId=new Map(),oldIds=new Map(),byCell=new Map();
 if(proof)for(const b of proof.cells.values())if(b.asset){if(oldIds.has(b.asset.id))throw Error('Duplicate native scenery identity in evidence');oldIds.set(b.asset.id,b)}
 for(const op of operations){
  const c0=draft.cells[op.index];
  if(own(c0,'terrain')&&own(c0.gameplay||{},'encounter')&&Object.keys(c0.gameplay).length===1&&ACTION.filter(k=>own(c0,k)).length===2){
   let rr=combined.get(op.index);if(!rr){rr=compileLayered(c0,proof,published);combined.set(op.index,rr);if(rr.record)layered.push(rr.record)}
   results.push(rr.reason?{...op,status:'pending',phase:PHASE.layered,reason:rr.reason}:{...op,status:'compiled',layer:'terrain-encounter'});continue;
  }
  if(op.kind==='building'){const e=proof?.cells.get(coords(c0)),r=e?.buildingRecord;let reason='';try{if(ACTION.filter(k=>own(c0,k)).length!==1||!r||!W.same(coord(r),coord(c0))||!W.same(r.proposal,c0.objectProposal))throw Error(e?.buildingReason||'Export native building footprint evidence');Buildings.validateRecord(r);const a=proof.assets.get(r.proposal.assetId);if(!a?.placeable||!a.building)throw Error('Missing native building artwork evidence');}catch(err){reason=err.message}if(reason)results.push({...op,status:'pending',phase:'new-buildings',reason});else{buildings.push(clone(r));results.push({...op,status:'compiled'})}continue}
  if(op.kind==='entrance'){const e=proof?.cells.get(coords(c0)),v=e?.entranceRecord;let reason='';try{if(ACTION.filter(k=>own(c0,k)).length!==1||Object.keys(c0.gameplay).length!==1||!v||!W.same(coord(v),coord(c0))||c0.gameplay.entity.id!==v.source.id+':a')throw Error(e?.entranceReason||'Export matching native entrance evidence');W.validateEntranceRecord(v)}catch(err){reason=err.message}if(reason)results.push({...op,status:'pending',phase:PHASE.object,reason});else{entrances.push(clone(v));results.push({...op,status:'compiled'})}continue}
  if(op.kind==='gate'||op.kind==='gameplay'&&c0.gameplay?.collision==='block'){const rr=compileRule(c0,proof,published);if(rr.reason)results.push({...op,status:'pending',phase:PHASE[op.kind],reason:rr.reason});else{rules.push(rr.record);results.push({...op,status:'compiled'})}continue}
  if(op.field==='terrain'){const r=compileTerrain(draft.cells[op.index],proof,published);if(r.reason)results.push({...op,status:'pending',phase:r.phase,reason:r.reason});else{terrain.push(r.record);const result={...op,kind:r.record.before==='water'||r.record.after==='water'?'water':'terrain',status:'compiled'};results.push(result);if(r.retained){if(byId.has(r.retained.after.id))throw Error('Duplicate retained decoration identity');byId.set(r.retained.after.id,r.retained);scenery.push(r.retained);byCell.set(coords(r.retained),{record:r.retained,result});}}continue}
  if(op.kind==='construction'||op.field==='asset'&&W.constructionSpec(proof?.cells.get(coords(draft.cells[op.index]))?.asset?.assetId)){
   const r=compileConstruction(draft.cells[op.index],proof,published,batchId);if(r.reason)results.push({...op,kind:'construction',status:'pending',phase:r.phase,reason:r.reason});else{construction.push(r.record);results.push({...op,kind:'construction',status:'compiled'})}continue}
  if(op.kind==='object'){const r=compileObject(draft.cells[op.index],proof,published);if(r.reason)results.push({...op,status:'pending',phase:r.phase,reason:r.reason});else{objects.push(r.record);results.push({...op,status:'compiled'})}continue}
  if(op.kind==='encounter'){const r=compileEncounter(draft.cells[op.index],proof,published);if(r.reason)results.push({...op,status:'pending',phase:r.phase,reason:r.reason});else{encounters.push(r.record);results.push({...op,status:'compiled'})}continue}
  if(!['scenery','forest'].includes(op.kind)){results.push({...op,status:'pending',phase:PHASE[op.kind],reason:'Native adapter not yet connected to the complete batch compiler'});continue}
  const c=draft.cells[op.index],r=compileScenery(op,c,proof,published,batchId);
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
 // Retain explicit pending results for invalid moves and overlapping destinations.
 const sourcesById=new Map(construction.filter(r=>r.before).map(r=>[r.before.id,r])),resultIndex=new Map(results.map(o=>[o.kind+':'+coords(o.coordinate),o]));
 const mark=(r,reason,phase)=>{const result=resultIndex.get((phase===PHASE.object?'object':'construction')+':'+coords(r));if(result){result.status='pending';result.phase=phase;result.reason=reason}};
 for(const r of construction){if(r.after&&!r.after.id.startsWith('published:'+batchId+':draft:')&&r.after.id!==r.before?.id){const source=sourcesById.get(r.after.id);if(!source||source.after?.id===r.after.id||!W.same(source.before,r.after))mark(r,'Fence relocation requires its matching source removal',PHASE.construction)}}
 const claimed=new Map(),all=[...scenery,...terrain,...encounters,...construction,...layered];for(const r of all)claimed.set(coords(r),r);
 const objectIds=new Set();
 for(const r of objects){if(objectIds.has(r.sourceId))mark(r,'Duplicate object source',PHASE.object);objectIds.add(r.sourceId);for(const p of [r.before,r.after].filter(Boolean)){const k=W.key(r.map,p.x,p.y);if(claimed.has(k))mark(r,'Object overlaps another compiled operation',PHASE.object);claimed.set(k,r)}}
 for(const rr of rules){const result=resultIndex.get((rr.kind==='gate'?'gate':'gameplay')+':'+coords(rr));for(const k of new Set([coords(rr),...(rr.kind==='gate'&&rr.after?[W.key(rr.map,rr.after.x,rr.after.y)]:[])])){if(claimed.has(k)&&!(rr.kind==='block'&&terrain.some(t=>coords(t)===k&&t.after===rr.terrain)&&blockGroundPair(draft.cells[result.index],proof?.cells.get(k)))){result.status='pending';result.phase=PHASE.layered;result.reason='Gameplay rule overlaps another compiled operation'}claimed.set(k,rr)}}
 for(const r of entrances){const result=resultIndex.get('entrance:'+coords(r));for(const k of [coords(r),W.key(r.map,r.source.x,r.source.y),W.key(r.map,r.localX,r.localY+1),W.key(r.map,r.source.x,r.source.y+1)]){if(claimed.has(k)){result.status='pending';result.phase=PHASE.object;result.reason='Entrance threshold or approach overlaps another edit'}claimed.set(k,r)}}
 const lots=new Set(),names=new Set(),requested=new Map(draft.cells.map(c=>[coords(c),c]));
 for(const r of published.buildings||[])for(const q of Buildings.reservedCells(r))lots.add(W.key(q.map,q.x,q.y));
 for(const r of buildings){const result=resultIndex.get('building:'+coords(r)),n=r.map+':'+r.proposal.name.toLowerCase();if(names.has(n)||(published.buildings||[]).some(b=>b.map===r.map&&b.proposal.name.toLowerCase()===r.proposal.name.toLowerCase())){result.status='pending';result.reason='Duplicate building name';}names.add(n);for(const q of Buildings.reservedCells(r)){const k=W.key(q.map,q.x,q.y);if(lots.has(k)||claimed.has(k)||requested.has(k)&&k!==coords(r)){result.status='pending';result.reason='Building footprint or approach overlaps another edit';}lots.add(k);}if(result.status==='pending')result.phase='new-buildings';}
 const pending=results.filter(r=>r.status!=='compiled').length;
 return {format:'critters-complete-batch-plan',version:1,batchId,sourceRevision:draft.sourceRevision,...(proof?.evidenceSourceRevision?{evidenceSourceRevision:proof.evidenceSourceRevision}:{}),counts:{cells:draft.cells.length,operations:operations.length,compiled:operations.length-pending,pending},operations:results,scenery:scenery.filter(r=>byCell.get(coords(r)).result.status==='compiled'),terrain,encounters,construction,objects,rules,layered,entrances,...(buildings.length?{buildings}:{}),readyForCandidate:pending===0,productionReady:false};
}
function candidateFiles(report,draftSha256,published){
 if(!report.readyForCandidate||report.counts.pending!==0||report.productionReady!==false)throw Error('Incomplete batch is not a release candidate');
 const batchId=report.batchId,batch={format:'critters-world-edit-batch',version:1,id:batchId,draftSha256,scenery:report.scenery,terrain:report.terrain,encounters:report.encounters,construction:report.construction,objects:report.objects,rules:report.rules,layered:report.layered,entrances:report.entrances,...(report.buildings?.length?{buildings:report.buildings}:{})};
 const batchBytes=Buffer.from(JSON.stringify(batch)+'\n'),descriptor={id:batchId,path:'data/world-edits/batches/'+batchId+'.json',bytes:batchBytes.length,sha256:hash(batchBytes)};
 if(published.manifest.batches.some(b=>b.id===batchId))throw Error('Batch already exists');
 const manifest={...published.manifest,batches:[...published.manifest.batches,descriptor]};
 W.buildLayers(manifest,[...published.batches,batch]);
 return {batch,descriptor,batchBytes,manifest,manifestBytes:Buffer.from(JSON.stringify(manifest,null,2)+'\n')};
}
function stage({root,output,draftFile,evidenceFile,batchId}){
 const bytes=fs.readFileSync(draftFile),draft=JSON.parse(bytes),published=loadPublished(root);
 verifyBase(draft,root,published);
 const world=JSON.parse(fs.readFileSync(path.join(root,'data/hoshino-world-design-09.critters.json')));
 P.validate(draft,{revision:draft.sourceRevision,manifest:draft.base},world.region.w*world.tileScale,world.region.h*world.tileScale);
 if(published.manifest.batches.some(b=>b.id===batchId))throw Error('Batch already exists');
 const catalog=new Set(JSON.parse(fs.readFileSync(path.join(root,'assets/hoshino-decoration/catalog.json'))).entries.map(e=>e.id));
 const evidenceBytes=evidenceFile?fs.readFileSync(evidenceFile):null;
 const report=annotateApproval(plan(draft,{evidence:evidenceBytes?JSON.parse(evidenceBytes):null,published:published.layers,batchId,catalog}),ownerApproval(root,bytes,draft));
 const requested=path.resolve(output),out=path.join(fs.realpathSync(path.dirname(requested)),path.basename(requested)),repo=fs.realpathSync(root);
 if(out===repo||out.startsWith(repo+path.sep))throw Error('Stage in a new folder OUTSIDE the repository');
 fs.mkdirSync(out,{recursive:false});
 fs.writeFileSync(path.join(out,'original-draft.json'),bytes,{flag:'wx'});
 fs.writeFileSync(path.join(out,'baseline-manifest.json'),published.manifestBytes,{flag:'wx'});
 if(evidenceBytes)fs.writeFileSync(path.join(out,'original-evidence.json'),evidenceBytes,{flag:'wx'});
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,draftSha256:hash(bytes)},null,2)+'\n',{flag:'wx'});
 if(!report.readyForCandidate)return report;
 const candidate=candidateFiles(report,hash(bytes),published);
 fs.mkdirSync(path.join(out,'data/world-edits/batches'),{recursive:true});
 fs.writeFileSync(path.join(out,candidate.descriptor.path),candidate.batchBytes,{flag:'wx'});
 fs.writeFileSync(path.join(out,W.MANIFEST),candidate.manifestBytes,{flag:'wx'});
 return report;
}
module.exports={partition,plan,stage,loadPublished,verifyBase,candidateFiles,ownerApproval,annotateApproval};
if(require.main===module){
 const [draftFile,output,batchId,evidenceFile]=process.argv.slice(2);
 if(!draftFile||!output||!batchId)throw Error('Usage: node tools/world-editor/batch-compiler.cjs draft.json /outside/staging-folder batch-0001 [scenery-evidence.json]');
 const report=stage({root:path.resolve(__dirname,'../..'),output,draftFile,batchId,evidenceFile});console.log(JSON.stringify({counts:report.counts,readyForCandidate:report.readyForCandidate,productionReady:false}));if(!report.readyForCandidate)process.exitCode=2;
}
