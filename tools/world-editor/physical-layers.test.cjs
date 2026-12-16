'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),W=require('../../hoshino-world-edits.js'),B=require('./batch-compiler.cjs');
const c=(x,fields={})=>({x,y:10,map:'region',localX:x,localY:10,...fields}),f=(id,boundary=true)=>({id,assetId:'forest:tree:woodland',origin:id.startsWith('draft:')?'draft':'native',boundary});
const manifest=id=>({format:W.FORMAT,version:1,batches:[{id,path:'data/world-edits/batches/'+id+'.json',sha256:'a'.repeat(64),bytes:1}]});
const batch=(id,scenery,terrain)=>({format:'critters-world-edit-batch',version:1,id,draftSha256:'b'.repeat(64),scenery,terrain});
const d=cells=>({format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells});
const evidence=(draft,baselines)=>({format:'critters-native-scenery-evidence',version:1,draft,baselines:baselines.map(b=>({...b,inspected:true,forestSafe:true,terrainSafe:true,safe:true,depth:false})),assets:[{id:'forest:tree:woodland',placeable:true}]});
function fixture(){
 const map=new Map(),local={w:8,h:8,terrain:Array(64).fill('grass'),restrictions:{},elevation:{},gates:[],npcs:[],interactive:[],places:[],encounters:{},encounterConfig:{}};
 const tile=(x,y)=>map.get(x+','+y)||{terrain:'grass',routeIds:[],cellX:Math.floor(x/25),cellY:Math.floor(y/25)};
 const surface={sample(x,y){return x>=100?{position:{map:'town',x:x-100,y:y-10},tile:local.terrain[(y-10)*8+x-100]}:{position:{map:'region',x,y},tile:tile(x,y)}},localOverride:()=>null,setWorldEditTile:(x,y,t)=>map.set(x+','+y,t)};
 const pass=(t,cap)=>!t.naturalBorder&&!t.worldEditBlocked&&t.terrain!=='forest'&&t.terrain!=='rock'&&(t.terrain!=='water'||!!(cap.waterCritter&&cap.saddle));
 const nav={endpoints:()=>[],localElevationStep:()=>true,valid(p,cap){return p.map==='region'?pass(tile(p.x,p.y),cap):p.x>=0&&p.x<8&&p.y>=0&&p.y<8&&!local.editorWorldBlocks?.[p.x+','+p.y]&&pass({terrain:local.terrain[p.y*8+p.x]},cap)}};
 const ctx={surface,nav,terrain:{elevationStep:()=>true},blueprint:{region:{gates:[]},details:{town:local}},visualKind:r=>typeof r.tile==='string'?r.tile:r.tile.worldEditMaterial||r.tile.overlay||(r.tile.naturalBorder==='forest'?'forest':r.tile.naturalBorder==='pond'?'water':r.tile.terrain),habitatRule:(t,m,x,y)=>typeof t==='object'?t.encounter||null:m?.encounters?.[x+','+y]||null};
 const apply=(scenery,terrain=[])=>W.applyPhysical(W.buildLayers(manifest('batch-a'),[batch('batch-a',scenery,terrain)]),ctx);
 return {ctx,local,map,tile,nav,apply};
}
test('whole-draft compiler accounts for forest placement, native removal, terrain and water',()=>{
 const old=f('native-forest:region:2,10'),draft=d([c(1,{asset:f('draft:1'),structuralProposal:true}),c(2,{asset:null,structuralProposal:true}),c(3,{terrain:'sand',terrainProposal:true}),c(4,{terrain:'water',terrainProposal:true}),c(5,{terrain:'grass',terrainProposal:true})]);
 const p=B.plan(draft,{evidence:evidence(draft,[c(1,{terrain:'grass',asset:null}),c(2,{terrain:'forest',asset:old}),c(3,{terrain:'grass'}),c(4,{terrain:'grass'}),c(5,{terrain:'water'})]),batchId:'batch-a'});
 assert.equal(p.readyForCandidate,true);assert.equal(p.counts.compiled,5);assert.equal(p.scenery.length,2);assert.equal(p.terrain.length,3);assert.equal(p.operations[4].kind,'water');
 const fx=fixture();fx.map.set('2,10',{terrain:'grass',naturalBorder:'forest',routeIds:[]});fx.map.set('5,10',{terrain:'water',routeIds:[]});fx.apply(p.scenery,p.terrain);
 assert.equal(fx.nav.valid({map:'region',x:1,y:10},{}),false);assert.equal(fx.nav.valid({map:'region',x:2,y:10},{}),true);assert.equal(fx.tile(3,10).terrain,'sand');
 assert.equal(fx.nav.valid({map:'region',x:4,y:10},{}),false);assert.equal(fx.nav.valid({map:'region',x:4,y:10},{waterCritter:true,saddle:true}),true);assert.equal(fx.nav.valid({map:'region',x:5,y:10},{}),true);
});
test('local forest placement, water and reclaimed land affect actual material and block layer',()=>{
 const fx=fixture(),local=(x,fields)=>({x:100+x,y:12,map:'town',localX:x,localY:2,...fields});
 fx.local.terrain[18]='water';
 fx.apply([local(1,{terrain:'grass',before:null,after:f('published:batch-a:draft:1'),depth:true})],[local(2,{before:'water',after:'sand'}),local(3,{before:'grass',after:'water'})]);
 assert.equal(fx.local.editorWorldBlocks['1,2'],true);assert.equal(fx.local.terrain[18],'sand');assert.equal(fx.local.terrain[19],'water');
 assert.equal(fx.nav.valid({map:'town',x:3,y:2},{}),false);assert.equal(fx.nav.valid({map:'town',x:3,y:2},{waterCritter:true,saddle:true}),true);
});
test('ordered forest history can remove a previously published blocker without losing original ground',()=>{
 const fx=fixture(),a=f('published:batch-a:draft:1'),r1=c(1,{terrain:'snow',before:null,after:a,depth:true}),r2=c(1,{terrain:'snow',before:a,after:null,depth:false});
 fx.map.set('1,10',{terrain:'snow',routeIds:[]});
 const m=manifest('batch-a');m.batches.push(manifest('batch-b').batches[0]);
 W.applyPhysical(W.buildLayers(m,[batch('batch-a',[r1],[]),batch('batch-b',[r2],[])]),fx.ctx);
 assert.equal(fx.tile(1,10).terrain,'snow');assert.equal(fx.tile(1,10).worldEditBlocked,false);
});
test('bridge, habitat, and authored route protection fail closed',()=>{
 const fx=fixture(),r=c(1,{before:'grass',after:'water'});
 fx.map.set('1,10',{terrain:'grass',bridge:true,routeIds:[]});assert.throws(()=>fx.apply([],[r]));
 fx.map.set('1,10',{terrain:'grass',encounter:'land',routeIds:[]});assert.throws(()=>fx.apply([],[r]));
 fx.map.set('1,10',{terrain:'grass',overlay:'path',routeIds:[]});assert.throws(()=>fx.apply([c(1,{terrain:'path',before:null,after:f('published:batch-a:draft:1'),depth:true})]));
});
test('fishing resolves only eligible native aquatic habitat with valid config',()=>{
 const fx=fixture(),config={rate:20,entries:[{species:'Example',min:2,max:4,weight:1}]};
 fx.map.set('1,10',{terrain:'water',encounter:'water',encounterConfig:config,routeIds:[]});
 const sample=()=>fx.ctx.surface.sample(1,10),rule=fx.ctx.habitatRule;
 assert.deepEqual(W.aquaticTarget(sample(),null,rule).config,config);
 fx.map.set('1,10',{...fx.tile(1,10),bridge:true});assert.equal(W.aquaticTarget(sample(),null,rule),null);
 fx.map.set('1,10',{terrain:'water',routeIds:[]});assert.equal(W.aquaticTarget(sample(),null,rule),null);
});

