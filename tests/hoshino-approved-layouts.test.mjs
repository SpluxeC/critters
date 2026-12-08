import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','hoshino-population.js'])vm.runInNewContext(read(p),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),baked=JSON.parse(read('data/hoshino-world-connectors.json'));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);
const old=JSON.parse(JSON.stringify(b)),design=root.CRITTERS_HOSHINO_OPENING_DESIGN;
design.apply(old);const results=design.applyApproved(b);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true};
const json=JSON.stringify;
function create(b){const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,baked);return {l,u,n:root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:'region',x:0,y:0},{surface:u})};}
const a=create(old),z=create(b);
const expected={'Village':'C','Town':'A','Yukimine City':'A','Kazehara Village':'C','Mizuhama City':'C','Reedbank Village':'A','Kirisawa Town':'B','Aonagi Town':'C','Kagehara Town':'B','Takamine City':'B','Ishimine City':'C','Akebana City':'B','Inaho Village':'A','Kawanami Village':'C'};
function reachable(v,id,start,c){const queue=[{map:id,x:start.x,y:start.y}],seen=new Set([start.x+','+start.y]);for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const q={map:id,x:p.x+dx,y:p.y+dy},k=q.x+','+q.y;if(seen.has(k)||!v.n.valid(q,c)||!v.n.localElevationStep(id,p.x,p.y,q.x,q.y))continue;seen.add(k);queue.push(q);}}return seen;}
test('all fourteen approved options preserve region and authored progression metadata',()=>{
 assert.equal(results.length,14);assert.equal(json(b.region),json(old.region));
 for(const r of results){assert.equal(r.option,expected[r.name]);assert.ok(r.paint>100);const m=b.details[r.id],prev=old.details[r.id];
 for(const k of ['npcs','gates','restrictions','encounters','encounterConfig','elevation'])assert.equal(json(m[k]),json(prev[k]),r.name+' '+k);
 for(const p of m.places){const o=prev.places.find(q=>q.id===p.id);const {x,y,...other}=p,{x:ox,y:oy,...original}=o;assert.equal(json(other),json(original));}
 }
 assert.equal(results.reduce((n,r)=>n+r.moves.length,0),21);
});
test('no lost reachable entrance or seam; all building round trips intact',()=>{
 assert.equal(json(a.n.links()),json(z.n.links()));let count=0;
 for(const r of results){const cs=z.l.connections().filter(q=>q.placeId===r.id),links=z.n.buildingLinks().filter(l=>l.a.map===r.id);
 for(const seam of cs){const start=seam.inside.at(-1),before=reachable(a,r.id,start,cap),after=reachable(z,r.id,start,cap);
 for(const l of links){const prev=a.n.buildingLinks().find(q=>q.id===l.id);assert.equal(json(l.b),json(prev.b));assert.equal(l.exitId,prev.exitId);if(before.has(prev.a.x+','+prev.a.y))assert.ok(after.has(l.a.x+','+l.a.y),r.name+' '+l.name);}
 for(const c of cs){const p=c.inside.at(-1),k=p.x+','+p.y;if(before.has(k))assert.ok(after.has(k));}}
 for(const l of links){count++;assert.ok(z.n.restore(l.a,cap));assert.ok(z.n.transition(l.id,cap));assert.ok(z.n.transition(l.exitId,cap));assert.equal(json(z.n.position()),json(l.a));}}
 assert.equal(count,109);assert.equal(z.l.connections().length,30);
 for(const c of z.l.connections()){const q=c.inside.at(-1),p={map:c.placeId,x:q.x,y:q.y},r={map:'region',...c.exterior};for(const caps of [cap,{badges:0}])assert.equal(json(z.u.crossing(p,r,caps)),json(a.u.crossing(p,r,caps)));}
});
test('newly blocked legal saves recover within same settlement at low/full progression',()=>{
 let checked=0,recovered=0;for(const r of results){const m=b.details[r.id];for(const c of [cap,{badges:0}])for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){checked++;const p={map:r.id,x,y};if(a.n.valid(p,c)&&!z.n.valid(p,c)){recovered++;const q=design.recover(z.n,p,c);assert.ok(q&&q.map===p.map&&z.n.valid(q,c),r.name+' '+x+','+y);}}}
 assert.equal(checked,78128);assert.equal(recovered,1582);
});

test('all settlement arrivals reach every building and exterior actor at full progression',()=>{
 const pop=root.CRITTERS_HOSHINO_POPULATION.create(b,z.n,root.CRITTERS_HOSHINO_TERRAIN.create(b));
 const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 let doors=0,actors=0,patrols=0,checks=0;
 for(const r of results){
  const cs=z.l.connections().filter(c=>c.placeId===r.id),links=z.n.buildingLinks().filter(d=>d.a.map===r.id),people=pop.actors(r.id);
  doors+=links.length;actors+=people.length;
  for(const p of people){
   assert.ok(z.n.valid({map:r.id,x:p.x,y:p.y},cap,p.id),r.name+' actor spawn '+p.name);
   assert.ok(!z.n.endpoints(r.id).some(e=>e.x===p.x&&e.y===p.y),r.name+' occupied entrance '+p.name);
   for(const q of p.patrol){patrols++;assert.ok(z.n.valid({map:r.id,x:q.x,y:q.y},cap,p.id),r.name+' patrol '+p.name);}
  }
  for(const c of cs){
   const p=c.inside.at(-1);assert.ok(z.n.valid({map:r.id,x:p.x,y:p.y},cap),r.name+' seam');
   const seen=reachable(z,r.id,p,cap);
   for(const d of links){checks++;assert.ok(seen.has(d.a.x+','+d.a.y),r.name+' door '+d.name);}
   for(const a of people){checks++;assert.ok(dirs.some(([dx,dy])=>seen.has((a.x+dx)+','+(a.y+dy))),r.name+' actor '+a.name);}
  }
 }
 assert.equal(doors,109);assert.equal(actors,66);assert.equal(patrols,53);assert.equal(checks,386);
});
test('Takamine preserves Badge 8 seam gates, rock borders and exact approved building IDs',()=>{
 const r=results.find(r=>r.name==='Takamine City'),m=b.details[r.id],prev=old.details[r.id];
 const cs=z.l.connections().filter(c=>c.placeId===r.id);
 assert.equal(cs.length,2);assert.equal(m.approvedLayout.option,'B');
 for(const c of cs){
  const p={map:r.id,x:c.inside.at(-1).x,y:c.inside.at(-1).y},q={map:'region',...c.exterior};
  assert.ok(z.u.crossing(p,q,cap));assert.ok(!z.u.crossing(p,q,{...cap,badges:7}));
  assert.ok(z.n.restore(p,cap));assert.ok(z.n.step(c.outward.dx,c.outward.dy,cap));assert.equal(json(z.n.position()),json(q));
  assert.ok(z.n.step(-c.outward.dx,-c.outward.dy,cap));assert.equal(json(z.n.position()),json(p));
 }
 for(const y of [0,m.h-1])for(let x=0;x<m.w;x++)assert.equal(m.terrain[y*m.w+x],prev.terrain[y*m.w+x]);
 for(const x of [0,m.w-1])for(let y=0;y<m.h;y++)assert.equal(m.terrain[y*m.w+x],prev.terrain[y*m.w+x]);
 assert.equal(json(m.places),json(prev.places));assert.equal(json(m.interactive),json(prev.interactive));
});
