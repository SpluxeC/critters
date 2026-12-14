import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const sandbox={module:{exports:{}}};
runInNewContext(readFileSync(new URL('../hoshino-environment-art.js',import.meta.url),'utf8'),sandbox);
const art=sandbox.module.exports;
const card=[[0,-1],[1,0],[0,1],[-1,0]];
const neighbor=(base,dx,dy,adj)=>(x,y)=>x===dx&&y===dy?adj:base;
test('grass verges extend into every other natural outdoor material in all directions',()=>{
 for(const kind of ['forest','snow','rice','swamp','desert','sand','beach','rock','mountain','volcanic']){
  for(const [dx,dy] of card){
   const marks=art.edgeMarks(kind,-7,11,neighbor(kind,dx,dy,'grass'));
   assert.ok(marks.length>=16,kind);
   assert.ok(marks.some(m=>m[4]===art.materialPalette('grass')[0]));
   for(const [x,y,w,h] of marks){
    assert.ok(x>=0&&y>=0&&x+w<=32&&y+h<=32);
    assert.ok(dx===1?x>=24:dx===-1?x+w<=8:dy===1?y>=24:y+h<=8);
   }
   assert.equal(art.edgeMarks('grass',-7+dx,11+dy,neighbor('grass',-dx,-dy,kind)).length,0);
  }
 }
});
test('path-to-paving boundaries are irregular and owned only by the path',()=>{
 for(const paving of ['road','stone','plaza']){
  const marks=art.edgeMarks('path',-3,8,neighbor('path',0,1,paving));
  assert.ok(marks.length>=16);
  assert.ok(new Set(marks.filter(m=>m[4]===art.materialPalette(paving)[0]).map(m=>m[3])).size>1);
  assert.equal(art.edgeMarks(paving,-3,9,neighbor(paving,0,-1,'path')).length,0);
 }
});
test('existing path and hard-surface verges remain enabled',()=>{
 for(const kind of ['path','road','stone','plaza']){
  const marks=art.edgeMarks(kind,1,2,neighbor(kind,0,-1,'grass'));
  assert.ok(marks.length>=16);
 }
});
test('material aliases, water, bridges and indoor materials do not gain seams',()=>{
 for(const [a,b] of [['grass','yard'],['yard','grass'],['road','stone'],['sand','beach'],['path','water'],['grass','water'],['path','bridge'],['path','floor'],['grass','wall'],['path','wood'],['grass','door']]){
  assert.equal(art.edgeMarks(a,1,2,()=>b).length,0,a+'/'+b);
 }
});
test('diagonal corners are softened only with a connected receiving material',()=>{
 for(const [kind,adj] of [['snow','grass'],['path','plaza'],['path','grass']]){
  const corner=(x,y)=>x===-1&&y===-1?adj:kind;
  const marks=art.edgeMarks(kind,2,3,corner);
  assert.equal(marks.length,3);
  assert.equal(art.edgeMarks(kind,2,3,(x,y)=>x===-1&&y===0?'water':corner(x,y)).length,0);
 }
});
test('world profile is deterministic and continuous across tile boundaries',()=>{
 const depths=[];
 for(let x=-3;x<=3;x++){
  const n=neighbor('sand',0,-1,'grass'),marks=art.edgeMarks('sand',x,5,n);
  assert.equal(JSON.stringify(marks),JSON.stringify(art.edgeMarks('sand',x,5,n)));
  const d=marks.filter(m=>m[4]===art.materialPalette('grass')[0]).map(m=>m[3]);
  assert.equal(d.length,16);
  for(let i=0;i<16;i++)assert.equal(d[i],art.edgeDepth(x*32+i*2,5*32,false));
  depths.push(...d);
 }
 for(let i=1;i<depths.length;i++)assert.ok(Math.abs(depths[i]-depths[i-1])<=2);
});