test('terrain plus decorative placement replays against original and final material',()=>{const fx=fixture(),at=c(10,{terrain:'sand',asset:{id:'draft:1',assetId:'decor:flower-cluster',origin:'draft'}}),d0=d([at]),ev=evidence(d0,[c(10,{terrain:'grass',asset:null})]);ev.assets.push({id:'decor:flower-cluster',placeable:true,terrain:['grass','sand']});const plan=B.plan(d0,{evidence:ev,batchId:'batch-a'});assert.equal(plan.readyForCandidate,true);assert.equal(plan.counts.compiled,2);fx.apply(plan.scenery,plan.terrain);assert.equal(fx.tile(10,10).terrain,'sand');assert.equal(plan.scenery[0].terrain,'sand');ev.assets[1].terrain=['grass'];assert.equal(B.plan(d0,{evidence:ev}).readyForCandidate,false)});

test('checkpoint margin planting retains native access requirements and the marker',()=>{
 const fx=fixture(),gate={id:'g',name:'Trail checkpoint',x:1,y:0,requirement:'Badge 1'};fx.ctx.blueprint.region.gates.push(gate);
 const baseValid=fx.nav.valid;fx.nav.valid=(p,cap)=>baseValid(p,cap)&&!(p.map==='region'&&Math.floor(p.x/25)===1&&Math.floor(p.y/25)===0&&cap.badges<1);
 const plant=c(26,{terrain:'grass',before:null,after:f('published:batch-a:draft:1'),depth:true});
 assert.doesNotThrow(()=>W.assertForestTarget(plant,fx.ctx));
 assert.throws(()=>W.assertForestTarget({...plant,x:37,y:12,localX:37,localY:12},fx.ctx),/checkpoint/);
 fx.apply([plant]);assert.equal(fx.nav.valid({map:'region',x:26,y:10},{badges:8}),false);
 assert.equal(fx.nav.valid({map:'region',x:27,y:10},{badges:0}),false);
 assert.equal(fx.nav.valid({map:'region',x:27,y:10},{badges:8}),true);
 assert.deepEqual(fx.ctx.blueprint.region.gates,[gate]);
});
test('local path repaint and forest placement compile atomically and retain navigation proof',()=>{
 const fx=fixture(),at={x:103,y:13,map:'town',localX:3,localY:3,terrain:'grass',asset:f('draft:1'),structuralProposal:true,terrainProposal:true};
 fx.local.terrain[27]='path';const d0=d([at]),ev=evidence(d0,[{...at,terrain:'path',asset:null}]);ev.assets[0].terrain=['grass','yard'];
 const p=B.plan(d0,{evidence:ev,batchId:'batch-a'});assert.equal(p.readyForCandidate,true);assert.equal(p.counts.compiled,2);fx.apply(p.scenery,p.terrain);assert.equal(fx.local.terrain[27],'grass');assert.equal(fx.local.editorWorldBlocks['3,3'],true);
});
test('painting dry ground beneath a compatible decoration preserves its native identity',()=>{
 const fx=fixture(),at=c(10,{terrain:'grass'}),d0=d([at]),a={id:'native:region:10,10:flower-cluster',assetId:'decor:flower-cluster',origin:'native',w:25,h:17};
 fx.map.set('10,10',{terrain:'stone',routeIds:[]});const ev=evidence(d0,[c(10,{terrain:'stone',asset:a})]);ev.assets.push({id:a.assetId,placeable:true,terrain:['grass','stone']});
 const p=B.plan(d0,{evidence:ev,batchId:'batch-a'});assert.equal(p.counts.compiled,1);assert.equal(p.scenery.length,1);assert.deepEqual(p.scenery[0].before,a);assert.deepEqual(p.scenery[0].after,a);fx.apply(p.scenery,p.terrain);assert.equal(fx.tile(10,10).terrain,'grass');
 ev.assets[1].terrain=['stone'];assert.equal(B.plan(d0,{evidence:ev}).counts.pending,1);
});
