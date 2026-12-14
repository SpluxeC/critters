import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','hoshino-population.js','hoshino-atlas.js'])vm.runInNewContext(read(p),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),baked=JSON.parse(read('data/hoshino-world-connectors.json'));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);
root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,baked);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,introComplete:true,storyFlags:{regionalHistoryRevealed:true,eclipseIntroduced:true,eclipseOperationsComplete:true,dragonStoryComplete:true,primordialStoryComplete:true,beastStoryComplete:true,storyResolved:true},puzzles:{ruinsOpened:true,archiveOpened:true}};
const dry={...cap,waterCritter:false,saddle:false},json=JSON.stringify,key=(x,y)=>x+','+y;
const nav=()=>root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:'region',x:0,y:0},{surface:u});
const game=read('game.js'),section=(a,z)=>game.slice(game.indexOf('function '+a+'('),game.indexOf('function '+z+'('));
const actorRoot={};vm.runInNewContext(read('actor-visuals.js'),actorRoot);
const runtime=vm.runInNewContext(section('hoshinoMotionSample','hoshinoVisualPosition')+section('hoshinoHabitatRule','hoshinoGrassSpriteFrame')+';({point:hoshinoMotionPoint,reset:hoshinoMotionReset,start:hoshinoMotionStart,sample:hoshinoMotionSample,habitat:hoshinoHabitatRule,tall:hoshinoTallGrassTile})',{actorVisuals:actorRoot.CRITTERS_ACTOR_VISUALS});
const path=c=>[...c.inside.map(({x,y})=>({map:c.placeId,x,y})),...baked.plans.find(p=>p.id===c.id).tiles.map(q=>({map:'region',...q}))];
test('11.23.6 approved layouts: walk every connector in both directions with dry party and real actor collision',()=>{
 const n=nav();root.CRITTERS_HOSHINO_POPULATION.create(b,n,t);
 let moves=0,tiles=0;const used=new Set();
 for(const c of l.connections()){
  const seq=path(c);assert.ok(n.restore(seq[0],dry));assert.equal(n.transition(c.id,dry),false);
  for(const p of seq){assert.ok(n.valid(p,dry),c.id+' '+json(p));const w=u.project(p),sample=u.sample(w.x,w.y);assert.equal(json(sample.position),json(p));assert.equal(runtime.habitat(sample.tile,n.mapDetail(p.map),p.x,p.y),null);assert.equal(runtime.tall(sample.tile,n.mapDetail(p.map),p.x,p.y),false);
   if(p.map==='region'){const k=key(p.x,p.y);assert.ok(!used.has(k));used.add(k);tiles++;assert.ok(sample.tile.connectorIds.includes(c.id));}
  }
  for(const seq2 of [seq.slice(1),seq.slice(0,-1).reverse()])for(const p of seq2){const a=u.project(n.position()),z=u.project(p);assert.ok(n.step(z.x-a.x,z.y-a.y,dry),c.id+' '+json(p));assert.equal(json(n.position()),json(p));moves++;}
 }
 assert.equal(l.connections().length,30);assert.equal(tiles,3118);assert.equal(moves,6256);
});
test('11.23.6 every chart tile projects exactly and only registered perimeter edges permit crossing',()=>{
 const n=nav(),edges=new Set(u.seamLanes().map(c=>key(c.exterior.x,c.exterior.y)+'>'+c.placeId+':'+key(c.local.x,c.local.y)));
 let tiles=0,perimeter=0,open=0;
 for(const c of l.charts()){
  for(let y=0;y<c.h;y++)for(let x=0;x<c.w;x++){const p={map:c.id,x,y},w=u.project(p);assert.equal(json(u.locate(w.x,w.y)),json(p));tiles++;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){if(x+dx>=0&&y+dy>=0&&x+dx<c.w&&y+dy<c.h)continue;
    const q=u.locate(w.x+dx,w.y+dy);assert.ok(q&&q.map==='region');perimeter++;
    const expected=edges.has(key(q.x,q.y)+'>'+c.id+':'+key(x,y));
    assert.equal(!!u.crossing(p,q,cap),expected);assert.equal(!!u.crossing(q,p,cap),expected);
    if(expected)open++;else if(n.restore(p,cap)){assert.equal(n.step(dx,dy,cap),false);assert.equal(json(n.position()),json(p));}
   }
  }
 }
 assert.equal(tiles,39064);assert.equal(open,92);assert.equal(open,edges.size);assert.ok(perimeter>2000);
});
test('11.23.6 gate requirements, seam save round trips, atlas coordinates and continuous motion',()=>{
 const n=nav(),atlas=root.CRITTERS_HOSHINO_ATLAS.create(b,t,n,s);let gated=0,checks=0;
 for(const c of l.connections()){
  const seq=path(c),a=seq[c.inside.length-1],z=seq[c.inside.length],w=u.project(a),v=u.project(z);
  for(const [from,to] of [[a,z],[z,a]]){
   assert.ok(n.restore(JSON.parse(json(from)),cap));assert.equal(json(n.position()),json(from));
   const world=u.project(from),target=u.project(to),dx=target.x-world.x,dy=target.y-world.y,state={};
   const x=atlas.point(state);assert.ok(n.step(dx,dy,cap));const y=atlas.point(state);
   assert.ok(Math.abs(y.x-x.x-100*dx/(t.width))<1e-9);assert.ok(Math.abs(y.y-x.y-100*dy/(t.height))<1e-9);
   atlas.record(state,to,from);if(to.map!=='region')assert.ok(state.hoshinoAtlas.places[to.map]);
   const p=runtime.point({surface:u},from),q=runtime.point({surface:u},to),motion=runtime.start(runtime.reset(p,0),p,q,0,100),half=runtime.sample(motion,50);
   assert.equal(p.map,'outdoor');assert.equal(q.map,'outdoor');assert.equal(half.x,(world.x+target.x)/2);assert.equal(half.y,(world.y+target.y)/2);assert.equal(half.distance,.5);
   for(const limited of [{...cap,starterReceived:false},{...cap,rivalBattleCompleted:false},...Array.from({length:8},(_,badges)=>({...cap,badges}))]){
    const allowed=c.requirements.every(r=>t.meets(r,limited));checks++;
    if(!allowed){assert.equal(u.crossing(from,to,limited),null);if(n.restore(from,limited)){assert.equal(n.step(dx,dy,limited),false);assert.equal(json(n.position()),json(from));}}
   }
  }
  if(c.requirements.length)gated++;
  assert.ok(n.restore({map:'region',...w},cap));assert.equal(json(n.position()),json(a));
 }
 assert.equal(checks,600);assert.ok(gated>0);
});
test('11.23.6 approved settlement surface retains regional route seams and cave portals',()=>{
 const outdoor=(x,y)=>l.locate(x,y)?.map==='region',step=(ax,ay,bx,by)=>outdoor(ax,ay)&&outdoor(bx,by)&&u.regionalPassable(ax,ay,cap)&&u.regionalPassable(bx,by,cap)&&t.elevationStep(u.regionalTile(ax,ay),u.regionalTile(bx,by),bx-ax,by-ay);
 let total=0,open=0,covered=0;
 for(let y=0;y<b.region.h;y++)for(let x=0;x<b.region.w;x++){const c=t.cell(x,y);if(!c.routeIds.length)continue;
  for(const [dx,dy] of [[1,0],[0,1]]){const d=t.cell(x+dx,y+dy);if(!d||!c.routeIds.some(id=>d.routeIds.includes(id)))continue;total++;let ok=false,chart=false;
   for(let i=0;i<25;i++){const ax=x*25+(dx?24:i),ay=y*25+(dy?24:i),bx=ax+dx,by=ay+dy;if(!outdoor(ax,ay)||!outdoor(bx,by)){chart=true;continue;}if(step(ax,ay,bx,by)&&step(bx,by,ax,ay)){ok=true;break;}}
   if(ok)open++;else{assert.ok(chart,'blocked route '+key(x,y));covered++;}
  }
 }
 assert.equal(b.region.routes.length,66);assert.equal(total,1611);assert.equal(open,1604);assert.equal(covered,7);
 const n=nav();let caves=0;for(const c of n.links().filter(c=>c.kind==='cave')){const p={map:'region',...c.regional},q={map:c.detailId,...c.local};assert.ok(n.restore(p,cap));assert.ok(n.transition(c.id,cap));assert.equal(json(n.position()),json(q));assert.ok(n.transition(c.id,cap));assert.equal(json(n.position()),json(p));caves++;}
 assert.equal(caves,13);
});
