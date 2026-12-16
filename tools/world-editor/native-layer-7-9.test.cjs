'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../../hoshino-world-edits.js'),B=require('./batch-compiler.cjs');
const profile=(kind='land')=>({kind,config:{rate:12,entries:[{speciesId:'fixture',weight:1,minLevel:3,maxLevel:4}]}});
const q=(x,y,map='chart')=>({x,y,map,localX:x,localY:y});
const record=(x,y,terrain='grass')=>({...q(x,y),terrain});
const fence=(x,y,n,style='brown')=>({...record(x,y),assetId:'build:fence:'+style,id:'published:batch-fixture:draft:'+n});
const batch=changes=>({format:'critters-world-edit-batch',version:1,id:'batch-fixture',draftSha256:'a'.repeat(64),scenery:[],terrain:[],...changes});
const layers=b=>W.buildLayers({format:W.FORMAT,version:1,batches:[{id:b.id,path:'data/world-edits/batches/'+b.id+'.json',bytes:1,sha256:'a'.repeat(64)}]},[b]);
function fixture(){
 const m={w:12,h:12,terrain:Array(144).fill('grass'),restrictions:{},elevation:{},encounters:{'1,1':'land','1,2':'water'},encounterConfig:{'1,1':profile().config,'1,2':profile('water').config},places:[],gates:[],npcs:[{id:'resident',type:'resident',x:9,y:5,dialogue:'Keep my dialogue.'}],interactive:[{id:'sign',type:'sign',x:10,y:7,repeatable:true,interaction:'Keep the sign text.'}],residentialYards:{fences:{}}};
 m.terrain[2*m.w+1]='water';m.terrain[8*m.w+8]='water';
 let actorProvider=null;
 const regional=new Map(),blueprint={details:{chart:m},region:{encounters:{'0,0':'water'},encounterConfig:{'0,0':profile('water').config},gates:[]}};
 const surface={sample(x,y){if(x>=100)return {position:{map:'region',x,y},tile:regional.get(x+','+y)||{terrain:'water',cellX:4,cellY:4,landGrass:false}};return {position:{map:'chart',x,y},tile:m.terrain[y*m.w+x]}},localOverride:()=>null,setWorldEditTile(x,y,t){regional.set(x+','+y,t)}};
 const nav={endpoints:()=>[],localElevationStep:()=>true,setActorProvider(fn){actorProvider=fn},valid(p,cap){const {x,y}=p;if(p.map==='region')return !!(cap.waterCritter&&cap.saddle);if(x<0||y<0||x>=m.w||y>=m.h)return false;const k=x+','+y,t=m.terrain[y*m.w+x];return !m.editorWorldBlocks?.[k]&&!m.gates.some(g=>g.x===x&&g.y===y&&(cap.badges||0)<Number(g.requirement.slice(6)))&&!m.residentialYards.fences[k]&&m.editorConstruction?.[k]?.family!=='ledge'&&m.elevation[k]?.kind!=='cliff'&&t!=='wall'&&(t!=='water'||!!(cap.waterCritter&&cap.saddle))&&!(actorProvider?actorProvider(p.map):m.npcs).some(n=>n.x===x&&n.y===y)}};
 const habitatRule=(t,d,x,y)=>typeof t==='object'?t.encounter||null:d?.encounters?.[x+','+y]||null;
 return {m,ctx:{surface,nav,blueprint,terrain:{},visualKind:r=>typeof r.tile==='string'?r.tile:r.tile.terrain,habitatRule},regional};
}
test('all three persistent layers apply native collision, habitat and actor records',()=>{
 const {m,ctx}=fixture(),b=batch({construction:[fence(4,4,1),fence(5,4,2),{...fence(4,6,3),assetId:'build:cliff:N:1'}],habitats:[{...record(3,8),before:null,after:profile(),source:'chart:1,1'},{...record(8,8,'water'),before:null,after:profile('water'),source:'chart:1,2'}],objects:[{...record(8,4),source:{id:'resident',x:9,y:5}},{...record(8,7),source:{id:'sign',kind:'sign',x:10,y:7}}]});
 const l=layers(b);W.applyPhysical(l,ctx);
 assert.equal(m.residentialYards.fences['4,4'].mask,2);assert.equal(m.residentialYards.fences['5,4'].mask,8);assert.equal(m.elevation['4,6'].kind,'cliff');
 assert.equal(m.encounters['3,8'],'land');assert.equal(m.encounters['8,8'],'water');
 assert.equal(m.npcs[0].x,8);assert.equal(m.npcs[0].dialogue,'Keep my dialogue.');
 assert.equal(m.interactive[0].x,8);assert.equal(m.interactive[0].interaction,'Keep the sign text.');
});
test('regional aquatic profile uses exact fine-grid cell and preserves mount requirement',()=>{
 const {ctx,regional}=fixture(),c={...q(100,100,'region'),gameplay:{encounter:'region:0,0'}},r=W.habitatRecord(c,ctx);
 W.applyPhysical(layers(batch({habitats:[r]})),ctx);
 assert.equal(regional.get('100,100').encounter,'water');assert.equal(regional.size,1);
 assert.equal(ctx.nav.valid({map:'region',x:100,y:100},{}),false);
});
test('erase native local habitat without erasing material',()=>{
 const {m,ctx}=fixture(),c={...q(1,1),gameplay:{encounter:'none'}};
 W.applyPhysical(layers(batch({habitats:[W.habitatRecord(c,ctx)]})),ctx);
 assert.equal(m.encounters['1,1'],undefined);assert.equal(m.encounterConfig['1,1'],undefined);assert.equal(m.terrain[13],'grass');
});
test('reject stale or incompatible habitat profile',()=>{
 const {ctx}=fixture();
 assert.throws(()=>W.habitatRecord({...q(8,8),gameplay:{encounter:'chart:1,1'}},ctx));
 const r=W.habitatRecord({...q(3,8),gameplay:{encounter:'chart:1,1'}},ctx);r.after.config.rate=99;
 assert.throws(()=>W.applyPhysical(layers(batch({habitats:[r]})),ctx),/baseline changed/);
});
test('reject mixed fence joins and duplicate destination or source reservations',()=>{
 const {ctx}=fixture();
 assert.throws(()=>W.applyPhysical(layers(batch({construction:[fence(4,4,1),fence(5,4,2,'white')]})),ctx),/Incompatible fence/);
 assert.throws(()=>layers(batch({construction:[fence(4,4,1)],objects:[{...record(8,4),source:{id:'resident',x:4,y:4}}]})),/Conflicting resident source/);
});
test('reject construction that disconnects retained walkable chart cells',()=>{
 const {m,ctx}=fixture();for(let y=0;y<12;y++)if(y!==5)m.terrain[y*12+6]='wall';
 assert.throws(()=>W.applyPhysical(layers(batch({construction:[fence(6,5,1)]})),ctx),/disconnects/);
});
test('reject progression actors and sign rewards',()=>{
 const {m,ctx}=fixture();m.npcs[0].quest='linked';m.interactive[0].item='Reward';
 assert.throws(()=>W.inspectExtra('objects',{...record(8,4),source:{id:'resident',x:9,y:5}},ctx),/Protected/);
 assert.throws(()=>W.inspectExtra('objects',{...record(8,7),source:{id:'sign',kind:'sign',x:10,y:7}},ctx),/Protected/);
});
test('whole-draft planner compiles exact evidence and preserves unsupported operation',()=>{
 const c1={...q(4,4),asset:{id:'draft:1',assetId:'build:fence:brown',origin:'draft'}},c2={...q(3,8),gameplay:{encounter:'chart:1,1'}},c3={...q(9,5),objectProposal:{action:'move',id:'npc:chart:resident',x:8,y:4}},c4={...q(3,3),asset:{id:'draft:2',assetId:'build:stairs:N:1',origin:'draft'}};
 const d={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells:[c1,c2,c3,c4]};
 const evidence={format:'critters-native-scenery-evidence',version:1,draft:d,assets:[],baselines:[{...q(4,4),extra:{kind:'construction',record:fence(4,4,1)}},{...q(3,8),extra:{kind:'habitats',record:{...record(3,8),before:null,after:profile(),source:'chart:1,1'}}},{...q(9,5),extra:{kind:'objects',record:{...record(8,4),source:{id:'resident',x:9,y:5}}}}]};
 const p=B.plan(d,{evidence,batchId:'batch-fixture'});assert.equal(p.counts.compiled,3);assert.equal(p.counts.pending,1);assert.equal(p.readyForCandidate,false);assert.equal(p.operations.length,4);
});
test('unsupported edit never becomes a candidate without proof',()=>{
 const d={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells:[{...q(4,4),asset:{id:'draft:1',assetId:'build:fence:brown',origin:'draft'}}]};
 const p=B.plan(d);assert.equal(p.readyForCandidate,false);assert.equal(p.counts.pending,1);
});

