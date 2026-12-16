'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const W=require('../../hoshino-world-edits.js'),B=require('./batch-compiler.cjs');
const empty={format:W.FORMAT,version:1,batches:[]},a=(id,assetId='decor:flower-cluster',origin='native')=>({id,assetId,origin,w:25,h:17});
const c=(x,fields={})=>({x,y:10,map:'region',localX:x,localY:10,...fields});
const draft=cells=>({format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells});
const evidence=(d,baselines)=>({format:'critters-native-scenery-evidence',version:1,draft:d,baselines:baselines.map(b=>({...b,terrain:'grass',safe:true,inspected:true,depth:false})),assets:[{id:'decor:flower-cluster',placeable:true},{id:'decor:fern-cluster',placeable:true}]});
const desc=id=>({id,path:'data/world-edits/batches/'+id+'.json',sha256:'a'.repeat(64),bytes:100});
const batch=(id,scenery)=>({format:'critters-world-edit-batch',version:1,id,draftSha256:'b'.repeat(64),scenery});
const record=(x,before,after)=>c(x,{terrain:'grass',before,after,depth:false});
test('full mixed draft retains each field and proposal marker, never publishes pending operations',()=>{
 const d=draft([c(1,{asset:a('draft:1','decor:fern-cluster','draft'),structuralProposal:true,terrain:'grass',terrainProposal:true}),c(2,{gameplay:{encounter:'none'}}),c(3,{objectProposal:{id:'npc:test',action:'move',x:4,y:10}}),c(5,{asset:{id:'draft:2',assetId:'forest:tree:woodland',origin:'draft',boundary:true}})]);
 const p=B.plan(d);assert.equal(p.counts.cells,4);assert.equal(p.counts.operations,5);assert.equal(p.counts.pending,5);assert.equal(p.readyForCandidate,false);assert.equal(p.productionReady,false);assert.equal(p.operations.find(o=>o.field==='asset').flags.structuralProposal,true);assert.deepEqual(p.operations.map(o=>o.kind),['terrain','scenery','encounter','object','forest']);
});
test('supports 250000 draft cells, including proposals, without dropping any operation',()=>{
 const cells=Array.from({length:250000},(_,i)=>({map:'region',x:i%500,y:Math.floor(i/500),localX:i%500,localY:Math.floor(i/500),asset:null,structuralProposal:true}));
 const ops=B.partition(draft(cells));assert.equal(ops.length,250000);assert.equal(ops[249999].id,'249999:asset');
});
test('scenery placement, replacement, move and deletion compile with exact evidence',()=>{
 const f=a('native:region:1,10:flower-cluster'),g=a('native:region:2,10:flower-cluster');
 const d=draft([c(1,{asset:null}),c(2,{asset:f}),c(3,{asset:a('draft:1','decor:fern-cluster','draft')}),c(4,{asset:a('draft:2','decor:fern-cluster','draft'),structuralProposal:true})]);
 const e=evidence(d,[c(1,{asset:f}),c(2,{asset:g}),c(3,{asset:null}),c(4,{asset:a('native:region:4,10:flower-cluster')})]);
 const p=B.plan(d,{evidence:e,batchId:'batch-one'});assert.equal(p.readyForCandidate,true);assert.equal(p.counts.compiled,4);assert.equal(p.scenery[0].after,null);assert.deepEqual(p.scenery[1].after,f);assert.equal(p.scenery[2].after.id,'published:batch-one:draft:1');
 const m={...empty,batches:[desc('batch-one')]},layers=W.buildLayers(m,[batch('batch-one',p.scenery)]);assert.equal(layers.sceneryAt('region',1,10).after,null);assert.equal(layers.sceneryAt('region',2,10).after.id,f.id);
});
test('prior publications survive subsequent batches and explicit removal suppresses generated scenery',()=>{
 const f=a('published:batch-one:draft:1'),g=a('published:batch-two:draft:1','decor:fern-cluster');
 const b1=batch('batch-one',[record(1,null,f),record(2,null,a('published:batch-one:draft:2'))]);
 const b2=batch('batch-two',[record(1,f,null),record(3,null,g)]);
 const m={...empty,batches:[desc('batch-one'),desc('batch-two')]},l=W.buildLayers(m,[b1,b2]);
 assert.equal(l.sceneryAt('region',1,10).after,null);assert.equal(l.sceneryAt('region',2,10).after.id,'published:batch-one:draft:2');assert.deepEqual(l.sceneryAt('region',3,10).after,g);
 assert.throws(()=>W.buildLayers(m,[b1,batch('batch-two',[record(1,null,g)])]));
});
test('protected targets, missing evidence, incompatible moves and layered edits block candidate generation',()=>{
 const d=draft([c(1,{asset:a('draft:1','decor:fern-cluster','draft'),structuralProposal:true})]),e=evidence(d,[c(1,{asset:null})]);e.baselines[0].safe=false;
 assert.equal(B.plan(d,{evidence:e}).readyForCandidate,false);assert.equal(B.plan(d).counts.pending,1);
 assert.throws(()=>B.plan(d,{evidence:{...e,draft:draft([c(2,{asset:null})])}}));
 const mixed=draft([c(1,{asset:null,terrain:'grass'})]);assert.equal(B.plan(mixed,{evidence:evidence(mixed,[c(1,{asset:a('native:region:1,10:flower-cluster')})])}).counts.pending,2);
});
test('runtime guard protects bridges, encounter grass and native collision',()=>{
 const r=record(1,null,a('published:batch-one:draft:1')),t={terrain:'grass'},p={map:'region',x:1,y:10};
 const context={surface:{sample:()=>({position:p,tile:t}),localOverride:()=>null},nav:{valid:()=>true,endpoints:()=>[]},blueprint:{details:{}},visualKind:()=>t.terrain,habitatRule:()=>null};
 assert.equal(W.assertSceneryTarget(r,context),true);t.bridge=true;assert.throws(()=>W.assertSceneryTarget(r,context));delete t.bridge;assert.throws(()=>W.assertSceneryTarget(r,{...context,habitatRule:()=> 'land'}));assert.throws(()=>W.assertSceneryTarget(r,{...context,nav:{...context.nav,valid:()=>false}}));
});

