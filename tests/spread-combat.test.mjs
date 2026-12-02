import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=read('game.js'),moves=JSON.parse(read('data/moves.json')).moves,species=JSON.parse(read('data/critters.json')).species;
function setup(){
 const p=(name,types=['Rock'])=>({name,type:types[0],types,hp:100,maxHp:100,level:50,attack:100,defense:100,specialAttack:100,specialDefense:100,status:'',moves:[],movePP:{}});
 const ally=[p('A'),p('B')],enemy=[p('X'),p('Y')];
 const battle={mode:2,allySlots:[0,1],enemySlots:[0,1],enemies:enemy,focus:{0:0},guards:{},enemyGuards:{},charges:{ally:{},enemy:{}},statStages:{ally:{},enemy:{}},volatileStatuses:{ally:{},enemy:{}},acted:{ally:{},enemy:{}}};
 const log=[],faints=[],random=Object.create(Math);random.random=()=>.1;
 const registry=new Map(moves.map(m=>[m.id,m]));
 const c=vm.createContext({battle,s:{party:ally},Math:random,STAT_FORMULA_VERSION:2,defendTypes:p=>p.types,mult:()=>1,damageCategory:m=>m.category,combatStat:(p,k)=>p[k],activeModifier:()=>1,abilityCriticalChance:()=>0,abilityDamageFactor:()=>1,abilityHitFactor:()=>1,abilityBlocksStatus:()=>false,weatherDamageFactor:()=>1,effectiveBattleWeather:()=>'',boundedStatInteger:(v,min,max,fallback=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback,activeAllies:()=>battle.allySlots.filter(i=>ally[i].hp>0),activeEnemies:()=>battle.enemySlots.filter(i=>enemy[i].hp>0),normalizeMoves:()=>{},validMove:id=>registry.get(id),moveAllowedFor:()=>true,chargedMove:(side,i)=>battle.charges[side][i]||null,defeatFoe:i=>faints.push(i)});
 const a=game.indexOf('const STAGE_LIMIT='),b=game.indexOf('function endOfTeamTurn(',a);assert.ok(a>=0&&b>a);vm.runInContext(game.slice(a,b),c);
 const use=(id,side='ally',actor=0,target=0)=>{const m=registry.get(id),q=(side==='ally'?ally:enemy)[actor];if(!q.moves.includes(id)){q.moves.push(id);q.movePP[id]=m.pp;}c.performMove(q,m,side,actor,target,log);return q;};
 return {c,battle,ally,enemy,log,faints,use,registry};
}
test('Phase 20 all seven updated moves retain their IDs and authored learners',()=>{
 for(const id of ['foam-burst','geode-burst','cyclone-sweep','sound-burst','quake-stomp','clean-slate','stillpoint-wave']){
  assert.ok(moves.some(m=>m.id===id));assert.ok(species.some(s=>s.levelUp.some(q=>q.moveId===id)),id);
 }
});
test('Phase 20 spread executes once, affects both opponents and spends one PP',()=>{
 const {c,battle,ally,enemy,use,registry}=setup();
 const m=registry.get('foam-burst');
 assert.equal(c.spreadTargets(m,'ally',0).length,2);
 assert.equal(c.spreadDamageFactor(m,'ally',0),.5);
 const actor=use(m.id);
 assert.equal(actor.movePP[m.id],m.pp-1);
 assert.ok(enemy[0].hp<100);assert.equal(enemy[0].hp,enemy[1].hp);
 assert.equal(ally[1].hp,100);
 const first=enemy[0].hp;
 battle.enemySlots=[0];assert.equal(c.spreadDamageFactor(m,'ally',0),1);
 use(m.id);assert.ok(first-enemy[0].hp>100-first);
 assert.equal(actor.movePP[m.id],m.pp-2);
});
test('Phase 20 spread factor stays fixed across KOs, and faint rewards occur once',()=>{
 const {enemy,use,faints,registry}=setup();enemy[0].hp=1;
 use('foam-burst');assert.equal(enemy[0].hp,0);assert.deepEqual(faints,[0]);
 const comparison=setup();comparison.use('foam-burst');assert.equal(enemy[1].hp,comparison.enemy[1].hp);
 const both=setup();both.enemy.forEach(p=>p.hp=1);both.use('foam-burst');assert.deepEqual(both.faints,[0,1]);assert.equal(both.ally[0].movePP['foam-burst'],registry.get('foam-burst').pp-1);
});
test('Phase 20 friendly fire excludes user, Flying and hidden targets',()=>{
 const {c,battle,ally,enemy,use}=setup();
 ally[1].types=['Flying','Rock'];battle.charges.enemy[0]={hidden:'airborne'};
 assert.equal(c.spreadTargets({spread:'all_others'},'ally',0).length,3);
 use('quake-stomp');assert.equal(ally[0].hp,100);assert.equal(ally[1].hp,100);assert.equal(enemy[0].hp,100);assert.ok(enemy[1].hp<100);
 const other=setup();other.use('quake-stomp');assert.ok(other.ally[1].hp<100);assert.equal(other.ally[0].hp,100);
 const reversed=setup();reversed.use('foam-burst','enemy');assert.ok(reversed.ally.every(p=>p.hp<100));assert.equal(reversed.enemy[1].hp,100);
});
test('Phase 20 spread secondary effects resolve independently and missed targets are unharmed',()=>{
 const {battle,enemy,use}=setup();battle.acted.enemy[1]=true;use('geode-burst');
 assert.equal(battle.volatileStatuses.enemy[0].flinch,true);assert.equal(battle.volatileStatuses.enemy[1]?.flinch,undefined);
 const q=setup();q.battle.charges.enemy[0]={hidden:'underground'};q.use('foam-burst');assert.equal(q.enemy[0].hp,100);assert.ok(q.enemy[1].hp<100);
});
test('Phase 20 clearing preserves unrelated field state and acts on the correct team',()=>{
 const {c,battle,ally,use}=setup();
 battle.sideFields={ally:{ridges:3,screens:{physical:4}},enemy:{ridges:2,screens:{special:3}}};
 battle.terrain={type:'Rock',turns:3};battle.weather={kind:'rain',turns:4};battle.guards={0:true};battle.enemyGuards={1:true};
 battle.statStages.ally[0]={attack:3};battle.statStages.enemy[0]={defense:-2};ally[0].status='poison';battle.volatileStatuses.ally[0]={binding:{turns:2,sourceSide:'enemy',sourceIndex:0}};
 use('clean-slate');assert.equal(battle.sideFields.ally.ridges,undefined);assert.equal(battle.sideFields.enemy.ridges,2);assert.equal(ally[0].status,'');assert.equal(battle.volatileStatuses.ally[0],undefined);assert.equal(battle.sideFields.ally.screens.physical,4);
 use('stillpoint-wave');assert.equal(battle.sideFields.ally.screens,undefined);assert.equal(battle.sideFields.enemy.screens,undefined);assert.equal(battle.terrain,null);assert.equal(battle.weather.kind,'rain');assert.equal(battle.sideFields.enemy.ridges,2);assert.equal(battle.statStages.ally[0].attack,0);assert.equal(battle.statStages.enemy[0].defense,0);assert.equal(Object.keys(battle.guards).length,0);assert.equal(Object.keys(battle.enemyGuards).length,0);
});
