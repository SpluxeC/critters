import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const cut=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};
const c=vm.createContext({});
vm.runInContext(cut('const HOSHINO_CARDINALS=','function hoshinoGroundEdges(')+cut('function hoshinoRegionalStairArt(','function drawHoshino(){'),c);
test('regional plateau tiles are not drawn as endless stairs; actual height-change edges retain directed treads',()=>{
 const t={elevationKind:'stairs',level:2,cellX:4,cellY:5,direction:'N'},low={...t,level:1,cellY:6,elevationKind:'high'},high={...t,level:3,cellX:5,elevationKind:'high'};
 const terrain={passable:()=>true,elevationStep:()=>true};
 assert.equal(c.hoshinoRegionalStairArt(t,[t,t,t,t],terrain,{}).elevationKind,'high');
 assert.equal(c.hoshinoRegionalStairArt(t,[t,t,low,t],terrain,{}).direction,'N');
 assert.equal(c.hoshinoRegionalStairArt(t,[t,high,t,t],terrain,{}).direction,'E');
 assert.equal(c.hoshinoRegionalStairArt(t,[t,high,t,t],{...terrain,elevationStep:()=>false},{}).elevationKind,'high');
 assert.equal(c.hoshinoRegionalStairArt(t,[t,high,t,t],{...terrain,passable:q=>q!==high},{}).elevationKind,'high');
 assert.equal(t.elevationKind,'stairs');
});
test('all grass blade rectangles remain native-tile bounded and root heights vary',()=>{
 const calls=[],ctx={fillRect:(...args)=>calls.push(args)},g=vm.createContext({ctx,naturalSeed:(x,y)=>(Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0});
 vm.runInContext(cut('function hoshinoGrassBlades(','function drawHoshinoGroundTuft('),g);
 const bases=new Set();
 for(let y=-5;y<10;y++)for(let x=-5;x<10;x++)for(const front of [false,true]){
  calls.length=0;for(const b of g.hoshinoGrassBlades(x,y,front))bases.add(b.base);
  g.drawHoshinoTallGrass(x,y,0,0,front);
  for(const [px,py,w,h] of calls)assert.ok(px>=0&&py>=0&&w>0&&h>0&&px+w<=32&&py+h<=32);
 }
 assert.ok(bases.size>=18);
});
