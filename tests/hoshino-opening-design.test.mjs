import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js'])vm.runInNewContext(read(p),{window:root});
const old=JSON.parse(read('data/hoshino-world-design-09.critters.json')),b=JSON.parse(JSON.stringify(old));
for(const q of [old,b])root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(q);
const design=root.CRITTERS_HOSHINO_OPENING_DESIGN,results=design.apply(b),baked=JSON.parse(read('data/hoshino-world-connectors.json'));
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true};
const json=q=>JSON.stringify(q);
function create(b){const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,baked),h=b.region.places.find(p=>p.type==='start');return {l,u,n:root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:h.id,x:8,y:6},{surface:u})};}
test('11.23.2 three settlements, eight relocated homes, seventeen facade styles and unchanged authored metadata',()=>{
 assert.equal(results.length,3);assert.equal(results.reduce((n,q)=>n+q.moves.length,0),8);assert.equal(results.reduce((n,q)=>n+q.styles,0),17);assert.equal(json(b.region),json(old.region));
 for(const r of results){
  const m=b.details[r.id],a=old.details[r.id],ids=new Set(r.moves.map(q=>q.id)),doors=new Set(r.moves.map(q=>q.doorId));
  for(const k of ['npcs','gates','restrictions','encounters','encounterConfig','elevation'])assert.equal(json(m[k]),json(a[k]),r.name+' '+k);
  for(const p of m.places){const before=a.places.find(q=>q.id===p.id),{x,y,facadeStyle,...rest}=p,{x:ox,y:oy,...prev}=before;assert.equal(json(rest),json(prev));if(!ids.has(p.id))assert.deepEqual([x,y],[ox,oy]);}
  for(const o of m.interactive){const before=a.interactive.find(q=>q.id===o.id),{x,y,...rest}=o,{x:ox,y:oy,...prev}=before;assert.equal(json(rest),json(prev));if(!doors.has(o.id))assert.deepEqual([x,y],[ox,oy]);}
 }
});
test('11.23.2 every affected previously walkable save recovers on the same chart at low/full progression',()=>{
 const a=create(old),z=create(b);let checked=0,recovered=0;
 for(const r of results){const m=b.details[r.id];for(const c of [cap,{badges:0}])for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const p={map:r.id,x,y};checked++;if(a.n.valid(p,c)&&!z.n.valid(p,c)){const q=design.recover(z.n,p,c);assert.ok(q&&z.n.valid(q,c)&&q.map===p.map,r.name+' '+x+','+y);assert.ok(z.n.restore(q,c));recovered++;}}}
 assert.equal(checked,10688);assert.equal(recovered,360);assert.equal(design.recover(z.n,{map:'region',x:0,y:0},cap),null);
});
test('11.23.2 all seventeen building round trips, local pedestrian connectivity and thirty seam gates remain intact',()=>{
 const a=create(old),z=create(b);assert.equal(json(a.n.links()),json(z.n.links()));let count=0;
 for(const r of results){
  const links=z.n.buildingLinks().filter(l=>l.a.map===r.id),start=z.l.connections().find(q=>q.placeId===r.id).inside.at(-1),queue=[{map:r.id,x:start.x,y:start.y}],seen=new Set([start.x+','+start.y]);
  for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const q={map:p.map,x:p.x+dx,y:p.y+dy},k=q.x+','+q.y;if(seen.has(k)||!z.n.valid(q,cap)||!z.n.localElevationStep(q.map,p.x,p.y,q.x,q.y))continue;seen.add(k);queue.push(q);}}
  for(const l of links){count++;const oldLink=a.n.buildingLinks().find(q=>q.id===l.id);assert.equal(json(l.b),json(oldLink.b));assert.equal(l.exitId,oldLink.exitId);assert.ok(seen.has(l.a.x+','+l.a.y),l.name);assert.ok(z.n.restore(l.a,cap));assert.ok(z.n.transition(l.id,cap));assert.ok(z.n.transition(l.exitId,cap));assert.equal(json(z.n.position()),json(l.a));}
  for(const c of z.l.connections().filter(q=>q.placeId===r.id)){const p=c.inside.at(-1);assert.ok(seen.has(p.x+','+p.y));}
 }
 assert.equal(count,17);assert.equal(z.l.connections().length,30);
 for(const c of z.l.connections()){const q=c.inside.at(-1),p={map:c.placeId,x:q.x,y:q.y},r={map:'region',...c.exterior};for(const caps of [cap,{badges:0}])assert.equal(json(z.u.crossing(p,r,caps)),json(a.u.crossing(p,r,caps)));}
});
test('11.23.2 production wires composition and recovery before fallback and facade variant art',()=>{
 const g=read('game.js'),html=read('index.html');assert.ok(g.includes('CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(blueprint);alignHoshinoBuildingThresholds(blueprint);await window.CRITTERS_TOWN_ART.prepareCollision(blueprint);const terrain='));assert.ok(g.includes('CRITTERS_HOSHINO_OPENING_DESIGN.recover(nav,state.hoshinoPosition,cap)'));assert.ok(g.includes('HOSHINO_OPENING_FACADES[b.facadeStyle]'));assert.ok(html.includes('hoshino-opening-design.js?v=11.23.5'));
});
