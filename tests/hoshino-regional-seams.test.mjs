import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};
for(const file of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js'])vm.runInNewContext(read(file),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),baked=JSON.parse(read('data/hoshino-world-connectors.json'));
const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,baked);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true};
const home=b.region.places.find(p=>p.type==='start'),initial={map:home.id,x:8,y:6};
const makeNav=()=>root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,initial,{surface:u});
const cells=[],cardinal=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+','+y;
for(let y=0;y<b.region.h;y++)for(let x=0;x<b.region.w;x++){const c=t.cell(x,y);if(c.routeIds.length)cells.push(c);}
const outdoor=(x,y)=>l.locate(x,y)?.map==='region';
const step=(ax,ay,bx,by)=>outdoor(ax,ay)&&outdoor(bx,by)&&u.regionalPassable(ax,ay,cap)&&u.regionalPassable(bx,by,cap)&&t.elevationStep(u.regionalTile(ax,ay),u.regionalTile(bx,by),bx-ax,by-ay);
test('11.22.14 all shared route seams have bidirectional outdoor crossings or chart overlap',()=>{
 let total=0,open=0,chart=0,corrected=0;
 assert.equal(b.region.routes.length,66);assert.equal(cells.length,1638);
 for(const c of cells){
  const {x,y}=c;
  if(c.elevationKind==='stairs'&&c.direction!==c.authoredElevation?.direction)corrected++;
  for(const [dx,dy] of [[1,0],[0,1]]){
   const n=t.cell(x+dx,y+dy);if(!n||!c.routeIds.some(id=>n.routeIds.includes(id)))continue;
   total++;let crossing=false,covered=false;
   for(let i=0;i<25;i++){
    const ax=x*25+(dx?24:i),ay=y*25+(dy?24:i),bx=ax+dx,by=ay+dy;
    if(!outdoor(ax,ay)||!outdoor(bx,by)){covered=true;continue;}
    if(step(ax,ay,bx,by)&&step(bx,by,ax,ay))crossing=true;
   }
   if(crossing)open++;else{assert.ok(covered,'blocked seam '+key(x,y)+' '+dx+','+dy);chart++;}
  }
 }
 assert.equal(total,1611);assert.equal(open,1604);assert.equal(chart,7);assert.equal(corrected,26);
 // A synthetic unrelated elevation transition still requires the authored stair direction.
 assert.equal(t.elevationStep({level:0,cellX:0,cellY:0},{level:1,cellX:1,cellY:0,elevationKind:'stairs',direction:'E',authoredElevation:{direction:'W'}},1,0),false);
 assert.equal(t.elevationStep({level:0},{level:2,kind:'stairs',direction:'E'},1,0),false);
});
test('11.22.14 all 30 chart connectors cross both ways and enforce baked requirements',()=>{
 const nav=makeNav();let count=0;
 for(const q of l.connections()){
  const a=q.inside.at(-1),p={map:q.placeId,x:a.x,y:a.y},z={map:'region',...q.exterior},plan=baked.plans.find(a=>a.id===q.id);
  assert.ok(u.crossing(p,z,cap));assert.ok(u.crossing(z,p,cap));count++;
  const w=l.project(p),dx=z.x-w.x,dy=z.y-w.y;
  assert.ok(nav.restore(p,cap));assert.ok(nav.step(dx,dy,cap));assert.deepEqual({...nav.position()},{...z});
  assert.ok(nav.step(-dx,-dy,cap));assert.deepEqual({...nav.position()},{...p});
  for(const requirement of plan.requirements){
   if(!t.meets(requirement,{badges:0}))assert.equal(u.crossing(p,z,{badges:0}),null);
  }
  const wrong={...z,x:z.x+1,y:z.y+1};assert.equal(u.crossing(p,wrong,cap),null);
 }
 assert.equal(count,30);
});
test('11.22.14 collision matches all visible route borders and ledges with walking returns',()=>{
 let ledges=0,borders=0,grass=0;
 for(const {x,y} of cells){
  const ch=t.chunk(x,y);
  for(let i=0;i<625;i++){
   const tx=x*25+i%25,ty=y*25+Math.floor(i/25);if(!outdoor(tx,ty))continue;
   const q=u.regionalTile(tx,ty);
   if(q.naturalBorder){borders++;assert.equal(u.regionalPassable(tx,ty,cap),false);assert.equal(q.landGrass,false);}
   if(q.landGrass){grass++;assert.ok(!q.overlay&&!q.naturalBorder&&!q.ledgeDirection);assert.equal(q.encounter,'land');}
   if(!q.ledgeDirection)continue;
   ledges++;assert.equal(u.regionalPassable(tx,ty,cap),false);
   const [dx,dy]=({N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]})[q.ledgeDirection],a=u.regionalTile(tx-dx,ty-dy),z=u.regionalTile(tx+dx,ty+dy);
   assert.ok(t.ledgeHop(a,q,z,dx,dy,cap));assert.equal(t.ledgeHop(z,q,a,-dx,-dy,cap),false);
   if(q.zone>0)assert.equal(t.ledgeHop(a,q,z,dx,dy,{...cap,badges:q.zone-1}),false);
   const seen=new Set([key(a.x,a.y)]),queue=[a];
   for(let j=0;j<queue.length&&!seen.has(key(z.x,z.y));j++)for(const [ux,uy] of cardinal){
    const p=queue[j],nx=p.x+ux,ny=p.y+uy,k=key(nx,ny);
    if(Math.floor(nx/25)!==x||Math.floor(ny/25)!==y||seen.has(k)||!step(p.x,p.y,nx,ny))continue;
    seen.add(k);queue.push({x:nx,y:ny});
   }
   assert.ok(seen.has(key(z.x,z.y)));
  }
 }
 assert.equal(ledges,252);assert.equal(borders,481432);assert.equal(grass,34804);
});
test('11.22.14 route save restoration and border recovery stay within legal cells',()=>{
 const nav=makeNav();let valid=0,recovered=0,rejected=0;
 for(const c of cells){
  const {x,y}=c;let checked=false,restored=false;
  for(let i=0;i<625&&(!checked||!restored);i++){
   const tx=x*25+i%25,ty=y*25+Math.floor(i/25),p={map:'region',x:tx,y:ty};if(!outdoor(tx,ty))continue;
   const q=u.regionalTile(tx,ty);
   if(!restored&&nav.valid(p,cap)){restored=true;assert.ok(nav.restore(p,cap));assert.deepEqual({...nav.position()},{...p});valid++;}
   if(!checked&&(q.naturalBorder||q.ledgeDirection)&&t.passable({...q,naturalBorder:null,ledgeDirection:null},cap)){
    checked=true;assert.ok(nav.recoverNaturalBorder(p,cap));const z=nav.position();
    assert.equal(z.map,'region');assert.equal(Math.floor(z.x/25),x);assert.equal(Math.floor(z.y/25),y);assert.ok(nav.valid(z,cap));recovered++;
    if(c.zone>0){assert.equal(nav.recoverNaturalBorder(p,{...cap,badges:c.zone-1}),false);assert.deepEqual({...nav.position()},{...z});rejected++;}
   }
  }
 }
 assert.equal(valid,1635);assert.equal(recovered,1067);assert.equal(rejected,984);
 const old=nav.position();for(const p of [null,{map:'region',x:-1,y:0},{map:'region',x:0.5,y:0},{map:'missing',x:0,y:0}]){
  assert.equal(nav.restore(p,cap),false);assert.deepEqual({...nav.position()},{...old});
 }
});
test('11.22.14 every cave portal supports authorized saves and rejects locked saves',()=>{
 const nav=makeNav();let count=0;
 for(const c of t.caves())for(const e of c.ends){
  const link=nav.links().find(q=>q.kind==='cave'&&q.placeId===e.placeId),p={map:link.detailId,...link.local};
  assert.ok(nav.restore(p,cap));assert.deepEqual({...nav.position()},{...p});
  assert.equal(nav.restore(p,{badges:0}),false);assert.deepEqual({...nav.position()},{...p});count++;
 }
 assert.equal(count,14);
 let portals=0;
 for(const q of nav.links().filter(q=>q.kind==='cave')){
  const p={map:'region',...q.regional},z={map:q.detailId,...q.local};
  assert.ok(nav.restore(p,cap));assert.ok(nav.transition(q.id,cap));assert.deepEqual({...nav.position()},{...z});
  assert.ok(nav.transition(q.id,cap));assert.deepEqual({...nav.position()},{...p});portals++;
 }
 assert.equal(portals,13);
});