test('a scenery identity published in one batch can be moved in a later batch',()=>{
 const f=a('published:batch-one:draft:1'),b1=batch('batch-one',[record(1,null,f)]),published=W.buildLayers({...empty,batches:[desc('batch-one')]},[b1]);
 const d=draft([c(1,{asset:null}),c(2,{asset:f})]),e=evidence(d,[c(1,{asset:f}),c(2,{asset:null})]);
 const p=B.plan(d,{evidence:e,published,batchId:'batch-two'});assert.equal(p.readyForCandidate,true);
 const m={...empty,batches:[desc('batch-one'),desc('batch-two')]},l=W.buildLayers(m,[b1,batch('batch-two',p.scenery)]);
 assert.equal(l.sceneryAt('region',1,10).after,null);assert.deepEqual(l.sceneryAt('region',2,10).after,f);
});
test('never treats an unaccounted erasure as a successful native change',()=>{
 const d=draft([c(1,{asset:null,structuralProposal:true})]),e=evidence(d,[c(1,{asset:null})]);
 const p=B.plan(d,{evidence:e});assert.equal(p.counts.pending,1);assert.equal(p.readyForCandidate,false);
});

test('linked entrance compiles only exact one-tile facade evidence and reserves both approaches',()=>{const cell={x:103,y:10,map:'town',localX:3,localY:10,gameplay:{entity:{kind:'entrance',id:'door:a'}}},r={x:103,y:10,map:'town',localX:3,localY:10,terrain:'wall',source:{id:'door',exitId:'return',buildingId:'house',map:'interior:house',x:2,y:10}},d=draft([cell]),ev=evidence(d,[{...cell,entranceRecord:r}]);const p=B.plan(d,{evidence:ev});assert.equal(p.readyForCandidate,true);assert.equal(p.entrances.length,1);assert.deepEqual(p.entrances[0],r);assert.throws(()=>W.validateEntranceRecord({...r,localX:5}));const b={...batch('batch-one',[]),entrances:[r]};assert.equal(W.buildLayers({...empty,batches:[desc('batch-one')]},[b]).entrances.length,1);assert.throws(()=>W.validateBatch({...b,terrain:[{x:103,y:11,map:'town',localX:3,localY:11,before:'grass',after:'water'}]},'batch-one'));let saved=null;const nav={mapDetail:()=>({editorEntrances:{'3,10':{source:r.source}}}),valid:()=>true,restore:p=>{saved=p;return true}};assert.equal(W.recoverEntrance(nav,{map:'town',x:2,y:10},{}),true);assert.deepEqual(saved,{map:'town',x:2,y:11})});

test('prior hosted draft binds newer evidence only when the entire original envelope except revision is identical',()=>{
 const d={...draft([c(1,{asset:a('draft:1','decor:fern-cluster','draft')})]),sourceRevision:'hosted-'+'a'.repeat(64),base:[{path:'world.json',bytes:5,sha256:'c'.repeat(64)}]};
 const newer={...d,sourceRevision:'hosted-'+'b'.repeat(64)},e=evidence(newer,[c(1,{asset:null})]);
 const p=B.plan(d,{evidence:e});assert.equal(p.sourceRevision,d.sourceRevision);assert.equal(p.evidenceSourceRevision,newer.sourceRevision);assert.equal(p.counts.compiled,1);
 assert.throws(()=>B.plan(d,{evidence:{...e,draft:{...newer,cells:[c(2,{asset:null})]}}}));
 assert.throws(()=>B.plan(d,{evidence:{...e,draft:{...newer,base:[]}}}));
 assert.throws(()=>B.plan(d,{evidence:{...e,draft:{...newer,sourceRevision:'local-fixture'}}}));
});

test('owner approval covers every original operation without pretending native failures are compiled',()=>{
 const d0=draft([c(1,{asset:null,structuralProposal:true}),c(2,{terrain:'grass',terrainProposal:true})]);
 const raw=B.plan(d0),approved=B.annotateApproval(raw,{scope:'all-original-operations',decision:'approved'});
 assert.deepEqual(approved.designApproval,{approved:2,awaitingApproval:0});
 assert.ok(approved.operations.every(o=>o.designApproval==='approved'&&o.nativeStatus==='technical-resolution-required'));
 assert.equal(approved.counts.pending,2);assert.equal(approved.readyForCandidate,false);
 assert.throws(()=>B.candidateFiles(approved,'a'.repeat(64),{manifest:empty,batches:[]}));
});
