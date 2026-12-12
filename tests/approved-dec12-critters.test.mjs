import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const catalog=f=>new Map(JSON.parse(read('data/'+f)).species.map(s=>[s.speciesId,s]));
const names=[
 ['cr-125-zephip','Driftkip',['Water'],'Zephip','assets/critters/pending-battle/driftkip'],
 ['cr-126-featherkin','Owlish',['Flying'],'Featherkin','assets/critters/route-two-designs/owl-stage-1'],
 ['cr-197-spectrill','Ivickle',['Ghost','Rock'],'Spectrill','assets/critters/approved-dec12/ivickle'],
 ['cr-198-glimmergeist','Reapace',['Ghost'],'Glimmergeist','assets/critters/approved-dec12/reapace'],
];
const game=read('game.js').toString();
const reg=catalog('critters.json');

test('Four approved Critters have distinct front and rear 96x96 sprites in existing slots',()=>{
 const hashes=new Set();
 for(const file of ['critters.json','critters-rebalanced.json']){
  const book=catalog(file);
  assert.equal(book.size,211);
  assert.ok([...book.values()].filter(s=>s.art.status==='ready').length>=191);
  for(const [id,name,types,old,base] of names){
   const s=book.get(id);assert.equal(s.name,name);assert.equal(s.legacyDisplayName,old);
   assert.deepEqual(s.types,types);
   assert.equal(s.art.status,'ready');
   assert.equal(s.art.spritePath,base+'-front.png');
   assert.equal(s.art.rearSpritePath,base+'-back.png');
   for(const path of [s.art.spritePath,s.art.rearSpritePath]){
    const png=read(path);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),96);
    assert.ok(png[25]===6||png.includes(Buffer.from('tRNS')));
    hashes.add(createHash('sha256').update(png).digest('hex'));
   }
  }
 }
 assert.equal(hashes.size,8);
});

test('Owlish and Ivickle evolve at their intended levels; Driftkip has no forced evolution',()=>{
 const c=vm.createContext({speciesFor:p=>reg.get(p.speciesId),speciesRegistry:reg,worldHour:()=>12,s:{inventory:{},badges:0}});
 vm.runInContext(game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution(')),c);
 for(const [from,to,level] of [['cr-126-featherkin','cr-052-sablefin',16],['cr-197-spectrill','cr-198-glimmergeist',23]]){
  assert.equal(reg.get(to).evolvesFrom,from);
  const p={speciesId:from,level:level-1,hp:10};
  assert.equal(c.evolutionReady(p),false);p.level++;
  assert.equal(c.evolutionReady(p),true);assert.equal(c.evolutionRule(p).speciesId,to);
 }
 assert.equal(c.evolutionRule({speciesId:'cr-125-zephip',level:100,hp:10})??null,null);
});

test('New sprites populate the intended wild habitat and preserve authored Ghost aliases and Gym types',()=>{
 const c=vm.createContext({breedingLegendary:()=>false});
 vm.runInContext(game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function hoshinoEncounterLocation(')),c);
 for(const [id,zoneName,aquatic] of [['cr-125-zephip','Route 8 — water habitat',true],['cr-126-featherkin','Route 2 — wild habitat',false]]){
  const e={speciesId:'cr-069-streamink',min:7,max:12,weight:40,rarity:'common'};
  const zone=c.addApprovedHoshinoEncounters({name:zoneName,aquatic,rate:.1,entries:[e]},reg);
  assert.equal(zone.entries[0],e);assert.ok(zone.entries.some(e=>e.speciesId===id));
 }
 for(const [id,alias] of [['cr-197-spectrill','Spectrill'],['cr-198-glimmergeist','Glimmergeist']]){
  const zone=c.resolveHoshinoHabitat({name:'Cave',rate:20,entries:[{species:alias,min:20,max:30,weight:10,rarity:'common'}]},reg,false);
  assert.equal(zone.entries[0].speciesId,id);
 }
 for(const [first,last,type] of [['harborTown','marshTown','Water'],['highlandTown','ancientTown','Flying']]){
  const a=game.indexOf("{id:'"+first+"',room:"), b=game.indexOf("{id:'"+last+"',room:",a+1);
  assert.ok(a>=0);
  const block=game.slice(a,b>0?b:game.indexOf('\n];',a));
  const ids=[...block.matchAll(/speciesId:'([^']+)',level:(\d+)/g)];
  assert.ok(ids.length);
  for(const [,id] of ids)assert.ok(reg.get(id).types.includes(type),id+' must retain '+type);
 }
});
