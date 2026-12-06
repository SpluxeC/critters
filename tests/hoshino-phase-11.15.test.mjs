import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-navigation.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),r=b.region,create=globalThis.CRITTERS_HOSHINO_TERRAIN.create;
const full={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
test('11.15 every authored layer, portal and route width retained; cutter cells require cutter',()=>{
 const m=create(b);
 for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
  const k=x+','+y,c=m.cell(x,y);assert.deepEqual(c.authoredElevation,r.elevation[k]||null,k);assert.equal(c.cutter,r.cutterZones.includes(k),k);assert.deepEqual(c.encounterConfig,r.encounterConfig[k]||null,k);
 }
 for(const k of r.cutterZones){const [x,y]=k.split(',').map(Number);assert.equal(m.passable(m.tile(x*25+12,y*25+12),{...full,vegetationCutter:false}),false,k);}
 for(const p of r.portalLinks){const c=m.caves().find(c=>c.id===p.routeId);assert.ok(c,p.name);assert.deepEqual(c.ends.map(({x,y})=>({x,y})),[p.a,p.b]);assert.equal(c.requirement,p.requirement);assert.equal(c.minBadges,p.minBadges);}
 const unsupported=structuredClone(b);unsupported.region.routes[0].oneWay=true;assert.throws(()=>create(unsupported),/one-way/);
});
test('11.15 every authored bridge and path center remains a corridor, never a whole cell',()=>{
 const m=create(b);
 for(const route of r.routes.filter(a=>['bridge','path'].includes(a.type))){
  for(const p of route.points){
   const c=m.tile(p.x*25+12,p.y*25+12),corner=m.tile(p.x*25,p.y*25);
   assert.ok(c.overlay,route.name);assert.equal(corner.overlay,null,route.name);
   if(route.type==='bridge'&&corner.terrain==='water')assert.equal(m.passable(corner,{...full,saddle:false}),false,route.name);
  }
  for(let i=1;i<route.points.length;i++){
   let {x,y}=route.points[i-1],end=route.points[i],dx=Math.sign(end.x-x),dy=Math.sign(end.y-y);
   while(x!==end.x||y!==end.y){
    const a=m.tile(x*25+12+dx*12,y*25+12+dy*12),z=m.tile(a.x+dx,a.y+dy);
    assert.ok(a.overlay&&z.overlay,route.name+' '+x+','+y);
    x+=dx;y+=dy;
   }
  }
 }
});
test('11.15 elevation transitions are directional and reject cliffs and multi-level jumps',()=>{
 const m=create(b),a={level:0},s={level:1,kind:'stairs',direction:'N'};
 assert.equal(m.elevationStep(a,s,0,-1),true);assert.equal(m.elevationStep(s,a,0,1),true);assert.equal(m.elevationStep(a,s,1,0),false);assert.equal(m.elevationStep(a,{level:2,kind:'stairs',direction:'N'},0,-1),false);assert.equal(m.elevationStep(a,{kind:'cliff'},0,-1),false);
 const t=m.cell(151,31);assert.equal(t.authoredElevation.direction,'N');assert.equal(t.direction,'S');
});
test('11.15 all 6193 habitat tables resolve against the active catalog, with exact rates, weights and level ranges',()=>{
 const source=read('game.js'),catalog=JSON.parse(read('data/critters.json')).species,registry=new Map(catalog.map(s=>[s.speciesId,s])),ctx=vm.createContext({breedingLegendary:sp=>sp.types?.some(t=>['Dragon','Primordial','Beast'].includes(t))||sp.habitats?.some(h=>h.rarity==='legendary')});
 vm.runInContext(source.slice(source.indexOf('function resolveHoshinoHabitat('),source.indexOf('function hoshinoEncounterLocation(')),ctx);
 const maps=[r,...Object.values(b.details),...Object.values(b.details).flatMap(d=>d.places.filter(p=>p.interior).map(p=>p.interior))];let n=0;
 for(const m of maps)for(const [k,c] of Object.entries(m.encounterConfig)){
  const z=ctx.resolveHoshinoHabitat(c,registry,m.encounters[k]==='water');assert.ok(z,c.name+' '+k);assert.equal(z.rate,c.rate/100);
  assert.deepEqual(JSON.parse(JSON.stringify(z.entries.map(({min,max,weight,rarity})=>({min,max,weight,rarity})))),c.entries.map(({min,max,weight,rarity})=>({min,max,weight,rarity})));
  assert.equal(ctx.chooseHoshinoEntry(z,registry,0).speciesId,z.entries[0].speciesId);assert.equal(ctx.chooseHoshinoEntry(z,registry,.999999).speciesId,z.entries.at(-1).speciesId);n++;
 }
 assert.equal(n,6193);assert.equal(ctx.resolveHoshinoHabitat({rate:8,entries:[{species:'missing',min:1,max:2,weight:1}]},registry,false),null);
});
