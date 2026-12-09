import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),game=read('game.js');
const slice=(a,b)=>{const x=game.indexOf(a),y=game.indexOf(b,x);assert.ok(x>=0&&y>x);return game.slice(x,y);};
function harness(){
 const pixels=new Map(),calls=[],ctx={fillRect(x,y,w,h){calls.push([x,y,w,h,ctx.fillStyle]);for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixels.set(i+','+j,ctx.fillStyle);}};
 const c=vm.createContext({ctx,S:32,hoshinoPixelBox:(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}});
 vm.runInContext(slice('function hoshinoElevationPalette(','function drawHoshinoGenericNpc('),c);
 vm.runInContext(slice('function hoshinoVisualKind(','function hoshinoGroundAsset('),c);
 vm.runInContext(slice('function hoshinoSurfaceKey(','function hoshinoGroundSurface('),c);
 vm.runInContext(slice('const HOSHINO_CARDINALS=','function drawHoshinoGround('),c);
 return {c,pixels,calls,ctx};
}
test('all four uphill stair directions have full shared tread joins without internal gutters',()=>{
 const {c,pixels,calls}=harness();
 for(const dir of ['N','E','S','W']){
  const e={kind:'stairs',direction:dir,level:1},vertical=dir==='N'||dir==='S',a=vertical?[null,e,null,null]:[null,null,e,null],b=vertical?[null,null,null,e]:[e,null,null,null];
  pixels.clear();calls.length=0;c.drawHoshinoElevationArt('stairs',dir,0,0,c.hoshinoElevationJoins(e,a));c.drawHoshinoElevationArt('stairs',dir,vertical?32:0,vertical?0:32,c.hoshinoElevationJoins(e,b));
  for(let i=0;i<32;i++){const left=vertical?pixels.get('31,'+i):pixels.get(i+',31'),right=vertical?pixels.get('32,'+i):pixels.get(i+',32');assert.equal(left,right,dir);assert.notEqual(left,'#665e55');}
  for(const [x,y,w,h] of calls)assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&w>0&&h>0);
  const opposite={...e,direction:dir==='N'?'S':'N'};assert.equal(c.hoshinoElevationJoins(e,[opposite])[0],false);
 }
});
test('cliff cells cover blocked terrain and remove outlines from shared edges',()=>{
 const {c,pixels}=harness(),e={kind:'cliff',direction:'N'};
 c.drawHoshinoElevationArt('cliff','N',0,0,c.hoshinoElevationJoins(e,[null,e,null,null]),0,0);
 c.drawHoshinoElevationArt('cliff','N',32,0,c.hoshinoElevationJoins(e,[null,null,null,e]),1,0);
 assert.equal(pixels.size,64*32);for(let y=3;y<29;y++){assert.notEqual(pixels.get('31,'+y),'#615b51');assert.notEqual(pixels.get('32,'+y),'#b1a18a');}
});
test('bridge edges follow water only; deck junctions and land approaches remain open',()=>{
 const {c,calls,ctx}=harness();const nav={tile:(x,y)=>x===0&&y!==0?'water':x===1?'bridge':'path'};
 c.drawHoshinoBridgeEdges(nav,0,0,0,0,ctx);assert.equal(calls.length,4);
 for(const [x,y,w,h] of calls){assert.equal(x,0);assert.equal(w,32);assert.ok(y+h<=3||y>=29);}
 calls.length=0;c.drawHoshinoBridgeEdges({tile:()=> 'bridge'},0,0,0,0,ctx);assert.equal(calls.length,0);
});
test('shoreline profiles are integer-pixel, continuous across tile boundaries, and clipped',()=>{
 const {c,pixels,calls,ctx}=harness();
 for(let side=0;side<4;side++){pixels.clear();calls.length=0;c.hoshinoEdgeBand(ctx,side,-1,-1,0,0,['a','b','c','d']);
 for(const [x,y,w,h] of calls)assert.ok(x>=0&&y>=0&&x+w<=32&&y+h<=32&&[x,y,w,h].every(Number.isInteger));}
 pixels.clear();c.hoshinoEdgeBand(ctx,0,-1,0,0,0,['a','b','c','d']);c.hoshinoEdgeBand(ctx,0,0,0,32,0,['a','b','c','d']);
 for(let y=0;y<4;y++)assert.equal(pixels.get('31,'+y),pixels.get('32,'+y));
 assert.doesNotMatch(slice('function drawHoshinoGround(','function hoshinoOutdoorTile('),/createLinearGradient/);
});
test('native elevation art is not hidden by a path overlay',()=>{
 const body=slice('function drawHoshino(){','\nfunction draw(){');
 assert.match(body,/if\(elevationKind==='stairs'\|\|elevationKind==='cliff'\|\|/);assert.match(body,/artNeighbors,x,y,typeof t/);
});

test('actual Hoshino chart seams and four pier cells render from authoritative projected neighbors',async()=>{
 await import('../hoshino-terrain.js');await import('../hoshino-settlements.js');await import('../hoshino-world-layout.js');await import('../hoshino-world-surface.js');
 const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),baked=JSON.parse(read('data/hoshino-world-connectors.json'));
 const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(b),settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(b,terrain),layout=globalThis.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,terrain,settlements),surface=globalThis.CRITTERS_HOSHINO_WORLD_SURFACE.create(terrain,layout,baked);
 const {c,calls,ctx}=harness(),nav={tile:(x,y)=>surface.sample(x,y)?.tile};
 let piers=0,seams=0;
 for(const conn of layout.connections()){
  const p=conn.inside.at(-1),a=layout.project({map:conn.placeId,x:p.x,y:p.y}),z=conn.exterior;
  assert.equal(Math.abs(a.x-z.x)+Math.abs(a.y-z.y),1);assert.equal(surface.sample(a.x,a.y).position.map,conn.placeId);assert.equal(surface.sample(z.x,z.y).position.map,'region');
  for(const q of [a,z]){const kind=c.hoshinoVisualKind(nav.tile(q.x,q.y));assert.ok(kind);
   const edges=c.hoshinoGroundEdges(nav,kind,q.x,q.y);assert.equal(edges.length,4);
   if(kind==='bridge'){calls.length=0;c.drawHoshinoBridgeEdges(nav,q.x,q.y,0,0,ctx);const water=[[0,-1],[1,0],[0,1],[-1,0]].filter(([dx,dy])=>c.hoshinoVisualKind(nav.tile(q.x+dx,q.y+dy))==='water').length;assert.equal(calls.length,water*2);}
  }
  seams++;
  for(const q of conn.inside){if(!surface.localOverride(conn.placeId,q.x,q.y)?.pier)continue;piers++;const w=layout.project({map:conn.placeId,x:q.x,y:q.y});assert.equal(c.hoshinoVisualKind(nav.tile(w.x,w.y)),'bridge');calls.length=0;c.drawHoshinoBridgeEdges(nav,w.x,w.y,0,0,ctx);for(const [x,y,width,height] of calls)assert.ok(x>=0&&y>=0&&x+width<=32&&y+height<=32);}
 }
 assert.equal(seams,30);assert.equal(piers,4);
});
test('all authored elevation directions produce bounded native art and neighboring stairs share treads',()=>{
 const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),{c,calls,pixels}=harness(),dirs=new Set();let stairs=0,cliffs=0,joined=0;
 for(const m of [b.region,...Object.values(b.details)])for(const [key,e] of Object.entries(m.elevation||{})){
  if(!['cliff','stairs'].includes(e.kind))continue;const [x,y]=key.split(',').map(Number),neighbors=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>m.elevation[(x+dx)+','+(y+dy)]||null),joins=c.hoshinoElevationJoins(e,neighbors);
  calls.length=0;pixels.clear();c.drawHoshinoElevationArt(e.kind,e.direction,0,0,joins,x,y);
  assert.equal(pixels.size,1024,key);for(const [px,py,w,h] of calls)assert.ok(px>=0&&py>=0&&px+w<=32&&py+h<=32,key);
  if(e.kind==='stairs'){stairs++;dirs.add(e.direction);const vertical=e.direction==='N'||e.direction==='S';if(joins[vertical?1:2])joined++;}
  else cliffs++;
 }
 assert.equal(stairs,80);assert.equal(cliffs,962);assert.deepEqual([...dirs].sort(),['E','N','S','W']);assert.ok(joined>0);
});
