import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import {auditBaseStats,standards} from '../scripts/audit-base-stats.mjs';

const data=name=>new URL('../data/'+name,import.meta.url);
const load=name=>JSON.parse(readFileSync(data(name),'utf8'));
const active=load('critters.json');
const proposalPath='proposals/pokemon-scale-base-stats.json';
const draft=()=>{
 assert.ok(existsSync(data(proposalPath)),'The review-only draft should be present');
 return load(proposalPath);
};
const fields=standards.statKeys;
const total=stats=>fields.reduce((sum,k)=>sum+stats[k],0);

test('The review draft enumerates all six stats for each active Critter without changing the active catalog',()=>{
 const p=draft();
 assert.equal(p.status,'proposal-not-loaded-by-game');
 assert.equal(p.entries.length,213);
 assert.equal(new Set(p.entries.map(x=>x.speciesId)).size,213);
 const byId=new Map(active.species.map(x=>[x.speciesId,x]));
 let changed=0;
 for(const row of p.entries){
  const species=byId.get(row.speciesId);
  assert.ok(species,row.speciesId);
  assert.equal(species.name,row.name);
  assert.deepEqual(species.baseStats,row.current);
  assert.deepEqual(Object.keys(row.proposed),fields);
  for(const value of Object.values(row.proposed))assert.ok(Number.isInteger(value)&&value>=15&&value<=180,row.name);
  if(fields.some(k=>row.current[k]!==row.proposed[k]))changed++;
  if(species.starterFamily||standards.legendaryProfiles[row.speciesId]||row.name==='Fulgaris')assert.deepEqual(row.proposed,row.current);
 }
 assert.equal(changed,198);
 assert.deepEqual(load('critters-rebalanced.json').species,active.species);
});

test('The proposal lists the twelve tier-cap exceptions and thirteen linear evolution conflicts before activation',()=>{
 const p=draft(),rows=new Map(p.entries.map(row=>[row.speciesId,row]));
 const candidate=active.species.map(sp=>({...sp,baseStats:rows.get(sp.speciesId).proposed}));
 const {issues}=auditBaseStats(candidate);
 assert.equal(issues.length,12);
 assert.ok(issues.every(x=>x.rule==='total'&&x.actual>x.max&&x.actual-x.max<=4));
 assert.deepEqual(p.review.tierCapExceptions,issues);
 const conflicts=[];
 for(const sp of active.species){
  const before=rows.get(sp.speciesId);
  for(const rule of sp.evolutionBranches||[sp.evolvesTo].filter(Boolean)){
   const after=rows.get(rule.speciesId);
   assert.ok(total(after.proposed)>total(before.proposed),sp.name);
   if(!sp.evolvesTo)continue;
   const stats=fields.filter(k=>after.proposed[k]<before.proposed[k]);
   if(stats.length)conflicts.push({from:sp.speciesId,to:rule.speciesId,stats});
  }
 }
 assert.equal(conflicts.length,13);
 assert.deepEqual(p.review.linearEvolutionConflicts,conflicts);
});
