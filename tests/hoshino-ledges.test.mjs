import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};
for(const n of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js'])vm.runInNewContext(read(n),{window:root});
const create=root.CRITTERS_HOSHINO_TERRAIN.create;
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,introComplete:true,storyFlags:{regionalHistoryRevealed:true,eclipseIntroduced:true,eclipseOperationsComplete:true,dragonStoryComplete:true,primordialStoryComplete:true,beastStoryComplete:true,storyResolved:true}};
const dirs={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
const m=create(b),settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,m),layout=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,m,settlements);
const baked=JSON.parse(read('data/hoshino-world-connectors.json')),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(m,layout,baked);
const tile=(x,y)=>surface.regionalTile(x,y),navAt=p=>root.CRITTERS_HOSHINO_NAVIGATION.create(b,m,settlements,{map:'region',...p},{surface});
function ledges(){
 const out=[];
 for(let cy=0;cy<b.region.h;cy++)for(let cx=0;cx<b.region.w;cx++){
  if(!m.cell(cx,cy).routeIds.length)continue;
  const ch=m.chunk(cx,cy);
  for(let i=0;i<625;i++)if(ch.ledges[i]){
   const t=tile(cx*25+i%25,cy*25+Math.floor(i/25));
   if(t.ledgeDirection&&layout.locate(t.x,t.y)?.map==='region')out.push(t);
  }
 }
 return out;
}
const all=ledges();
const points=t=>{const [dx,dy]=dirs[t.ledgeDirection];return {dx,dy,a:{x:t.x-dx,y:t.y-dy},z:{x:t.x+dx,y:t.y+dy}}};
test('11.22.4 ledges exist in all four directions and have safe local returns',()=>{
 assert.ok(all.length>0);
 assert.deepEqual([...new Set(all.map(t=>t.ledgeDirection))].sort(),['E','N','S','W']);
 for(const t of all){
  const {dx,dy,a,z}=points(t),from=tile(a.x,a.y),to=tile(z.x,z.y);
  assert.equal(t.landGrass,false);assert.equal(t.overlay,['ishimineReturn','highDrop','descentDrop'].includes(t.routeDesign)?'path':null);assert.equal(t.naturalBorder,null);
  assert.equal(m.passable(t,cap),false);
  // Only test traversal when the authored gate permits access.
  if(!surface.regionalPassable(a.x,a.y,cap)||!surface.regionalPassable(z.x,z.y,cap))continue;
  assert.equal(m.ledgeHop(from,t,to,dx,dy,cap),true);
  assert.equal(m.ledgeHop(to,t,from,-dx,-dy,cap),false);
  const queue=[z],seen=new Set([z.x+','+z.y]);let found=false;
  for(let i=0;i<queue.length;i++){
   const p=queue[i];if(p.x===a.x&&p.y===a.y){found=true;break;}
   for(const [vx,vy] of Object.values(dirs)){
    const x=p.x+vx,y=p.y+vy,k=x+','+y;
    if(seen.has(k)||Math.floor(x/25)!==t.cellX||Math.floor(y/25)!==t.cellY||!surface.regionalPassable(x,y,cap)||!m.elevationStep(tile(p.x,p.y),tile(x,y),vx,vy))continue;
    seen.add(k);queue.push({x,y});
   }
  }
  assert.ok(found,'return path '+t.x+','+t.y);
 }
});
test('11.22.4 real navigation jumps downhill only and rejects occupied or protected landings',()=>{
 for(const dir of Object.keys(dirs)){
  const t=all.find(q=>q.ledgeDirection===dir&&(()=>{const {dx,dy,a,z}=points(q);return m.ledgeHop(tile(a.x,a.y),q,tile(z.x,z.y),dx,dy,cap)})());
  assert.ok(t,dir);
  const {dx,dy,a,z}=points(t),nav=navAt(a);
  assert.equal(nav.step(dx,dy,cap,p=>p.x===z.x&&p.y===z.y),false);
  nav.setActorProvider(()=>[{id:'test',...z}]);
  assert.equal(nav.step(dx,dy,cap),false);
  nav.setActorProvider(()=>[]);
  assert.equal(nav.step(dx,dy,cap),true);
  assert.equal(nav.position().x,z.x);assert.equal(nav.position().y,z.y);
  assert.equal(nav.step(-dx,-dy,cap),false);
  assert.equal(nav.restore({map:'region',x:t.x,y:t.y},cap),false);
  assert.equal(nav.recoverNaturalBorder({map:'region',x:t.x,y:t.y},cap),true);
  const from=tile(a.x,a.y),to=tile(z.x,z.y);
  for(const bad of [{...to,naturalBorder:'forest'},{...to,terrain:'water'},{...to,connectorIds:['gate']},{...to,level:to.level+1},{...to,zone:9}]){
   assert.equal(m.ledgeHop(from,t,bad,dx,dy,cap),false);
  }
 }
});
test('11.22.4 ledges never affect protected seams, stairs or centerline',()=>{
 for(const plan of baked.plans)for(const p of plan.tiles)assert.equal(tile(p.x,p.y).ledgeDirection,null);
 for(const route of b.region.routes.filter(q=>q.type!=='tunnel'))for(const p of route.points)assert.equal(tile(p.x*25+12,p.y*25+12).ledgeDirection,null);
 for(const t of all){assert.equal(t.cutter,false);assert.equal(t.restriction,null);assert.ok(!['stairs','cliff'].includes(t.elevationKind));}
});
test('11.22.4 jump motion rises and lands and does not change normal interpolation',()=>{
 const actorRoot={};vm.runInNewContext(read('actor-visuals.js'),actorRoot);
 const source=read('game.js'),ctx=vm.createContext({actorVisuals:actorRoot.CRITTERS_ACTOR_VISUALS});
 vm.runInContext(source.slice(source.indexOf('function hoshinoMotionSample('),source.indexOf('function hoshinoMotionPoint(')),ctx);
 const from={map:'outdoor',x:10,y:10},to={map:'outdoor',x:10,y:12};
 const motion=ctx.hoshinoMotionStart(null,from,to,0,260);
 motion.hop=true;
 const middle=ctx.hoshinoMotionSample(motion,130),end=ctx.hoshinoMotionSample(motion,260);
 assert.equal(middle.y,11);assert.equal(middle.lift,18);assert.equal(middle.hop,true);
 assert.equal(end.y,12);assert.ok(end.lift<.001);assert.equal(end.hop,false);
 assert.match(source,/if\(r\.ledgeLanding\)\{if\(now>=r\.ledgeLanding\.end\)\{r\.ledgeLanding=null;finishHoshinoWalkingStep/);
 assert.match(source,/if\(hop\)\{save\(\);return;\}/);
 assert.match(source,/drawHoshinoLedge\(x\*S-ox,y\*S-oy,t\.ledgeDirection/);
});