test('regional modular fences join and a later batch restores original grass',()=>{
 const tiles=new Map(),blueprint={details:{},region:{places:[],gates:[],interactive:[],npcs:[]}},tile=(x,y)=>tiles.get(x+','+y)||{x,y,cellX:4,cellY:4,terrain:'grass',level:0};
 const surface={sample:(x,y)=>({position:{map:'region',x,y},tile:tile(x,y)}),localOverride:()=>null,setWorldEditTile:(x,y,t)=>tiles.set(x+','+y,t)};
 const nav={endpoints:()=>[],valid:p=>!tile(p.x,p.y).worldEditBlocked};
 const ctx={surface,nav,blueprint,terrain:{elevationStep:()=>true},visualKind:r=>r.tile.terrain,habitatRule:()=>null};
 const a={...fence(100,100,1),map:'region'},b={...fence(101,100,2),map:'region'};
 const one=batch({construction:[a,b]});W.applyPhysical(layers(one),ctx);
 assert.equal(blueprint.editorRegionalConstruction['100,100'].mask,2);
 assert.equal(nav.valid({map:'region',x:100,y:100}),false);
 const two=batch({construction:[{...a,beforeAssetId:a.assetId,assetId:null,id:null}]});
 W.applyPhysical(layers(two),ctx);
 assert.equal(blueprint.editorRegionalConstruction['101,100'].mask,0);
 assert.equal(nav.valid({map:'region',x:100,y:100}),true);
 assert.equal(tile(100,100).terrain,'grass');
});
test('regional pond blocks traversal and preserves original material on removal',()=>{
 const tiles=new Map(),blueprint={details:{},region:{places:[],gates:[],interactive:[],npcs:[]}},tile=(x,y)=>tiles.get(x+','+y)||{x,y,cellX:4,cellY:4,terrain:'grass',level:0};
 const surface={sample:(x,y)=>({position:{map:'region',x,y},tile:tile(x,y)}),localOverride:()=>null,setWorldEditTile:(x,y,t)=>tiles.set(x+','+y,t)};
 const nav={endpoints:()=>[],valid:p=>!tile(p.x,p.y).worldEditBlocked};
 const ctx={surface,nav,blueprint,terrain:{elevationStep:()=>true},visualKind:r=>r.tile.terrain,habitatRule:()=>null};
 const a={...fence(100,100,1),map:'region',assetId:'build:pond'};
 W.applyPhysical(layers(batch({construction:[a]})),ctx);
 assert.equal(tile(100,100).naturalBorder,'pond');assert.equal(nav.valid({map:'region',x:100,y:100}),false);
 W.applyPhysical(layers(batch({construction:[{...a,beforeAssetId:a.assetId,assetId:null,id:null}]})),ctx);
 assert.equal(tile(100,100).naturalBorder,undefined);
});
test('published local fences support replacement and removal with updated masks',()=>{
 const {m,ctx}=fixture(),a=fence(4,4,1),b=fence(5,4,2);
 W.applyPhysical(layers(batch({construction:[a,b]})),ctx);
 const replacement={...a,beforeAssetId:a.assetId,assetId:'build:cliff:N:1',id:'published:batch-fixture:draft:3'};
 W.applyPhysical(layers(batch({construction:[replacement]})),ctx);
 assert.equal(m.residentialYards.fences['4,4'],undefined);assert.equal(m.residentialYards.fences['5,4'].mask,0);
 W.applyPhysical(layers(batch({construction:[{...replacement,beforeAssetId:replacement.assetId,assetId:null,id:null}]})),ctx);
 assert.equal(m.elevation['4,4'],undefined);assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{}),true);
});
test('native open fence gate keeps cardinal joins and walkability',()=>{
 const {m,ctx}=fixture(),a=fence(3,4,1),b={...fence(4,4,2),assetId:'build:fence:brown:gate:horizontal:open'},c=fence(5,4,3);
 W.applyPhysical(layers(batch({construction:[a,b,c]})),ctx);
 assert.equal(m.editorConstruction['4,4'].mask,10);assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{}),true);
});
test('delete eligible residents and repeatable reward-free props without stale reservations',()=>{
 const {m,ctx}=fixture();m.interactive[0].type='other';
 const records=[{...record(9,5),source:{id:'resident',x:9,y:5},action:'delete'},{...record(10,7),source:{id:'sign',kind:'prop',x:10,y:7},action:'delete'}];
 W.applyPhysical(layers(batch({objects:records})),ctx);assert.equal(m.npcs.length,0);assert.equal(m.interactive.length,0);
 const cells=records.map(r=>({...q(r.x,r.y),objectProposal:{id:(r.source.kind==='prop'?'prop:':'npc:')+'chart:'+r.source.id,action:'delete'}}));
 const draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells};
 const evidence={format:'critters-native-scenery-evidence',version:1,draft,assets:[],baselines:records.map(r=>({...q(r.x,r.y),extra:{kind:'objects',record:r}}))};
 assert.equal(B.plan(draft,{evidence}).readyForCandidate,true);
});
test('native aquatic habitat reaches fishing configuration',()=>{
 const {ctx}=fixture(),r=W.habitatRecord({...q(8,8),gameplay:{encounter:'chart:1,2'}},ctx);
 W.applyPhysical(layers(batch({habitats:[r]})),ctx);
 const raw=ctx.surface.sample(8,8),target=W.aquaticTarget(raw,ctx.blueprint.details.chart,ctx.habitatRule);
 assert.equal(target.config.rate,12);assert.equal(target.config.entries[0].speciesId,'fixture');
});

