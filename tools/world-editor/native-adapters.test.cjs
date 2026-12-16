'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),W=require('../../hoshino-world-edits.js'),B=require('./batch-compiler.cjs');
const cell=(x,y,fields={})=>({map:'town',x:x+100,y,localX:x,localY:y,...fields});
const reg=(x,y,fields={})=>({map:'region',x,y,localX:x,localY:y,...fields});
const cfg={rate:20,entries:[{speciesId:'fixture',weight:1}]};
const manifest=(...ids)=>({format:W.FORMAT,version:1,batches:ids.map(id=>({id,path:'data/world-edits/batches/'+id+'.json',bytes:1,sha256:'a'.repeat(64)}))});
const batch=(id,fields)=>({format:'critters-world-edit-batch',version:1,id,draftSha256:'b'.repeat(64),scenery:[],terrain:[],...fields});
const draft=cells=>({format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[],cells});
const evidence=(d,baselines)=>({format:'critters-native-scenery-evidence',version:1,draft:d,baselines,assets:[]});
const fence=(id,assetId='build:fence:brown',origin='native')=>({id,assetId,origin});
function fixture(){
 const m={kind:'town',w:8,h:8,terrain:Array(64).fill('grass'),npcs:[{id:'resident-a',type:'resident',routine:'stationary',x:2,y:2,patrol:[],dialogue:'Hello'}],interactive:[{id:'sign-a',type:'sign',repeatable:true,x:2,y:4,interaction:'Trail'}],restrictions:{},elevation:{},places:[],gates:[],encounters:{'1,1':'land'},encounterConfig:{'1,1':cfg}};
 const region={gates:[],encounters:{'1,1':'water'},encounterConfig:{'1,1':cfg}},tiles=new Map([['10,10',{terrain:'water'}]]);
 const ctx={blueprint:{region,details:{town:m}},surface:{sample(x,y){if(x>=100)return x<108&&y>=0&&y<8?{position:{map:'town',x:x-100,y},tile:m.terrain[y*8+x-100]}:null;return {position:{map:'region',x,y},tile:tiles.get(x+','+y)||{terrain:'grass'}}},project(p){return {x:p.map==='region'?p.x:100+p.x,y:p.y}},localOverride:()=>null,setWorldEditTile:(x,y,t)=>tiles.set(x+','+y,t)},nav:{valid(p,cap){if(p.map==='region'){const t=tiles.get(p.x+','+p.y);return !t?.worldEditBlocked&&(t?.terrain!=='water'||!!(cap.waterCritter&&cap.saddle))}return p.x>=0&&p.x<8&&p.y>=0&&p.y<8&&!m.editorWorldBlocks?.[p.x+','+p.y]&&!m.npcs.some(n=>n.x===p.x&&n.y===p.y)},endpoints:()=>[],localElevationStep:()=>true},visualKind:r=>typeof r.tile==='string'?r.tile:r.tile.terrain,habitatRule:(t,d,x,y)=>typeof t==='object'?t.encounter||null:d.encounters?.[x+','+y]||null};
 return {m,tiles,ctx};
}
test('native land profiles snapshot before erasure and copy exact encounter settings',()=>{
 const {m,ctx}=fixture(),a=W.encounterRecord(cell(1,1),'none',ctx),b=W.encounterRecord(cell(3,3),'town:1,1',ctx);
 W.applyPhysical(W.buildLayers(manifest('batch-a'),[batch('batch-a',{encounters:[a,b]})]),ctx);
 assert.equal(m.encounters['1,1'],undefined);assert.equal(m.encounters['3,3'],'land');assert.deepEqual(m.encounterConfig['3,3'],cfg);
});
test('regional aquatic placement reaches native fishing and rejects land profile on water',()=>{
 const {ctx}=fixture(),c=reg(10,10),r=W.encounterRecord(c,'region:1,1',ctx);
 assert.throws(()=>W.encounterRecord(c,'town:1,1',ctx));
 W.applyEncounters([r],ctx);assert.deepEqual(W.aquaticTarget(ctx.surface.sample(10,10),null,ctx.habitatRule).config,cfg);
 W.applyEncounters([W.encounterRecord(c,'none',ctx)],ctx);assert.equal(W.aquaticTarget(ctx.surface.sample(10,10),null,ctx.habitatRule),null);
});
test('whole batch compiles separate fence, habitat and resident operations without publishing',()=>{
 const {ctx}=fixture(),a=cell(4,4,{asset:fence('draft:1','build:fence:brown','draft'),structuralProposal:true}),h=cell(3,3,{gameplay:{encounter:'town:1,1'}}),n=cell(3,2,{gameplay:{entity:{kind:'npc',id:'resident-a'}}}),d=draft([a,h,n]);
 const e=evidence(d,[{...cell(4,4),terrain:'grass',asset:null,constructionRecord:W.constructionRecord(a,a.asset,ctx)},{...cell(3,3),terrain:'grass',encounterRecord:W.encounterRecord(h,h.gameplay.encounter,ctx)},{...cell(3,2),terrain:'grass',objectRecord:W.objectRecord(n,'npc','resident-a','gameplay',{x:n.x,y:n.y},ctx)}]);
 const p=B.plan(d,{evidence:e,batchId:'batch-a'});assert.equal(p.readyForCandidate,true);assert.equal(p.counts.compiled,3);assert.equal(p.productionReady,false);assert.equal(p.construction[0].after.id,'published:batch-a:draft:1');
});
test('fence segments connect and erasing a published segment updates the neighbor mask and collision',()=>{
 const {m,ctx}=fixture(),a=W.constructionRecord(cell(4,4),fence('published:batch-a:draft:1'),ctx),b=W.constructionRecord(cell(5,4),fence('published:batch-a:draft:2'),ctx);
 W.applyConstruction([a,b],ctx);assert.equal(m.editorWorldConstruction['4,4'].mask,2);assert.equal(m.editorWorldConstruction['5,4'].mask,8);assert.equal(ctx.nav.valid({map:'town',x:4,y:4},{}),false);
 W.applyConstruction([W.constructionRecord(cell(5,4),null,ctx)],ctx);assert.equal(m.editorWorldConstruction['4,4'].mask,0);assert.equal(ctx.nav.valid({map:'town',x:5,y:4},{}),true);
});
test('construction rejects isolated gate and unsupported elevation levels',()=>{
 const {ctx}=fixture();assert.throws(()=>W.constructionRecord(cell(4,4),fence('a','build:cliff:N:9'),ctx));
 assert.throws(()=>W.applyConstruction([W.constructionRecord(cell(4,4),fence('a','build:fence:brown:gate:horizontal:open'),ctx)],ctx));
});
test('stationary resident move preserves dialogue and source id; plain sign deletion is explicit',()=>{
 const {m,ctx}=fixture(),move=W.objectRecord(cell(3,2),'npc','resident-a','gameplay',{x:103,y:2},ctx);
 W.applyObjects([move],ctx);assert.equal(m.npcs[0].x,3);assert.equal(m.npcs[0].id,'resident-a');assert.equal(m.npcs[0].dialogue,'Hello');
 const sign=W.objectRecord(cell(2,4),'prop','sign-a','proposal',null,ctx);W.applyObjects([sign],ctx);assert.equal(m.interactive.length,0);
});
test('object and habitat safeguards block linked actors, protected target and mixed same-cell operations',()=>{
 const {m,ctx}=fixture();m.npcs[0].quest='story';assert.throws(()=>W.objectRecord(cell(3,2),'npc','resident-a','gameplay',{x:103,y:2},ctx));
 m.restrictions['4,4']='land';assert.throws(()=>W.encounterRecord(cell(4,4),'town:1,1',ctx));
 const h=cell(3,3,{gameplay:{encounter:'town:1,1'},terrain:'sand'}),d=draft([h]),p=B.plan(d,{evidence:evidence(d,[{...cell(3,3),terrain:'grass',encounterRecord:W.encounterRecord(h,h.gameplay.encounter,ctx)}])});assert.equal(p.readyForCandidate,false);assert.equal(p.counts.pending,2);
});
test('stale encounter or object evidence and fence baseline conflicts fail closed',()=>{
 const {m,ctx}=fixture(),h=W.encounterRecord(cell(3,3),'town:1,1',ctx);m.encounterConfig['1,1']={...cfg,rate:30};assert.throws(()=>W.applyEncounters([h],ctx));
 const a=W.constructionRecord(cell(4,4),fence('published:batch-a:draft:1'),ctx),b={...a,after:fence('published:batch-b:draft:1')};assert.throws(()=>W.buildLayers(manifest('batch-a','batch-b'),[batch('batch-a',{construction:[a]}),batch('batch-b',{construction:[b]})]));
});

