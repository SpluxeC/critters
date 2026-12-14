import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const start=game.indexOf('const HOSHINO_CLIFF_ATLAS='),end=game.indexOf('function drawHoshinoNaturalCliff',start);
const code=game.slice(start,end);
const calls=[],im={naturalWidth:128,naturalHeight:192};
let level=0;
const ctx={save(){level++},restore(){level--},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},translate(){},rotate(a){calls.push(['rotate',a])},drawImage(...a){calls.push(['image',...a.slice(1)])}};
const build=(load=()=>im)=>new Function('uploadedArt','ctx',code+';return {hoshinoCliffFrame,hoshinoCliffBiome,hoshinoCliffEdgePlan,drawHoshinoCliffSprites}')(load,ctx);
const api=build();
test('six biomes have distinct frames for all four pieces',()=>{
 const frames=new Set();
 for(const biome of ['grass','forest','mountain','snow','volcanic','desert'])for(const p of ['rim','face','ledge','stairs']){
  const f=api.hoshinoCliffFrame(biome,p);assert.equal(f.sw,32);assert.equal(f.sh,32);
  assert.ok(f.sx>=0&&f.sy>=0&&f.sx+32<=128&&f.sy+32<=192);frames.add(f.sx+','+f.sy);
 }
 assert.equal(frames.size,24);
 assert.equal(api.hoshinoCliffBiome('rock'),'mountain');assert.equal(api.hoshinoCliffBiome('swamp'),'forest');assert.equal(api.hoshinoCliffBiome('beach'),'desert');
});
test('all 16 neighbor masks draw only exposed boundaries',()=>{
 for(let m=0;m<16;m++){
  const joins=Array.from({length:4},(_,i)=>Boolean(m&(1<<i))),edges=api.hoshinoCliffEdgePlan(joins);
  assert.equal(edges.length,joins.filter(v=>!v).length);
  for(const e of edges){assert.equal(joins[e.side],false);assert.ok(e.points.flat().every(p=>p>=0&&p<=32));}
  calls.length=0;assert.ok(api.drawHoshinoCliffSprites('natural',null,0,0,joins,'grass'));
  assert.equal(calls.filter(a=>a[0]==='image').length,edges.length*2);assert.equal(level,0);
 }
});
test('solid cliff has one continuous face when all neighbors join',()=>{
 calls.length=0;api.drawHoshinoCliffSprites('cliff','N',0,0,[true,true,true,true],'mountain');
 assert.equal(calls.filter(a=>a[0]==='image').length,1);assert.equal(calls[0][1],32);assert.equal(level,0);
});
test('stairs preserve all four orientations and do not draw rails at joins',()=>{
 for(const d of ['N','E','S','W']){
  calls.length=0;api.drawHoshinoCliffSprites('stairs',d,0,0,[true,true,true,true],'snow');
  assert.equal(calls.filter(a=>a[0]==='image').length,1);assert.equal(calls.find(a=>a[0]==='image')[1],99);assert.equal(level,0);
  calls.length=0;api.drawHoshinoCliffSprites('stairs',d,0,0,[false,false,false,false],'snow');
  assert.equal(calls.filter(a=>a[0]==='image').length,3);
 }
});
test('ledge direction selects one dedicated sprite, not an elevation tile',()=>{
 for(const d of ['N','E','S','W']){
  calls.length=0;api.drawHoshinoCliffSprites('ledge',d,0,0,[true,true,true,true],'volcanic');
  assert.equal(calls.filter(a=>a[0]==='image').length,1);assert.equal(calls.find(a=>a[0]==='image')[1],66);assert.equal(level,0);
 }
});
test('missing or invalid atlas retains existing rendering fallback',()=>{
 assert.equal(build(()=>null).drawHoshinoCliffSprites('natural',null,0,0,[],'grass'),false);
 assert.equal(build(()=>({naturalWidth:32,naturalHeight:32})).drawHoshinoCliffSprites('cliff','N',0,0,[],'grass'),false);
});
test('committed sprite atlas has the correct WebP dimensions',()=>{
 const a=readFileSync(new URL('../assets/hoshino-cliff-art/v1/cliff-atlas.webp',import.meta.url));
 assert.equal(a.toString('ascii',0,4),'RIFF');assert.equal(a.toString('ascii',8,12),'WEBP');assert.equal(a.toString('ascii',12,16),'VP8X');assert.equal(a.readUIntLE(24,3)+1,128);assert.equal(a.readUIntLE(27,3)+1,192);
});