test('eligible authored yard fence can be removed without changing ground',()=>{
 const {m,ctx}=fixture();m.residentialYards.fences['4,4']={x:4,y:4,style:'brown',mask:2,property:'fixture'};m.residentialYards.fences['5,4']={x:5,y:4,style:'brown',mask:8,property:'fixture'};
 const a={...record(4,4),beforeAssetId:'build:fence:brown',assetId:null,id:null};
 assert.equal(W.readConstruction(a,ctx),a.beforeAssetId);W.applyPhysical(layers(batch({construction:[a]})),ctx);
 assert.equal(m.residentialYards.fences['4,4'],undefined);assert.equal(m.residentialYards.fences['5,4'].mask,0);assert.equal(m.terrain[52],'grass');
});

test('new resident and sign compile from exact draft evidence and preserve authored interaction',()=>{
 const {m,ctx}=fixture(),resident={action:'add',id:'editor-object:00000000-0000-4000-8000-000000000001',kind:'npc',name:'Gardener',text:'These flowers are growing well.'},sign={action:'add',id:'editor-object:00000000-0000-4000-8000-000000000002',kind:'sign',name:'Trail sign',text:'Follow the path north.'};
 const cells=[{...q(4,4),objectProposal:resident},{...q(5,5),objectProposal:sign}];
 const draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells};
 const records=cells.map(c=>W.inspectExtra('objects',{...record(c.x,c.y),action:'add',object:c.objectProposal,source:{id:c.objectProposal.id,kind:c.objectProposal.kind,x:c.localX,y:c.localY}},ctx));
 const evidence={format:'critters-native-scenery-evidence',version:1,draft,assets:[],baselines:records.map(r=>({...q(r.x,r.y),extra:{kind:'objects',record:r}}))};
 const plan=B.plan(draft,{evidence,batchId:'batch-fixture'});assert.equal(plan.readyForCandidate,true);assert.equal(plan.counts.compiled,2);
 W.applyPhysical(layers(batch({objects:plan.objects})),ctx);
 assert.equal(m.npcs.find(n=>n.id===resident.id).dialogue,resident.text);assert.equal(m.interactive.find(n=>n.id===sign.id).interaction,sign.text);
 assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{}),false);assert.equal(ctx.nav.valid({map:'chart',x:5,y:5},{}),true);
 assert.throws(()=>W.applyPhysical(layers(batch({objects:records})),ctx));
});
test('new object definition rejects progression or markup and stale evidence',()=>{
 const {ctx}=fixture(),o={action:'add',id:'editor-object:00000000-0000-4000-8000-000000000003',kind:'npc',name:'Resident',text:'Hello'};
 assert.equal(W.validObjectAdd({...o,text:'<img>'}),false);assert.equal(W.validObjectAdd({...o,quest:'unlock'}),false);
 const c={...q(4,4),objectProposal:o},draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells:[c]};
 const r=W.inspectExtra('objects',{...record(4,4),action:'add',object:o,source:{id:o.id,kind:o.kind,x:4,y:4}},ctx);
 const evidence={format:'critters-native-scenery-evidence',version:1,draft,assets:[],baselines:[{...q(4,4),extra:{kind:'objects',record:{...r,object:{...o,text:'Different'}}}}]};
 assert.equal(B.plan(draft,{evidence}).readyForCandidate,false);
});
test('new stationary resident can be moved and erased in later batches',()=>{
 const {m,ctx}=fixture(),o={action:'add',id:'editor-object:00000000-0000-4000-8000-000000000004',kind:'npc',name:'Resident',text:'Hello'};
 const r={...record(4,4),action:'add',object:o,source:{id:o.id,kind:o.kind,x:4,y:4}};
 W.applyPhysical(layers(batch({objects:[r]})),ctx);
 const move={...record(5,5),source:{id:o.id,x:4,y:4},action:'move'};
 W.applyPhysical(layers(batch({objects:[move]})),ctx);
 assert.equal(m.npcs.find(n=>n.id===o.id).x,5);
 W.applyPhysical(layers(batch({objects:[{...record(5,5),source:{id:o.id,x:5,y:5},action:'delete'}]})),ctx);
 assert.equal(m.npcs.some(n=>n.id===o.id),false);
});

