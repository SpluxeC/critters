import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const load=name=>JSON.parse(readFileSync(new URL('../data/'+name,import.meta.url),'utf8'));
export const standards=load('base-stat-standards.json');
export function statTier(p,byId){
 if(standards.legendaryProfiles[p.speciesId])return 'legendary';
 if(p.evolutionBranches?.length)return 'first';
 if(p.starterFamily){
  const tier=['starterFirst','starterMiddle','starterFinal'][Number(p.starterForm)-1];
  if(!tier)throw Error('Invalid starter form '+p.speciesId);return tier;
 }
 let previous=0,next=0,q=p;const visited=new Set([p.speciesId]);
 while(q.evolvesFrom){q=byId.get(q.evolvesFrom);if(!q||visited.has(q.speciesId))throw Error('Invalid evolution ancestry '+p.speciesId);visited.add(q.speciesId);previous++;}
 q=p;
 while(q.evolvesTo){q=byId.get(q.evolvesTo.speciesId);if(!q||visited.has(q.speciesId))throw Error('Invalid evolution descent '+p.speciesId);visited.add(q.speciesId);next++;}
 if(previous+next){if(!previous)return 'first';if(next)return 'middle';return previous===1?'finalTwo':'finalThree';}
 if(standards.plannedForms[p.speciesId])return standards.plannedForms[p.speciesId];
 const rarity=p.habitats?.[0]?.rarity;
 return ({common:'standaloneCommon',uncommon:'standaloneUncommon',rare:'standaloneRare'})[rarity]||'standaloneProvisional';
}
export function auditBaseStats(species){
 const byId=new Map(species.map(p=>[p.speciesId,p])),tiers={},issues=[];
 const total=p=>standards.statKeys.reduce((sum,k)=>sum+(Number(p.baseStats?.[k])||0),0);
 for(const p of species){
  const tier=statTier(p,byId),budget=standards.tiers[tier],bst=total(p);
  tiers[tier]=(tiers[tier]||0)+1;
  if(!standards.roles[p.role])issues.push({id:p.speciesId,rule:'role'});
  for(const k of standards.statKeys){const n=p.baseStats?.[k];if(!Number.isInteger(n)||n<standards.individualStatBounds.min||n>standards.individualStatBounds.max)issues.push({id:p.speciesId,rule:'individual',stat:k,value:n});}
  if(bst<budget.min||bst>budget.max)issues.push({id:p.speciesId,rule:'total',actual:bst,min:budget.min,max:budget.max});
  for(const rule of p.evolutionBranches||[p.evolvesTo].filter(Boolean)){const next=byId.get(rule.speciesId);if(!next){issues.push({id:p.speciesId,rule:'missingEvolutionTarget'});continue}const increase=total(next)-bst;if(increase<standards.evolution.minimumTotalIncrease)issues.push({id:p.speciesId,rule:'evolutionIncrease',actual:increase});}
 }
 return {count:species.length,tiers,issues};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const input=process.argv.slice(2).find(v=>!v.startsWith('--'));
 const species=input?JSON.parse(readFileSync(input,'utf8')).species:load('critters.json').species;
 const report=auditBaseStats(species);console.log(JSON.stringify(report,null,2));
 if(process.argv.includes('--strict')&&report.issues.length)process.exitCode=1;
}
