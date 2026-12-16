'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),W=require('../../hoshino-world-edits.js'),B=require('./batch-compiler.cjs');
const c=(x,y,fields={})=>({map:'town',x:100+x,y,localX:x,localY:y,...fields});
const cfg={rate:15,entries:[{speciesId:'fixture',weight:1}]};
const manifest={format:W.FORMAT,version:1,batches:[{id:'batch-a',path:'data/world-edits/batches/batch-a.json',bytes:1,sha256:'a'.repeat(64)}]};
const batch=fields=>({format:'critters-world-edit-batch',version:1,id:'batch-a',draftSha256:'b'.repeat(64),scenery:[],terrain:[],...fields});
const draft=cells=>({format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells});
const evidence=(d,baselines)=>({format:'critters-native-scenery-evidence',version:1,draft:d,baselines,assets:[]});
function fixture(){
 const m={kind:'town',w:12,h:12,terrain:Array(144).fill('grass'),gates:[],npcs:[],interactive:[],places:[],restrictions:{},elevation:{},encounters:{'2,2':'land'},encounterConfig:{'2,2':cfg}};
 const terrain={meets:(r,cap)=>(cap.badges||0)>=(r==='Badge 1'?1:r==='Badge 2'?2:99)};
 const ctx={blueprint:{region:{gates:[],encounters:{'1,1':'water'},encounterConfig:{'1,1':cfg}},details:{town:m}},terrain,surface:{sample(x,y){return x>=100&&x<112&&y>=0&&y<12?{position:{map:'town',x:x-100,y},tile:m.terrain[y*12+x-100]}:null},project:p=>({x:p.x+100,y:p.y}),localOverride:()=>null},nav:{valid(p,cap={}){return !!(p.map==='town'&&p.x>=0&&p.x<12&&p.y>=0&&p.y<12&&!m.editorWorldBlocks?.[p.x+','+p.y]&&(m.terrain[p.y*12+p.x]!=='water'||cap.waterCritter&&cap.saddle)&&!m.gates.some(g=>g.x===p.x&&g.y===p.y&&!terrain.meets(g.requirement,cap)))},endpoints:()=>[],localElevationStep:()=>true},visualKind:r=>r.tile,habitatRule:(t,m,x,y)=>m.encounters?.[x+','+y]||null};
 return {m,ctx};
}
test('gate add, requirement update, relocation and deletion retain identity',()=>{
 const {m,ctx}=fixture(),at=c(4,4),p={action:'gate-add',id:'gate-draft:104,4',name:'Park gate',requirement:'Badge 1',x:104,y:4},a=W.gateRecord(at,p,ctx);W.applyRules([a],ctx);
 assert.equal(ctx.nav.valid({map:'town',x:4,y:4},{badges:0}),false);assert.equal(ctx.nav.valid({map:'town',x:4,y:4},{badges:1}),true);
 const id='gate:town:'+a.id;W.applyRules([W.gateRecord(at,{action:'gate-update',id,name:'Park gate',requirement:'Badge 2',x:105,y:4},ctx)],ctx);
 assert.equal(m.gates[0].id,a.id);assert.equal(ctx.nav.valid({map:'town',x:4,y:4},{badges:0}),true);assert.equal(ctx.nav.valid({map:'town',x:5,y:4},{badges:1}),false);
 W.applyRules([W.gateRecord(c(5,4),{action:'gate-delete',id},ctx)],ctx);assert.equal(m.gates.length,0);
});
test('authored checkpoints and unknown requirements stay protected',()=>{
 const {m,ctx}=fixture();m.gates.push({id:'native',x:4,y:4,name:'Story exit',requirement:'Badge 1'});
 assert.throws(()=>W.gateRecord(c(4,4),{action:'gate-delete',id:'gate:town:native'},ctx));assert.throws(()=>W.gateRecord(c(5,4),{action:'gate-add',id:'gate-draft:105,4',name:'Invalid',requirement:'free pass',x:105,y:4},ctx));
});
test('explicit local collision compiles and replays',()=>{
 const {ctx}=fixture(),at=c(5,5,{gameplay:{collision:'block'}}),d=draft([at]),rr=W.blockRecord(at,ctx),p=B.plan(d,{evidence:evidence(d,[{...c(5,5),terrain:'grass',ruleRecord:rr}])});
 assert.equal(p.readyForCandidate,true);W.applyPhysical(W.buildLayers(manifest,[batch({rules:p.rules})]),ctx);assert.equal(ctx.nav.valid({map:'town',x:5,y:5},{}),false);
});
test('water and aquatic profile compile atomically and support fishing',()=>{
 const {m,ctx}=fixture(),at=c(4,4,{terrain:'water',gameplay:{encounter:'region:1,1'}}),d=draft([at]),rr=W.layeredRecord(at,'water','region:1,1',ctx),p=B.plan(d,{evidence:evidence(d,[{...c(4,4),terrain:'grass',layeredRecord:rr}])});
 assert.equal(p.counts.compiled,2);assert.equal(p.layered.length,1);assert.equal(p.readyForCandidate,true);
 const l=W.buildLayers(manifest,[batch({layered:p.layered})]);W.applyPhysical(l,ctx);
 assert.equal(m.terrain[52],'water');assert.equal(m.encounters['4,4'],'water');assert.equal(ctx.nav.valid({map:'town',x:4,y:4},{}),false);assert.equal(ctx.nav.valid({map:'town',x:4,y:4},{waterCritter:true,saddle:true}),true);assert.deepEqual(W.aquaticTarget(ctx.surface.sample(104,4),m,ctx.habitatRule).config,cfg);assert.equal(l.terrainAt('town',4,4).after,'water');assert.equal(l.encounterAt('town',4,4).after.kind,'water');
});
test('reclaim water and erase aquatic profile; incompatible combinations rejected',()=>{
 const {m,ctx}=fixture();m.terrain[52]='water';m.encounters['4,4']='water';m.encounterConfig['4,4']=cfg;
 assert.throws(()=>W.layeredRecord(c(4,4),'sand','region:1,1',ctx));
 W.applyLayered([W.layeredRecord(c(4,4),'sand','none',ctx)],ctx);assert.equal(m.terrain[52],'sand');assert.equal(m.encounters['4,4'],undefined);
});
test('source snapshots survive same-batch profile removal',()=>{
 const {m,ctx}=fixture(),a=W.encounterRecord(c(2,2),'none',ctx),rr=W.layeredRecord(c(4,4),'sand','town:2,2',ctx);
 W.applyPhysical(W.buildLayers(manifest,[batch({encounters:[a],layered:[rr]})]),ctx);assert.equal(m.encounters['2,2'],undefined);assert.deepEqual(m.encounterConfig['4,4'],cfg);
});
test('overlapping gate and collision proposals stay pending',()=>{
 const {ctx}=fixture(),at=c(4,4,{objectProposal:{action:'gate-add',id:'gate-draft:104,4',name:'Gate',requirement:'Badge 1',x:105,y:4}}),bl=c(5,4,{gameplay:{collision:'block'}}),d=draft([at,bl]);
 const p=B.plan(d,{evidence:evidence(d,[{...c(4,4),ruleRecord:W.gateRecord(at,at.objectProposal,ctx)},{...c(5,4),terrain:'grass',ruleRecord:W.blockRecord(bl,ctx)}])});assert.equal(p.readyForCandidate,false);
});

