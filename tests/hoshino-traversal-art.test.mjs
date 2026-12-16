import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const code=game.slice(game.indexOf('const HOSHINO_CLIFF_ATLAS='),game.indexOf('function drawHoshinoNaturalCliff'));
const terrainCode=readFileSync(new URL('../hoshino-terrain.js',import.meta.url),'utf8');
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const api=new Function('uploadedArt','ctx',code+';return {hoshinoTraversalSpritePlan,hoshinoLedgeJoins}')(()=>null,{});
const dirs={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
test('stair and ledge direction follows the authored uphill and downhill axes',()=>{
 for(const [d,[dx,dy]] of Object.entries(dirs)){
  for(const k of ['stairs','ledge']){
   const p=api.hoshinoTraversalSpritePlan(k,d,[true,true,true,true]),v=k==='stairs'?-1:1;
   assert.equal(Math.round(-v*Math.sin(p.turn))||0,dx);
   assert.equal(Math.round(v*Math.cos(p.turn))||0,dy);
   assert.equal(p.w,32);assert.equal(p.left,0);assert.equal(p.right,0);
  }
 }
});
test('lateral world joins remove only the corresponding local edge trim',()=>{
 const expected={N:[3,1],E:[0,2],S:[1,3],W:[2,0]};
 for(const d of Object.keys(dirs))for(const k of ['stairs','ledge']){
  const sides=k==='stairs'?expected[d]:expected[d].slice().reverse();
  for(let i=0;i<4;i++){
   const mask=[false,false,false,false];mask[i]=true;
   const p=api.hoshinoTraversalSpritePlan(k,d,mask);
   assert.equal(p.left===0,i===sides[0]);assert.equal(p.right===0,i===sides[1]);
   assert.equal(p.w+p.left+p.right,32);
  }
 }
});
test('ledge segments join only across compatible lateral neighbors',()=>{
 const tile={terrain:'grass',level:2,ledgeDirection:'E'};
 const neighbors=[{...tile},{...tile},{...tile,terrain:'snow'},{...tile}];
 assert.deepEqual(api.hoshinoLedgeJoins(tile,neighbors),[true,false,false,false]);
 assert.deepEqual(api.hoshinoLedgeJoins(tile,[{...tile,level:1},null,{...tile,ledgeDirection:'W'},null]),[false,false,false,false]);
});
test('path overlays cannot hide a rendered ledge',()=>{
 const start=game.indexOf('const benchmark=window.CRITTERS_DECOR_BENCHMARK'),end=game.indexOf('const expandedScope=',start);
 const loop=game.slice(start,end);
 assert.ok(loop.indexOf('if(t.ledgeDirection)')>=0);
 const overlay=loop.indexOf("if(typeof t==='object'&&t.overlay");
 assert.ok(overlay>loop.indexOf('drawHoshinoLedge('));
 assert.match(loop.slice(overlay),/t\.overlay[^\n]*continue;/);
});
const win={};new Function('window',terrainCode)(win);
const terrain=win.CRITTERS_HOSHINO_TERRAIN.create(blueprint);
const cap={badges:8,introComplete:true,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,storyFlags:{},puzzles:{}};
test('all four stair directions allow a single-level rise and return but reject wrong direction and two-level jumps',()=>{
 for(const [d,[dx,dy]] of Object.entries(dirs)){
  const a={level:0,kind:'stairs',direction:d},b={level:1,kind:'high'};
  assert.ok(terrain.elevationStep(a,b,dx,dy));assert.ok(terrain.elevationStep(b,a,-dx,-dy));
  assert.equal(terrain.elevationStep(a,b,-dy,dx),false);assert.equal(terrain.elevationStep(a,{...b,level:2},dx,dy),false);
 }
});
test('actual Route 27, 33 and 37 path ledges permit only downhill hopping',()=>{
 const keys=new Set();for(const r of blueprint.region.routes.filter(r=>['Route 27','Route 33','Route 37'].includes(r.name))){
  for(let i=1;i<r.points.length;i++){let {x,y}=r.points[i-1],p=r.points[i];keys.add(x+','+y);
   while(x!==p.x||y!==p.y){if(x!==p.x)x+=Math.sign(p.x-x);else y+=Math.sign(p.y-y);keys.add(x+','+y);}
  }
 }
 let checked=0;
 for(const key of keys){const [cx,cy]=key.split(',').map(Number);
  for(let y=0;y<25;y++)for(let x=0;x<25;x++){
   const m=terrain.tile(cx*25+x,cy*25+y);if(!m?.ledgeDirection||m.overlay!=='path')continue;
   const [dx,dy]=dirs[m.ledgeDirection],a=terrain.tile(m.x-dx,m.y-dy),b=terrain.tile(m.x+dx,m.y+dy);
   assert.ok(terrain.ledgeHop(a,m,b,dx,dy,cap));assert.equal(terrain.ledgeHop(b,m,a,-dx,-dy,cap),false);
   assert.equal(terrain.ledgeHop(a,m,b,-dy,dx,cap),false);checked++;
  }
 }
 assert.ok(checked>=48);
});
