import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};
for(const name of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js'])vm.runInNewContext(read(name),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),baked=JSON.parse(read('data/hoshino-world-connectors.json'));
const registry=new Map(JSON.parse(read('data/critters.json')).species.map(s=>[s.speciesId,s]));
const source=read('game.js');
const section=(first,next)=>{const a=source.indexOf('function '+first+'('),z=source.indexOf('function '+next+'(',a+1);assert.ok(a>=0&&z>a,first);return source.slice(a,z);};
const runtime=vm.runInNewContext(section('hoshinoHabitatRule','hoshinoGrassSpriteFrame')+section('resolveHoshinoHabitat','hoshinoEncounterLocation')+source.match(/^function breedingLegendary\(sp\)\{[^\n]+\}$/m)[0]+';({rule:hoshinoHabitatRule,tall:hoshinoTallGrassTile,resolve:resolveHoshinoHabitat,add:addApprovedHoshinoEncounters,choose:chooseHoshinoEntry})');
const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,baked);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,introComplete:true,homesteadOwned:true,storyFlags:{regionalHistoryRevealed:true}};
const cells=[];for(let y=0;y<b.region.h;y++)for(let x=0;x<b.region.w;x++){const c=t.cell(x,y);if(c.routeIds.length)cells.push(c);}
test('11.22.15 all authored habitat pools resolve with original rates and eligible species',()=>{
 let total=0;
 for(const m of [b.region,...Object.values(b.details)])for(const [key,config] of Object.entries(m.encounterConfig||{})){
  const aquatic=m.encounters[key]==='water',zone=runtime.resolve(config,registry,aquatic);assert.ok(zone,config.name+' '+key);
  assert.equal(zone.rate,config.rate/100);assert.equal(zone.entries.length,config.entries.length);
  const expanded=runtime.add(zone,registry);assert.equal(expanded.rate,zone.rate);
  for(const e of expanded.entries){const sp=registry.get(e.speciesId);assert.ok(sp&&!sp.starterFamily&&!sp.types.some(t=>['Dragon','Primordial','Beast'].includes(t))&&!sp.habitats?.some(h=>h.rarity==='legendary'));assert.ok(!aquatic||sp.types.includes('Water'));assert.ok(e.min>=1&&e.min<=e.max&&e.max<=100&&e.weight>0);}
  assert.equal(runtime.choose(zone,registry,0).speciesId,zone.entries[0].speciesId);assert.equal(runtime.choose(zone,registry,.999999999).speciesId,zone.entries.at(-1).speciesId);total++;
 }assert.equal(total,6193);
});
test('11.22.15 route habitats match collision, grass and swimming prerequisites',()=>{
 let land=0,water=0;
 for(const c of cells)for(let i=0;i<625;i++){
  const x=c.x*25+i%25,y=c.y*25+Math.floor(i/25);if(l.locate(x,y)?.map!=='region')continue;
  const q=u.regionalTile(x,y),rule=runtime.rule(q,null,x,y);
  assert.equal(runtime.tall(q,null,x,y),rule==='land');
  if(q.overlay||q.naturalBorder||q.ledgeDirection)assert.equal(rule,null);
  if(!rule)continue;
  assert.equal(q.encounter,rule);assert.ok(q.encounterConfig);assert.ok(u.regionalPassable(x,y,cap));
  if(rule==='land'){land++;assert.ok(q.landGrass&&q.terrain!=='water');}
  else{water++;assert.equal(q.terrain,'water');assert.equal(u.regionalPassable(x,y,{...cap,saddle:false}),false);assert.equal(u.regionalPassable(x,y,{...cap,waterCritter:false}),false);}
 }// Phase 11.27 deliberately tightened off-route forest and reef boundaries.
 assert.equal(land,34804);assert.equal(water,72876);
});
test('11.22.15 cave floors and hidden forest retain distinct encounter cues',()=>{
 let cave=0,forest=0;
 for(const [id,d] of Object.entries(b.details))for(const [k,rule] of Object.entries(d.encounters||{})){
  const [x,y]=k.split(',').map(Number),tile=d.terrain[y*d.w+x];
  assert.equal(runtime.rule(tile,d,x,y),rule,id+' '+k);
  if(tile==='cavefloor'){assert.equal(runtime.tall(tile,d,x,y),false);cave++;}
  else{assert.equal(tile,'grass');assert.equal(runtime.tall(tile,d,x,y),true);forest++;}
 }assert.equal(cave,1609);assert.equal(forest,149);
});
test('11.22.15 all Gym admissions, Paragon and explicit route requirements enforce progression',()=>{
 const gyms=b.region.gates.filter(g=>/Gym admission$/.test(g.name));assert.equal(gyms.length,8);
 for(const [i,g] of gyms.entries()){
  const p=b.region.places.find(p=>p.type==='gym'&&p.x===g.x&&p.y===g.y);assert.ok(p);
  assert.equal(t.placeAccess(p.id,{...cap,badges:i}),true);
  assert.equal(t.placeAccess(p.id,i===0?{...cap,badges:0,rivalBattleCompleted:false}:{...cap,badges:i-1}),false);
 }
 const league=b.region.places.find(p=>p.type==='league');assert.equal(t.placeAccess(league.id,{...cap,badges:7}),false);assert.equal(t.placeAccess(league.id,cap),true);
 for(const route of b.region.routes.filter(q=>q.requirement)){
  const r=route.requirement;assert.equal(t.meets(r,cap),true,route.name);
  const low=r.startsWith('Badge ')?{...cap,badges:Number(r.slice(6))-1}:r==='Water Critter + saddle'?{...cap,saddle:false}:r==='Vegetation cutter learned'?{...cap,vegetationCutter:false}:{...cap,rivalBattleCompleted:false};
  assert.equal(t.meets(r,low),false,route.name);
 }
});
test('11.22.15 all three legendary guardians retain level 70 and history prerequisites',()=>{
 const legends=b.region.npcs.filter(n=>n.type.startsWith('legendary'));assert.equal(legends.length,3);
 for(const n of legends){
  const id=n.quest.split(' · ')[1],sp=registry.get(id);assert.ok(sp);assert.equal(n.team,sp.name+' Lv. 70');
  assert.ok(new RegExp("speciesId:'"+id+"'[^\\n]+level:70").test(source));
  assert.equal(t.meets(n.requirement,cap),true);
  for(const low of [{...cap,introComplete:false},{...cap,badges:0},{...cap,storyFlags:{}}])assert.equal(t.meets(n.requirement,low),false);
 }
});
test('11.22.15 portrait traversal keeps terrain cache bounded and deterministic',()=>{
 const small=root.CRITTERS_HOSHINO_TERRAIN.create(b,{maxChunks:8}),samples=[];
 for(const c of cells.filter((_,i)=>i%23===0)){
  const x=c.x*25+12,y=c.y*25+12,view=small.visibleChunks(x-8,y-12,17,25);assert.ok(view.length>0&&view.length<=4);assert.ok(small.cacheSize()<=8);
  const q=small.chunk(c.x,c.y);samples.push([c.x,c.y,Array.from(q.landGrass),Array.from(q.borders),Array.from(q.ledges)]);
 }
 assert.ok(samples.length>32);small.clearCache();assert.equal(small.cacheSize(),0);
 for(const [x,y,grass,borders,ledges] of samples){const q=small.chunk(x,y);assert.deepEqual(Array.from(q.landGrass),grass);assert.deepEqual(Array.from(q.borders),borders);assert.deepEqual(Array.from(q.ledges),ledges);assert.ok(small.cacheSize()<=8);}
});
