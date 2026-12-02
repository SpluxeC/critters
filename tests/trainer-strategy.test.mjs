import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=read('game.js'),moves=JSON.parse(read('data/moves.json')).moves,species=JSON.parse(read('data/critters.json')).species;
function piece(start,end){const a=game.indexOf(start),b=game.indexOf(end,a);assert.ok(a>=0&&b>a);return game.slice(a,b);}
const weather=new Function(piece('const EMERALD_WEATHER_MOVES=','function abilityFor(p)')+'return EMERALD_WEATHER_MOVES')();
const registry=new Map([...moves,...weather].map(m=>[m.id,m])),speciesRegistry=new Map(species.map(p=>[p.speciesId,p]));
const validMove=id=>registry.get(id),speciesFor=p=>speciesRegistry.get(p.speciesId);
const allowed=(p,m)=>!!m&&(!m.exclusive||m.exclusiveSpeciesIds.includes(p.speciesId)&&p.level>=m.signatureMinLevel);
function loadoutHarness(){
 const opponentLoadouts=new WeakMap();
 const c=vm.createContext({speciesFor,validMove,moveAllowedFor:allowed,registeredLearnset:p=>p.levelUp||[],opponentLoadouts,averageHitCount:m=>m.multiHit.min===m.multiHit.max?m.multiHit.min:3});
 vm.runInContext(piece('function trainerDifficulty(','function prepareOpponentTraining('),c);
 return {c,opponentLoadouts};
}
test('Legal trainer loadouts across all species and progression levels',()=>{
 const {c,opponentLoadouts}=loadoutHarness();let count=0;
 for(const sp of species)for(const level of [5,18,35,55,70,100]){
  const p={speciesId:sp.speciesId,type:sp.types[0],level},ids=c.strategicTrainerLoadout(p,{kind:'trainer'});
  if(level<18){assert.equal(ids,null);continue;}
  if(!ids)continue;
  assert.ok(ids.length>=1&&ids.length<=4);assert.equal(new Set(ids).size,ids.length);assert.ok(ids.some(id=>validMove(id).power>0));
  for(const id of ids){assert.ok(sp.levelUp.some(q=>q.moveId===id&&q.level<=level));assert.ok(allowed(p,validMove(id)));}
  if(sp.signatureMoveId&&sp.levelUp.some(q=>q.moveId===sp.signatureMoveId&&q.level<=level)&&allowed(p,validMove(sp.signatureMoveId)))assert.ok(ids.includes(sp.signatureMoveId));
  assert.equal(JSON.stringify(ids),JSON.stringify(c.strategicTrainerLoadout(p,{kind:'trainer'})));
  assert.equal(c.strategicTrainerLoadout(p,{kind:'wild'}),null);
  opponentLoadouts.set(p,['opening-flick']);assert.equal(c.strategicTrainerLoadout(p,{kind:'trainer',champion:true}),null);count++;
 }
 assert.ok(count>=1000);
});
test('Difficulty progresses without changing early or wild teams',()=>{
 const {c}=loadoutHarness();
 for(const [data,level,tier] of [[{kind:'wild',champion:true},100,0],[{kind:'tutorial'},100,0],[{kind:'trainer'},17,0],[{kind:'trainer'},18,1],[{kind:'trainer'},35,2],[{kind:'trainer',paragon:true},35,3]])assert.equal(c.trainerDifficulty(data,level),tier);
 assert.ok(c.trainerAttackQuality({power:70,accuracy:100,type:'Rock'},['Rock'])>c.trainerAttackQuality({power:90,accuracy:90,type:'Rock',chargeState:'underground'},['Rock']));
});
function switchHarness(){
 const p=(name,hp=100)=>({name,hp,maxHp:100,level:65});
 const ally=[p('Player'),p('Player partner')],enemy=[p('Weak',40),p('Partner'),p('Reserve'),p('Fragile',5)];
 const battle={kind:'trainer',paragon:true,turn:3,enemySlots:[0,1],allySlots:[0,1],enemies:enemy,sideFields:{enemy:{ridges:2}},recharges:{enemy:{}},charges:{enemy:{}},volatileStatuses:{enemy:{}},statStages:{enemy:{}}};
 const log=[],events=[];
 const c=vm.createContext({battle,s:{party:ally},trainerDifficulty:d=>d.paragon?3:1,activeAllies:()=>[0,1],activeBinding:(side,i)=>battle.volatileStatuses.enemy[i]?.binding,chargedMove:(side,i)=>battle.charges.enemy[i],isEgg:p=>!!p.isEgg,entryHazardDamage:p=>Math.min(p.hp,16),resetBattleStages:(side,i)=>{delete battle.statStages.enemy[i];delete battle.volatileStatuses.enemy[i];},registerEffortParticipants:i=>events.push(['participants',i]),applyEntryHazard:(side,i)=>{enemy[i].hp-=Math.min(enemy[i].hp,16);events.push(['hazard',i]);},activateEntryWeather:(side,i)=>events.push(['weather',i]),matchupPressure:(a,b)=>a.name.startsWith('Player')?(b.name==='Weak'?35:8):a.name==='Reserve'?55:10});
 vm.runInContext(piece('function rememberBattleSwitch(','function spreadTargets(')+piece('function trainerSwitchRating(','function chooseTrainerAction('),c);
 return {c,battle,enemy,log,events};
}
test('Boss switch avoids entry knockout and honors binding, cooldown and budget',()=>{
 const {c,battle,enemy,log,events}=switchHarness(),action=c.chooseTrainerSwitch(0);
 assert.equal(action.target,2);assert.equal(action.kind,'switch');
 battle.paragon=false;assert.equal(c.chooseTrainerSwitch(0),null);battle.paragon=true;
 battle.volatileStatuses.enemy[0]={binding:true};assert.equal(c.chooseTrainerSwitch(0),null);delete battle.volatileStatuses.enemy[0];
 battle.charges.enemy[0]={moveId:'x'};assert.equal(c.chooseTrainerSwitch(0),null);delete battle.charges.enemy[0];
 battle.recharges.enemy[0]=1;assert.equal(c.chooseTrainerSwitch(0),null);delete battle.recharges.enemy[0];
 assert.equal(c.chooseTrainerSwitch(0,[{kind:'switch',target:2}]),null);
 assert.equal(c.performTrainerSwitch(action,log),true);assert.equal(battle.enemySlots[0],2);assert.equal(enemy[2].hp,84);
 assert.equal(c.redirectedBattleTarget('enemy',0),2);assert.equal(c.redirectedBattleTarget('ally',0),0);
 assert.equal(battle.tacticalSwitches,1);assert.equal(battle.lastTacticalSwitch,3);
 assert.equal(JSON.stringify(events),JSON.stringify([['participants',2],['hazard',2],['weather',2]]));
 assert.equal(c.performTrainerSwitch(action,log),false);
 assert.equal(c.chooseTrainerSwitch(1),null);battle.turn=6;battle.tacticalSwitches=2;assert.equal(c.chooseTrainerSwitch(1),null);
});
test('Command ordering and target redirection preserve active slots',()=>{
 const {c}=switchHarness();
 c.rememberBattleSwitch('ally',1,3);assert.equal(c.redirectedBattleTarget('ally',1),3);assert.equal(c.redirectedBattleTarget('ally',0),0);
 vm.runInContext(piece('function orderBattleActions(','function recentBattleLog('),c);
 const queue=c.orderBattleActions([{actor:0,kind:'move',moveId:'a'}],[{enemyIndex:0,kind:'switch',target:2},{enemyIndex:1,move:{priority:0},target:0}],()=>50,()=>({priority:2}),()=>.5);
 assert.equal(queue[0].action.kind,'switch');assert.equal(queue[1].side,'ally');
});
test('Later generated teams preserve type, level and local constraints',()=>{
 const p=(id,type,role,areaId='x',minLevel=1)=>({speciesId:id,types:['Rock',type],role,habitats:[{areaId,minLevel}]});
 const reg=new Map([p('a','Fire','defender'),p('b','Fire','defender'),p('c','Water','support'),p('d','Ice','support','x',99),p('e','Grass','support','y')].map(p=>[p.speciesId,p]));
 const c=vm.createContext({speciesRegistry:reg,breedingLegendary:()=>false,critter:(id,level)=>({id,level})});
 vm.runInContext(piece('function trainerCandidatePool(','function rivalPartnerAtLevel('),c);
 const used=new Set(['a']),result=c.trainerSpecies('Rock',25,'x','test',1,used);
 assert.equal(result.id,'c');assert.equal(result.level,25);assert.ok(used.has('c'));
});