test('checkpoint add, move, requirement update and delete preserve exact native identity',()=>{
 const {m,ctx}=fixture(),c={...q(4,4),objectProposal:{action:'gate-add',id:'gate-draft:4,4',x:4,y:4,name:'Checkpoint',requirement:'Badge 2'}};
 const a=W.gateRecord(c,ctx);W.applyPhysical(layers(batch({gates:[a]})),ctx);
 assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{badges:1}),false);assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{badges:2}),true);
 const change={...q(4,4),objectProposal:{action:'gate-update',id:'gate:chart:'+a.after.id,x:5,y:5,name:'New checkpoint',requirement:'Badge 3'}},b=W.gateRecord(change,ctx);
 W.applyPhysical(layers(batch({gates:[b]})),ctx);assert.equal(m.gates[0].id,a.after.id);assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{}),true);assert.equal(ctx.nav.valid({map:'chart',x:5,y:5},{badges:2}),false);
 const d=W.gateRecord({...q(5,5),objectProposal:{action:'gate-delete',id:'gate:chart:'+a.after.id}},ctx);W.applyPhysical(layers(batch({gates:[d]})),ctx);assert.equal(m.gates.length,0);
});
test('gate requirement grammar rejects unknowns and allows a water-mount conjunction',()=>{
 assert.equal(W.validRequirement('Badge 9'),false);assert.equal(W.validRequirement('Badge 2 + Water Critter + saddle'),true);
 const {m,ctx}=fixture();m.gates.push({id:'protected',name:'Admission',x:4,y:4,requirement:'Badge 1'});
 assert.throws(()=>W.gateRecord({...q(4,4),objectProposal:{action:'gate-delete',id:'gate:chart:protected'}},ctx),/Protected/);
});
test('terrain and aquatic encounter compile atomically as two ledger operations',()=>{
 const {m,ctx}=fixture(),c={...q(4,4),terrain:'water',gameplay:{encounter:'chart:1,2'}},r=W.layeredRecord(c,ctx);
 const draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells:[c]},evidence={format:'critters-native-scenery-evidence',version:1,draft,assets:[],baselines:[{...q(4,4),terrain:'grass',extra:{kind:'layered',record:r}}]};
 const plan=B.plan(draft,{evidence});assert.equal(plan.readyForCandidate,true);assert.equal(plan.counts.compiled,2);assert.equal(plan.layered.length,1);
 W.applyPhysical(layers(batch({layered:plan.layered})),ctx);assert.equal(m.terrain[52],'water');assert.equal(m.encounters['4,4'],'water');assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{}),false);
 assert.equal(W.aquaticTarget(ctx.surface.sample(4,4),m,ctx.habitatRule).config.rate,12);
});
test('drain an existing aquatic habitat and clear its encounter in one batch',()=>{
 const {m,ctx}=fixture(),c={...q(1,2),terrain:'grass',gameplay:{encounter:'none'}},r=W.layeredRecord(c,ctx);
 W.applyPhysical(layers(batch({layered:[r]})),ctx);assert.equal(m.terrain[25],'grass');assert.equal(m.encounters['1,2'],undefined);
});
test('local collision block retains native terrain and rejects disconnected ground',()=>{
 const {m,ctx}=fixture(),r=W.inspectExtra('blocks',{...record(4,4),action:'block'},ctx);
 W.applyPhysical(layers(batch({blocks:[r]})),ctx);assert.equal(m.terrain[52],'grass');assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{}),false);
 const x=fixture();for(let y=0;y<12;y++)if(y!==5)x.m.terrain[y*12+6]='wall';
 assert.throws(()=>W.applyPhysical(layers(batch({blocks:[{...record(6,5),action:'block'}]})),x.ctx),/disconnects/);
});
test('gate destination overlap refuses candidate rather than dropping other edits',()=>{
 const {ctx}=fixture(),c={...q(4,4),objectProposal:{action:'gate-add',id:'gate-draft:4,4',x:5,y:5,name:'Checkpoint',requirement:'Badge 2'}},d={...q(5,5),gameplay:{collision:'block'}};
 const r=W.gateRecord(c,ctx),b=W.inspectExtra('blocks',{...record(5,5),action:'block'},ctx),draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells:[c,d]},evidence={format:'critters-native-scenery-evidence',version:1,draft,assets:[],baselines:[{...q(4,4),extra:{kind:'gates',record:r}},{...q(5,5),extra:{kind:'blocks',record:b}}]};
 assert.equal(B.plan(draft,{evidence}).readyForCandidate,false);assert.throws(()=>layers(batch({gates:[r],blocks:[b]})),/checkpoint coverage/);
});