test('independent stationary resident deletion rejects scene dependencies',()=>{const {m,ctx}=fixture();const at=cell(2,2);m.npcs[0].sceneDecoration={x:2,y:3};assert.throws(()=>W.objectRecord(at,'npc','resident-a','proposal',null,ctx));delete m.npcs[0].sceneDecoration;W.applyObjects([W.objectRecord(at,'npc','resident-a','proposal',null,ctx)],ctx);assert.equal(m.npcs.length,0);assert.equal(m.interactive[0].id,'sign-a')});
test('public property fence erasure updates lot records and neighbor join masks',()=>{const {m,ctx}=fixture();m.residentialYards={lots:[{id:'lot',fence:['4,4','5,4']}],fences:{'4,4':{x:4,y:4,style:'brown',property:'lot',mask:2},'5,4':{x:5,y:4,style:'brown',property:'lot',mask:8}}};const valid=ctx.nav.valid;ctx.nav.valid=(p,c)=>valid(p,c)&&!m.residentialYards.fences[p.x+','+p.y];const rec=W.constructionRecord(cell(5,4),null,ctx);assert.equal(rec.before.id,'native-structure:town:5,4');W.applyConstruction([rec],ctx);assert.equal(m.residentialYards.fences['5,4'],undefined);assert.equal(m.residentialYards.fences['4,4'].mask,0);assert.deepEqual(m.residentialYards.lots[0].fence,['4,4']);assert.equal(ctx.nav.valid({map:'town',x:5,y:4},{}),true)});
test('private-yard property fence remains protected',()=>{const {m,ctx}=fixture();m.residentialYards={fences:{'4,4':{x:4,y:4,style:'brown',property:'lot',mask:0}}};m.hinodeSpatial={privateCells:{'4,4':true}};assert.throws(()=>W.constructionRecord(cell(4,4),null,ctx))});

