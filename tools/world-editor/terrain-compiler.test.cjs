'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{compile,normalizePlan,applyNativeTerrain,ANCHOR}=require('./terrain-compiler.cjs');
const op={map:'village',x:3,y:3,before:'grass',after:'road'};
function fixture(){
 const m={w:8,h:8,terrain:Array(64).fill('grass'),places:[]},blueprint={details:{village:m}},layout={charts:()=>[{id:'village'}]},surface={project:p=>({x:p.x,y:p.y}),sample:(x,y)=>({position:{map:'village',x,y},tile:m.terrain[y*8+x]}),localOverride:()=>null};
 const createNav=()=>({valid:()=>true,endpoints:()=>[]}),visualTile=(r,s)=>s.tile;
 return {m,apply:ops=>applyNativeTerrain(blueprint,{}, {},surface,layout,ops,createNav,visualTile)};
}
test('compiler deterministic and explicit source anchor',()=>{const s='function load(){\n'+ANCHOR+'\n}';const a=compile(s,[op]),b=compile(s,[op]);assert.equal(a.candidate,b.candidate);assert.notEqual(a.sourceSha256,a.candidateSha256);assert.match(a.candidate,/CRITTERS_EDITOR_TERRAIN_CANDIDATE/);assert.throws(()=>compile(a.candidate,[op]));assert.throws(()=>compile('changed',[op]));});
test('invalid, duplicate and region operations rejected',()=>{for(const v of [[],[op,op],[{...op,map:'region'}],[{...op,after:'water'}],[{...op,after:'grass'}],[{...op,asset:null}]])assert.throws(()=>normalizePlan(v));});
test('native chart terrain changes only the intended index',()=>{const f=fixture(),before=f.m.terrain.slice();f.apply([op]);before[27]='road';assert.deepEqual(f.m.terrain,before);});
test('protected or stale batch rejects atomically',()=>{const f=fixture(),before=f.m.terrain.slice();assert.throws(()=>f.apply([op,{...op,x:4,before:'stone'}]));assert.deepEqual(f.m.terrain,before);f.m.restrictions={'3,3':'land'};assert.throws(()=>f.apply([op]));assert.deepEqual(f.m.terrain,before);});
test('native candidate rolls back if postcondition fails',()=>{const f=fixture(),before=f.m.terrain.slice();const m=f.m;const surface={project:p=>p,sample:(x,y)=>({position:{map:'village',x,y},tile:m.terrain[y*8+x]}),localOverride:()=>null};assert.throws(()=>applyNativeTerrain({details:{village:m}}, {}, {},surface,{charts:()=>[{id:'village'}]},[op],()=>({valid:()=>true,endpoints:()=>[]}),(r,s)=>s.tile==='road'?'stone':s.tile));assert.deepEqual(m.terrain,before);});
