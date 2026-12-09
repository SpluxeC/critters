import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
function fixture(party,inventory,extra={}){
 const state={party,inventory};const notices=[];let saves=0;
 const ctx=vm.createContext({s:state,battle:null,STAT_FORMULA_VERSION:2,MAX_CRITTER_LEVEL:100,isEgg:p=>!!p?.isEgg,equippableHeldItem:()=>false,EVOLUTION_STONES:{},statusRemedy:()=>null,trainingItemDefinition:()=>null,critterGenderLabel:()=>'',escapeHtml:String,trainingTargetDescription:p=>'HP '+p.hp+'/'+p.maxHp,normalizeMoves:()=>{},getMove:()=>({pp:30,name:'Test Move'}),save:()=>saves++,indexNotice:n=>notices.push(n),routeEvolutionNotices:()=>{},...extra});
 vm.runInContext(game.slice(game.indexOf('let fieldBagItem='),game.indexOf('function indexItems(')),ctx);
 return {ctx,state,notices,saves:()=>saves};
}
test('Backpack quantity is chosen before the target and can be bounded by the owned stack',()=>{
 const {ctx}=fixture([{hp:20,maxHp:100,name:'Test',level:5}],{Potion:6});
 assert.equal(ctx.fieldBagQuantityMax('Potion'),4);
 vm.runInContext("fieldBagItem='Potion';fieldBagQuantity=1;fieldBagQuantityConfirmed=false;",ctx);
 const quantity=ctx.fieldBagUI();
 assert.match(quantity,/id="fieldQuantityInput"/);assert.match(quantity,/id="fieldQuantityNext"/);
 assert.doesNotMatch(quantity,/data-field-target=/);
 vm.runInContext('fieldBagQuantity=3;fieldBagQuantityConfirmed=true;',ctx);
 const target=ctx.fieldBagUI();assert.match(target,/data-field-target="0"/);assert.match(target,/3 × Potion/);
});
test('Potion stack consumes only effective useful items, preserves remaining stock, and saves once',()=>{
 const a={hp:61,maxHp:100,name:'A'},b={hp:0,maxHp:80,name:'B'};
 const {ctx,state,saves}=fixture([a,b],{Potion:9});
 assert.equal(ctx.useFieldBagItems('Potion',0,5),2);
 assert.equal(a.hp,100);assert.equal(state.inventory.Potion,7);assert.equal(saves(),1);
 assert.equal(ctx.useFieldBagItems('Potion',0,2),0);assert.equal(ctx.useFieldBagItems('Potion',1,1),0);
 assert.equal(state.inventory.Potion,7);
});
test('PP Potion batch applies only to the selected move and respects its PP cap',()=>{
 const p={hp:10,maxHp:40,moves:['a','b'],movePP:{a:12,b:5}};
 const {ctx,state,saves}=fixture([p],{'PP Potion':5});
 assert.equal(ctx.fieldBagQuantityMax('PP Potion'),3);
 assert.equal(ctx.useFieldBagItems('PP Potion',0,4,'a'),2);
 assert.equal(p.movePP.a,30);assert.equal(p.movePP.b,5);assert.equal(state.inventory['PP Potion'],3);assert.equal(saves(),1);
 assert.equal(ctx.useFieldBagItems('PP Potion',0,2,'nope'),0);
});
test('Bloom Berries advance sequential levels, learn/evolve normally and stop at 100',()=>{
 const p={level:97,xp:7,hp:20,maxHp:40,name:'Test'};
 const {ctx,state,saves}=fixture([p],{'Bloom Berry':8},{experienceToNextLevel:()=>20,awardExperience:(p,xp)=>{p.xp+=xp;if(p.xp>=20){p.level++;p.xp-=20}return [p.name+' reached Lv '+p.level+'!']}});
 assert.equal(ctx.fieldBagQuantityMax('Bloom Berry'),3);
 assert.equal(ctx.useFieldBagItems('Bloom Berry',0,5),3);assert.equal(p.level,100);assert.equal(p.xp,0);
 assert.equal(state.inventory['Bloom Berry'],5);assert.equal(saves(),1);
});
test('Training consumes only useful items at individual and total caps',()=>{
 const p={hp:20,maxHp:40,effortValues:{hp:75,attack:255,defense:165}};
 const {ctx,state,saves}=fixture([p],{'Vitality Vitamin':5,'HP Tonic':9},
 {trainingItemDefinition:n=>n==='Vitality Vitamin'?{stat:'hp',delta:10}:n==='HP Tonic'?{stat:'hp',delta:-10}:null,
  trainingItemChange:(p,n)=>n==='Vitality Vitamin'?Math.max(0,Math.min(10,100-p.effortValues.hp,510-Object.values(p.effortValues).reduce((a,b)=>a+b,0))):-Math.min(10,p.effortValues.hp),
  applyTrainingItem:(p,n)=>{const d=n==='Vitality Vitamin'?Math.max(0,Math.min(10,100-p.effortValues.hp,510-Object.values(p.effortValues).reduce((a,b)=>a+b,0))):-Math.min(10,p.effortValues.hp);p.effortValues.hp+=d;return d},
  effortValuesFor:p=>p.effortValues,effortTotal:v=>Object.values(v).reduce((a,b)=>a+b,0),EFFORT_TOTAL_MAX:510,TRAINING_STAT_LABELS:{hp:'HP'}});
 assert.equal(ctx.fieldBagQuantityMax('Vitality Vitamin'),2);
 assert.equal(ctx.useFieldBagItems('Vitality Vitamin',0,5),2);
 assert.equal(p.effortValues.hp,90);assert.equal(state.inventory['Vitality Vitamin'],3);
 assert.equal(ctx.useFieldBagItems('HP Tonic',0,9),9);assert.equal(p.effortValues.hp,0);assert.equal(state.inventory['HP Tonic'],0);assert.equal(saves(),2);
});
test('Invalid quantity, battle, egg, and single-use Revive cannot consume excess',()=>{
 const p={hp:0,maxHp:100},egg={hp:1,maxHp:50,isEgg:true};
 const {ctx,state}=fixture([p,egg],{Revive:3,Potion:2});
 assert.equal(ctx.fieldBagQuantityMax('Revive'),1);
 assert.equal(ctx.useFieldBagItems('Revive',0,4),0);
 assert.equal(ctx.useFieldBagItems('Revive',0,0),0);
 assert.equal(ctx.useFieldBagItems('Revive',0,1.5),0);
 ctx.battle={};assert.equal(ctx.useFieldBagItems('Revive',0,2),0);
 ctx.battle=null;assert.equal(ctx.useFieldBagItems('Revive',0,3),1);
 assert.equal(p.hp,50);assert.equal(state.inventory.Revive,2);
 assert.equal(ctx.useFieldBagItems('Potion',1,2),0);
 assert.equal(state.inventory.Potion,2);
});
