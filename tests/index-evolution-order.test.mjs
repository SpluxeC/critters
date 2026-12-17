import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const {species}=JSON.parse(readFileSync(new URL('../data/critters.json',import.meta.url),'utf8'));
const registry=new Map(species.map(sp=>[sp.speciesId,sp]));
const getLine=(prefix)=>source.split('\n').find(line=>line.startsWith(prefix));
const indexCode=source.slice(source.indexOf('function indexCritters(){'),source.indexOf('function indexTools(){'));
const sortCode=source.slice(source.indexOf('function indexAcquisitionNote('),source.indexOf('function indexCritters(){'));
const scope=vm.createContext({
 speciesRegistry:registry,hoshinoIndexHabitats:()=>null,indexSpeciesHabitats:()=>[],
 strengths:{Ice:{},Shadow:{}},CRITTER_AREA_LABELS:{},critterBookType:'All',critterBookArea:'all',
 critterBookSearch:'',critterBookDiscovery:'all',critterBookSelected:null,indexCatalogFiltersOpen:false,
 escapeHtml:String,critterSpriteTag:()=>'',symbols:{},critterTypeLabels:()=>'',discoveryStatus:()=> 'unseen',
 collectionCounts:()=>({captured:0})
});
vm.runInContext([getLine('const critterIndexNumber='),getLine('function evolutionRules('),sortCode,indexCode].join('\n'),scope);
const tiles=()=>{
 const html=vm.runInContext('indexCritters()',scope);
 return [...html.matchAll(/data-critter-id="([^"]+)"[^]*?<small>#(\d+)<\/small><strong>([^<]+)/g)]
  .map(([,id,num,name])=>({id,num:Number(num),name}));
};
test('Index keeps the entire roster in order from #001 to #213 without changing species IDs',()=>{
 const entries=tiles();
 assert.deepEqual(entries.map(e=>e.num),Array.from({length:213},(_,i)=>i+1));
 assert.deepEqual(new Set(entries.map(e=>e.id)),new Set(registry.keys()));
 const pos=new Map(entries.map((e,i)=>[e.id,i]));
 for(const root of species.filter(sp=>!sp.evolvesFrom)){
  const family=[];
  const visit=sp=>{
   family.push(pos.get(sp.speciesId));
   for(const rule of sp.evolutionBranches??[sp.evolvesTo].filter(Boolean)){
    assert.ok(pos.get(sp.speciesId)<pos.get(rule.speciesId),sp.name+' must precede its evolution');
    visit(registry.get(rule.speciesId));
   }
  };
  visit(root);
  family.sort((a,b)=>a-b);
  assert.deepEqual(family,Array.from({length:family.length},(_,i)=>family[0]+i),root.name+' must be contiguous');
 }
 const r=entries.findIndex(e=>e.name==='Rimesnout');
 assert.deepEqual(entries.slice(r,r+3).map(e=>e.name),['Rimesnout','Shivergrin','Snowwhisk']);
});
test('Search finds the displayed number, not an earlier internal slot, and filters do not renumber',()=>{
 const all=tiles();
 const mid=all.find(e=>e.name==='Shivergrin');
 scope.critterBookSearch='#'+String(mid.num).padStart(3,'0');
 assert.deepEqual(tiles(),[mid]);
 scope.critterBookSearch='';
 scope.critterBookType='Ice';
 assert.deepEqual(tiles(),all.filter(e=>registry.get(e.id).types.includes('Ice')));
});
test('Wild encounters and editor pools show the same number without changing the encounter ID',()=>{
 const thawrath=tiles().find(e=>e.name==='Thawrath');
 const hp=source.slice(source.indexOf('function hpCard('),source.indexOf('// Only approved starter species'));
 const pool=getLine('function editorEncounterPools(');
 Object.assign(scope,{
  WILD_AREA_BALANCE:{route3:{stepRate:0.05,levels:[10,17]}},
  DRAGON_LEGEND:{},PRIMORDIAL_LEGEND:{},BEAST_LEGEND:{},
  battle:{kind:'wild'},critterGenderLabel:()=>'',critterStatusLabels:()=>'',
  opponent:{speciesId:thawrath.id,name:thawrath.name,hp:40,maxHp:40,level:15}
 });
 vm.runInContext([hp,pool].join('\n'),scope);
 const padded=String(thawrath.num).padStart(3,'0');
 assert.match(vm.runInContext("hpCard(opponent,'enemy')",scope),new RegExp('#'+padded+' · Lv 15'));
 const row=vm.runInContext('editorEncounterPools()[0].species.find(sp=>sp.name==="Thawrath")',scope);
 assert.equal(row.indexNumber,padded);
 assert.equal(row.id,thawrath.id);
 scope.battle.kind='trainer';
 assert.doesNotMatch(vm.runInContext("hpCard(opponent,'enemy')",scope),/#\d+/);
});
test('Details reuse the catalog numbers and show Thawrath’s alternate form in the same entry',()=>{
 const entries=tiles();
 const {id,num}=entries.find(e=>e.name==='Shivergrin');
 Object.assign(scope,{
  critterArtwork:()=>'',completeCritterArt:()=>true,registeredLearnset:()=>[],
  abilityHTML:()=>'',critterStatTable:()=>'',collectionSpeciesHistory:()=>'',
  evolutionTarget:rule=>registry.get(rule?.speciesId),
  evolutionConditionLabel:rule=>rule.stone||'Learn by leveling up'
 });
 const chain=source.slice(source.indexOf('function evolutionChainInfo('),source.indexOf('function partyEvolutionControls('));
 vm.runInContext(chain,scope);
 scope.critterBookSelected=id;
 const detail=vm.runInContext('indexCritters()',scope);
 const names=['Rimesnout','Shivergrin','Snowwhisk'];
 const strip=detail.match(/class="evoStage"><strong>([^<]+)/g).map(s=>s.split('>').at(-1));
 assert.deepEqual(strip,names.map((name,i)=>'#'+String(num+i-1).padStart(3,'0')+' '+name));
 scope.critterBookSelected=entries.find(e=>e.name==='Thawrath').id;
 const thawrath=vm.runInContext('indexCritters()',scope);
 assert.match(thawrath,/Battle forms · same entry[\s\S]*Ice form[\s\S]*Fire form/);
 scope.critterBookSelected=null;
});