test('explicit block cannot be silently cleared by later terrain or forest edit',()=>{const {ctx}=fixture(),at=c(5,5);W.applyRules([W.blockRecord(at,ctx)],ctx);assert.throws(()=>W.assertTerrainTarget({...at,before:'grass',after:'sand'},ctx));assert.throws(()=>W.assertForestTarget({...at,terrain:'grass',before:null,after:{assetId:'forest:tree:woodland',boundary:true}},ctx))});

test('authored two-way checkpoint can be renamed, changed, moved and deleted without rewriting its identity',()=>{const {m,ctx}=fixture(),at=c(4,4),original={id:'native-gate',type:'story',name:'Original',x:4,y:4,requirement:'Badge 1',notes:'Native checkpoint',oneWay:false,direction:''};m.gates.push(original);const id='gate:town:'+original.id,rec=W.gateRecord(at,{action:'gate-update',id,name:'Updated',requirement:'Badge 2',x:105,y:4},ctx);W.applyRules([rec],ctx);assert.deepEqual(m.gates[0],{...original,name:'Updated',requirement:'Badge 2',x:5});assert.equal(ctx.nav.valid({map:'town',x:5,y:4},{badges:1}),false);W.applyRules([W.gateRecord(c(5,4),{action:'gate-delete',id},ctx)],ctx);assert.equal(m.gates.length,0)});
test('authored checkpoint edits cannot disconnect retained settlement ground',()=>{const {m,ctx}=fixture();m.terrain.fill('water');for(let x=2;x<=9;x++)m.terrain[4*12+x]='grass';m.gates.push({id:'native-gate',name:'Original',x:4,y:4,requirement:'Badge 1',oneWay:false});assert.throws(()=>W.applyRules([W.gateRecord(c(4,4),{action:'gate-update',id:'gate:town:native-gate',name:'Gate',requirement:'Badge 2',x:104,y:4},ctx)],ctx))});