test('same-cell decoration plus terrain has a single persistent record with two ledger operations',()=>{
 const {m,ctx}=fixture(),c={...q(4,4),terrain:'yard',asset:{id:'draft:1',assetId:'decor:flower-cluster',origin:'draft'}};
 const draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells:[c]},evidence={format:'critters-native-scenery-evidence',version:1,draft,assets:[{id:c.asset.assetId,placeable:true}],baselines:[{...q(4,4),terrain:'grass',asset:null,inspected:true,safe:true,terrainSafe:true,layeredScenerySafe:true}]};
 const plan=B.plan(draft,{evidence,batchId:'batch-fixture'});assert.equal(plan.readyForCandidate,true);assert.equal(plan.counts.compiled,2);assert.equal(plan.layered.length,1);
 const l=layers(batch({layered:plan.layered}));W.applyPhysical(l,ctx);assert.equal(m.terrain[52],'yard');assert.equal(l.sceneryAt('chart',4,4).after.assetId,c.asset.assetId);assert.equal(l.terrainAt('chart',4,4).after,'yard');
});
test('linked entrance proof preserves reciprocal identities and reserves the entire chart',()=>{
 const c={...q(4,4),gameplay:{entity:{kind:'entrance',id:'door:a'}}},r={...record(4,4,'wall'),kind:'entrance',source:{id:'door',exitId:'exit',buildingId:'house',map:'interior:house',x:3,y:4}};
 const draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells:[c]},evidence={format:'critters-native-scenery-evidence',version:1,draft,assets:[],baselines:[{...q(4,4),extra:{kind:'linked',record:r}}]};
 assert.equal(B.plan(draft,{evidence}).readyForCandidate,true);
 assert.throws(()=>W.validateExtra('linked',{...r,source:{...r.source,map:'interior:other'}}),/facade/);
 assert.throws(()=>layers(batch({linked:[r],blocks:[{...record(7,7),action:'block'}]})),/Linked object chart/);
});
test('linked building proof requires separate lot, real front door and stable interior identity',()=>{
 const r={...record(6,6),kind:'building',source:{id:'door',exitId:'exit',buildingId:'house',x:2,y:2,w:3,h:3,doorX:3,doorY:4}};
 W.validateExtra('linked',r);assert.throws(()=>W.validateExtra('linked',{...r,localX:3,localY:3}),/detached building/);
});

test('only previously published editor collision blocks can be removed',()=>{
 const {m,ctx}=fixture(),r={...record(4,4),action:'block'};
 assert.throws(()=>W.inspectExtra('blocks',{...r,action:'unblock'},ctx),/earlier editor/);
 W.applyPhysical(layers(batch({blocks:[r]})),ctx);
 assert.equal(m.editorCollisionBlocks['4,4'],true);
 W.applyPhysical(layers(batch({blocks:[{...r,action:'unblock'}]})),ctx);
 assert.equal(ctx.nav.valid({map:'chart',x:4,y:4},{}),true);assert.equal(m.terrain[52],'grass');
});
