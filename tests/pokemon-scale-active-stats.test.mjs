import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {auditBaseStats,standards} from '../scripts/audit-base-stats.mjs';
const read=(path)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const active=JSON.parse(read('data/critters.json'));
const standby=JSON.parse(read('data/critters-rebalanced.json'));
const draft=JSON.parse(read('data/proposals/pokemon-scale-base-stats.json'));
const fields=standards.statKeys;
const source=read('game.js');
function extract(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i);return source.slice(i,j);}
test('The runtime loads the finalized stat pass from both production catalogs without changing its schema',()=>{
 const ctx=vm.createContext({isKnownType:()=>true});
 vm.runInContext(extract('const STAT_FORMULA_VERSION=','function statProfile('),ctx);
 assert.equal(active.baseStatBalanceRevision,'pokemon-scale-v1');
 assert.equal(standby.baseStatBalanceRevision,active.baseStatBalanceRevision);
 assert.equal(ctx.validateActiveStatCatalog(active).length,213);
 assert.deepEqual(active.species,standby.species);
 assert.deepEqual(auditBaseStats(active.species).issues,[]);
});
test('Active adjustments stay within the reviewed stat spans and do not cause linear evolution regressions',()=>{
 const byId=new Map(active.species.map(sp=>[sp.speciesId,sp]));
 assert.equal(byId.size,draft.entries.length);
 for(const r of draft.entries){
  const sp=byId.get(r.speciesId);
  assert.equal(sp.name,r.name);
  for(const k of fields){
   assert.ok(sp.baseStats[k]>=Math.min(r.proposed[k],r.current[k])&&sp.baseStats[k]<=Math.max(r.proposed[k],r.current[k]),sp.name+' '+k);
   if(sp.evolvesTo)assert.ok(byId.get(sp.evolvesTo.speciesId).baseStats[k]>=sp.baseStats[k],sp.name+' '+k);
  }
 }
 assert.ok(draft.entries.some(r=>JSON.stringify(byId.get(r.speciesId).baseStats)!==JSON.stringify(r.current)));
});
test('Refreshing saved party metadata uses revised HP without healing missing HP or reviving a fainted Critter',()=>{
 const s=active.species.find(sp=>draft.entries.find(r=>r.speciesId===sp.speciesId).current.hp!==sp.baseStats.hp);
 assert.ok(s,'Use a species whose HP changed');
 const ctx=vm.createContext({isEgg:()=>false,speciesFor:()=>s,combatStat:()=>96,
  normalizeGenetics:()=>{},normalizeNature:()=>{},normalizeEffortValues:()=>{},normalizeCritterGender:()=>{},
  speciesDataReady:true,migrateGrowthExperience:()=>{},EMERALD_HELD_ITEMS:new Set(['Leftovers'])});
 vm.runInContext('const STAT_FORMULA_VERSION=2;'+extract('function boundedStatInteger(','// Phase 16.4')+
  extract('function resizedCritterHP(','// Genetics remain separate')+
  extract('function refreshSpeciesMetadata(','function activeModifier('),ctx);
 for(const [old,expected] of [[100,96],[85,81],[0,0]]){
  const p={speciesId:s.speciesId,hp:old,maxHp:100,statSchema:2,heldItem:'Leftovers'};
  ctx.refreshSpeciesMetadata(p);
  assert.equal(p.hp,expected);assert.equal(p.maxHp,96);assert.equal(p.heldItem,'Leftovers');
  assert.deepEqual({...p.baseStats},s.baseStats);
 }
});