test('persistent cliff and pond records restore their exact original terrain on deletion',()=>{const {m,ctx}=fixture();const a=cell(4,4),b=cell(5,4);W.applyConstruction([W.constructionRecord(a,fence('cliff','build:cliff:N:1'),ctx),W.constructionRecord(b,fence('pond','build:pond'),ctx)],ctx);assert.equal(m.elevation['4,4'].kind,'cliff');assert.equal(m.terrain[37],'water');assert.equal(ctx.nav.valid({map:'town',x:5,y:4},{}),false);W.applyConstruction([W.constructionRecord(a,null,ctx),W.constructionRecord(b,null,ctx)],ctx);assert.equal(m.elevation['4,4'],undefined);assert.equal(m.terrain[37],'grass')});
test('raised platforms without a staircase fail native construction review',()=>{const {ctx}=fixture();assert.throws(()=>W.applyConstruction([W.constructionRecord(cell(4,4),fence('raised','build:raised:1'),ctx)],ctx))});

test('reward props move with exact collection identity and contents; deletion remains forbidden',()=>{const {m,ctx}=fixture();m.interactive.push({id:'cache',type:'container',x:3,y:4,item:'Potion',quantity:2,repeatable:false,requirement:'Badge 1'});const at=cell(3,4);assert.throws(()=>W.objectRecord(at,'prop','cache','proposal',null,ctx));const rec=W.objectRecord(at,'prop','cache','proposal',{x:104,y:4},ctx);W.applyObjects([rec],ctx);assert.deepEqual(m.interactive.find(o=>o.id==='cache'),{id:'cache',type:'container',x:4,y:4,item:'Potion',quantity:2,repeatable:false,requirement:'Badge 1'})});