test('terrain plus collision compiles both actions and installs block after material',()=>{const {m,ctx}=fixture(),at=c(5,5,{terrain:'path',gameplay:{collision:'block'}}),d0=draft([at]),rr=W.blockRecord(at,ctx),plan=B.plan(d0,{evidence:evidence(d0,[{...c(5,5),terrain:'grass',terrainSafe:true,ruleRecord:rr}])});assert.equal(plan.readyForCandidate,true);assert.equal(plan.counts.compiled,2);W.applyPhysical(W.buildLayers(manifest,[batch({terrain:plan.terrain,rules:plan.rules})]),ctx);assert.equal(m.terrain[65],'path');assert.equal(m.editorWorldRuleBlocks['5,5'],true);assert.equal(ctx.nav.valid({map:'town',x:5,y:5},{}),false)});

test('coarse regional checkpoint changes retain native route restrictions and exact identity',()=>{const gate={id:'native-r',name:'Checkpoint',type:'gym',x:1,y:1,requirement:'Badge 1',oneWay:false,direction:''},region={w:5,h:5,gates:[gate],places:[]},terrain={cellSize:25,cell:()=>({routeIds:['route']}),meets:(r,c)=>(c.badges||0)>=(r==='Badge 1'?1:r==='Badge 2'?2:99),refreshGateIndex(){},passable(tile,c,ignore=false){return (c.badges||0)>=1&&(ignore||region.gates.filter(g=>g.x===tile.cellX&&g.y===tile.cellY).every(g=>this.meets(g.requirement,c)))}},surface={sample:(x,y)=>({position:{map:'region',x,y},tile:{cellX:Math.floor(x/25),cellY:Math.floor(y/25),terrain:'grass'}})},ctx={blueprint:{region,details:{}},terrain,surface,nav:{}},at={map:'region',x:37,y:37,localX:37,localY:37},id='gate:region:native-r',p={action:'gate-update',id,name:'Updated',requirement:'Badge 2',x:62,y:37},rec=W.gateRecord(at,p,ctx);assert.equal(rec.after.x,2);W.applyRules([rec],ctx);assert.equal(region.gates[0].id,gate.id);assert.equal(terrain.passable({cellX:2,cellY:1},{badges:1}),false);assert.equal(terrain.passable({cellX:2,cellY:1},{badges:2}),true);assert.equal(terrain.passable({cellX:1,cellY:1},{badges:0}),false);W.applyRules([W.gateRecord({...at,x:62,localX:62},{action:'gate-delete',id},ctx)],ctx);assert.equal(region.gates.length,0)});
