import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const game=read('game.js').toString(),data=JSON.parse(read('data/critters.json')),map=JSON.parse(read('data/approved-dec7-mapping.json'));
const registry=new Map(data.species.map(p=>[p.speciesId,p]));
const find=name=>data.species.find(p=>p.name===name);
function load(start,end,globals){const ctx=vm.createContext(globals);const a=game.indexOf(start),b=game.indexOf(end,a);assert.ok(a>=0&&b>a);vm.runInContext(game.slice(a,b),ctx);return ctx;}
test('37 newly approved front and rear PNG pairs preserve the existing species slots',()=>{
 assert.equal(data.species.length,213);assert.equal(map.readyIds.length,37);
 assert.equal(new Set(map.readyIds).size,37);
 for(const id of map.readyIds){
  const p=registry.get(id);assert.equal(p.art.status,'ready');assert.equal(p.legacyDisplayName,map.stableSlotAliases[id]);
  for(const f of [p.art.spritePath,p.art.rearSpritePath]){
   const png=read(f);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),96);assert.equal(png[25],6,'RGBA alpha channel');
  }
  if(p.evolvesFrom){const q=registry.get(p.evolvesFrom);assert.ok(q.evolvesTo?.speciesId===id||q.evolutionBranches?.some(r=>r.speciesId===id));}
 }
 assert.equal(find('Pipruff').art.status,'ready','Dec 9 approved Pipruff artwork');
 assert.equal(find('Sabrefin').types.join('/'),'Water/Shadow');
 assert.equal(find('Waddlin').evolvesTo.minLevel,24);
 assert.equal(find('Rumblit').evolvesTo.minLevel,14);assert.equal(find('Terrarhorn').evolvesTo.minLevel,26);
 assert.equal(find('Acornip').evolvesTo.minLevel,12);assert.equal(find('Snapbloom').evolvesTo.minLevel,20);
});
test('new Hoshino pools supplement without mutating original weights or rates',()=>{
 const ctx=load('function resolveHoshinoHabitat(','function hoshinoEncounterLocation(',{breedingLegendary:()=>false});
 const config={name:'Route 8 — water habitat',rate:15,entries:[{species:'Streamink',min:12,max:16,weight:50,rarity:'common'}]};
 const before=JSON.stringify(config),z=ctx.resolveHoshinoHabitat(config,registry,true),next=ctx.addApprovedHoshinoEncounters(z,registry);
 assert.equal(JSON.stringify(config),before);assert.equal(next.rate,z.rate);assert.deepEqual(next.entries.slice(0,1),z.entries);
 assert.ok(next.entries.some(e=>registry.get(e.speciesId).name==='Waddlin'));assert.ok(next.entries.some(e=>registry.get(e.speciesId).name==='Snappit'));
 assert.ok(next.entries.every(e=>registry.get(e.speciesId).types.includes('Water')));
});
test('Duskray requires 35 qualifying nighttime victories, not captures, losses, bench or duplicate calls',()=>{
 const ctx=load('function recordDuskrayNightVictory(','function endBattle(',{});
 const p={speciesId:find('Duskray').speciesId,nightWins:34},bench={...p},wrong={speciesId:find('Makoji').speciesId};
 const party=[p,bench,wrong],b={kind:'wild',startedAtNight:true,nightWinEligible:[0,0,2]};
 for(const [night,won,defeated,kind] of [[false,true,true,'wild'],[true,true,false,'wild'],[true,false,true,'trainer'],[true,true,true,'tutorial']]){
  ctx.recordDuskrayNightVictory({...b,startedAtNight:night,kind},won,defeated,party);assert.equal(p.nightWins,34);
 }
 assert.equal(ctx.recordDuskrayNightVictory(b,true,true,party).length,1);assert.equal(p.nightWins,35);assert.equal(bench.nightWins,34);assert.equal(wrong.nightWins,undefined);
 ctx.recordDuskrayNightVictory(b,true,true,party);assert.equal(p.nightWins,35);
});
test('bird branches are time-dependent at level 25, ghost takes priority after 15 faints; shark needs no level threshold',()=>{
 let hr=12;
 const ctx=load('const EVOLUTION_STONE_TYPES=','function registerEvolution(',{speciesFor:p=>registry.get(p.speciesId),speciesRegistry:registry,worldHour:()=>hr,s:{inventory:{},badges:0}});
 const base={speciesId:find('Pipruff').speciesId,level:24,hp:20,faintCount:14};
 const sun=find('Solcrest').speciesId,moon=find('Lunavorn').speciesId,ghost=find('Ossivane').speciesId;
 assert.equal(ctx.evolutionReady(base),false);base.level=25;assert.equal(ctx.evolutionRule(base).speciesId,sun);assert.equal(ctx.evolutionReady(base),true);
 hr=22;assert.equal(ctx.evolutionRule(base).speciesId,moon);assert.equal(ctx.evolutionReady(base),true);
 base.faintCount=15;assert.equal(ctx.evolutionRule(base).speciesId,ghost);assert.equal(ctx.evolutionReady(base,true,moon),false);assert.equal(ctx.evolutionReady(base),true);
 base.hp=0;assert.equal(ctx.evolutionReady(base),false);base.hp=20;base.level=1;assert.equal(ctx.evolutionReady(base),true);
 const shark={speciesId:find('Duskray').speciesId,level:22,hp:10,nightWins:34};assert.equal(ctx.evolutionReady(shark),false);shark.nightWins=35;assert.equal(ctx.evolutionReady(shark),true);
});
test('faints count once per active defeat, again after revive, never bench or enemy',()=>{
 const p={speciesId:find('Pipruff').speciesId,hp:0,name:'Pipruff',faintCount:13},bench={...p};
 const battle={allySlots:[0],faintRecorded:[]},log=[];
 const ctx=load('function recordFaint(','// Persistent major statuses',{battle,getCombatant:(side,i)=>i===0?p:bench,resetBattleStages:()=>{},defeatFoe:()=>{}});
 ctx.recordFaint('ally',0,log);ctx.recordFaint('ally',0,log);ctx.recordFaint('ally',1,log);ctx.recordFaint('enemy',0,log);
 assert.equal(p.faintCount,14);assert.equal(bench.faintCount,13);
 battle.faintRecorded=[];ctx.recordFaint('ally',0,log);assert.equal(p.faintCount,15);
});
