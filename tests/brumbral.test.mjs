import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const game=read('game.js').toString();
const roster=json('data/critters.json').species;
const registry=new Map(roster.map(s=>[s.speciesId,s]));
const id='cr-085-veiloo';
test('Brumbral fills only #085 with original battle PNGs and stable IDs',()=>{
 assert.equal(roster.length,212);
 assert.deepEqual(roster,json('data/critters-rebalanced.json').species);
 const sp=roster[84];
 assert.equal(sp.name,'Brumbral');
 assert.equal(sp.speciesId,id);
 assert.equal(sp.legacySpeciesId,'cr-146-veiloo');
 assert.deepEqual(sp.types,['Shadow']);
 assert.ok(!sp.evolvesTo&&!sp.evolvesFrom);
 assert.equal(sp.art.status,'ready');
 for(const [path,hash] of [[sp.art.spritePath,'a497925eb7e080b28528996af0ffbbeab5e182bc08c8fc61ca36a268afc20dd9'],[sp.art.rearSpritePath,'2d401bf0a7aa406e6c82ec8df422fc32facb16e53798ee8495a636090f08c539']]){
  const png=read(path);
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[96,96,6]);
  assert.equal(createHash('sha256').update(png).digest('hex'),hash);
 }
 const moves=new Map(json('data/moves.json').moves.map(m=>[m.id,m]));
 assert.ok(sp.levelUp.some(x=>x.level===1&&moves.get(x.moveId)?.type==='Shadow'));
 assert.ok(sp.levelUp.every(x=>moves.has(x.moveId)&&moves.get(x.moveId).type!=='Ghost'));
});
test('Brumbral joins only the existing Hidden Forest ground pool',()=>{
 const code=game.slice(game.indexOf('function addApprovedHoshinoEncounters('),game.indexOf('function addCarcazahnEncounter('));
 const add=vm.runInNewContext(code+'\naddApprovedHoshinoEncounters');
 const forest={name:'Hidden Forest',aquatic:false,rate:.08,entries:[{speciesId:'cr-038-brinefin',min:7,max:13,weight:48,rarity:'common'}]};
 const result=add(forest,registry);
 assert.equal(result.rate,forest.rate);
 assert.deepEqual(result.entries[0],forest.entries[0]);
 const entry=result.entries.find(e=>e.speciesId===id);
 assert.equal(entry?.rarity,'uncommon');
 assert.equal(entry.min,7);
 assert.equal(entry.max,13);
 for(const pool of [{...forest,name:'Route 5 — wild habitat'},{...forest,aquatic:true}])assert.ok(!add(pool,registry).entries.some(e=>e.speciesId===id));
});
test('Ghost trainer roles retain their levels and the Warden’s defensive moveset',()=>{
 assert.match(game,/Archive Keeper[^\n]+speciesId:'cr-087-hollowkin',level:53/);
 assert.match(game,/Warden Veyra[^\n]+speciesId:'cr-176-spooklet',level:65,moves:\['graveglass-ward','moonlit-echo','ectoshard','restore-spark'\]/);
 for(const key of ['cr-087-hollowkin','cr-176-spooklet'])assert.deepEqual(registry.get(key).types,['Ghost']);
});
test('authored Hidden Forest resolves the new encounter without changing its base entries',()=>{
 const blueprint=json('data/hoshino-world-design-09.critters.json');
 const find=o=>!o||typeof o!=='object'?null:o.name==='Hidden Forest'&&Array.isArray(o.entries)&&o.entries.some(e=>e.species)?o:Object.values(o).map(find).find(Boolean);
 const habitat=find(blueprint);
 assert.ok(habitat);
 const code=game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function addCarcazahnEncounter('));
 const {resolveHoshinoHabitat,addApprovedHoshinoEncounters}=vm.runInNewContext(code+'\n({resolveHoshinoHabitat,addApprovedHoshinoEncounters})',{breedingLegendary:()=>false});
 const existing=resolveHoshinoHabitat(habitat,registry,false);
 assert.ok(existing);
 const populated=addApprovedHoshinoEncounters(existing,registry);
 assert.deepEqual(populated.entries.slice(0,existing.entries.length),existing.entries);
 assert.equal(populated.rate,existing.rate);
 assert.equal(populated.entries.filter(e=>e.speciesId===id).length,1);
});
test('both old save IDs still load the same party and collection records',()=>{
 const member={speciesId:'cr-146-veiloo',level:18,nature:'jolly'};
 const s={party:[member,{speciesId:id,level:12}],collection:{seen:{'cr-146-veiloo':{count:3}},caught:{'cr-146-veiloo':{count:1}}}};
 const start=game.indexOf('function migrateSpeciesIds(){');
 const end=game.indexOf('\nconst moveRegistry=',start+1);
 vm.runInNewContext(game.slice(start,end)+'\nmigrateSpeciesIds()', {s,speciesRegistry:registry,isEgg:()=>false});
 assert.deepEqual(member,{speciesId:id,level:18,nature:'jolly'});
 assert.equal(s.party[1].speciesId,id);
 assert.deepEqual(s.collection,{seen:{[id]:{count:3}},caught:{[id]:{count:1}}});
});
