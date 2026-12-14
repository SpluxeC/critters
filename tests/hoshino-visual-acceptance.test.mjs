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
test('all published grass frames stay within the dedicated source atlas and native destination tile',()=>{
 const calls=[],ctx={save(){},restore(){},drawImage(...args){calls.push(args)}};
 class Image{constructor(){this.complete=true;this.naturalWidth=384;this.naturalHeight=192;}}
 const g=vm.createContext({ctx,Image,naturalSeed:(x,y)=>(Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0});
 vm.runInContext(cut('function hoshinoGrassSpriteFrame(','function hoshinoEncounterZone('),g);
 const seen=new Set();
 for(let y=-5;y<10;y++)for(let x=-5;x<10;x++)for(const front of [false,true])for(const cold of [false,true])for(const dry of [false,true])for(const sway of [-1,0,1]){
  for(const effect of [null,{strength:1,footX:4},{strength:.66,footX:16},{strength:.34,footX:28}]){
   calls.length=0;assert(g.drawHoshinoTallGrass(x,y,0,0,front,cold,dry,effect,sway));assert.equal(calls.length,1);
   const [,u,v,w,h,dx,dy,dw,dh]=calls[0];assert(u>=0&&v>=0&&u+w<=384&&v+h<=192);
   assert.equal(v>=96,front);assert.deepEqual([w,h,dx,dy,dw,dh],[32,32,0,0,32,32]);seen.add(u+','+v);
  }
 }
 assert.ok(seen.size>=30);
 for(const biome of ['green','cold','dry']){const p=readFileSync(new URL('../assets/tall-grass-hd/'+biome+'.png',import.meta.url));assert.equal(p.readUInt32BE(16),384);assert.equal(p.readUInt32BE(20),192);}
});
