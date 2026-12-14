'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{regionalForestGuard,installRegionalForest}=require('./regional-boundary.cjs'),F=require('./forest-compiler.cjs');
const op=(x,y,boundary=true)=>({map:'region',x,y,mode:'plant',terrain:'grass',biome:'grass',before:null,assetId:'forest:tree:woodland',id:'draft:'+(y*50+x),boundary});
function fixture(){
 const base={terrain:'grass',cellX:0,cellY:0,routeIds:['r'],zone:0,level:0},tiles=new Map(),k=(x,y)=>x+','+y,terrain={elevationStep:()=>true};
 const surface={regionalTile:(x,y)=>tiles.get(k(x,y))||base,regionalPassable:(x,y)=>x>=0&&y>=0&&x<30&&y<30&&!surface.regionalTile(x,y).naturalBorder,crossing:()=>null};
 surface.sample=(x,y)=>x>=0&&y>=0&&x<30&&y<30?{position:{map:'region',x,y},tile:surface.regionalTile(x,y)}:null;
 const nav={valid:p=>surface.regionalPassable(p.x,p.y),endpoints:()=>[]},bp={region:{places:[],gates:[],npcs:[]}};
 return {base,tiles,terrain,surface,nav,bp,guard:ops=>regionalForestGuard(bp,terrain,surface,nav,ops,[{}, {badges:8}])};
}
test('regional tree and shrub placement normalizes, nonsolid boundary rejects',()=>{assert.equal(F.normalizeForestPlan([op(10,10)])[0].map,'region');assert.throws(()=>F.normalizeForestPlan([{...op(10,10),assetId:'forest:understory:fern-cluster'}]))});
test('open grass detour preserves access, decorative trees stay walkable',()=>{const f=fixture(),blocked=f.guard([op(10,10),op(11,10),op(12,10,false)]);assert.equal(blocked.size,2);const before=f.surface.regionalTile,undo=installRegionalForest(f.surface,blocked);assert.equal(f.surface.regionalPassable(10,10),false);assert.equal(f.surface.regionalPassable(12,10),true);assert.equal(f.surface.sample(10,10).tile.naturalBorder,'forest');assert.equal(f.surface.regionalTile(9,10),f.base);assert.deepEqual(f.surface.regionalTile(10,10).routeIds,['r']);undo();assert.equal(f.surface.regionalTile,before);assert.equal(f.surface.regionalPassable(10,10),true)});
test('regional choke point closure fails',()=>{const f=fixture();for(let y=0;y<30;y++)if(y!==10)f.tiles.set('10,'+y,{...f.base,naturalBorder:'forest'});assert.throws(()=>f.guard([op(10,10)]),/disconnects/);assert.equal(f.surface.regionalPassable(10,10),true)});
test('protected connector, ledge, habitat and marker fail',()=>{for(const extra of [{connectorIds:['c']},{ledgeDirection:'N'},{encounter:'land'},{path:true}]){const f=fixture();f.tiles.set('10,10',{...f.base,...extra});assert.throws(()=>f.guard([op(10,10)]))}const f=fixture();f.tiles.set('11,10',{...f.base,connectorIds:['c']});assert.throws(()=>f.guard([op(10,10)]));const g=fixture();g.bp.region.places.push({x:0,y:0});assert.throws(()=>g.guard([op(10,10)]))});
test('nearby disconnected blocked patches cannot rely on each other for detours',()=>{const f=fixture();for(let y=0;y<30;y++)if(y!==10&&y!==12)f.tiles.set('10,'+y,{...f.base,naturalBorder:'forest'});assert.throws(()=>f.guard([op(10,10),op(10,12)]),/disconnects/)});

test('native regional forest loader stages solid and decorative records atomically',async()=>{
 const f=fixture(),nav=()=>f.nav,benchmark={loadArt:async()=>true},town={themes:{woodland:{}},asset:()=> 'tree.png'},natural={source:()=>({})},G=require('./traversal-compiler.cjs');
 f.bp.details={};f.surface.project=p=>({x:p.x,y:p.y});
 const apply=ops=>F.applyNativeForest(f.bp,f.terrain,{},f.surface,{charts:()=>[]},F.normalizeForestPlan(ops),nav,(r,s)=>s.tile,benchmark,{},town,natural,async()=>true,F.forestSpec,G.chartConnectivity,G.compareChartConnectivity,regionalForestGuard,installRegionalForest);
 await apply([op(10,10),op(11,10,false)]);
 assert.equal(f.bp.editorRegionalForest['10,10'].kind,'tree');assert.equal(f.surface.regionalPassable(10,10),false);assert.equal(f.surface.regionalPassable(11,10),true);
 assert.equal(f.surface.regionalTile(10,10).naturalBorder,'forest');
});
