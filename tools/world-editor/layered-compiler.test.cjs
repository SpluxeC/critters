'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),U=require('./unified-compiler.cjs');
const source=()=>fs.readFileSync(path.resolve(__dirname,'../../game.js'),'utf8');
const cell=(x,edit)=>({map:'v',x,y:5,localX:x,localY:5,...edit});
const ground=(x,after='yard')=>({map:'v',x,y:5,before:'grass',after});
const asset={id:'draft:1',assetId:'decor:flower-cluster',origin:'draft',w:25,h:17};
const decor=(x)=>({map:'v',x,y:5,terrain:'grass',before:null,after:asset});
test('partition preserves original same-cell terrain and decoration into separate groups',()=>{const p=U.partitionDraft([cell(4,{terrain:'yard',asset})]);assert.equal(p.terrain.length,1);assert.equal(p.decoration.length,1);assert.equal(p.terrain[0].terrain,'yard');assert.equal(p.decoration[0].asset.id,asset.id);assert.equal(Object.hasOwn(p.decoration[0],'terrain'),false)});
test('compatible layered scenery and gameplay rebase only adapter material',()=>{const p={terrain:[ground(4),ground(5),ground(6),ground(7),ground(8)],decoration:[decor(4)],forest:[{map:'v',x:5,y:5,terrain:'grass',biome:'grass',mode:'plant',boundary:false}],construction:[{map:'v',x:6,y:5,terrain:'grass',assetId:'build:fence:brown'}],gameplay:[{map:'v',x:7,y:5,terrain:'grass',kind:'encounter'},{map:'v',x:8,y:5,terrain:'grass',kind:'npc'}]};const r=U.resolveLayers(p);assert.equal(r.layers.length,5);for(const k of ['decoration','forest','construction','gameplay'])assert.ok(r.effective[k].every(o=>o.terrain==='yard'));assert.equal(r.effective.forest[0].biome,'yard');assert.equal(p.decoration[0].terrain,'grass')});
test('incompatible scenery/gameplay, hard ground, forest boundary, directional elevation, collision and doorway overlap reject',()=>{for(const edit of [{terrain:'yard',asset,gameplay:{collision:'block'}},{terrain:'road',asset},{terrain:'yard',asset:null},{terrain:'yard',asset:{assetId:'forest:tree:woodland',origin:'draft',boundary:true}},{terrain:'yard',asset:{assetId:'build:stairs:N:1'}},{terrain:'yard',gameplay:{collision:'block'}},{terrain:'yard',gameplay:{entity:{kind:'entrance'}}},{terrain:'road',gameplay:{encounter:'v:2,2'}}])assert.throws(()=>U.partitionDraft([cell(4,edit)]))});
test('stale layer baseline and occupied native asset reject',()=>{assert.throws(()=>U.resolveLayers({terrain:[ground(4)],decoration:[{...decor(4),terrain:'yard'}]}),/baseline/);assert.throws(()=>U.resolveLayers({terrain:[ground(4)],decoration:[{...decor(4),before:{id:'native'}}]}),/overwrite/);assert.throws(()=>U.resolveLayers({terrain:[ground(4)],decoration:[decor(4)],gameplay:[{map:'v',x:4,y:5,terrain:'grass',kind:'npc'}]}),/overlap/)});
test('actual candidate preserves reported before material and stages rebased adapter',()=>{const p={terrain:[ground(4)],decoration:[decor(4)]},s=source(),r=U.compileUnified(s,p);assert.equal(r.operations.decoration[0].terrain,'grass');assert.equal(r.layers[0].groundAfter,'yard');assert.ok(r.candidate.includes(JSON.stringify([{...decor(4),terrain:'yard'}])));assert.equal(r.candidate,U.compileUnified(s,{decoration:p.decoration,terrain:p.terrain}).candidate)});
test('compatible NPC on path and land habitat on yard partition correctly',()=>{const p=U.partitionDraft([cell(4,{terrain:'path',gameplay:{entity:{kind:'npc',id:'r'}}}),cell(5,{terrain:'yard',gameplay:{encounter:'v:2,2'}})]);assert.equal(p.gameplay.length,2);assert.equal(p.terrain.length,2)});

test('native loader executes ground before decoration on one cell',async()=>{
 const T=require('./terrain-compiler.cjs'),A=require('./asset-compiler.cjs');
 const s='async function load(blueprint,terrain,settlements,surface,layout){\n'+T.ANCHOR+'\n}\nfunction draw(){for(;;){\n'+A.DRAW_ANCHOR+'\nbreak;}}';
 const m={w:10,h:10,terrain:Array(100).fill('grass'),npcs:[],places:[],interactive:[],gates:[],restrictions:{},elevation:{}},blueprint={details:{v:m}};
 const surface={project:p=>p,sample:(x,y)=>({position:{map:'v',x,y},tile:m.terrain[y*10+x]}),localOverride:()=>null};
 const nav=()=>({valid:()=>true,localElevationStep:()=>true,endpoints:()=>[],buildingLinks:()=>[],setActorProvider:()=>{}});
 const window={CRITTERS_HOSHINO_NAVIGATION:{create:nav},CRITTERS_DECOR_BENCHMARK:{scope:()=> 'village',localPlacement:()=>null,loadArt:async()=>true},CRITTERS_SETTLEMENT_DECOR:{scope:()=>false}};
 const candidate=U.compileUnified(s,{terrain:[ground(4)],decoration:[decor(4)]}).candidate;
 const run=new Function('window','hoshinoProjectedVisualTile','const overlay={};'+candidate+';return load;')(window,(r,s)=>s.tile);
 await run(blueprint,{},{},surface,{charts:()=>[{id:'v'}]});
 assert.equal(m.terrain[54],'yard');assert.deepEqual(m.editorGroundDecor['4,5'].after,asset);
});
