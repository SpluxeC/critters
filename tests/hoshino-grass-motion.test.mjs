import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const first=game.indexOf('function hoshinoGrassBlades('),last=game.indexOf('function drawHoshinoGroundTuft(',first);
assert.ok(first>=0&&last>first);
const calls=[],ctx={fillRect:(...args)=>calls.push([ctx.fillStyle,...args])};
const c=vm.createContext({ctx,S:32});
vm.runInContext('function naturalSeed(x,y){return ((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)}\n'+game.slice(first,last),c);
const v=(x,y,moving=true,map='outdoor',hop=false)=>({map,x,y,moving,hop});
const draw=(effect,fg=false,cold=false,dry=false)=>{
 calls.length=0;c.drawHoshinoTallGrass(0,0,0,0,fg,cold,dry,effect);return calls.slice();
};
test('grass bends only close to interpolated moving feet and springs back after passage',()=>{
 const r={};let at=c.hoshinoGrassMotion(r,v(2,3),100,false);
 assert.equal(at(2,3).strength,1);assert.equal(at(4,3),null);
 at=c.hoshinoGrassMotion(r,v(2.6,3),160,false);
 assert.ok(at(2,3).strength<1);assert.ok(at(3,3).strength>0);
 at=c.hoshinoGrassMotion(r,v(3.2,3),220,false);
 const settling=at(2,3);assert.ok(settling&&settling.strength>0&&settling.strength<1);
 at=c.hoshinoGrassMotion(r,v(3.2,3,false),300,false);
 assert.ok(at(2,3).strength<settling.strength);assert.ok(at(3,3).strength>0);
 at=c.hoshinoGrassMotion(r,v(3.2,3,false),600,false);
 assert.equal(at(2,3),null);assert.equal(at(3,3),null);
});
test('a completed footstep presses its destination even when intermediate animation frames are skipped',()=>{
 const r={};let at=c.hoshinoGrassMotion(r,{...v(2,3,false),distance:0},100,false);assert.equal(at(2,3),null);
 at=c.hoshinoGrassMotion(r,{...v(3,3,false),distance:1},260,false);assert.equal(at(3,3).strength,1);
 at=c.hoshinoGrassMotion(r,{...v(3,3,false),distance:1},350,false);assert.ok(at(3,3).strength<1);
 at=c.hoshinoGrassMotion(r,{...v(4,3,false),distance:2},750,false);assert.equal(at(4,3).strength,1);assert.equal(at(3,3),null); // an arrival still presses after a slow frame, without old residue
 at=c.hoshinoGrassMotion(r,{...v(5,3,false),distance:0},760,false);assert.equal(at(5,3),null); // same-map snap, not a walk
});
test('grass reaction stays transient, respects reduced motion and clears on interior transition, teleport and frame gap',()=>{
 const r={};let at=c.hoshinoGrassMotion(r,v(2,3),100,false);assert.ok(at(2,3));
 at=c.hoshinoGrassMotion(r,v(2,3),120,true);assert.equal(at(2,3),null);
 at=c.hoshinoGrassMotion(r,v(2,3),140,false);assert.ok(at(2,3));
 at=c.hoshinoGrassMotion(r,v(2,3,false,'interior:home'),160,false);assert.equal(at(2,3),null);
 at=c.hoshinoGrassMotion(r,v(2,3,true,'outdoor',true),180,false);assert.equal(at(2,3),null);
 at=c.hoshinoGrassMotion(r,v(2,3),200,false);assert.ok(at(2,3));
 at=c.hoshinoGrassMotion(r,v(15,15),220,false);assert.equal(at(2,3),null);assert.ok(at(15,15));
 at=c.hoshinoGrassMotion(r,v(15,15,false),1000,false);assert.equal(at(15,15),null);
 assert.equal(JSON.stringify(r).includes('hoshinoPosition'),false);
});
test('bending changes both real foreground and background blade pixels without painting beyond a tile',()=>{
 for(const fg of [false,true])for(const [cold,dry] of [[false,false],[true,false],[false,true]]){
  const idle=draw(null,fg,cold,dry),pressed=draw({strength:1,footX:16},fg,cold,dry),partial=draw({strength:.5,footX:16},fg,cold,dry);
  assert.notDeepEqual(pressed,idle);assert.notDeepEqual(partial,pressed);assert.notDeepEqual(partial,idle);
  assert.deepEqual(draw({strength:0,footX:16},fg,cold,dry),idle);
  for(const footX of [-16,0,16,32,48])for(const [,x,y,w,h] of draw({strength:1,footX},fg,cold,dry))assert.ok([x,y,w,h].every(Number.isInteger)&&x>=0&&x+w<=32&&y>=0&&y+h<=32&&w>0&&h>0);
 }
});
test('native Hoshino renderer computes contact only on visible eligible encounter grass and preserves both depth passes',()=>{
 const body=game.slice(game.indexOf('function drawHoshino(){'),game.indexOf('\nfunction draw(){',game.indexOf('function drawHoshino(){')));
 assert.match(body,/hoshinoGrassMotion\(hoshinoRuntime,v,ambientNow,ambientStill\)/);
 assert.match(body,/hoshinoTallGrassTile\(t,local,q\.x,q\.y\)/);
 assert.match(body,/const grassEffect=grassContact\(x,y\)/);
 assert.match(body,/drawHoshinoTallGrass\(x,y,sx,sy,false,cold,dry,grassEffect\)/);
 assert.match(body,/drawHoshinoTallGrass\(x,y,sx,sy,true,cold,dry,grassEffect\)/);
});
