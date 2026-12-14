import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const root={};for(const p of ['hoshino-settlement-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js'])vm.runInNewContext(read(p),{window:root});
const original=JSON.parse(read('data/hoshino-world-design-09.critters.json')),b=JSON.parse(JSON.stringify(original));
const design=root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN,results=design.apply(b);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true};
const baked=JSON.parse(read('data/hoshino-world-connectors.json'));
function create(b){const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,baked),home=b.region.places.find(p=>p.type==='start');return {l,u,n:root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:home.id,x:8,y:6},{surface:u})};}
const json=o=>JSON.stringify(o);
test('11.23.1 all 14 settlement designs preserve source metadata and safe material classes',()=>{
 assert.equal(results.length,14);assert.equal(new Set(results.map(x=>x.theme)).size,14);assert.equal(json(b.region),json(original.region));
 const allowed=new Set(['grass','yard','road','path','plaza','sand','stone','wood','snow','rice','swamp']),ids=new Set(results.map(q=>q.id));
 for(const [id,m] of Object.entries(b.details)){
  const old=original.details[id];if(!ids.has(id)){assert.equal(json(m),json(old));continue;}
  const {terrain,settlementTheme,...metadata}=m,{terrain:oldTerrain,...oldMetadata}=old;
  assert.equal(json(metadata),json(oldMetadata),id);assert.ok(settlementTheme);
  const reserved=design.protectedTiles(old);let changed=0;
  for(let i=0;i<terrain.length;i++)if(terrain[i]!==oldTerrain[i]){
   changed++;const x=i%m.w,y=Math.floor(i/m.w),k=x+','+y;
   assert.ok(x>0&&y>0&&x<m.w-1&&y<m.h-1&&allowed.has(terrain[i])&&allowed.has(oldTerrain[i]),id+' '+k);
   assert.ok(!reserved.has(k)&&!old.restrictions[k]&&!old.encounters[k]&&!old.encounterConfig[k]&&!['cliff','stairs'].includes(old.elevation[k]?.kind),id+' '+k);
  }assert.ok(changed>=40,id);assert.equal(changed,results.find(q=>q.id===id).changed);
 }
 const second=JSON.parse(JSON.stringify(original));design.apply(second);assert.equal(json(second),json(b));
});
test('11.23.1 all local passability, building links and 30 continuous seams preserved',()=>{
 const a=create(original),z=create(b);
 assert.equal(json(a.n.buildingLinks()),json(z.n.buildingLinks()));assert.equal(json(a.n.links()),json(z.n.links()));
 for(const q of results){const m=b.details[q.id];for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const p={map:q.id,x,y};for(const c of [cap,{badges:0}])assert.equal(z.n.valid(p,c),a.n.valid(p,c),q.name+' '+x+','+y);}}
 assert.equal(z.l.connections().length,30);
 for(const q of z.l.connections()){const p={map:q.placeId,...q.inside.at(-1)},r={map:'region',...q.exterior};assert.ok(z.u.crossing(p,r,cap));assert.ok(z.u.crossing(r,p,cap));assert.equal(json(z.u.crossing(p,r,{badges:0})),json(a.u.crossing(p,r,{badges:0})));}
});
test('11.23.1 game loads design before navigation and draws theme details',()=>{
 const source=read('game.js'),html=read('index.html');
 assert.ok(source.includes('CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(blueprint);window.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(blueprint);alignHoshinoBuildingThresholds(blueprint);await window.CRITTERS_TOWN_ART.prepareCollision(blueprint);const terrain='));
 assert.ok(source.includes('drawHoshinoSettlementDetail(theme,kind,'));assert.ok(html.includes('hoshino-settlement-design.js?v=11.23.1'));
});
