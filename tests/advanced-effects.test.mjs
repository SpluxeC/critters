import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=read('game.js'),moves=JSON.parse(read('data/moves.json')).moves,species=JSON.parse(read('data/critters.json')).species;
function make(){
 const ally=[{name:'A',hp:96,maxHp:96,types:['Rock']},{name:'B',hp:96,maxHp:96,types:['Flying']}],enemy=[{name:'E',hp:96,maxHp:96,types:['Grass']},{name:'F',hp:96,maxHp:96,types:['Rock']}];
 const battle={mode:1,enemies:enemy,allySlots:[0],enemySlots:[0],charges:{ally:{},enemy:{}},volatileStatuses:{ally:{},enemy:{}},statStages:{ally:{},enemy:{}}};
 const log=[],faints=[];
 const c=vm.createContext({battle,defendTypes:p=>p.types,defeatFoe:i=>faints.push(i),effectiveBattleWeather:()=>'',abilityHitFactor:()=>1,boundedStatInteger:(v,min,max,fallback=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback,s:{party:ally},activeAllies:()=>battle.allySlots.filter(i=>ally[i].hp>0),activeEnemies:()=>battle.enemySlots.filter(i=>enemy[i].hp>0)});
 const a=game.indexOf('const STAGE_LIMIT='),b=game.indexOf('function performMove(',a);assert.ok(a>=0&&b>a);vm.runInContext(game.slice(a,b),c);
 return {c,battle,ally,enemy,log,faints};
}
test('Six advanced moves retain stable IDs and authored learners',()=>{
 for(const [id,effect] of [['bark-shelter','screen'],['thoughtwall','screen'],['gravel-snare','bind'],['seismic-ridge','entry_hazard'],['raptor-dive','airborne'],['burrow-jab','underground']]){
  const m=moves.find(m=>m.id===id);assert.ok(m);assert.equal(m.chargeState||m.effect.id,effect);assert.ok(species.some(s=>s.levelUp.some(q=>q.moveId===id)),id);
 }
});
test('Barriers are side-specific, expire, and critical damage bypasses them',()=>{
 const {c,battle,log}=make();
 assert.equal(c.setBattleScreen('ally','physical',5,log),true);
 assert.equal(c.setBattleScreen('ally','physical',5,log),false);
 assert.equal(c.screenDamageFactor('ally','physical'),.5);
 assert.equal(c.screenDamageFactor('ally','special'),1);
 assert.equal(c.screenDamageFactor('enemy','physical'),1);
 battle.mode=2;assert.equal(c.screenDamageFactor('ally','physical'),2/3);
 const m={version:2,level:50,power:80,attack:100,defense:100,screenFactor:.5};
 assert.equal(c.calculateMoveDamage(m),18);assert.equal(c.calculateMoveDamage(m,true),74);
 for(let i=0;i<4;i++)c.tickAdvancedEffects(log);
 assert.equal(c.screenDamageFactor('ally','physical'),2/3);
 c.tickAdvancedEffects(log);assert.equal(c.screenDamageFactor('ally','physical'),1);
});
test('Binding ticks for chosen duration and ends when source leaves',()=>{
 const {c,battle,ally,log}=make();
 assert.equal(c.bindCombatant('ally',0,'enemy',0,log,()=>0),true);
 assert.equal(c.activeBinding('ally',0).turns,2);
 assert.equal(c.bindCombatant('ally',0,'enemy',0,log,()=>.99),false);
 c.tickAdvancedEffects(log);assert.equal(ally[0].hp,90);assert.equal(c.activeBinding('ally',0).turns,1);
 c.tickAdvancedEffects(log);assert.equal(ally[0].hp,84);assert.equal(c.activeBinding('ally',0),null);
 c.bindCombatant('ally',0,'enemy',0,log,()=>.99);assert.equal(c.activeBinding('ally',0).turns,5);
 c.resetBattleStages('enemy',0);battle.enemySlots=[1];assert.equal(c.activeBinding('ally',0),null);
 c.tickAdvancedEffects(log);assert.equal(ally[0].hp,84);
});
test('Ridges cap at three, spare Flying and record entry knockouts',()=>{
 const {c,battle,ally,enemy,log,faints}=make();
 for(let i=1;i<=3;i++){assert.equal(c.setEntryHazard('enemy',log),true);assert.equal(battle.sideFields.enemy.ridges,i);assert.equal(c.entryHazardDamage(enemy[0],i),[0,12,16,24][i]);}
 assert.equal(c.setEntryHazard('enemy',log),false);
 assert.equal(c.entryHazardDamage(ally[1],3),0);
 assert.equal(c.applyEntryHazard('ally',0,log),0);
 enemy[0].hp=5;assert.equal(c.applyEntryHazard('enemy',0,log),5);assert.equal(enemy[0].hp,0);assert.deepEqual(faints,[0]);
});
test('Hidden charges block enemy accuracy, not friendly moves, and clear on departure',()=>{
 const {c,battle}=make();
 battle.charges.enemy[0]={hidden:'airborne',moveId:'raptor-dive',target:0};
 assert.equal(c.hiddenCharge('enemy',0),'airborne');
 assert.equal(c.moveHitChance({target:'enemy',alwaysHit:true},'ally',0,'enemy',0),0);
 assert.equal(c.moveHitChance({target:'ally',accuracy:100},'enemy',0,'enemy',0),100);
 c.resetBattleStages('enemy',0);assert.equal(c.hiddenCharge('enemy',0),null);
 assert.equal(c.moveHitChance({target:'enemy',accuracy:100},'ally',0,'enemy',0),100);
});
