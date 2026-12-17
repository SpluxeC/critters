import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const game=read('game.js').toString();
const roster=json('data/critters.json').species;
const id='cr-174-psychelet', species=roster[173], registry=new Map(roster.map(x=>[x.speciesId,x]));
test('Briarjab occupies only #174, preserving the save alias and roster size',()=>{
 assert.equal(roster.length,213);
 assert.deepEqual(roster,json('data/critters-rebalanced.json').species);
 assert.deepEqual([species.name,species.speciesId,species.legacySpeciesId,species.genderRatio.malePercent],['Briarjab',id,'cr-180-psychelet',0]);
 assert.deepEqual(species.types,['Grass','Fighting']);
 assert.ok(!species.evolvesFrom&&!species.evolvesTo);
 assert.equal(species.art.status,'ready');
 for(const p of [species.art.spritePath,species.art.rearSpritePath]){
  const b=read(p); assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20),b[25]],[96,96,6]);
 }
 const moves=new Map(json('data/moves.json').moves.map(m=>[m.id,m]));
 assert.ok(species.levelUp.every(x=>species.types.includes(moves.get(x.moveId)?.type)));
});
test('Wild rolls, old saved party members, and eggs honor the female-only boxer',()=>{
 const code=game.slice(game.indexOf('function speciesGenderRatio'),game.indexOf('function critterGenderLabel'));
 const api=vm.runInNewContext(code+'\n({rollSpeciesGender,normalizeCritterGender,normalizeEggGender})',{
  breedingLegendary:()=>false, speciesFor:p=>registry.get(p.speciesId), isEgg:()=>false, speciesRegistry:registry, speciesDataReady:true
 });
 assert.equal(api.rollSpeciesGender(species,()=>0),'female');
 assert.equal(api.rollSpeciesGender(species,()=>.999999),'female');
 assert.equal(api.normalizeCritterGender({speciesId:id,gender:'male'}).gender,'female');
 assert.equal(api.normalizeEggGender({speciesId:id,gender:'male'}),'female');
 assert.equal(api.normalizeCritterGender({speciesId:'cr-085-veiloo',gender:'male'}).gender,'male');
});
test('Briarjab joins native Route 9 grass without changing the existing pool',()=>{
 const code=game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function addCarcazahnEncounter('));
 const api=vm.runInNewContext(code+'\n({resolveHoshinoHabitat,addApprovedHoshinoEncounters})',{breedingLegendary:()=>false});
 const route={name:'Route 9 — wild habitat',rate:8,entries:[{species:'Willowink',min:12,max:16,weight:30}]};
 const base=api.resolveHoshinoHabitat(route,registry,false);
 const after=api.addApprovedHoshinoEncounters(base,registry);
 assert.equal(after.rate,base.rate);
 assert.equal(after.entries[0],base.entries[0]);
 assert.deepEqual(JSON.parse(JSON.stringify(after.entries[1])),{speciesId:id,min:12,max:16,weight:6,rarity:'uncommon'});
 assert.ok(!api.addApprovedHoshinoEncounters({...base,aquatic:true},registry).entries.some(e=>e.speciesId===id));
 assert.match(game,/id:'volcanic-g3'[^\n]+speciesId:'cr-106-flametip',level:35/);
 assert.match(game,/id:'volcanic-leader'[^\n]+speciesId:'cr-106-flametip',level:39/);
 assert.match(game,/id:'paragon-2'[^\n]+speciesId:'cr-174-psychelet',level:70,moves:\['briar-swipe','comet-uppercut','challenge-ring','final-roundhouse'\]/);
});

test('Gloamclinch adds only #213 as a standalone male-only Shadow/Fighting boxer',()=>{
 const maleId='cr-213-gloamclinch',sp=roster[212];
 assert.equal(sp.speciesId,maleId);
 assert.equal(sp.name,'Gloamclinch');
 assert.deepEqual(sp.types,['Shadow','Fighting']);
 assert.equal(sp.genderRatio.malePercent,100);
 assert.ok(!sp.evolvesFrom&&!sp.evolvesTo);
 assert.equal(roster[147].name,'Thawrath');
 assert.equal(roster[205].name,'Kickquill');
 for(const p of [sp.art.spritePath,sp.art.rearSpritePath]){
  const b=read(p);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20),b[25]],[96,96,6]);
 }
 const moves=new Map(json('data/moves.json').moves.map(m=>[m.id,m]));
 assert.ok(sp.levelUp.every(x=>sp.types.includes(moves.get(x.moveId)?.type)));
 const code=game.slice(game.indexOf('function speciesGenderRatio'),game.indexOf('function critterGenderLabel'));
 const api=vm.runInNewContext(code+'\n({rollSpeciesGender,normalizeCritterGender,normalizeEggGender})',{
  breedingLegendary:()=>false, speciesFor:p=>registry.get(p.speciesId), isEgg:()=>false, speciesRegistry:registry, speciesDataReady:true
 });
 assert.equal(api.rollSpeciesGender(sp,()=>.999999),'male');
 assert.equal(api.normalizeCritterGender({speciesId:maleId,gender:'female'}).gender,'male');
 assert.equal(api.normalizeEggGender({speciesId:maleId,gender:'female'}),'male');
 const hab=game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function addCarcazahnEncounter('));
 const h=vm.runInNewContext(hab+'\n({resolveHoshinoHabitat,addApprovedHoshinoEncounters})',{breedingLegendary:()=>false});
 const base=h.resolveHoshinoHabitat({name:'Route 18 — wild habitat',rate:8,entries:[{species:'Sablefin',min:17,max:20,weight:30}]},registry,false);
 const out=h.addApprovedHoshinoEncounters(base,registry);
 assert.equal(out.rate,base.rate);
 assert.equal(out.entries[0],base.entries[0]);
 assert.deepEqual(JSON.parse(JSON.stringify(out.entries[1])),{speciesId:maleId,min:17,max:20,weight:6,rarity:'uncommon'});
});
