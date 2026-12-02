import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
function extract(start,end,globals={}){
 const a=game.indexOf(start),b=game.indexOf(end,a);
 assert.ok(a>=0&&b>a);
 const ctx=vm.createContext(globals);
 vm.runInContext(game.slice(a,b),ctx);
 return ctx;
}
const boundedStatInteger=(v,min,max,fallback=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback;
const base={version:2,level:50,power:80,attack:100,defense:100,offenseStage:0,defenseStage:0,other:1,stab:1,typeFactor:1};
const make=(extra={})=>extract('const STAGE_LIMIT=','function performMove(',{boundedStatInteger,...extra});
test('Phase 18 integer damage stages, including burn, weather and critical hits',()=>{
 const c=make();
 assert.equal(c.calculateMoveDamage(base),37);
 assert.equal(c.calculateMoveDamage({...base,burnFactor:.5}),19);
 assert.equal(c.calculateMoveDamage({...base,weatherFactor:1.5}),54);
 assert.equal(c.calculateMoveDamage({...base,burnFactor:.5,weatherFactor:1.5}),27);
 assert.equal(c.calculateMoveDamage({...base,burnFactor:.5},true),38);
 assert.equal(c.calculateMoveDamage({...base,stab:1.5,typeFactor:2}),110);
 assert.equal(c.calculateMoveDamage({...base,typeFactor:0},true),0);
 assert.equal(c.calculateMoveDamage({...base,offenseStage:-6,defenseStage:6},true),74);
 assert.equal(c.calculateMoveDamage({...base,power:0}),0);
 let count=0;
 for(const level of [1,5,20,50,100])for(const power of [1,20,40,80,120,150])for(const attack of [10,50,100,300])for(const defense of [10,60,120,300])for(const burnFactor of [.5,1])for(const weatherFactor of [.5,1,1.5])for(const stab of [1,1.5])for(const typeFactor of [0,.25,.5,1,2,4])for(const critical of [false,true])for(const roll of [85,100]){
  const m={...base,level,power,attack,defense,burnFactor,weatherFactor,stab,typeFactor};
  let d=Math.floor((Math.floor(2*level/5)+2)*power*attack/defense/50);
  d=Math.floor(d*burnFactor);d=Math.floor(d*weatherFactor)+2;
  d*=critical?2:1;d=Math.floor(d*stab);d=Math.floor(d*typeFactor);
  d=typeFactor===0?0:Math.max(1,Math.floor(d*roll/100));
  assert.equal(c.calculateMoveDamage(m,critical,roll),d);count++;
 }
 assert.equal(count,138240);
});
test('Phase 18 AI expectation uses exactly the live damage rolls',()=>{
 const c=make();
 for(const chance of [0,1/16,1/8,1/4,1])for(const hit of [0,50,85,100]){
  const m={...base,burnFactor:.5,weatherFactor:1.5,typeFactor:.5,stab:1.5,criticalChance:chance};
  let expected=0;
  for(let r=85;r<=100;r++)expected+=((1-chance)*c.calculateMoveDamage(m,false,r)+chance*c.calculateMoveDamage(m,true,r))/16;
  assert.ok(Math.abs(c.expectedMoveDamage(m,hit)-expected*hit/100)<1e-10);
 }
 const draws=[0,.999];const rolled=c.rollMoveDamage({...base,criticalChance:1/16},()=>draws.shift());
 assert.equal(rolled.critical,true);assert.equal(rolled.randomPercent,100);assert.equal(rolled.damage,74);
});
test('Phase 18 live model selects damage stats, isolates weather and retains custom guard',()=>{
 const battle={statStages:{ally:{0:{attack:2,special_attack:-1}},enemy:{0:{defense:1,special_defense:3}}},focus:{0:.2},guards:{},enemyGuards:{0:true},terrain:{type:'Water'},volatileStatuses:{ally:{},enemy:{}}};
 const c=make({battle,STAT_FORMULA_VERSION:2,damageCategory:m=>m.category,defendTypes:p=>p.types,mult:()=>2,combatStat:(p,k)=>p[k],activeModifier:()=>1,abilityCriticalChance:()=>1/16,abilityDamageFactor:()=>1,weatherDamageFactor:m=>m.type==='Water'?1.5:1});
 const a={level:50,types:['Rock','Water'],attack:100,specialAttack:80,hp:100,maxHp:100,status:'burn'},d={level:50,types:['Fire'],defense:40,specialDefense:60,hp:100,maxHp:100};
 const physical=c.battleDamageModel(a,d,{type:'Rock',category:'physical',power:80},'ally',0,'enemy',0);
 const special=c.battleDamageModel(a,d,{type:'Water',category:'special',power:80},'ally',0,'enemy',0);
 assert.equal(physical.burnFactor,.5);assert.equal(physical.attack,100);assert.equal(physical.defense,40);assert.equal(physical.weatherFactor,1);
 assert.equal(special.burnFactor,1);assert.equal(special.attack,80);assert.equal(special.defense,60);assert.equal(special.weatherFactor,1.5);assert.ok(Math.abs(special.other-.672)<1e-10);
});
test('Phase 18 fixed damage, variable power, multihit distribution and recharge cleanup',()=>{
 const battle={charges:{ally:{0:{moveId:'sunlance'}},enemy:{}},recharges:{ally:{0:1},enemy:{}},statStages:{ally:{0:{attack:2}},enemy:{}},volatileStatuses:{ally:{0:{confusion:1}},enemy:{}}};
 const c=make({battle});
 const p={level:35,hp:1,maxHp:100},q={hp:45,maxHp:100};
 assert.equal(c.directMoveDamage({fixedDamage:'level'},p,q,4),35);
 assert.equal(c.directMoveDamage({fixedDamage:'halfHP'},p,q,.25),22);
 assert.equal(c.directMoveDamage({fixedDamage:'level'},p,q,0),0);
 assert.equal(c.effectiveMovePower({power:150,powerScale:'currentHP'},p),1);
 assert.equal(c.effectiveMovePower({powerScale:'lowHP'},p),200);
 assert.equal(c.effectiveMovePower({powerScale:'lowHP'},{hp:100,maxHp:100}),20);
 const m={multiHit:{min:2,max:5}},counts=[0,0,0,0,0,0];
 for(let i=0;i<8;i++)counts[c.multiHitCount(m,()=>i/8)]++;
 assert.deepEqual(counts,[0,0,3,3,1,1]);assert.equal(c.averageHitCount(m),3);
 assert.equal(c.multiHitCount({multiHit:{min:2,max:2}},()=>.99),2);
 c.resetBattleStages('ally',0);
 for(const field of ['charges','recharges','statStages','volatileStatuses'])assert.equal(battle[field].ally[0],undefined);
});
