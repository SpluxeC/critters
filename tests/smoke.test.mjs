import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const species=JSON.parse(readFileSync(new URL('../data/critters.json',import.meta.url),'utf8')).species;
const moves=JSON.parse(readFileSync(new URL('../data/moves.json',import.meta.url),'utf8')).moves;

// Capture fixtures load the actual status, rounding, and shake functions.
function captureFixture(speciesFor=()=>null){
 const ctx=vm.createContext({speciesFor});
 for(const [first,last] of [
  ['function boundedStatInteger(','// Phase 16.4'],
  ['const MAJOR_STATUS_NAMES=','function normalizeMajorStatus('],
  ['function captureShakeThreshold(','function addCapturedCritter(']
 ]){
  const a=game.indexOf(first),b=game.indexOf(last,a);
  assert.ok(a>=0&&b>a,first);
  vm.runInContext(game.slice(a,b),ctx);
 }
 return ctx;
}
function extract(start,end,context){
 const at=game.indexOf(start),finish=game.indexOf(end,at);
 assert.ok(at>=0&&finish>at,'Expected game function boundaries '+start);
 const sandbox=vm.createContext(context);
 vm.runInContext(game.slice(at,finish),sandbox);
 // Load production dependencies that now live outside the original extracted blocks.
 const load=(first,last)=>{
  const a=game.indexOf(first),b=game.indexOf(last,a);
  assert.ok(a>=0&&b>a,'Missing production dependency '+first);
  vm.runInContext(game.slice(a,b),sandbox);
 };
 if(start==='const STORY_STRUCTURE='){
  // Legacy story fixtures still execute the actual Hoshino-aware area and encounter helpers.
  if(!('s' in context))sandbox.s=null;
  load('let hoshinoRuntime=null,','const hoshinoCapabilities=');
  load('const HOSHINO_STORY_AREAS=','function configureHoshinoStory(');
 }
 if(start==='const STAGE_LIMIT='){
  if(!('emeraldTrait' in context))sandbox.emeraldTrait=()=>''; // neutral trait fixture
  load('const BATTLE_WEATHER_NAMES=','function weatherDamageFactor(');
 }
 if(start==='const PASSIVE_ABILITIES=')load('const TYPE_DAMAGE_CATEGORY=','function registerClassifiedMove(');
 return sandbox;
}
// Recreate the same registry order used at runtime: fallbacks, JSON, weather.
function effectiveMoveCatalog(){
 const ctx=vm.createContext({moveRegistry:new Map()});
 const a=game.indexOf('const TYPE_DAMAGE_CATEGORY='),b=game.indexOf('let moveDataReady=',a);
 const c=game.indexOf('const EMERALD_WEATHER_MOVES='),d=game.indexOf('function abilityFor(',c);
 assert.ok(a>=0&&b>a&&c>=0&&d>c);
 vm.runInContext(game.slice(a,b)+game.slice(c,d),ctx);
 for(const move of moves)assert.equal(ctx.registerClassifiedMove(move),true,move.id);
 const weather=vm.runInContext('EMERALD_WEATHER_MOVES',ctx);
 assert.equal(weather.length,7);
 for(const move of weather){
  assert.equal(ctx.moveRegistry.has(move.id),false,'Runtime move ID collision: '+move.id);
  assert.equal(ctx.registerClassifiedMove(move),true,move.id);
 }
 return Array.from(ctx.moveRegistry.values());
}
test('effective move registry includes all weather moves and resolves every authored learner',()=>{
 const catalog=effectiveMoveCatalog(),ids=new Map(catalog.map(m=>[m.id,m]));
 assert.equal(ids.size,325); // 318 JSON moves (including both fallbacks) + 7 weather moves.
 for(const m of catalog){
  assert.ok(typeof m.name==='string'&&m.name.length&&Number.isInteger(m.pp)&&m.pp>0,m.id);
  assert.ok(['physical','special','status'].includes(m.category),m.id);
 }
 for(const sp of species)for(const entry of sp.levelUp||[]){
  const m=ids.get(entry.moveId);
  assert.ok(m,sp.name+' unresolved move '+entry.moveId);
  if(m.exclusive){
   assert.ok(m.exclusiveSpeciesIds.includes(sp.speciesId),sp.name+' illegal exclusive move '+m.id);
   assert.ok(entry.level>=(m.signatureMinLevel||1),sp.name+' learns exclusive move too early');
  }
 }
 for(const [id,weather] of [['sunbreak','sun'],['raincall','rain'],['dust-gale','sandstorm'],['frostfall','hail']]){
  assert.equal(ids.get(id).effect.id,'weather');assert.equal(ids.get(id).effect.name,weather);
 }
 assert.equal(ids.get('sunlance').solarCharge,true);
 assert.equal(ids.get('stormbolt').weatherThunder,true);
 assert.equal(ids.get('bloom-renewal').effect.weatherHeal,true);
});
const stones=['Grass','Water','Fire','Rock','Electric','Ice','Flying','Shadow','Ghost','Venom','Psychic','Fighting','Normal','Steel','Ground'];
test('game source parses',()=>assert.doesNotThrow(()=>new Function(game)));
test('species, moves, and evolution links have valid IDs',()=>{
 assert.equal(species.length,212);
 assert.equal(moves.length,318);
 const speciesIds=new Set(species.map(s=>s.speciesId));
 const moveIds=new Set(effectiveMoveCatalog().map(m=>m.id));
 assert.equal(speciesIds.size,species.length);
 assert.equal(new Set(moves.map(m=>m.id)).size,moves.length);
 for(const sp of species){
  assert.ok(Array.isArray(sp.habitats),sp.name+' has invalid habitats');
  if(!sp.habitats.length)assert.ok(sp.catalogOnly||species.some(parent=>parent.speciesId===sp.evolvesFrom&&(parent.evolvesTo?.speciesId===sp.speciesId||parent.evolutionBranches?.some(rule=>rule.speciesId===sp.speciesId))),sp.name+' has no home habitat or valid evolution source');
  assert.ok(sp.habitats.every(h=>Number.isFinite(h.minLevel)&&Number.isFinite(h.maxLevel)&&h.minLevel<=h.maxLevel));
  for(const learn of sp.levelUp||[])assert.ok(moveIds.has(learn.moveId),sp.name+' has unknown move '+learn.moveId);
  if(!sp.evolvesTo)continue;
  assert.ok(speciesIds.has(sp.evolvesTo.speciesId),sp.name+' has missing evolution');
  assert.ok(Number.isInteger(sp.evolvesTo.minLevel)&&sp.evolvesTo.minLevel>=1);
  if(sp.evolvesTo.stone)assert.ok(stones.some(t=>t+' Stone'===sp.evolvesTo.stone),sp.name+' has unknown evolution stone');
 }
 assert.equal(species.filter(sp=>sp.evolvesTo?.stone).length,4); // Seven retired draft rules replaced by Kyle-approved families; Tufto branches unchanged.
});
test('capture shake boundaries use four independent rolls and guarantee only at full threshold',()=>{
 const ctx=captureFixture(p=>({catchRate:p.catchRate}));
 const foe={hp:100,maxHp:100,catchRate:120};
 const threshold=ctx.captureShakeThreshold(foe);
 let rolls=0;
 assert.equal(ctx.rollCapture(foe,()=>{rolls++;return (threshold-1)/65536}),true);
 assert.equal(rolls,4);
 for(let failure=0;failure<4;failure++){
  rolls=0;
  assert.equal(ctx.rollCapture(foe,()=>rolls++===failure?threshold/65536:0),false);
  assert.equal(rolls,failure+1);
 }
 assert.equal(ctx.rollCapture({hp:1,maxHp:100,catchRate:255,status:'sleep'},()=>{throw Error('Guaranteed capture should not roll')}),true);
 assert.equal(ctx.rollCapture({hp:0,maxHp:100,catchRate:255},()=>0),false);
 assert.ok(ctx.captureChance({...foe,catchRate:3})<ctx.captureChance(foe));
 assert.equal(ctx.captureChance({...foe,status:'freeze'}),ctx.captureChance({...foe,status:'sleep'}));
 for(const status of ['poison','toxic','burn','paralysis'])assert.equal(ctx.captureChance({...foe,status}),ctx.captureChance({...foe,status:'burn'}));
});
test('capture beam eligibility and charge consumption preserve the battery rules',()=>{
 const state={beamBattery:{tier:0,charge:1},money:100};
 const battle={kind:'wild',enemies:[{hp:1,maxHp:20}]};
 const ctx=extract('const BEAM_BATTERIES=','function beamBattleButton(',{s:state,battle,hiddenCharge:()=>null});
 assert.equal(ctx.canFireBeam(),true);
 assert.equal(ctx.consumeBeamCharge(state),true);
 assert.equal(ctx.canFireBeam(),false);
 assert.equal(ctx.consumeBeamCharge(state),false);
 assert.equal(state.beamBattery.charge,0);
 assert.equal(ctx.rechargeBeam(state),true);
 assert.equal(state.money,70);
 assert.equal(state.beamBattery.charge,10);
 battle.kind='trainer';assert.equal(ctx.canFireBeam(),false);
 battle.kind='wild';battle.enemies[0].hp=0;assert.equal(ctx.canFireBeam(),false);
 battle.enemies[0].hp=1;ctx.hiddenCharge=()=> 'airborne';assert.equal(ctx.canFireBeam(),false);
});
test('capture odds stay bounded and favor weakened targets',()=>{
 const {captureChance}=captureFixture();
 const full=captureChance({hp:100,maxHp:100});
 const low=captureChance({hp:1,maxHp:100});
 assert.equal(full,(Math.floor(1048560/25)/65536)**4);
 assert.equal(low,(Math.floor(1048560/19)/65536)**4);
 assert.ok(low>full&&low<=1);
 assert.equal(captureChance({hp:0,maxHp:0}),0);
});
test('eighth party slot is the limit, extra captures go home',()=>{
 const s={party:Array.from({length:7},(_,i)=>({slot:i})),storage:[]};
 const {addCapturedCritter}=extract('function addCapturedCritter(','function performPlayerAction(',{s,PARTY_LIMIT:8});
 assert.equal(addCapturedCritter({name:'eighth'}),'Party');
 assert.equal(s.party.length,8);
 assert.equal(addCapturedCritter({name:'ninth'}),'Home');
 assert.equal(s.party.length,8);
 assert.equal(s.storage.length,1);
});
test('stone evolutions need the level and a stone; badge conditions stack',()=>{
 const s={inventory:{'Ground Stone':1,'Steel Stone':1},badges:0,area:'town'};
 const {evolutionReady}=extract('function evolutionReady(','function registerEvolution(',{
  s,evolutionRule:p=>p.rule,evolutionTarget:r=>r.target,
  EVOLUTION_STONES:{'Ground Stone':'Ground','Steel Stone':'Steel'},worldHour:()=>12
 });
 const ground={speciesId:'a',hp:10,level:11,rule:{minLevel:12,stone:'Ground Stone',target:{speciesId:'b',types:['Ground']}}};
 assert.equal(evolutionReady(ground,true),false);
 ground.level=12;
 assert.equal(evolutionReady(ground,false),false);
 assert.equal(evolutionReady(ground,true),true);
 s.inventory['Ground Stone']=0;
 assert.equal(evolutionReady(ground,true),false);
 const steel={speciesId:'c',hp:10,level:23,rule:{minLevel:23,stone:'Steel Stone',condition:{kind:'badge',minimum:1},target:{speciesId:'d',types:['Steel']}}};
 assert.equal(evolutionReady(steel,true),false);
 s.badges=1;
 assert.equal(evolutionReady(steel,true),true);
});
test('side quests count only captures since accepting and landmarks when found',()=>{
 const s={sideQuests:{field:{status:'active',baseline:3},shrine:{status:'active'}},questCaptureCounts:{route1:4},discoveries:{}};
 const {sideQuestProgress,sideQuestGoal}=extract('function sideQuestProgress(','function sideQuestRewardLabel(',{s});
 const field={id:'field',kind:'captures',captureArea:'route1',required:2};
 const shrine={id:'shrine',kind:'landmark',landmark:'exp-forest'};
 assert.equal(sideQuestProgress(field),1);
 assert.equal(sideQuestGoal(field),2);
 s.questCaptureCounts.route1=5;
 assert.equal(sideQuestProgress(field),2);
 assert.equal(sideQuestProgress(shrine),0);
 s.discoveries['exp-forest']=true;
 assert.equal(sideQuestProgress(shrine),1);
});
test('Last Resort never writes itself into the learned move slots',()=>{
 assert.ok(game.includes('const fallback=moveId===\'opening-flick\''));
 assert.ok(!game.includes('actor.moves=[moveId,...actor.moves]'));
});

test('classic battle menus keep the three choices, move overlay and Index actions',()=>{
 const start=game.indexOf('function battleMainActions(mode){');
 const finish=game.indexOf('\nfunction queueBattleAction(',start);
 assert.ok(start>=0&&finish>start,'Battle renderer exists');
 const s={party:[{name:'Tester',type:'Water',level:8,hp:20,maxHp:30,moves:['tide-splash'],movePP:{'tide-splash':10}}],inventory:{Potion:2,Revive:0}};
 const battle={phase:'choose',uiMenu:'root',allySlots:[0],enemySlots:[0],enemies:[{name:'Wildling',type:'Grass',hp:30,maxHp:35}],pending:[],acting:0,kind:'wild',mode:1,turn:1,feedback:'A wild Critter appeared!'};
 let screen='';
 const context={battle,s,
  activeEnemies:()=>[0],activeAllies:()=>[0],normalizeMoves:()=>{},chargedMove:()=>null,damageCategory:m=>m.category,
  validMove:id=>id==='tide-splash'?{id,name:'Tide Splash',type:'Water',target:'enemy',category:'special',power:40,pp:15}:null,
  getMove:()=>({name:'Tide Splash',type:'Water',target:'enemy',category:'special',power:40,pp:15}),
  escapeHtml:v=>String(v),battleHeader:v=>'<div class="combatArena">'+v+'</div>',battleMessage:v=>v||'',attachCombatNarrator:()=>{},
  recentBattleLog:()=>'',earlyBattleTip:()=>'',open:(title,html)=>{screen=html},
  $:()=>({hidden:false}),document:{querySelectorAll:()=>[]},
  captureChance:()=>.5,itemQty:()=>2,queueBattleAction:()=>{},selectPoke:()=>{},selectRevive:()=>{}};
 const sandbox=vm.createContext(context);
 vm.runInContext(game.slice(start,finish),sandbox);
 sandbox.renderBattle();
 assert.match(screen,/id="menuBattle"/);assert.match(screen,/id="menuUse"/);assert.match(screen,/id="menuCritters"/);assert.match(screen,/id="menuEscape"/);
 assert.doesNotMatch(screen,/battleMovesAround/);
 battle.uiMenu='battle';sandbox.renderBattle();
 assert.match(screen,/battleMovesAround/);assert.match(screen,/Tide Splash/);
 assert.match(screen,/id="menuBattle" aria-pressed="true">Attack<\/button>/);
 assert.doesNotMatch(screen,/classicSubmenu|id="battleGuard"|id="battleFocus"|Choose a move/);
 assert.match(screen,/data-move-target="0"/);
 // Index is a separate full-screen watch; it should not be a small arena submenu.
 assert.match(game,/openBattleIndex\('items'\)/);
 assert.match(game,/openBattleIndex\('clock'\)/);
 battle.uiMenu='root';battle.kind='trainer';sandbox.renderBattle();
 assert.match(screen,/id="menuEscape" disabled/);
});

test('battle environments use the actual map area, nearby tile and time',()=>{
 const start=game.indexOf('const BATTLE_AREAS=');
 const end=game.indexOf('function startBattle(data,msg){',start);
 assert.ok(start>=0&&end>start);
 const s={area:'route1',x:8,y:9},T={rice:6,tall:11,stone:16,flower:7,path:1,water:13};
 const tiles=Array.from({length:26},()=>Array(34).fill(0));tiles[9][8]=T.rice;
 const ctx=vm.createContext({s,tiles,T,SECRET_AREAS:{},REGIONAL_EXPANSION:{},TOWN_ROOMS:{},GYM_CHALLENGES:[],hoshinoActive:()=>false,worldPhase:()=> 'Dusk'});
 vm.runInContext(game.slice(start,end),ctx);
 const first=ctx.battleEnvironment();
 assert.equal(first.area,'route1');assert.equal(first.terrain,'rice');assert.equal(first.phase,'Dusk');
 s.area='lab';tiles[9][8]=T.path;
 const indoor=ctx.battleEnvironment();
 assert.equal(indoor.area,'lab');assert.equal(indoor.terrain,'field');assert.equal(indoor.backdrop,'laboratory');assert.equal(indoor.phase,'Day');assert.equal(indoor.enclosed,true);
 // An earlier battle snapshot must not change when the player enters a building.
 assert.equal(first.area,'route1');assert.equal(first.terrain,'rice');
 s.area='cave';tiles[9][8]=T.stone;
 assert.equal(ctx.battleEnvironment().terrain,'stone');
});
test('all overworld and interior arenas have specific visual variants',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const area of ['village','route1','town','route2','forest','route3','cave','garden','gym','lab','home','neighbor']){
  assert.ok(html.includes('.arena-'+area),area+' is missing battle scenery CSS');
 }
 assert.match(game,/environment:battleEnvironment\(data\)/);
 assert.match(game,/battleEnvironmentClass\(\)/);
});

test('approved painted battle scenes have lighting variants and correct outdoor/interior assignments',()=>{
 const start=game.indexOf('const BATTLE_AREAS='),end=game.indexOf('function startBattle(data,msg){',start);assert.ok(start>=0&&end>start);
 const s={area:'route1',x:0,y:0},T={rice:6,path:1,stone:16,water:13,tall:11,flower:7},tiles=[[6]];
 const c=vm.createContext({s,T,tiles,GYM_CHALLENGES:[],REGIONAL_EXPANSION:{},TOWN_ROOMS:{},SECRET_AREAS:{},hoshinoActive:()=>false,worldPhase:()=> 'Dusk',battle:null});
 vm.runInContext(game.slice(start,end)+';globalThis.outdoor=HOSHINO_BATTLE_BACKDROPS;globalThis.enclosed=HOSHINO_ENCLOSED_BACKDROPS;',c);
 const a=game.indexOf('const BATTLE_SCENE_ART='),z=game.indexOf('function battleHeader(',a);assert.ok(a>=0&&z>a);vm.runInContext(game.slice(a,z),c);
 for(const scene of [...c.outdoor,...c.enclosed])for(const phase of ['Dawn','Day','Dusk','Night']){
  const path=c.battleLightingPath({backdrop:scene,phase});assert.ok(path);const file=readFileSync(new URL('../'+path,import.meta.url));assert.equal(file.subarray(0,4).toString(),'RIFF');assert.equal(file.subarray(8,12).toString(),'WEBP');assert.ok(file.length>1000,path);
  assert.match(c.battleEnvironmentClass({area:'route1',terrain:'field',phase,backdrop:scene}),/scene-hoshino/);
 }
 for(const [area,backdrop] of Object.entries({route1:'rice',route2:'bamboo',forest:'woodland',route3:'mountains',cave:'cave',town:'town',garden:'town',lab:'laboratory',home:'training-hall'})){
  s.area=area;tiles[0][0]=area==='route1'?T.rice:T.path;const env=c.battleEnvironment();assert.equal(env.backdrop,backdrop,area);assert.equal(env.phase,['cave','lab','home'].includes(area)?'Day':'Dusk');
 }
});

test('opening and closing the full-screen Index preserves the current battle turn',()=>{
 const start=game.indexOf('function battleIndexActive(){');
 const end=game.indexOf('function indexParty(){',start);
 assert.ok(start>=0&&end>start);
 const battle={phase:'choose',turn:3,pending:[{actor:0,kind:'move'}],acting:1,uiMenu:'root',indexOpen:false};
 let indexRenders=0,battleRenders=0;
 const context=vm.createContext({battle,indexPageMemory:new Map(),renderIndex:()=>{indexRenders++},renderBattle:()=>{battleRenders++}});
 vm.runInContext("let indexTab='clock',indexSelection=0;"+game.slice(start,end),context);
 context.openBattleIndex();
 assert.equal(battle.indexOpen,true);
 assert.equal(battle.acting,1);assert.equal(battle.turn,3);
 assert.equal(battle.pending.length,1);
 assert.equal(indexRenders,1);
 context.returnFromBattleIndex();
 assert.equal(battle.indexOpen,false);
 assert.equal(battle.uiMenu,'root');
 assert.equal(battle.acting,1);assert.equal(battle.turn,3);
 assert.equal(battle.pending.length,1);
 assert.equal(battleRenders,1);
});
test('battle Index provides real battle actions and takes over the screen',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const selector of ['#shade:has(.combatTop) .modal','#shade:has(.battleIndexShell) .modal',
  '.classicMainMenu','#shade:has(.combatTop) .combatArena','#shade .battleIndexShell']){
  assert.ok(html.includes(selector),selector+' full-screen CSS missing');
 }
 assert.match(game,/id="watchReturnBattle"/);
 assert.match(game,/data-index-battle-switch=/);
 assert.match(game,/id="watchBattlePotion"/);
 assert.match(game,/id="watchBattleRevive"/);
 assert.match(game,/beamBattleButton\('watchBattleBeam'\)/);
 assert.match(game,/battle.indexOpen=false;queueBattleAction/);
});

test('Critter species IDs are the Index numbers with starter families first',()=>{
 assert.equal(species.length,212);
 const idSet=new Set(species.map(sp=>sp.speciesId));
 for(let i=0;i<species.length;i++){
  const sp=species[i],expected='cr-'+String(i+1).padStart(3,'0')+'-';
  assert.ok(sp.speciesId.startsWith(expected),'wrong ID at '+(i+1)+' '+sp.name);
  assert.equal(Object.hasOwn(sp,'number'),false,'no separate display number allowed');
  if(i<209)assert.ok(sp.legacySpeciesId,'old ID alias missing for save migration');
  if(sp.evolvesTo){
   assert.ok(idSet.has(sp.evolvesTo.speciesId));
   const to=species.find(x=>x.speciesId===sp.evolvesTo.speciesId);
   assert.equal(to.evolvesFrom,sp.speciesId,'evolution link not reciprocal');
   if(sp.speciesId==='cr-067-sapshrew')assert.equal(to.speciesId,'cr-075-junibun','approved stable-ID Verdarex exception');
   else if(Object.hasOwn({"cr-182-quartzling":"cr-144-gemhorn","cr-090-sludgekip":"cr-175-marshling","cr-026-emberpuff":"cr-160-ashwhirl","cr-037-froststoat":"cr-208-blizzlet","cr-040-driftkip":"cr-098-echomind","cr-038-brinefin":"cr-113-stormew","cr-039-coraloo":"cr-168-astralkip","cr-030-thornix":"cr-204-shiverkin","cr-041-glintgill":"cr-145-ohmlet","cr-042-wavetail":"cr-096-dimling","cr-043-icicleaf":"cr-173-stinglet","cr-083-shadeleaf":"cr-104-furnacat","cr-104-furnacat":"cr-084-blacket","cr-157-splashowl":"cr-159-brookettle","cr-159-brookettle":"cr-133-fogwisp","cr-086-spiritick":"cr-170-fistip","cr-170-fistip":"cr-082-nightquill"},sp.speciesId))assert.equal(to.speciesId,{"cr-182-quartzling":"cr-144-gemhorn","cr-090-sludgekip":"cr-175-marshling","cr-026-emberpuff":"cr-160-ashwhirl","cr-037-froststoat":"cr-208-blizzlet","cr-040-driftkip":"cr-098-echomind","cr-038-brinefin":"cr-113-stormew","cr-039-coraloo":"cr-168-astralkip","cr-030-thornix":"cr-204-shiverkin","cr-041-glintgill":"cr-145-ohmlet","cr-042-wavetail":"cr-096-dimling","cr-043-icicleaf":"cr-173-stinglet","cr-083-shadeleaf":"cr-104-furnacat","cr-104-furnacat":"cr-084-blacket","cr-157-splashowl":"cr-159-brookettle","cr-159-brookettle":"cr-133-fogwisp","cr-086-spiritick":"cr-170-fistip","cr-170-fistip":"cr-082-nightquill"}[sp.speciesId],'approved stable-ID evolution exception');
   else if(sp.speciesId==='cr-119-rimesnout')assert.equal(to.speciesId,'cr-212-rimesnout-middle','approved new middle Index slot');
   else if(sp.speciesId==='cr-212-rimesnout-middle')assert.equal(to.speciesId,'cr-120-snowwhisk','retain Snowwhisk save ID');
   else if(sp.legacyDisplayName&&Object.hasOwn(JSON.parse(readFileSync(new URL('../data/approved-dec7-mapping.json',import.meta.url),'utf8')).evolutions,sp.speciesId))assert.equal(to.speciesId,JSON.parse(readFileSync(new URL('../data/approved-dec7-mapping.json',import.meta.url),'utf8')).evolutions[sp.speciesId],'Dec 7 approved stable slot mapping');
   else if(Object.hasOwn(JSON.parse(readFileSync(new URL('../data/approved-dec9-mapping.json',import.meta.url),'utf8')).evolutions,sp.speciesId))assert.equal(to.speciesId,JSON.parse(readFileSync(new URL('../data/approved-dec9-mapping.json',import.meta.url),'utf8')).evolutions[sp.speciesId],'Dec 9 approved stable slot mapping');
   else if(Object.hasOwn(JSON.parse(readFileSync(new URL('../data/approved-colossar-mapping.json',import.meta.url),'utf8')).evolutions,sp.speciesId))assert.equal(to.speciesId,JSON.parse(readFileSync(new URL('../data/approved-colossar-mapping.json',import.meta.url),'utf8')).evolutions[sp.speciesId],'Colossar approved stable slot mapping');
   else if(Object.hasOwn(JSON.parse(readFileSync(new URL('../data/approved-tecturion-mapping.json',import.meta.url),'utf8')).evolutions,sp.speciesId))assert.equal(to.speciesId,JSON.parse(readFileSync(new URL('../data/approved-tecturion-mapping.json',import.meta.url),'utf8')).evolutions[sp.speciesId],'Tecturion approved stable slot mapping');
   else if(Object.hasOwn(JSON.parse(readFileSync(new URL('../data/approved-dec12-mapping.json',import.meta.url),'utf8')).evolutions,sp.speciesId))assert.equal(to.speciesId,JSON.parse(readFileSync(new URL('../data/approved-dec12-mapping.json',import.meta.url),'utf8')).evolutions[sp.speciesId],'Owlish keeps its existing evolved form save ID');
   else if(Object.hasOwn(JSON.parse(readFileSync(new URL('../data/approved-forest-peacock-mapping.json',import.meta.url),'utf8')).evolutions,sp.speciesId))assert.equal(to.speciesId,JSON.parse(readFileSync(new URL('../data/approved-forest-peacock-mapping.json',import.meta.url),'utf8')).evolutions[sp.speciesId],'forest and peacock stable slot mapping');
  else assert.equal(species.indexOf(to),i+1,'evolved form must immediately follow');
  }
 }
 assert.deepEqual(species.slice(0,9).map(sp=>sp.types[0]),[
  'Water','Water','Water','Rock','Rock','Rock','Electric','Electric','Electric']);
 assert.equal(species.filter(x=>x.starterFamily).length,9);
 assert.equal(species.filter(x=>x.starterFamily==='Water').length,3);
 assert.equal(species.filter(x=>x.starterFamily==='Rock').length,3);
 assert.equal(species.filter(x=>x.starterFamily==='Electric').length,3);
 for(const [t,id] of [['Water','starter-water-tidal-heart'],['Rock','starter-rock-bedrock-vow'],['Electric','starter-electric-storm-promise']]){
  const sig=moves.find(x=>x.id===id);
  assert.ok(sig&&sig.type===t,'missing signature move for '+t);
  assert.ok(species.filter(x=>x.starterFamily===t).every(x=>x.levelUp.some(l=>l.moveId===id)),'signature not learnable by all '+t+' forms');
  assert.ok(species.filter(x=>x.starterFamily!==t).every(x=>!x.levelUp.some(l=>l.moveId===id)),'signature move leaked to another family');
 }
});
test('legacy saves migrate every old species ID to the authoritative new ID',()=>{
 const start=game.indexOf('function migrateSpeciesIds(){');
 const end=game.indexOf('const moveRegistry=',start);
 assert.ok(start>=0&&end>start);
 const old=species.find(sp=>sp.legacySpeciesId?.startsWith('cr-')&&sp.legacySpeciesId!==sp.speciesId&&!species.some(other=>other.speciesId===sp.legacySpeciesId));
 const s={
  party:[{speciesId:old.legacySpeciesId,level:15,evolutionHistory:[{from:old.legacySpeciesId,to:old.legacySpeciesId}]}],
  storage:[{speciesId:old.legacySpeciesId,level:12}],
  captureLog:[{speciesId:old.legacySpeciesId,type:'Grass'}],
  collection:{seen:{[old.legacySpeciesId]:{firstArea:'route2'}},caught:{[old.legacySpeciesId]:{firstArea:'route2',evolvedFrom:old.legacySpeciesId}}},
  evolutionNews:[{fromId:old.legacySpeciesId,toId:old.legacySpeciesId}]
 };
 const speciesRegistry=new Map(species.map(sp=>[sp.speciesId,sp]));
 const context=vm.createContext({s,speciesRegistry,STARTER_SPECIES_IDS:{Water:'cr-001-starter-water-1'},isEgg:p=>p?.isEgg===true&&!!p.egg});
 vm.runInContext(game.slice(start,end),context);
 context.migrateSpeciesIds();
 assert.equal(s.party[0].speciesId,old.speciesId);
 assert.equal(s.storage[0].speciesId,old.speciesId);
 assert.equal(s.captureLog[0].speciesId,old.speciesId);
 assert.equal(s.party[0].evolutionHistory[0].from,old.speciesId);
 assert.equal(s.collection.seen[old.speciesId].firstArea,'route2');
 assert.equal(s.collection.caught[old.speciesId].evolvedFrom,old.speciesId);
 assert.equal(s.evolutionNews[0].toId,old.speciesId);
 assert.equal(s.collection.seen[old.legacySpeciesId],undefined);
 context.migrateSpeciesIds();
 assert.equal(Object.keys(s.collection.seen).length,1,'migration must be idempotent');
});

test('v56 hotfix never guesses a legacy starter from same type or party position',()=>{
 const start=game.indexOf('function migrateSpeciesIds(){');
 const end=game.indexOf('const moveRegistry=',start);
 assert.ok(start>=0&&end>start);
 const starterId='cr-001-starter-water-1';
 const s={starter:'Water',
  party:[{type:'Water',name:'Caught Water Critter',level:5,speciesId:null},
         {type:'Water',name:'Another Water Critter',level:10,speciesId:null}],
  storage:[{type:'Water',name:'Old unmarked starter',speciesId:null},
           {type:'Water',name:'Verified starter',speciesId:null,starterOrigin:true}],
  collection:{seen:{},caught:{}},captureLog:[]};
 const registry=new Map(species.map(sp=>[sp.speciesId,sp]));
 const sandbox=vm.createContext({s,speciesRegistry:registry,starterSpeciesId:()=>starterId,isEgg:p=>p?.isEgg===true&&!!p.egg});
 vm.runInContext(game.slice(start,end),sandbox);
 sandbox.migrateSpeciesIds();
 assert.equal(s.party[0].speciesId,null,'same-type catch in slot zero must not be rewritten');
 assert.equal(s.party[1].speciesId,null,'another same-type catch must not be rewritten');
 assert.equal(s.storage[0].speciesId,null,'unknown legacy starter in Home must not be guessed');
 assert.equal(s.storage[1].speciesId,starterId,'only explicitly marked starter can be upgraded');
 sandbox.migrateSpeciesIds();
 assert.equal(s.storage[1].speciesId,starterId,'migration remains idempotent');
});
test('hotfix snapshots the legacy save before Continue and marks future starters',()=>{
 assert.match(game,/backUpLegacySaveBeforeMigration\(\);s=read\(\)/);
 assert.match(game,/critters-v1-before-species-id-migration/);
 assert.match(game,/partner\.starterOrigin=true/);
 assert.doesNotMatch(game,/s\.party\.indexOf\(p\)===0\)p\.speciesId=starterSpeciesId/);
});

test('approved nine starters use their correct names, IDs, and local sprite assets',()=>{
 const expected=[["Drizzlet","assets/critters/starters/water.png"],["Riptalon","assets/critters/gallery/water-starter-stage-2.png"],["Tidalisk","assets/critters/gallery/water-starter-stage-3.png"],["Craglet","assets/critters/starters/rock.png"],["Granibuck","assets/critters/gallery/rock-starter-stage-2.png"],["Monolithorn","assets/critters/gallery/rock-starter-stage-3.png"],["Sparkin","assets/critters/starters/electric.png"],["Voltrix","assets/critters/gallery/electric-starter-stage-2.png"],["Tempestrike","assets/critters/gallery/electric-starter-stage-3.png"]];
 for(let i=0;i<9;i++){
  const sp=species[i];
  assert.equal(sp.name,expected[i][0]);
  assert.equal(sp.art.status,'ready');
  assert.equal(sp.art.spritePath,expected[i][1]);
  assert.ok(sp.speciesId.startsWith('cr-'+String(i+1).padStart(3,'0')+'-'));
  const png=readFileSync(new URL('../'+sp.art.spritePath,import.meta.url));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 }
});
test('starter sprite rendering is wired to battle, Index, and selection without changing other Critters',()=>{
 assert.match(game,/function critterSpriteTag\(/);
 assert.match(game,/critterSpriteTag\(p,'combatSprite'\)/);
 assert.match(game,/critterSpriteTag\(p,'watchPartySprite'\)/);
 assert.match(game,/critterSpriteTag\(sp,'speciesMiniSprite'\)/);
 assert.match(game,/critterSpriteTag\(sp,'speciesPortrait'\)/);
 assert.match(game,/class="starterChoiceSprite"/);
 assert.match(game,/partner\.starterOrigin=true/);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/\.combatFigure \.combatSprite/);
 assert.match(html,/\.starterChoices/);
});

test('joystick run/walk mode persists and changes movement cadence',()=>{
 const start=game.indexOf('const movementStepInterval=');
 const end=game.indexOf('function beginStep(',start);
 assert.ok(start>=0&&end>start);
 const s={movementMode:'run'};
 const state={labels:[],classes:[]};
 const stick={setAttribute:(k,v)=>state.labels.push([k,v]),classList:{toggle:(k,on)=>state.classes.push([k,on])}};
 let saves=0;
 const sandbox=vm.createContext({s,screen:'game',modal:false,$:()=>stick,save:()=>saves++,trainerApproachLocked:()=>false});
 vm.runInContext(game.slice(start,end)+'\nObject.assign(globalThis,{movementStepInterval,movementStepDuration});',sandbox);
 assert.equal(sandbox.movementStepInterval(),135);
 assert.equal(sandbox.movementStepDuration(),135);
 sandbox.toggleMovementMode();
 assert.equal(s.movementMode,'walk');
 assert.equal(sandbox.movementStepInterval(),235);
 assert.equal(sandbox.movementStepDuration(),235);

 sandbox.toggleMovementMode();
 assert.equal(s.movementMode,'run');

 assert.equal(saves,2);
});
test('portrait UI has contextual double-tap and preserves movement modes in Settings',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/id="movementToggle"/);
 assert.doesNotMatch(html,/id="talk"/);
 assert.ok(!html.includes('Talk / Use</button>'));
 assert.match(game,/now-lastWorldTap\.time<=WORLD_DOUBLE_TAP_MS/);
 assert.match(game,/s\.movementMode=s\.movementMode==='walk'\?'run':'walk'/);
 assert.match(game,/stickRepeatAt=Date\.now\(\)\+movementStepInterval\(\)/);
 assert.match(game,/visual\.duration=movementStepDuration\(\)/);
});

test('v70 battle bag and 2x2 menu are wired to inventory and watch switching',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/id="menuUse">Use<\/button>/);
 assert.match(game,/id="menuCritters">Critters<\/button>/);
 assert.match(game,/openBattleIndex\('items'\)/);
 assert.match(game,/openBattleIndex\('clock'\)/);
 assert.match(game,/case 'ppPotion'/);
 assert.match(game,/data-battle-pp-move/);
 assert.match(game,/watchBattleBeam/);
 assert.match(game,/\['PP Potion',45\]/);
 assert.match(html,/\.classicMainMenu \.classicCritters/);
 assert.match(html,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('v71 battle watch uses focused non-navigable bag and clock screens',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.doesNotMatch(game,/\['party','◇ Party'\]/);
 assert.match(game,/openBattleIndex\('items'\)/);
 assert.match(game,/openBattleIndex\('clock'\)/);
 assert.match(game,/battleViewing\?'':INDEX_TABS/);
 assert.match(game,/if\(battleIndexActive\(\)\)return battleTools/);
 assert.match(game,/data-index-battle-switch/);
 assert.match(game,/battleQuickView/);
 assert.match(html,/color:#080b10!important;border-color:#060e1c!important/);
});

test('v72 Attack uses move overlay without a Guard/Focus popup',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/function battleMainActions\(mode\)/);
 assert.match(game,/battleMainActions\('battle'\)/);
 assert.match(game,/battleMainActions\('root'\)/);
 assert.match(game,/const next=mode==='battle'\?'root':'battle'/);
 assert.match(game,/id="menuBattle" aria-pressed=/);
 assert.doesNotMatch(game,/id="battleGuard"|id="battleFocus"/);
 assert.match(html,/color:#0b1016!important/);
});

test('v73 narrator stages attacks individually and exposes tap-to-finish typing',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/async function resolveTeamTurn\(\)/);
 assert.match(game,/await narrateCombatEvents\(log.slice\(before\),fx\)/);
 assert.match(game,/function attachCombatNarrator\(\)/);
 assert.match(game,/if\(!state.typed\)finish\(\)/);
 assert.match(game,/combatNarratorTick=setInterval/);
 assert.match(game,/Choose a move…/);
 assert.match(game,/log.push\(name\+' uses '\+move.name/);
 assert.match(game,/log.push\('Super effective!'\)/);
 assert.match(game,/log.push\('Not very effective.'\)/);
 assert.match(html,/\.classicMainMenu \.btn,\s*#shade:has\(\.combatTop\) \.classicMainMenu \.classicCritters/);
});

test('v74 battle narrator advances automatically without resolving-turn popup',()=>{
 assert.match(game,/combatNarratorDelay=setTimeout\(\(\)=>/);
 assert.match(game,/\},1000\)/);
 assert.match(game,/state.scheduleAdvance\(\)/);
 assert.match(game,/if\(state.ready\)advance\(\)/);
 assert.doesNotMatch(game,/Resolving team turn…/);
 assert.doesNotMatch(game,/class="combatProcessing"/);
});

test('v75 overworld removes run toggle, canvas banner and top Save button',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/id="movementToggle"/);
 assert.doesNotMatch(html,/id="save"/);
 assert.doesNotMatch(html,/class="hud"><div>/);
 assert.doesNotMatch(game,/ctx\.fillText\(s\.name\+' · '/);
 assert.match(game,/now-lastWorldTap\.time<=WORLD_DOUBLE_TAP_MS/);
 assert.match(game,/WORLD_DOUBLE_TAP_MS=330/);
 assert.match(game,/function canInteractAhead\(\)/);
 assert.match(game,/function updateInteractVisibility\(\)/);
 assert.match(game,/function drawWorldInteractions\(ox,oy,zoom\)/);
 assert.match(game,/Money: /);
 assert.doesNotMatch(game,/ credits!/);
});

test('inactive Interact and floating touch controls retain mobile affordances',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/#world\{touch-action:none/);
 assert.doesNotMatch(html,/id="talk"/);
 assert.match(game,/Double-tap the world to interact with the target ahead or use your equipped hand item/);
 assert.match(html,/opacity:\.58!important/);
});

test('v77 player and encyclopedia tabs consolidate former root tabs',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/const INDEX_TABS=\[\['clock','Index'\],\['player','Player'\],\['encyclopedia','Encyclopedia'\],\['settings','Settings'\]\]/);
 assert.match(game,/data-player-section/);
 assert.match(game,/data-encyclopedia-section/);
 assert.match(game,/function indexPlayer\(\)/);
 assert.match(game,/function indexEncyclopedia\(\)/);
 assert.match(game,/indexTab==='encyclopedia'\?indexEncyclopedia\(\)/);
 assert.doesNotMatch(game,/class="watchStatus"/);
 assert.doesNotMatch(game,/class="watchStats"/);
 assert.match(game,/key==='player'\?escapeHtml\(s\.name\)/);
 assert.match(html,/\.watchTabs\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
});

test('v78 Index first and field item use supports safe targeted consumables',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/indexTab='clock';[^\n]*playerIndexSection='bag'/);
 assert.match(game,/function fieldBagItemUsable\(name\)/);
 assert.match(game,/function fieldBagTargets\(name\)/);
 assert.match(game,/function useFieldBagItem\(name,target,moveId=null\)/);
 assert.match(game,/data-field-target/);
 assert.match(game,/data-field-move/);
 assert.match(game,/data-field-item/);
 assert.match(game,/fieldBagItem==='PP Potion'/);
 assert.match(game,/if\(battleIndexActive\(\)\)return battleTools/);
 assert.match(html,/\.fieldBagTargets/);
});

test('v79 Tools moved under Index and Settings houses Save',()=>{
 assert.match(game,/const INDEX_SECTIONS=/);
 assert.match(game,/function indexMain\(\)/);
 assert.match(game,/function indexSettings\(\)/);
 assert.match(game,/id="settingsSaveGame"/);
 assert.match(game,/id="settingsReturnTitle"/);
 assert.match(game,/Environmental audio/);
 assert.doesNotMatch(game,/id="mSave"/);
});

test('v80 Route 1 sprite registry and rear battle views are wired',()=>{
 const source=JSON.parse(readFileSync(new URL('../data/critters.json',import.meta.url),'utf8'));
 for(const id of ['cr-010-falquill','cr-011-falrift','cr-012-falgrath','cr-013-toxidot','cr-014-mothoxin','cr-015-scruffin']){
  const spec=source.species.find(s=>s.speciesId===id);
  assert.ok(spec);
  assert.equal(spec.art.status,'ready');
  assert.ok(spec.art.spritePath.endsWith('-front.png'));
  assert.ok(spec.art.rearSpritePath.endsWith('-back.png'));
 }
 assert.match(game,/variant\?\.rearSpritePath/);
});

test('v81 regional atlas and discovered-center travel are connected to Index',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const map=readFileSync(new URL('../assets/region-map.svg',import.meta.url),'utf8');
 assert.match(game,/\['map','Map'\]/);
 assert.match(game,/function indexRegionMap\(\)/);
 assert.match(game,/function ensureMapDiscovery\(\)/);
 assert.match(game,/function mapCanFastTravel\(id\)/);
 assert.match(game,/function fastTravelToCenter\(id\)/);
 assert.match(game,/if\(!mapCanFastTravel\(id\)\)return false/);
 assert.match(game,/id="regionMapConfirm"/);
 assert.match(game,/function center\(\)\{/);
 assert.match(game,/s\.discoveredCenters\[parent\]=true/);
 assert.match(html,/\.regionMapBoard/);
 assert.match(map,/<svg/);
 assert.match(map,/viewBox="0 0 900 560"/);
});

test('v82 continuous branching outdoor region with interior and battle fades',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const atlas=readFileSync(new URL('../assets/region-map.svg',import.meta.url),'utf8');
 assert.match(game,/const AUTHORED_OUTDOOR_GRID=Object\.freeze/);
 assert.match(game,/const OUTDOOR_LINKS=/);
 assert.match(game,/function drawOutdoorWorld\(\)/);
 assert.match(game,/function outdoorChunk\(area\)/);
 assert.match(game,/function tryOutdoorExit\(d,x,y\)/);
 assert.match(game,/function fadeWorldChange\(effect\)/);
 assert.match(game,/fadeWorldChange\(\(\)=>beginBattleAfterFade\(data,msg\)\)/);
 assert.match(game,/if\(OUTDOOR_GRID\[s\.area\]\)return drawOutdoorWorld\(\)/);
 assert.match(game,/if\(tryOutdoorExit\(d,x,y\)\)return/);
 assert.match(game,/Arrival popups remain disabled/);
 assert.match(html,/id="worldFade"/);
 assert.match(html,/#worldFade\.active/);
 assert.match(atlas,/viewBox="0 0 900 560"/);
});

test('v82 outer route graph has two loops and a cave fade',()=>{
 const names=['village','route1','town','route2','route3','garden','forest'];
 for(const id of names)assert.match(game,new RegExp(id+':\\['));
 assert.match(game,/region\('cave',17,23/);
 assert.match(game,/\[\s*"forest",\s*15,\s*18\s*\]/);
 assert.match(game,/\[\s*"gardenApproach",\s*12,\s*14\s*\]/);
 assert.match(game,/id="regionAtlasCanvas"/);
});

test('v83 region sections have distinct dimensions, asymmetric borders, area HUD and longer fade',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const atlas=readFileSync(new URL('../assets/region-map.svg',import.meta.url),'utf8');
 const map=extract('const REGIONAL_EXPANSION=','const outdoorChunks=',{TOWN_ROOMS:{},mapEditor:null});
 assert.deepEqual(Array.from(vm.runInContext('OUTDOOR_COL_WIDTHS',map)),[48,64,64,68,72,72,72,72,60]);
 assert.deepEqual(Array.from(vm.runInContext('OUTDOOR_ROW_HEIGHTS',map)),[52,52,56,56,48]);
 assert.match(game,/function outdoorSize\(area\)/);
 assert.match(game,/function outdoorOrigin\(area\)/);
 assert.match(game,/function decorateExpandedOutdoor\(\)/);
 assert.match(game,/function applyAreaSize\(area\)/);
 assert.match(game,/W=chunk\.w;H=chunk\.h/);
 assert.match(game,/const destinationSize=outdoorSize\(dest\)/);
 assert.match(game,/REGION_MAP_INTERIORS\.find\(p=>p\.id===s\.area\)/);
 assert.match(game,/button\.innerHTML=watchFaceHTML\(clock,weather,location\)/);
 assert.match(game,/worldFadeTimer=setTimeout\(\(\)=>\{worldTransitionBusy=false;worldFadeTimer=null\},770\)/);
 assert.match(html,/transition:opacity 750ms ease/);
 assert.match(atlas,/region-district-shapes/);
 assert.match(atlas,/region-bamboo/);
 assert.match(atlas,/region-garden/);
});

test('v84 outdoor transitions keep world-space animation and a continuous damped camera',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/function followOutdoorCamera\(targetX,targetY/);
 assert.match(game,/outdoorCamera\.x\+=\(targetX-outdoorCamera\.x\)\*factor/);
 assert.match(game,/const beginX=old\?origin\.x\+visual\.x:null/);
 assert.match(game,/visual\.x=beginX-targetOrigin\.x/);
 assert.match(game,/visual\.duration=Math\.max\(movementStepDuration\(\)/);
 assert.match(game,/Deliberately do not reset outdoorCamera here/);
 assert.match(game,/const camera=followOutdoorCamera\(targetX,targetY\)/);
 assert.match(html,/game\.js\?v=[^"\s]+/);
});

 test('v87 every ready species and gender variant has both actual PNG files',()=>{
 for(const sp of species.filter(s=>s.art?.status==='ready'))for(const a of [sp.art,...Object.values(sp.art.genderVariants||{})])for(const p of [a.spritePath,a.rearSpritePath]){
 assert.match(p,/^assets\/critters\/[a-z0-9/_-]+\.png$/);const png=readFileSync(new URL('../'+p,import.meta.url));assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 }
const expectedReadyIds=["cr-083-shadeleaf","cr-104-furnacat","cr-084-blacket","cr-157-splashowl","cr-159-brookettle","cr-133-fogwisp","cr-086-spiritick","cr-170-fistip","cr-082-nightquill","cr-096-dimling","cr-145-ohmlet","cr-173-stinglet","cr-204-shiverkin","cr-001-starter-water-1","cr-002-starter-water-2","cr-003-starter-water-3","cr-004-starter-rock-1","cr-005-starter-rock-2","cr-006-starter-rock-3","cr-007-starter-electric-1","cr-008-starter-electric-2","cr-009-starter-electric-3","cr-010-falquill","cr-011-falrift","cr-012-falgrath","cr-013-toxidot","cr-014-mothoxin","cr-015-scruffin","cr-016-ruffguard","cr-017-barkwarden","cr-018-mossplate","cr-019-bramblevault","cr-020-sparkhorn","cr-021-thundelope","cr-022-pebblusk","cr-023-mastolith","cr-024-quilldash","cr-025-aerosaur","cr-026-emberpuff","cr-027-sludgip","cr-028-toxotter","cr-029-venomwake","cr-030-thornix","cr-031-wispurr","cr-032-phantompaw","cr-033-mindwink","cr-034-seerclaw","cr-035-duskhound","cr-036-noctirush","cr-037-froststoat","cr-038-brinefin","cr-039-coraloo","cr-040-driftkip","cr-041-glintgill","cr-042-wavetail","cr-043-icicleaf","cr-044-kiteclaw","cr-045-soarwhisk","cr-046-flitwing","cr-047-skyfin","cr-048-dusklet","cr-049-shadepaw","cr-050-gloomink","cr-051-crepuskit","cr-052-sablefin","cr-053-poisonip","cr-054-corrofin","cr-055-blightling","cr-056-thoughtip","cr-057-mindlet","cr-058-dreamquill","cr-059-starwhisp","cr-060-trancelot","cr-061-synapip","cr-062-parryfin","cr-063-martialet","cr-064-grapplet","cr-065-feintling","cr-066-cloverkin","cr-067-sapshrew","cr-068-willowink","cr-069-streamink","cr-070-thermalet","cr-071-ebonkip","cr-072-miasmoth","cr-073-petaloor","cr-074-reedrill","cr-075-junibun","cr-076-slatetail","cr-077-winterpaw","cr-078-breezlet","cr-079-plumehop","cr-080-skylarkit","cr-090-sludgekip","cr-095-leaflume","cr-098-echomind","cr-099-bitterbun","cr-113-stormew","cr-144-gemhorn","cr-160-ashwhirl","cr-168-astralkip","cr-175-marshling","cr-182-quartzling","cr-208-blizzlet","cr-154-thistlehop","cr-155-barkling","cr-210-magmole","cr-211-volcanmole"];
 assert.deepEqual(species.filter(s=>s.art?.status==='ready').map(s=>s.speciesId),[...expectedReadyIds,...['cr-127-aerobun','cr-106-flametip','cr-156-tidewhisk','cr-150-buzzmink','cr-097-etherfin','cr-192-geliduck','cr-114-wirewhisk','cr-143-boxibun','cr-111-gravelark','cr-108-marblisk','cr-147-clouduck','cr-100-visifin','cr-176-spooklet','cr-151-midnibug','cr-088-venomoss','cr-152-roundpaw'],...JSON.parse(readFileSync(new URL('../data/approved-dec7-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-dec9-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-colossar-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-tecturion-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-fulgaris-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-dec12-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-octopus-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-forest-peacock-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-fire-wyvern-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-feralune-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-drakoryn-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-eonolith-mapping.json',import.meta.url),'utf8')).readyIds,...JSON.parse(readFileSync(new URL('../data/approved-carcazahn-mapping.json',import.meta.url),'utf8')).readyIds,'cr-119-rimesnout','cr-120-snowwhisk','cr-212-rimesnout-middle','cr-085-veiloo'].sort());
 const addedArtwork={"cr-047-skyfin":"skyfin","cr-048-dusklet":"serpent-stage-1","cr-049-shadepaw":"serpent-stage-2","cr-050-gloomink":"serpent-stage-3","cr-051-crepuskit":"crepuskit","cr-052-sablefin":"owl-stage-2","cr-053-poisonip":"venolet","cr-055-blightling":"blightling","cr-056-thoughtip":"thoughtip","cr-057-mindlet":"mindlet","cr-058-dreamquill":"dreamquill","cr-064-grapplet":"grapplet","cr-068-willowink":"willowink","cr-069-streamink":"streamink","cr-059-starwhisp":"starwhisp","cr-060-trancelot":"trancelot","cr-061-synapip":"synapip","cr-062-parryfin":"ironknuck","cr-063-martialet":"rooshido","cr-054-corrofin":"corrofin","cr-065-feintling":"feintling","cr-066-cloverkin":"ivory-dinosaur-stage-1","cr-067-sapshrew":"ivory-dinosaur-stage-2","cr-075-junibun":"ivory-dinosaur-stage-3"};
 for(const [id,name] of Object.entries(addedArtwork)){
  const sp=species.find(s=>s.speciesId===id);assert.ok(sp,id);
  assert.equal(sp.art.spritePath,'assets/critters/route-two-designs/'+name+'-front.png');
  assert.equal(sp.art.rearSpritePath,'assets/critters/route-two-designs/'+name+'-back.png');
 }
 });

test('v90 floating world touch direction has neutral deadzone and cardinal movement',()=>{
 const sandbox=extract('function touchDirection(dx,dy){','function aimStick(e){',{WORLD_DRAG_DEADZONE:12});
 assert.equal(sandbox.touchDirection(3,4),null);assert.equal(sandbox.touchDirection(25,4),'right');assert.equal(sandbox.touchDirection(-25,4),'left');assert.equal(sandbox.touchDirection(4,-25),'up');assert.equal(sandbox.touchDirection(4,25),'down');
});

test('v92 routes field notices and Index confirmations through overworld narrator',()=>{
 assert.match(game,/function indexNotice\(message\)/);
 assert.match(game,/indexNotice\(playtestSession\?'Playtest progress stays in memory only\.':'Game saved successfully\.'\)/);
 assert.match(game,/indexNotice\('Quest completed:/);
 assert.match(game,/function routeEvolutionNotices\(/);
 assert.doesNotMatch(game,/fieldBagResult\?'<div class="watchBagNotice"/);
});

test('v93 homestead sale is gated behind badge four and mother conversation',()=>{assert.match(game,/function canBuyHomestead\(\)/);assert.match(game,/homesteadConstructionStage\(\)===4&&s\.homestead\?\.offered/);assert.match(game,/s\.homestead\.offered=true;save\(\)/);assert.match(game,/const HOMESTEAD_PRICE=10000/);assert.match(game,/homesteadHome/)});

test('solar shadows follow the game clock and disappear at night',()=>{
 const {solarShadowAt}=extract('function solarShadowAt(','function startSceneryLayer(',{});
 assert.equal(solarShadowAt(0),null);
 assert.equal(solarShadowAt(6),null);
 assert.equal(solarShadowAt(18),null);
 const morning=solarShadowAt(8),noon=solarShadowAt(12),evening=solarShadowAt(16);
 assert.ok(morning.dx<0&&evening.dx>0);
 assert.ok(Math.hypot(morning.dx,morning.dy)>Math.hypot(noon.dx,noon.dy));
 assert.ok(Math.hypot(evening.dx,evening.dy)>Math.hypot(noon.dx,noon.dy));
 assert.ok(solarShadowAt(12,'rain').opacity<noon.opacity);
});
test('scenery and actors share stable ground-depth ordering',()=>{
 const order=[];
 const ctx={save(){},restore(){},globalAlpha:1};
 const sandbox=extract('let sceneryForeground=null','const RESIDENTIAL_ART=',{ctx,performance:{now:()=>1000}});
 sandbox.startSceneryLayer(1000,1000);
 sandbox.sceneryLayer('south',0,0,20,60,60,()=>order.push('south'));
 sandbox.queueWorldActor(40,()=>order.push('actor'));
 sandbox.sceneryLayer('north',0,0,20,20,20,()=>order.push('north'));
 sandbox.finishSceneryLayer();
 assert.deepEqual(order,['north','actor','south']);
});

test('expanded world has unique coordinates, reciprocal portals and reachable districts',()=>{
 const sandbox=extract('const REGIONAL_EXPANSION=','const outdoorChunks=',{TOWN_ROOMS:{},mapEditor:null});
 const world=vm.runInContext('({grid:OUTDOOR_GRID,links:OUTDOOR_LINKS,expansion:REGIONAL_EXPANSION})',sandbox);
 assert.equal(Object.keys(world.grid).length,33);
 assert.equal(Object.keys(world.expansion).length,23);
 assert.equal(new Set(Object.values(world.grid).map(p=>p.join(','))).size,33);
 assert.equal(Object.values(world.expansion).filter(p=>p.gym).map(p=>p.gym).sort((a,b)=>a-b).join(','),'2,3,4,5,6,7,8');
 const delta={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]},opposite={left:'right',right:'left',up:'down',down:'up'};
 for(const [id,links] of Object.entries(world.links))for(const [dir,[to,a,b]] of Object.entries(links)){
  if(!world.grid[to])continue;
  const [dx,dy]=delta[dir];
  assert.equal(world.grid[to][0],world.grid[id][0]+dx,id+' '+dir);
  assert.equal(world.grid[to][1],world.grid[id][1]+dy,id+' '+dir);
  assert.equal(world.links[to][opposite[dir]].join(','),[id,a,b].join(','));
 }
 const seen=new Set(['garden']),q=['garden'];
 for(let i=0;i<q.length;i++)for(const [id] of Object.values(world.links[q[i]]||{}))if(world.grid[id]&&!seen.has(id)){seen.add(id);q.push(id)}
 assert.equal(seen.size,Object.keys(world.grid).length);
});
test('every expanded district has a continuous path between all its portals',()=>{
 const T=vm.runInNewContext('('+game.match(/const T=(\{[^;]+\});/)[1]+')');
 const context={T,TOWN_ROOMS:{},mapEditor:null,s:{},villageObstacles:new Set(),route1Blocked:new Set(),key:(x,y)=>x+','+y,VILLAGE_HOUSES:[],TOWN_EXTERIORS:{},EXPLORATION_OBJECTS:[],EXPLORATION_SITES:[],SECRET_AREAS:{},settlementPublicProps:()=>[],settlementLots:()=>[],npcs:[],EXPANSION_TRAINERS:{},naturalSeed:(x,y)=>Math.abs((x*73856093^y*19349663)>>>0),W:0,H:0,tiles:[]};
 const sandbox=extract('const REGIONAL_EXPANSION=','const outdoorChunks=',context);
 const planStart=game.indexOf('const SETTLEMENT_PLANS='),planEnd=game.indexOf('const TOWN_ROOMS=',planStart);
 vm.runInContext(game.slice(planStart,planEnd),sandbox);
 vm.runInContext(game.slice(game.indexOf('const ELEVATION_DIRECTIONS='),game.indexOf('function terrainArtPath(')),sandbox);
 vm.runInContext(game.slice(game.indexOf('function carveOutdoorPortal('),game.indexOf('function buildExpansionArea(')),sandbox);
 const reserveStart=game.indexOf('function npcReservedCell('),reserveEnd=game.indexOf('function npcStepAllowed(',reserveStart);
 vm.runInContext(game.slice(reserveStart,reserveEnd),sandbox);
 const start=game.indexOf('function buildExpansionArea('),end=game.indexOf('function outdoorChunk(',start);
 vm.runInContext(game.slice(start,end),sandbox);
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&y>=0&&x<W&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 function borders(t){rect(0,0,W,1,t);rect(0,H-1,W,1,t);rect(0,0,1,H,t);rect(W-1,0,1,H,t)}
 function npc(x,y,text,kind,id){npcs.push({x,y,text,kind,id})}
 function yardContains(o,x,y){return x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h}
 // Geometry test only; story population has independent state and tests.
 function populateExpansionArea(){}
 `,sandbox);
 const ids=vm.runInContext('Object.keys(REGIONAL_EXPANSION)',sandbox);
 for(const id of ids){
  sandbox.area=id;
  const data=vm.runInContext(`(()=>{const size=legacyOutdoorSize(area);W=size.w;H=size.h;npcs=[];tiles=Array.from({length:H},()=>Array(W).fill(T.grass));s.area=area;buildExpansionArea(area);prepareOutdoorPortals();expandPlayableOutdoor(area);shapeRegionalWorld(area);return {tiles,W,H,links:OUTDOOR_LINKS[area]}})()`,sandbox);
  const {tiles,W,H,links}=data,queue=[[18,13]],seen=new Set(['18,13']);
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,key=nx+','+ny;if(sandbox.terrainSolid(tiles[ny]?.[nx])||!sandbox.elevationStepAllowed(tiles[y][x],tiles[ny]?.[nx],dx===1?'right':dx===-1?'left':dy===1?'down':'up')||seen.has(key))continue;seen.add(key);queue.push([nx,ny])}}
  for(const [side,[dest,a,b]] of Object.entries(links))for(let n=a;n<=b;n++){
   const x=side==='left'?0:side==='right'?W-1:n,y=side==='up'?0:side==='down'?H-1:n;
   assert.ok(seen.has(x+','+y),id+' disconnected from '+dest+' at '+x+','+y);
  }
 }
});

test('new settlement plans have 35 nonoverlapping lots and 35 accessible rooms',()=>{
 const ctx=extract('const SETTLEMENT_PLANS=','const TOWN_ROOMS=',{});
 const result=vm.runInContext('({plans:Object.keys(SETTLEMENT_PLANS),lots:Object.keys(SETTLEMENT_PLANS).flatMap(settlementLots),rooms:settlementRoomDefinitions()})',ctx);
 assert.equal(result.plans.length,7);assert.equal(result.lots.length,35);assert.equal(Object.keys(result.rooms).length,35);
 for(const area of result.plans){
  const lots=ctx.settlementLots(area);
  assert.equal(lots.filter(b=>b.kind==='gym').length,1);
  assert.equal(lots.filter(b=>b.kind==='center').length,1);
  assert.equal(lots.filter(b=>b.kind==='shop').length,1);
  for(const a of lots)for(const b of lots)if(a!==b)assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h+2<=b.y||b.y+b.h+2<=a.y,area+' overlapping lots');
 }
});

test('expansion route habitats preserve original roster and exclude starters and legendary types',()=>{
 const routes=['coastRoute','marshRoute','canyonRoute','volcanicRoute','ashPass','snowRoute','ancientRoute','victoryRoad'];
 for(const area of routes){const pool=species.filter(p=>p.habitats.some(h=>h.areaId===area));assert.ok(pool.length>=10,area);assert.ok(pool.every(p=>!p.starterFamily&&!p.types.some(t=>['Dragon','Primordial','Beast'].includes(t))&&p.habitats.filter(h=>h.areaId===area).every(h=>h.rarity!=='legendary')));}
});

test('Phase 5 special sites have accessible stationary attendants and no battle or capture triggers',()=>{
 const T={grass:0,path:1,tree:2,rock:3,stone:4,water:5,tall:6,flower:7,roof:8,wall:9,door:10};
 const context={T,W:42,H:38,tiles:[],npcs:[],naturalSeed:(x,y)=>x*31+y*17,s:{},leagueEligible:()=>false,DRAGON_LEGEND:{area:'legendaryReserveC'},PRIMORDIAL_LEGEND:{area:'legendaryReserveA'},BEAST_LEGEND:{area:'legendaryReserveB'},dragonEncounterAvailable:()=>false,primordialEncounterAvailable:()=>false,beastEncounterAvailable:()=>false};
 const ctx=extract('function sanctuaryKind(','function populateExpansionArea(',context);
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&y>=0&&x<W&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 function npc(x,y,text,kind,id){npcs.push({x,y,text,kind,id})}
 `,ctx);
 for(const area of ['leagueGrounds','eclipseSite','legendaryReserveA','legendaryReserveB','legendaryReserveC']){
  ctx.area=area;
  const {tiles,npcs}=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));npcs=[];rect(17,0,3,15,T.path);rect(17,12,W-17,3,T.path);if(!buildSpecialStorySite(area))throw Error(area);return {tiles,npcs}})()`,ctx);
  assert.ok(npcs.length>0,area);
  const blocked=new Set([T.rock,T.water,T.roof,T.wall,T.tree]);
  const occupied=new Set(npcs.map(p=>p.x+','+p.y));
  const seen=new Set(['18,13']),queue=[[18,13]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(tiles[ny]?.[nx]===undefined||blocked.has(tiles[ny][nx])||occupied.has(k)||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  for(const p of npcs){assert.equal(p.kind,'site-attendant');assert.equal(tiles[p.y][p.x],T.grass);assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>seen.has((p.x+dx)+','+(p.y+dy))),p.id);}
  assert.ok(seen.has('18,0'));assert.ok(seen.has('41,13'));
 }
});

test('Phase 6 Center destination resolver accepts real centers and rejects unknown areas',()=>{
 const TOWN_ROOMS={townCenter:{parent:'town',kind:'center'},harborTownCenter:{parent:'harborTown',kind:'center'},harborTownShop:{parent:'harborTown',kind:'shop'}};
 const ctx=extract('function centerArrival(','function ensureMapDiscovery(',{TOWN_ROOMS,roomExit:()=>[12,16]});
 for(const id of ['town','harborTown','harborTownCenter']){
  const result=ctx.centerArrival(id);
  assert.equal(result.x,12);assert.equal(result.y,14);
  assert.equal(result.room,id==='town'?'townCenter':'harborTownCenter');
 }
 assert.equal(ctx.centerArrival('unknown'),null);
 assert.equal(ctx.centerArrival('harborTownShop'),null);
 assert.match(game,/const target=centerArrival\(s.lastCenter\)/);
});
test('Phase 6 battle placeholders cover all expanded biomes',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const biome of ['coast','marsh','canyon','volcanic','snow','ancient','highland'])assert.ok(html.includes('.combatArena.biome-'+biome),biome);
});

test('Phase 7 NPCs avoid authored doorways and regional portal approaches',()=>{
 const TOWN_ROOMS={townCenter:{parent:'town',door:[25,11]},harborTownCenter:{parent:'harborTown',door:[9,10]}};
 const OUTDOOR_LINKS={town:{right:['route4',12,14]},harborTown:{up:['route',17,19]}};
 const ctx=extract('function npcReservedCell(','function npcStepAllowed(',{TOWN_ROOMS,OUTDOOR_LINKS,VILLAGE_HOUSES:[],roomExit:()=>[12,16]});
 for(const [area,x,y] of [['town',25,12],['town',24,14],['town',40,13],['harborTown',18,3],['harborTown',9,13]])assert.equal(ctx.npcReservedCell(area,x,y,44,40),true,area+':'+x+','+y);
 assert.equal(ctx.npcReservedCell('town',10,20,44,40),false);
 assert.equal(ctx.npcReservedCell('townCenter',12,14,24,17),true);
});
test('Phase 7 blocked trainer approach cancels instead of initiating a distant battle',()=>{
 const p={x:5,y:5,walking:false},s={area:'route1',x:8,y:5,defeated:{}};
 let finished=0,cancelled=0;
 const ctx=extract('function tickTrainerApproach(','function checkTrainerSight(',{trainerApproach:{p,area:s.area,x:s.x,y:s.y,until:0,deadline:4000},s,npcs:[p],battle:null,screen:'game',document:{hidden:false},modal:false,worldTransitionBusy:false,doorTransition:null,narratorBlocking:()=>false,trainerApproachStep:()=>({x:6,y:5}),npcStepAllowed:()=>false,finishTrainerApproach:()=>finished++,cancelTrainerApproach:()=>cancelled++});
 assert.equal(ctx.tickTrainerApproach(1000),true);assert.equal(cancelled,1);assert.equal(finished,0);
 p.x=7;assert.equal(ctx.tickTrainerApproach(1000),true);assert.equal(finished,1);
});

test('Phase 8 artwork cache evicts least recently used completed images and keeps loading images',()=>{
 const cache=new Map([['loading',{complete:false}],['old',{complete:true}],['new',{complete:true}]]);
 const ctx=extract('function trimArtworkCache(','// Only scenery objects',{uploadedArtCache:cache,ART_CACHE_LIMIT:2});
 ctx.trimArtworkCache();assert.deepEqual([...cache.keys()],['loading','new']);
});
test('Phase 8 yard footprint caches both solid and decorative cells per geometry',()=>{
 let calls=0;
 const ctx=extract('function yardFootprint(','function yardBuildings(',{tiles:[],yardFootprintCache:new WeakMap(),key:(x,y)=>x+','+y,buildingYardLayout:()=>{calls++;return [{x:2,y:3,w:2,h:1,solid:true},{x:4,y:3,w:1,h:1,solid:false}]}});
 const first=ctx.yardFootprint('town');assert.ok(first.solid.has('3,3'));assert.ok(first.occupied.has('4,3'));assert.ok(!first.solid.has('4,3'));
 assert.equal(ctx.yardFootprint('town'),first);assert.equal(calls,1);
 ctx.tiles=[];ctx.yardFootprint('town');assert.equal(calls,2);
});
test('Phase 8 presentation pacing skips excess draws but forces resize frames',()=>{
 let draws=0,clock=0,cost=25;
 const ctx=extract('let lastWorldRender=','function loop(now=',{canvasSizeDirty:false,draw:()=>{draws++;clock+=cost},trimArtworkCache:()=>{},performance:{now:()=>clock}});
 ctx.renderWorldFrame(0);ctx.renderWorldFrame(5);assert.equal(draws,1);
 ctx.canvasSizeDirty=true;ctx.renderWorldFrame(5);assert.equal(draws,2);
 ctx.canvasSizeDirty=false;
 for(let i=1;i<=50;i++)ctx.renderWorldFrame(i*40);
 const before=draws;ctx.renderWorldFrame(2017);assert.equal(draws,before);
});

test('Phase 9.1 coastal quays remain connected and shoreline remains water',()=>{
 const T={grass:0,path:1,water:2,stone:3,rock:4,tall:5};
 const ctx=extract('function coastalShoreline(','function buildSpecialStorySite(',{T,W:44,H:40,tiles:[],naturalSeed:(x,y)=>x*31+y*17});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['coastRoute','harborTown']){
  ctx.area=area;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);rect(17,13,3,H-13,T.path);buildCoastalLandscape(area);return tiles})()`,ctx);
  assert.equal(tiles[13][18],T.path);
  if(area==='coastRoute'){assert.equal(tiles[34][19],T.path);assert.equal(tiles[36][25],T.water);}
  else{for(let y=27;y<=37;y++)assert.equal(tiles[y][9],T.path);assert.equal(tiles[32][5],T.path);assert.equal(tiles[36][13],T.water);assert.equal(tiles[39][18],T.path);}
 }
});

test('Phase 9.2 wetland boardwalks connect to roads while pools remain impassable',()=>{
 const T={grass:0,path:1,water:2,stone:3,rock:4,tall:5};
 const ctx=extract('function marshDeckCell(','function buildSpecialStorySite(',{T,W:44,H:40,tiles:[],naturalSeed:(x,y)=>x*31+y*17});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['marshRoute','marshTown']){
  ctx.area=area;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);rect(17,13,3,H-13,T.path);rect(2,26,W-4,2,T.path);buildMarshLandscape(area);return tiles})()`,ctx);
  assert.equal(tiles[13][18],T.path);
  const seen=new Set(['18,13']),queue=[[18,13]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(tiles[ny]?.[nx]!==T.path||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  if(area==='marshRoute'){assert.ok(seen.has('9,28'));assert.ok(seen.has('31,28'));assert.equal(tiles[24][5],T.water);assert.equal(tiles[24][34],T.water);}
  else{assert.ok(seen.has('9,34'));assert.ok(seen.has('14,34'));assert.equal(tiles[32][12],T.water);assert.ok(seen.has('18,39'));}
  for(let y=0;y<40;y++)for(let x=0;x<44;x++)if(ctx.marshDeckCell(area,x,y))assert.equal(tiles[y][x],T.path,area+' '+x+','+y);
 }
});

test('Phase 9.3 canyon cliffs preserve regional roads and scenic trail connectivity',()=>{
 const T={grass:0,path:1,rock:2,tall:3,stone:4};
 const ctx=extract('function canyonCliffCell(','function buildSpecialStorySite(',{T,W:42,H:40,tiles:[],naturalSeed:(x,y)=>x*31+y*17,settlementPublicProps:()=>[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['canyonRoute','canyonTown']){
  ctx.area=area;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);rect(17,13,3,H-13,T.path);rect(2,26,W-4,2,T.path);buildCanyonLandscape(area);return tiles})()`,ctx);
  for(let x=0;x<42;x++)assert.equal(tiles[13][x],T.path);
  for(let y=13;y<40;y++)assert.equal(tiles[y][18],T.path);
  if(area==='canyonRoute'){
   assert.equal(tiles[3][10],T.rock);assert.equal(tiles[8][30],T.rock);
   assert.equal(tiles[24][15],T.path);assert.equal(tiles[24][28],T.path);
   const seen=new Set(['18,13']),queue=[[18,13]];
   for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(tiles[ny]?.[nx]!==T.path||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
   assert.ok(seen.has('10,21'));assert.ok(seen.has('28,25'));
  }else{assert.equal(tiles[31][7],T.stone);assert.equal(tiles[28][10],T.path);}
 }
});

test('Phase 9.4 volcanic pools and ridges preserve roads and thermal overlooks',()=>{
 const T={grass:0,path:1,rock:2,tall:3,stone:4,water:5};
 const ctx=extract('function isVolcanicDistrict(','function buildSpecialStorySite(',{T,W:44,H:40,tiles:[],naturalSeed:(x,y)=>x*31+y*17,settlementPublicProps:()=>[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['volcanicRoute','volcanicTown']){
  ctx.area=area;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);rect(17,0,3,H,T.path);rect(2,26,W-4,2,T.path);buildVolcanicLandscape(area);return tiles})()`,ctx);
  for(let x=0;x<44;x++)assert.equal(tiles[13][x],T.path);
  for(let y=0;y<40;y++)assert.equal(tiles[y][18],T.path);
  const seen=new Set(['18,13']),queue=[[18,13]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  if(area==='volcanicRoute'){assert.equal(tiles[29][8],T.water);assert.equal(tiles[29][29],T.water);assert.equal(tiles[7][29],T.rock);assert.ok(seen.has('13,25'));assert.ok(seen.has('26,25'));}
  else{assert.equal(tiles[33][9],T.water);assert.ok(seen.has('14,34'));assert.ok(seen.has('9,28'));}
 }
 assert.equal(ctx.isVolcanicDistrict('ashPass'),false);
 assert.equal(ctx.isVolcanicDistrict('legendaryReserveC'),false);
});

test('Phase 9.5 Ash Pass preserves actual west and south crossings and the scenic loop',()=>{
 const T={grass:0,path:1,rock:2,tall:3};
 const ctx=extract('function ashRidgeCell(','function buildSpecialStorySite(',{T,W:44,H:34,tiles:[],naturalSeed:(x,y)=>x*31+y*17});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,20,3,T.path);rect(17,12,3,H-12,T.path);buildAshPassLandscape();return tiles})()`,ctx);
 const seen=new Set(['18,13']),queue=[[18,13]];
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(tiles[ny]?.[nx]!==T.path||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
 for(const point of ['0,12','0,13','0,14','17,33','18,33','19,33','28,22','9,21'])assert.ok(seen.has(point),point);
 assert.equal(tiles[7][24],T.rock);assert.equal(tiles[17][34],T.rock);
 assert.ok(tiles.flat().filter(t=>t===T.tall).length>20);
});

test('Phase 9.6 winter lakes remain solid and snowy routes retain east-west crossings',()=>{
 const T={grass:0,path:1,rock:2,tall:3,stone:4,water:5,tree:6,flower:7};
 const ctx=extract('function isSnowDistrict(','function buildSpecialStorySite(',{T,W:44,H:34,tiles:[],naturalSeed:(x,y)=>x*31+y*17,settlementPublicProps:()=>[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['snowRoute','snowTown']){
  ctx.area=area;ctx.W=area==='snowRoute'?44:42;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);rect(17,1,3,H-2,T.path);rect(2,26,W-4,2,T.path);buildSnowLandscape(area);return tiles})()`,ctx);
  for(let x=0;x<ctx.W;x++)assert.equal(tiles[13][x],T.path);
  const seen=new Set(['18,13']),queue=[[18,13]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  if(area==='snowRoute'){assert.equal(tiles[25][27],T.water);assert.ok(seen.has('19,27'));assert.ok(seen.has('35,23'));assert.ok(tiles.flat().includes(T.tree));}
  else{assert.equal(tiles[30][9],T.water);assert.ok(seen.has('15,31'));assert.ok(seen.has('12,27'));}
 }
});

test('Phase 9.7 Highland Town terraces preserve roads and connect both stairways',()=>{
 const T={grass:0,path:1,rock:2,stone:3,flower:4};
 const ctx=extract('function highlandWallCell(','function buildSpecialStorySite(',{T,W:42,H:34,tiles:[],settlementPublicProps:()=>[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);rect(17,1,3,H-2,T.path);rect(2,26,W-4,2,T.path);buildHighlandLandscape();return tiles})()`,ctx);
 const seen=new Set(['18,13']),queue=[[18,13]];
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
 for(const point of ['0,13','41,13','9,32','18,32','14,31','20,31'])assert.ok(seen.has(point),point);
 assert.equal(tiles[32][5],T.rock);assert.equal(tiles[32][24],T.rock);
 for(let y=28;y<=32;y++)for(const x of [8,9,10,17,18,19])assert.equal(tiles[y][x],T.path);
});

test('Phase 9.8 ancient ruins preserve roads and courtyard access',()=>{
 const T={grass:0,path:1,rock:2,stone:3,tall:4};
 const ctx=extract('function ancientRuinKind(','function buildSpecialStorySite(',{T,W:44,H:34,tiles:[],naturalSeed:(x,y)=>x*31+y*17,settlementPublicProps:()=>[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['ancientRoute','ancientTown']){
  ctx.area=area;ctx.W=area==='ancientRoute'?44:42;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);rect(17,1,3,H-2,T.path);rect(2,26,W-4,2,T.path);buildAncientLandscape(area);return tiles})()`,ctx);
  const seen=new Set(['18,13']),queue=[[18,13]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  assert.ok(seen.has('0,13'));assert.ok(seen.has((ctx.W-1)+',13'));
  if(area==='ancientRoute'){assert.equal(tiles[5][8],T.rock);assert.equal(tiles[9][7],T.rock);assert.ok(seen.has('30,25'));}
  else{assert.equal(tiles[29][4],T.rock);assert.ok(seen.has('9,32'));assert.ok(seen.has('15,31'));}
 }
});

test('Phase 9.9 sanctuary courts, monuments and north entrances remain accessible',()=>{
 const T={grass:0,path:1,tree:2,rock:3,stone:4,water:5,tall:6,flower:7};
 const ctx=extract('function sanctuaryKind(','function buildSpecialStorySite(',{T,W:44,H:38,tiles:[],naturalSeed:(x,y)=>x*31+y*17});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&y>=0&&x<W&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['legendaryReserveA','legendaryReserveB','legendaryReserveC']){
  ctx.area=area;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));buildSanctuaryLandscape(area);return tiles})()`,ctx);
  const seen=new Set(['18,0']),queue=[[18,0]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone,T.grass,T.tall,T.flower].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  for(const point of ['17,0','19,0','18,24','18,31','12,17'])assert.ok(seen.has(point),area+' '+point);
  assert.equal(tiles[32][18],T.rock);assert.equal(tiles[29][13],T.rock);
  if(area==='legendaryReserveB'){assert.equal(tiles[23][15],T.water);assert.equal(tiles[28][9],T.path);}
  if(area==='legendaryReserveC')assert.equal(tiles[25][33],T.water);
  if(area==='legendaryReserveA')assert.equal(tiles[36][20],T.water);
 }
});

test('Phase 9.10 Eclipse compound preserves public access and closed facility collision',()=>{
 const T={grass:0,path:1,rock:2,stone:3,roof:4};
 const ctx=extract('function eclipseGroundKind(','function buildSpecialStorySite(',{T,W:42,H:38,tiles:[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&y>=0&&x<W&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(17,0,3,15,T.path);buildEclipseLandscape();return tiles})()`,ctx);
 const seen=new Set(['18,0']),queue=[[18,0]];
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone,T.grass].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
 for(const point of ['17,0','19,0','18,13','12,17','18,30','29,28'])assert.ok(seen.has(point),point);
 assert.equal(tiles[3][8],T.rock);assert.equal(tiles[7][12],T.roof);assert.equal(tiles[7][27],T.roof);
 assert.equal(tiles[21][8],T.rock);assert.equal(tiles[24][28],T.rock);
 for(const y of [3,11])for(const x of [17,18,19])assert.equal(tiles[y][x],T.path);
});

test('Phase 9.11/13.1 Ascension Pass and championship court retain their crossings and hall entrance',()=>{
 const T={grass:0,path:1,rock:2,stone:3,roof:4,tree:5,flower:6};
 const ctx=extract('function victoryRidgeCell(','function buildSpecialStorySite(',{T,W:44,H:34,tiles:[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&y>=0&&x<W&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 `,ctx);
 for(const area of ['victoryRoad','leagueGrounds']){
  ctx.area=area;ctx.W=area==='victoryRoad'?44:42;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.grass));rect(0,12,W,3,T.path);if(area==='victoryRoad')buildVictoryLandscape();else buildLeagueLandscape();return tiles})()`,ctx);
  const seen=new Set(['18,13']),queue=[[18,13]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  assert.ok(seen.has((ctx.W-1)+',13'));
  if(area==='victoryRoad'){assert.ok(seen.has('0,13'));assert.ok(seen.has('29,25'));assert.equal(tiles[7][29],T.rock);}
  else{assert.ok(seen.has('20,11'));assert.ok(seen.has('20,28'));assert.equal(tiles[10][20],T.door);assert.equal(tiles[17][8],T.rock);}
 }
});

test('Phase 10 nearby ambient NPCs receive distinct lifestyles and staggered routines',()=>{
 const ctx=extract('const NPC_LIFESTYLES=','function npcRoutineDialogue(',{NPC_STATIONARY:new Set(['leader','gymtrainer']),performance:{now:()=>1000}});
 const actors=Array.from({length:6},(_,i)=>({homeX:10+i,homeY:12,id:'resident-'+i,kind:''}));
 ctx.assignNpcLifestyles('town',actors);
 assert.equal(new Set(actors.map(p=>p.lifestyle)).size,6);
 assert.equal(new Set(actors.map(p=>p.nextRoutine)).size,6);
 assert.ok(new Set(actors.map(p=>p.walkPace)).size>3);
 assert.ok(new Set(actors.map(p=>ctx.npcLifestylePlan('town',p,12).task)).size>=5);
 for(const p of actors){
  const plan=ctx.npcLifestylePlan('town',p,12,'storm');
  assert.equal(plan.task,'Sheltering');assert.equal(plan.points.length,1);
  assert.equal(ctx.npcLifestylePlan('town',p,1).task,'Resting');
 }
});

test('Phase 11 archive progress is independent from original ruins puzzle',()=>{
 const s={sideQuests:{archive:{status:'active'},ruins:{status:'active'}},puzzles:{archiveOpened:true,ruinsOpened:false}};
 const ctx=extract('function sideQuestProgress(','function sideQuestRewardLabel(',{s});
 assert.equal(ctx.sideQuestProgress({id:'archive',kind:'archive-puzzle'}),1);
 assert.equal(ctx.sideQuestProgress({id:'ruins',kind:'puzzle'}),0);
});
test('Phase 11 regional secret rooms have open exits and accessible supply chests',()=>{
 const T={rock:0,grass:1,stone:2,path:3,door:4,tall:5,water:6,flower:7,tree:8};
 const ctx=extract('function buildSecretArea(','function prepareExplorationGeometry(',{T,W:34,H:26,tiles:[]});
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&y>=0&&x<W&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 function borders(t){rect(0,0,W,1,t);rect(0,H-1,W,1,t);rect(0,0,1,H,t);rect(W-1,0,1,H,t)}
 `,ctx);
 for(const area of ['coastalNook','marshHideaway','mountainAlcove','springCavern','snowShelter','oldArchive']){
  ctx.area=area;
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.rock));buildSecretArea(area);return tiles})()`,ctx);
  const seen=new Set(['17,22']),queue=[[17,22]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.grass,T.stone,T.path,T.door,T.tall,T.flower].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);queue.push([nx,ny])}}
  assert.ok(seen.has('17,25'),area);assert.ok(seen.has('23,8'),area);
 }
});

test('Phase 12.2 Harbor Gym requires Grass badge, all trainers and tide puzzle',()=>{
 const ctx=extract('const GYM_CHALLENGES=','function roomSize(',{});
 const state={badges:1,defeated:{},puzzles:{}};
 ctx.normalizeGymProgress(state);
 const g=ctx.gymChallenge('harborTown');
 assert.equal(g.type,'Water');assert.equal(g.trainers.length,3);
 assert.equal(ctx.gymRequirements(g,state).ready,false);
 for(const id of g.trainerIds)state.defeated[id]=true;
 assert.equal(ctx.gymRequirements(g,state).ready,false);
 assert.equal(ctx.completeGymPuzzle(g,state),true);
 assert.equal(ctx.awardGymBadge(g,state),true);
 assert.equal(state.badges,2);
 assert.equal(ctx.awardGymBadge(g,state),false);
 assert.equal(state.badges,2);
});

test('Phase 12.3 marsh boardwalks connect each island in order',()=>{
 const T={grass:0,path:1,water:2,wall:3};
 const ctx=extract('function marshGymGeometry(','function operateMarshBridge(',{T,W:30,H:24,tiles:[],gymChallenge:()=>({}),gymEarned:()=>false});
 vm.runInContext(`function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tiles[yy][xx]=t}`,ctx);
 for(let stage=0;stage<=3;stage++){
  ctx.state={gymProgress:{marshBridges:{west:stage>=1,east:stage>=2,north:stage>=3}}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));marshGymGeometry(state);return tiles})()`,ctx);
  const seen=new Set(['15,21']),q=[[15,21]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(tiles[ny]?.[nx]!==T.path||seen.has(k))continue;seen.add(k);q.push([nx,ny])}}
  assert.ok(seen.has('7,19'));assert.equal(seen.has('22,14'),stage>=1);assert.equal(seen.has('7,10'),stage>=2);assert.equal(seen.has('15,6'),stage>=3);
 }
});

test('Phase 12.4 canyon counterweights preserve retreat and gate the leader',()=>{
 const T={stone:1,rock:2,path:3,wall:4};
 const ctx=extract('function canyonGateState(','function furnishCanyonGym(',{T,W:30,H:24,tiles:[],gymChallenge:()=>({}),gymEarned:()=>false});
 vm.runInContext(`function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tiles[yy][xx]=t}`,ctx);
 for(const mask of [0,1,2,3])for(const done of [false,true]){
  ctx.state={gymProgress:{canyonWeights:mask,puzzles:{canyonTown:done}}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));canyonGymGeometry(state);return tiles})()`,ctx);
  const seen=new Set(['15,21']),q=[[15,21]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);q.push([nx,ny])}}
  assert.ok(seen.has('7,19'));assert.ok(seen.has('23,19'));
  assert.equal(seen.has('7,12'),done||mask!==0);assert.equal(seen.has('15,6'),done);
 }
});

test('Phase 12.5 thermal settings require all four targets and keep the exit accessible',()=>{
 const T={stone:1,rock:2,path:3,water:4,wall:5};
 const ctx=extract('const THERMAL_TARGET=','function furnishVolcanicGym(',{T,W:30,H:24,tiles:[],gymChallenge:()=>({}),gymEarned:()=>false});
 assert.equal(ctx.thermalBalanced(ctx.thermalSettings({})),false);
 assert.equal(ctx.thermalBalanced([1,2,0,1]),true);
 assert.equal(ctx.thermalBalanced([1,2,0,2]),false);
 vm.runInContext(`function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tiles[yy][xx]=t}`,ctx);
 for(const done of [false,true]){
  ctx.state={gymProgress:{puzzles:{volcanicTown:done}}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));volcanicGymGeometry(state);return tiles})()`,ctx);
  const seen=new Set(['15,21']),q=[[15,21]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k))continue;seen.add(k);q.push([nx,ny])}}
  for(const p of ['7,19','23,19','7,12','23,12','15,9','5,18','25,18','5,11','25,11','15,22'])assert.ok(seen.has(p),p);
  assert.equal(seen.has('15,6'),done);
 }
});

test('Phase 12.6 snow sliding stops at obstacles and rough stone',()=>{
 const ctx=extract('function snowSlideNext(','let snowSlideDirection=',{});
 const ice=(x,y)=>x>=7&&x<=22&&y>=10&&y<=19;
 assert.equal(ctx.snowSlideNext(7,10,'right',ice,()=>false).x,8);
 assert.equal(ctx.snowSlideNext(7,10,'right',ice,()=>true),null);
 assert.equal(ctx.snowSlideNext(6,10,'right',ice,()=>false),null);
});
test('Phase 12.6 ice gym all beacons and trainers reachable without opening leader seal',()=>{
 const T={stone:1,rock:2,path:3,tall:4,wall:5};
 const ctx=extract('const SNOW_BEACONS=','function furnishSnowGym(',{T,W:30,H:24,tiles:[],gymChallenge:()=>({}),gymEarned:()=>false});
 vm.runInContext(`function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tiles[yy][xx]=t}`,ctx);
 for(const done of [false,true]){
  ctx.state={gymProgress:{puzzles:{snowTown:done}}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));snowGymGeometry(state);return tiles})()`,ctx);
  const obstacles=new Set(['5,19','24,19','5,10','24,10','15,6','12,21','15,9']);
  const pass=(x,y)=>[T.stone,T.path,T.tall].includes(tiles[y]?.[x])&&!obstacles.has(x+','+y);
  const seen=new Set(['15,21']),q=[[15,21]],crossed=new Set();
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   let nx=x+dx,ny=y+dy;if(!pass(nx,ny))continue;
   while(tiles[ny][nx]===T.tall&&pass(nx+dx,ny+dy)){crossed.add(nx+','+ny);nx+=dx;ny+=dy;}
   const k=nx+','+ny;if(!seen.has(k)){seen.add(k);q.push([nx,ny]);}
  }}
  for(const p of ['5,15','24,15','15,10','15,22'])assert.ok(seen.has(p)||crossed.has(p),p);
  for(const p of [[5,19],[24,19],[5,10],[24,10]])assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>seen.has((p[0]+dx)+','+(p[1]+dy))),p.join(','));
  assert.equal(seen.has('15,7'),done);
 }
});

test('Phase 12.7 Highland Gym vanes preserve retreat and gate the leader',()=>{
 const T={stone:1,rock:2,path:3,wall:4};
 const ctx=extract('const HIGHLAND_CONTROLS=','function furnishHighlandGym(',{T,W:30,H:24,tiles:[],gymChallenge:()=>({}),gymEarned:()=>false});
 vm.runInContext(`function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tiles[yy][xx]=t}`,ctx);
 for(const values of [[0,0,0],[1,0,0],[0,2,0],[1,2,1]])for(const done of [false,true]){
  ctx.s={gymProgress:{highlandWind:values,puzzles:{highlandTown:done}}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));highlandGymGeometry();return tiles})()`,ctx);
  const blocked=new Set(['5,19','24,19','5,12','24,12','15,6','13,20','8,17','21,17','15,10','16,9']);
  const seen=new Set(['15,21']),q=[[15,21]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k)||blocked.has(k))continue;seen.add(k);q.push([nx,ny])}}
  for(const p of ['15,22','5,18','24,18','8,18','21,18'])assert.ok(seen.has(p),p);
  assert.equal(seen.has('5,11'),done||values[0]===1||values[1]===2);
  assert.equal(seen.has('15,7'),done);
 }
});
test('Phase 12.7 Flying teams use real species and Gale Badge is awarded once',()=>{
 const ctx=extract('const GYM_CHALLENGES=','function roomSize(',{});
 const g=ctx.gymChallenge('highlandTown'),state={badges:6,defeated:{}};
 ctx.normalizeGymProgress(state);
 assert.equal(g.type,'Flying');assert.equal(g.trainers.length,4);
 for(const trainer of [...g.trainers,g.leader])for(const member of trainer.team)assert.ok(species.find(sp=>sp.speciesId===member.speciesId)?.types.includes('Flying'),member.speciesId);
 assert.equal(ctx.completeGymPuzzle(g,state),false);
 for(const id of g.trainerIds)state.defeated[id]=true;
 assert.equal(ctx.gymRequirements(g,state).ready,false);
 assert.equal(ctx.completeGymPuzzle(g,state),true);
 assert.equal(ctx.awardGymBadge(g,state),true);
 assert.equal(state.badges,7);assert.equal(ctx.awardGymBadge(g,state),false);
});

test('Phase 12.8 Ancient Gym inscriptions preserve retreat and guard the sanctum',()=>{
 const T={stone:1,rock:2,path:3,wall:4};
 const ctx=extract('const ANCIENT_GLYPHS=','function furnishAncientGym(',{T,W:30,H:24,tiles:[],gymChallenge:()=>({}),gymEarned:()=>false});
 vm.runInContext(`function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tiles[yy][xx]=t}`,ctx);
 const order=['dawn','echo','memory','twilight'];
 assert.equal(ctx.ancientGlyphProgress({gymProgress:{ancientGlyphs:['dawn','twilight']}}).length,1);
 for(let stage=0;stage<=4;stage++)for(const done of [false,true]){
  ctx.state={gymProgress:{ancientGlyphs:order.slice(0,stage),puzzles:{ancientTown:done}}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));ancientGymGeometry(state);return tiles})()`,ctx);
  const blocked=new Set(['5,20','24,20','5,12','24,12','15,6','12,21','8,18','21,18','8,11','21,11','16,9']);
  const seen=new Set(['15,21']),q=[[15,21]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(![T.path,T.stone].includes(tiles[ny]?.[nx])||seen.has(k)||blocked.has(k))continue;seen.add(k);q.push([nx,ny])}}
  for(const p of ['15,22','5,19','24,19','8,19','21,19'])assert.ok(seen.has(p),p);
  for(const p of ['5,11','24,11','8,10','21,10','15,9'])assert.equal(seen.has(p),done||stage>=2,p);
  assert.equal(seen.has('15,7'),done);
 }
});
test('Phase 12.8 Ghost teams and eighth badge preserve progression',()=>{
 const ctx=extract('const GYM_CHALLENGES=','function roomSize(',{});
 const g=ctx.gymChallenge('ancientTown'),state={badges:7,defeated:{}};
 ctx.normalizeGymProgress(state);
 assert.equal(g.type,'Ghost');assert.equal(g.trainers.length,4);assert.equal(g.leader.team.length,6);
 for(const trainer of [...g.trainers,g.leader])for(const member of trainer.team)assert.ok(species.find(sp=>sp.speciesId===member.speciesId)?.types.includes('Ghost'),member.speciesId);
 assert.equal(ctx.completeGymPuzzle(g,state),false);
 for(const id of g.trainerIds)state.defeated[id]=true;
 assert.equal(ctx.gymRequirements(g,state).ready,false);
 assert.equal(ctx.completeGymPuzzle(g,state),true);
 assert.equal(ctx.awardGymBadge(g,state),true);
 assert.equal(state.badges,8);assert.equal(ctx.awardGymBadge(g,state),false);
});

test('Phase 12.9 all eight Gym badges progress in order, once each, and unlock League eligibility',()=>{
 const ctx=extract('const GYM_CHALLENGES=','function roomSize(',{});
 const state={badges:0,defeated:{},puzzles:{}};
 ctx.normalizeGymProgress(state);
 for(let n=1;n<=8;n++){
  const g=vm.runInContext('GYM_CHALLENGES['+(n-1)+']',ctx);
  assert.equal(g.number,n);assert.equal(g.active,true);
  assert.equal(ctx.leagueEligible(state),false);
  assert.equal(ctx.gymRequirements(g,state).ready,false);
  assert.equal(ctx.completeGymPuzzle(g,state),false);
  for(const id of g.trainerIds)state.defeated[id]=true;
  assert.equal(ctx.gymRequirements(g,state).ready,false);
  assert.equal(ctx.completeGymPuzzle(g,state),true);
  assert.equal(ctx.awardGymBadge(g,state),true);
  assert.equal(ctx.awardGymBadge(g,state),false);
  assert.equal(state.badges,n);
  for(const t of [...(g.trainers||[]),...(g.leader?[g.leader]:[])])for(const m of t.team){
   assert.ok(species.find(sp=>sp.speciesId===m.speciesId)?.types.includes(g.type),m.speciesId);
  }
 }
 assert.equal(ctx.leagueEligible(state),true);
 for(let n=0;n<=8;n++){
  const legacy={badges:n};ctx.normalizeGymProgress(legacy);
  assert.equal(legacy.badges,n);assert.equal(ctx.leagueEligible(legacy),n===8);
  if(n)assert.equal(legacy.puzzles.gate,true);
 }
});
test('Phase 12.9 raw Critter art path is accepted without breaking JavaScript parsing',()=>{
 const ctx=extract('function uploadedArtPath(','\nfunction ',{RESIDENTIAL_ART:new Set()});
 assert.equal(ctx.uploadedArtPath('assets/critters/starters/water.png'),'assets/critters/starters/water.png');
});

test('Phase 13.1 championship entry, retreat and public corridors remain accessible',()=>{
 const T={wall:1,stone:2,mat:3,path:4,door:5};
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{T,W:38,H:34,tiles:[],s:{},leagueEligible:()=>false});
 vm.runInContext(`function put(x,y,t){tiles[y][x]=t}function rect(x,y,w,h,t){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,t)}function borders(t){rect(0,0,W,H,t)}`,ctx);
 const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));championshipHallGeometry();return tiles})()`,ctx);
 const blocked=new Set(['12,28','13,28','14,28','25,28','4,28','5,28','6,28','30,28','31,28','32,28','4,31','30,31','13,27','24,26']);
 const seen=new Set(['19,31']),q=[[19,31]];
 for(let k=0;k<q.length;k++){const [x,y]=q[k];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,key=a+','+b;if(![T.stone,T.mat,T.path,T.door].includes(tiles[b]?.[a])||seen.has(key)||blocked.has(key))continue;seen.add(key);q.push([a,b]);}}
 for(const p of ['19,33','13,26','25,29','19,11'])assert.ok(seen.has(p),p);
 for(const p of ['5,7','24,7','5,18','24,18','19,8'])assert.ok(!seen.has(p),p);
});
test('Phase 13.1 Ascension Pass habitat labels preserve existing area IDs',()=>{
 const habitats=species.flatMap(sp=>sp.habitats||[]).filter(h=>h.areaId==='victoryRoad');
 assert.ok(habitats.length>0);
 assert.ok(habitats.every(h=>!h.areaName.includes('Victory Road')&&h.areaName.includes('Ascension Pass')));
});

test('Phase 13.2 Paragon registration, ordered victories, checkpoints and Champion eligibility',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const state={badges:7};
 assert.equal(ctx.registerParagon(state),false);
 assert.equal(ctx.paragonChamberOpen(0,state),false);
 state.badges=8;assert.equal(ctx.registerParagon(state),true);
 assert.equal(ctx.paragonChamberOpen(0,state),true);
 assert.equal(ctx.paragonChamberOpen(1,state),false);
 assert.equal(ctx.recordParagonWin('paragon-2',state),false);
 // Simulate future authored opponents in this isolated context only.
 vm.runInContext('for(const m of PARAGON_MEMBERS){m.active=true;m.team=[{speciesId:"test",level:1}]}',ctx);
 for(let i=0;i<4;i++){
  const id='paragon-'+(i+1);
  assert.equal(ctx.paragonBattleReady(id,state),true);
  if(i<3)assert.equal(ctx.recordParagonWin('paragon-'+(i+2),state),false);
  assert.equal(ctx.recordParagonWin(id,state),true);
  assert.equal(ctx.recordParagonWin(id,state),false);
  assert.equal(ctx.paragonStatus(state).cleared,i+1);
  ctx.recordParagonLoss(state);
  assert.equal(ctx.paragonStatus(JSON.parse(JSON.stringify(state))).cleared,i+1);
  assert.equal(ctx.paragonStatus(state).championEligible,i===3);
 }
 assert.equal(state.paragonProgress.losses,4);
});
test('Phase 13.2 chamber gates open in order and always allow retreat',()=>{
 const T={wall:1,stone:2,mat:3,path:4,door:5};
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{T,W:38,H:34,tiles:[],leagueEligible:state=>state.badges===8});
 vm.runInContext(`function put(x,y,t){tiles[y][x]=t}function rect(x,y,w,h,t){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,t)}function borders(t){rect(0,0,W,H,t)}`,ctx);
 for(let stage=-1;stage<=4;stage++){
  ctx.state={badges:8,paragonProgress:{registered:stage>=0,cleared:Array.from({length:Math.max(0,stage)},(_,i)=>'paragon-'+(i+1))}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));championshipHallGeometry(state);return tiles})()`,ctx);
  const seen=new Set(['19,31']),q=[[19,31]];
  for(let k=0;k<q.length;k++){const [x,y]=q[k];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,key=a+','+b;if(![T.stone,T.mat,T.path,T.door].includes(tiles[b]?.[a])||seen.has(key))continue;seen.add(key);q.push([a,b]);}}
  assert.ok(seen.has('19,33'));
  for(const [i,p] of ['5,7','24,7','5,18','24,18'].entries())assert.equal(seen.has(p),stage>=i,p);
  assert.equal(seen.has('19,8'),stage===4);
 }
});

test('Phase 13.3 Warden Veyra uses valid mixed-type defensive loadouts',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const member=vm.runInContext('PARAGON_MEMBERS[0]',ctx);
 assert.equal(member.active,true);assert.equal(member.team.length,6);
 const types=new Set(),moveById=new Map(moves.map(m=>[m.id,m]));
 for(const t of member.team){
  const sp=species.find(s=>s.speciesId===t.speciesId);assert.ok(sp,t.speciesId);
  sp.types.forEach(type=>types.add(type));assert.equal(t.moves.length,4);
  assert.equal(new Set(t.moves).size,4);
  for(const id of t.moves){
   const m=moveById.get(id);assert.ok(m,id);
   assert.ok(sp.levelUp.some(q=>q.moveId===id&&q.level<=t.level)||(['restore-spark','second-breath'].includes(id)&&m.type==='Typeless'&&m.requiredLevelGuide<=t.level),id);
  }
  assert.ok(t.moves.some(id=>moveById.get(id).target==='enemy'&&moveById.get(id).power>0));
 }
 assert.ok(types.size>=5);
 const state={badges:8};ctx.registerParagon(state);
 assert.equal(ctx.paragonBattleReady('paragon-1',state),true);
 assert.equal(ctx.recordParagonWin('paragon-1',state),true);
 assert.equal(ctx.paragonChamberOpen(1,state),true);
});
test('Phase 13.3 defensive AI prefers early defense and injured recovery without full-HP healing',()=>{
 const foe={hp:100,maxHp:100,movePP:{guard:10,heal:5}},stages={defense:0};
 const ctx=extract('function trainerTactics(','function chooseTrainerAction(',{
  battle:{id:'paragon-1',turn:1,enemies:[foe]},s:{party:[]},abilityBlocksStatus:()=>false,canInflictStatus:p=>!p.status,MAJOR_STATUS_NAMES:{poison:'Poison',freeze:'Freeze'},canonicalStatus:k=>k==='chill'?'freeze':k,majorStatus:p=>p.status||'',volatileState:()=>({}),VOLATILE_STATUS_NAMES:{},STAGE_LIMIT:6,battleStages:()=>stages
 });
 const guard={id:'guard',target:'self',category:'status',effect:{id:'raise_stat',stat:'defense',chance:100}};
 const heal={id:'heal',target:'self',category:'status',effect:{id:'heal',fraction:.5,chance:100}};
 assert.ok(ctx.trainerMoveScore(foe,guard,0,0)>0);
 assert.ok(ctx.trainerMoveScore(foe,heal,0,0)<0);
 stages.defense=2;assert.ok(ctx.trainerMoveScore(foe,guard,0,0)<0);
 foe.hp=40;assert.ok(ctx.trainerMoveScore(foe,heal,0,0)>0);
});

test('Phase 13.4 Marshal Kael uses legal mixed-type offensive loadouts and unlocks chamber III',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const member=vm.runInContext('PARAGON_MEMBERS[1]',ctx);
 assert.equal(member.active,true);assert.equal(member.team.length,6);
 const by=new Map(moves.map(m=>[m.id,m])),types=new Set();
 for(const t of member.team){
  const sp=species.find(s=>s.speciesId===t.speciesId);assert.ok(sp,t.speciesId);
  sp.types.forEach(type=>types.add(type));assert.equal(t.moves.length,4);assert.equal(new Set(t.moves).size,4);
  for(const id of t.moves){assert.ok(by.has(id),id);assert.ok(sp.levelUp.some(q=>q.moveId===id&&q.level<=t.level),id);}
  assert.ok(t.moves.some(id=>by.get(id).power>0));
 }
 assert.ok(types.size>=6);
 const state={badges:8};ctx.registerParagon(state);
 assert.equal(ctx.paragonBattleReady(member.id,state),false);
 assert.equal(ctx.recordParagonWin('paragon-1',state),true);
 assert.equal(ctx.paragonBattleReady(member.id,state),true);
 assert.equal(ctx.recordParagonWin(member.id,state),true);
 assert.equal(ctx.recordParagonWin(member.id,state),false);
 assert.equal(ctx.paragonChamberOpen(2,state),true);
 assert.equal(ctx.paragonStatus(state).championEligible,false);
});
test('Phase 13.4 offensive AI rewards finishing blows and avoids wasted setup and risky recoil',()=>{
 const foe={hp:100,maxHp:100,moves:['strike'],movePP:{strike:10,boost:10,burst:10,recoil:10,speed:10}};
 const target={hp:100,maxHp:100},stages={attack:0};
 const attack={id:'strike',target:'enemy',category:'physical',power:50};
 const boost={id:'boost',target:'self',category:'status',effect:{id:'raise_stat',stat:'attack'}};
 const speed={id:'speed',target:'self',category:'status',effect:{id:'raise_stat',stat:'speed'}};
 const burst={id:'burst',target:'enemy',category:'physical',power:50,effect:{id:'recharge'}};
 const recoil={id:'recoil',target:'enemy',category:'physical',power:50,effect:{id:'recoil',fraction:.2}};
 const ctx=extract('function trainerTactics(','function chooseTrainerAction(',{battle:{id:'paragon-2',turn:1,enemies:[foe]},s:{party:[target]},combatSpeed:side=>side==='enemy'?foe.speed??50:target.speed??50,abilityBlocksStatus:()=>false,canInflictStatus:p=>!p.status,MAJOR_STATUS_NAMES:{poison:'Poison',freeze:'Freeze'},canonicalStatus:k=>k==='chill'?'freeze':k,majorStatus:p=>p.status||'',volatileState:()=>({}),VOLATILE_STATUS_NAMES:{},STAGE_LIMIT:6,battleStages:()=>stages,validMove:id=>id==='strike'?attack:null,predictedMoveDamage:()=>30});
 const score=m=>ctx.trainerMoveScore(foe,m,0,0);
 assert.ok(score(attack)>score(burst));assert.ok(score(boost)>0);assert.ok(score(speed)<0);
 foe.speed=30;target.speed=50;assert.ok(score(speed)>0);foe.speed=50;
 stages.attack=2;assert.ok(score(boost)<0);
 target.hp=25;assert.ok(score(attack)>75);
 foe.hp=15;target.hp=100;assert.ok(score(recoil)<score(attack));
});

test('Phase 13.5 Sage Nyra has legal control loadouts and unlocks Chamber IV',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const member=vm.runInContext('PARAGON_MEMBERS[2]',ctx),by=new Map(moves.map(m=>[m.id,m]));
 assert.equal(member.active,true);assert.equal(member.team.length,6);
 for(const t of member.team){
  const sp=species.find(s=>s.speciesId===t.speciesId);assert.ok(sp,t.speciesId);
  assert.equal(t.moves.length,4);assert.equal(new Set(t.moves).size,4);
  for(const id of t.moves){assert.ok(by.has(id),id);assert.ok(sp.levelUp.some(q=>q.moveId===id&&q.level<=t.level),id);}
  assert.ok(t.moves.some(id=>by.get(id).power>0));
  assert.ok(t.moves.some(id=>by.get(id).effect?.id==='terrain'));
  assert.ok(t.moves.some(id=>by.get(id).effect?.id==='ailment'));
 }
 const state={badges:8};ctx.registerParagon(state);
 assert.equal(ctx.paragonBattleReady(member.id,state),false);
 assert.equal(ctx.recordParagonWin('paragon-1',state),true);
 assert.equal(ctx.paragonBattleReady(member.id,state),false);
 assert.equal(ctx.recordParagonWin('paragon-2',state),true);
 assert.equal(ctx.paragonBattleReady(member.id,state),true);
 assert.equal(ctx.recordParagonWin(member.id,state),true);
 assert.equal(ctx.recordParagonWin(member.id,state),false);
 assert.equal(ctx.paragonChamberOpen(3,state),true);
 assert.equal(ctx.paragonStatus(state).championEligible,false);
});
test('Phase 13.5 control AI avoids redundant conditions and terrain',()=>{
 const foe={hp:100,maxHp:100,type:'Venom',moves:['strike'],movePP:{strike:10,status:10,terrain:10,lower:10}};
 const target={hp:100,maxHp:100},stages={defense:0};
 const attack={id:'strike',target:'enemy',category:'physical',power:50,type:'Venom'};
 const status={id:'status',target:'enemy',category:'status',effect:{id:'ailment',name:'poison'}};
 const terrain={id:'terrain',target:'field',category:'status',effect:{id:'terrain'}};
 const lower={id:'lower',target:'enemy',category:'status',effect:{id:'lower_stat',stat:'defense'}};
 const battle={id:'paragon-3',turn:1,enemies:[foe],allySlots:[0]};
 const ctx=extract('function trainerTactics(','function chooseTrainerAction(',{battle,s:{party:[target]},abilityBlocksStatus:()=>false,canInflictStatus:p=>!p.status,MAJOR_STATUS_NAMES:{poison:'Poison',freeze:'Freeze'},canonicalStatus:k=>k==='chill'?'freeze':k,majorStatus:p=>p.status||'',volatileState:()=>({}),VOLATILE_STATUS_NAMES:{},STAGE_LIMIT:6,battleStages:()=>stages,validMove:id=>id==='strike'?attack:null,predictedMoveDamage:()=>30});
 const score=m=>ctx.trainerMoveScore(foe,m,0,0);
 assert.ok(score(status)>score(attack));target.status='poison';assert.ok(score(status)<0);
 assert.ok(score(terrain)>0);battle.terrain={type:'Venom',turns:3};assert.ok(score(terrain)<0);
 battle.terrain={type:'Fire',turns:3};assert.ok(score(terrain)>0);
 assert.ok(score(lower)>0);stages.defense=-2;assert.ok(score(lower)<0);
 target.hp=20;assert.ok(score(attack)>score(status));
});

test('Phase 13.6 Arbiter Soren roster and complete Paragon progression',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const member=vm.runInContext('PARAGON_MEMBERS[3]',ctx),by=new Map(moves.map(m=>[m.id,m]));
 assert.equal(member.active,true);assert.equal(member.team.length,6);
 for(const t of member.team){
  const sp=species.find(s=>s.speciesId===t.speciesId);assert.ok(sp,t.speciesId);
  assert.equal(t.moves.length,4);assert.equal(new Set(t.moves).size,4);
  for(const id of t.moves){assert.ok(by.has(id),id);assert.ok(sp.levelUp.some(q=>q.moveId===id&&q.level<=t.level)||(['restore-spark','second-breath'].includes(id)&&by.get(id).requiredLevelGuide<=t.level),id);}
  assert.ok(t.moves.some(id=>by.get(id).power>0));
 }
 const state={badges:8};assert.equal(ctx.registerParagon(state),true);
 for(let i=1;i<=4;i++){const id='paragon-'+i;assert.equal(ctx.paragonBattleReady(id,state),true);assert.equal(ctx.paragonStatus(state).championEligible,false);assert.equal(ctx.recordParagonWin(id,state),true);assert.equal(ctx.recordParagonWin(id,state),false);}
 assert.equal(ctx.paragonStatus(state).championEligible,true);
 assert.equal(ctx.paragonStatus(JSON.parse(JSON.stringify(state))).championEligible,true);
});
test('Phase 13.6 adaptive AI chooses defense, recovery or finishing pressure by context',()=>{
 const foe={hp:100,maxHp:100,type:'Ice',moves:['strike'],movePP:{strike:10,heal:10,defense:10,status:10}},target={hp:100,maxHp:100,moves:['strike'],movePP:{strike:10}},stages={defense:0};
 const attack={id:'strike',target:'enemy',category:'physical',power:50,type:'Ice'};
 const heal={id:'heal',target:'self',category:'status',effect:{id:'heal',fraction:.5}};
 const defense={id:'defense',target:'self',category:'status',effect:{id:'raise_stat',stat:'defense'}};
 const status={id:'status',target:'enemy',category:'status',effect:{id:'ailment',name:'chill'}};
 const ctx=extract('function trainerTactics(','function chooseTrainerAction(',{battle:{id:'paragon-4',turn:1,enemies:[foe],allySlots:[0]},s:{party:[target]},abilityBlocksStatus:()=>false,canInflictStatus:p=>!p.status,MAJOR_STATUS_NAMES:{poison:'Poison',freeze:'Freeze'},canonicalStatus:k=>k==='chill'?'freeze':k,majorStatus:p=>p.status||'',volatileState:()=>({}),VOLATILE_STATUS_NAMES:{},STAGE_LIMIT:6,battleStages:()=>stages,validMove:id=>id==='strike'?attack:null,predictedMoveDamage:()=>30});
 const score=m=>ctx.trainerMoveScore(foe,m,0,0);
 assert.ok(score(heal)<0);assert.ok(score(defense)>0);
 foe.hp=40;assert.ok(score(heal)>score(attack));
 target.hp=20;assert.ok(score(attack)>score(heal));assert.ok(score(status)<0);
});

test('Phase 13.7 Champion rival keeps original evolved partner and legal adaptive roster',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const by=new Map(moves.map(m=>[m.id,m]));
 for(const [starter,rival,ace] of [['Rock','Water','cr-003-starter-water-3'],['Water','Electric','cr-009-starter-electric-3'],['Electric','Rock','cr-006-starter-rock-3']]){
  const state={badges:8,starter,rival},roster=ctx.championRoster(state);
  assert.equal(roster.length,6);assert.equal(roster[5].speciesId,ace);assert.equal(new Set(roster.map(t=>t.speciesId)).size,6);
  for(const t of roster){const sp=species.find(s=>s.speciesId===t.speciesId);assert.ok(sp);assert.equal(t.moves.length,4);assert.equal(new Set(t.moves).size,4);
   for(const id of t.moves){assert.ok(by.has(id));assert.ok(sp.levelUp.some(q=>q.moveId===id&&q.level<=t.level)||(id==='restore-spark'&&by.get(id).requiredLevelGuide<=t.level));}
   assert.ok(t.moves.some(id=>by.get(id).power>0));
  }
  assert.equal(ctx.championBattleReady(state),false);ctx.registerParagon(state);
  for(let i=1;i<=4;i++){assert.equal(ctx.championBattleReady(state),false);assert.equal(ctx.recordParagonWin('paragon-'+i,state),true);}
  assert.equal(ctx.championBattleReady(state),true);assert.equal(ctx.recordChampionWin(state),true);assert.equal(ctx.recordChampionWin(state),false);
  assert.equal(ctx.championBattleReady(JSON.parse(JSON.stringify(state))),false);assert.equal(ctx.championRoster({starter})[5].speciesId,ace);
 }
});

test('Phase 13.8 Hall of Fame preserves winning party and one-time ceremony reward',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 for(const starter of ['Water','Rock','Electric']){
  const state={badges:8,starter,name:'Test',worldDay:23,party:[{speciesId:'test',name:'Original',types:['Water'],level:70},{isEgg:true,egg:{}},{name:'Second',type:'Rock',level:80}],trainerProgress:{outfits:['original']}};
  assert.equal(ctx.ensureHallOfFame(state),null);assert.equal(ctx.completeChampionCeremony(state),false);
  ctx.registerParagon(state);
  for(let i=1;i<=4;i++){assert.equal(ctx.championRecognized(state),false);assert.equal(ctx.recordParagonWin('paragon-'+i,state),true);}
  assert.equal(ctx.recordChampionWin(state),true);assert.equal(ctx.championRecognized(state),true);
  const h=ctx.ensureHallOfFame(state);assert.equal(h.party.length,2);assert.equal(h.day,23);
  state.party[0].name='Changed';state.party[0].types[0]='Fire';state.party=[];
  assert.equal(h.party[0].name,'Original');assert.equal(h.party[0].types[0],'Water');
  assert.equal(ctx.completeChampionCeremony(state),true);assert.equal(ctx.completeChampionCeremony(state),false);
  assert.equal(state.trainerProgress.outfits.filter(x=>x==='champion').length,1);
  assert.equal(ctx.recordChampionWin(state),false);
  const reload=JSON.parse(JSON.stringify(state));assert.equal(ctx.ensureHallOfFame(reload).party.length,2);assert.equal(ctx.completeChampionCeremony(reload),false);
  delete reload.paragonProgress.hallOfFame;delete reload.paragonProgress.ceremonyComplete;
  const legacy=ctx.ensureHallOfFame(reload);assert.equal(legacy.legacy,true);assert.equal(legacy.day,null);assert.equal(legacy.party.length,0);
  assert.equal(ctx.completeChampionCeremony(reload),true);assert.equal(reload.trainerProgress.outfits.filter(x=>x==='champion').length,1);
 }
});

test('Phase 13.9 malformed championship flags cannot bypass the Paragon',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const state={badges:8,paragonProgress:{registered:true,cleared:['paragon-2'],championDefeated:true,ceremonyComplete:true,hallOfFame:{party:[]}}};
 assert.equal(ctx.championRecognized(state),false);
 assert.equal(state.paragonProgress.championDefeated,false);
 assert.equal(state.paragonProgress.ceremonyComplete,false);
 assert.equal(state.paragonProgress.hallOfFame,undefined);
});
test('Phase 13.9 malformed Hall of Fame rows and missing ceremony outfit recover safely',()=>{
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{leagueEligible:state=>state.badges===8});
 const state={badges:8,starter:'Water',trainerProgress:{outfits:['original']},paragonProgress:{registered:true,cleared:['paragon-1','paragon-2','paragon-3','paragon-4'],championDefeated:true,ceremonyComplete:true,hallOfFame:{party:[null]}}};
 const h=ctx.ensureHallOfFame(state);assert.equal(h.legacy,true);assert.equal(h.party.length,0);
 assert.ok(state.trainerProgress.outfits.includes('champion'));
 assert.equal(ctx.completeChampionCeremony(state),false);
});
test('Phase 13.9 final arena has room to approach the rival from either side without bypassing gates',()=>{
 const T={wall:1,stone:2,mat:3,path:4,door:5};
 const ctx=extract('const CHAMPIONSHIP_ROOMS=','function buildChampionshipHall(',{T,W:38,H:34,tiles:[],leagueEligible:state=>state.badges===8});
 vm.runInContext(`function put(x,y,t){tiles[y][x]=t}function rect(x,y,w,h,t){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,t)}function borders(t){rect(0,0,W,H,t)}`,ctx);
 for(let stage=-1;stage<=4;stage++){
  ctx.state={badges:8,paragonProgress:{registered:stage>=0,cleared:Array.from({length:Math.max(0,stage)},(_,i)=>'paragon-'+(i+1))}};
  const tiles=vm.runInContext(`(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));championshipHallGeometry(state);return tiles})()`,ctx);
  const blocked=new Set(['12,28','13,28','14,28','25,28','4,28','5,28','6,28','30,28','31,28','32,28','4,31','30,31','13,27','24,26','19,6','9,7','28,7','9,18','28,18']);
  const seen=new Set(['19,31']),q=[[19,31]];
  for(let k=0;k<q.length;k++){const [x,y]=q[k];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,key=a+','+b;if(![T.stone,T.mat,T.path,T.door].includes(tiles[b]?.[a])||seen.has(key)||blocked.has(key))continue;seen.add(key);q.push([a,b]);}}
  assert.ok(seen.has('19,33'));
  for(const [i,p] of ['5,7','24,7','5,18','24,18'].entries())assert.equal(seen.has(p),stage>=i,p);
  assert.equal(seen.has('19,7'),stage===4);
  if(stage===4){assert.ok(seen.has('18,6'));assert.ok(seen.has('20,6'));}
 }
});
test('Phase 13.9 championship mutual knockout is not a victory',()=>{
 const turn=game.slice(game.indexOf('async function resolveTeamTurn('),game.indexOf('function capture(){'));
 assert.equal((turn.match(/!s\.party\.some\(p=>!isEgg\(p\)&&p\.hp>0\)&&battle\.paragon\)return blackout\(\)/g)||[]).length,2);
});

test('Phase 14.1 story migration preserves completed milestones and reserved chapters',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 for(let badges=0;badges<=8;badges++){
  const state={badges,introComplete:true,story:{flags:{custom:true,invalid:'true'}}};
  ctx.normalizeStoryState(state);
  assert.equal(state.story.version,2);assert.equal(state.story.flags.custom,true);assert.equal(state.story.flags.invalid,undefined);
  assert.equal(ctx.storyChapterStatus('opening',state),'complete');
  assert.equal(ctx.storyChapterStatus('firstBadge',state),badges?'complete':'available');
  for(let i=1;i<=8;i++)assert.equal(ctx.storyFlag('regionalBadge'+i,state),i<=badges);
  for(const chapter of vm.runInContext('STORY_CHAPTERS.filter(q=>!q.active)',ctx)){
   assert.equal(ctx.storyChapterStatus(chapter.id,state),'reserved');
   assert.equal(ctx.setStoryFlag(chapter.milestone,state),false);
  }
 }
 const state={badges:8,paragonProgress:{registered:true,cleared:['paragon-1','paragon-2','paragon-3','paragon-4'],championDefeated:true,ceremonyComplete:true}};
 ctx.normalizeStoryState(state);assert.equal(ctx.storyFlag('hallOfFame',state),true);
 assert.equal(ctx.storyFlag('hallOfFame',JSON.parse(JSON.stringify(state))),true);
});
test('Phase 14.1 story scenes commit only after completion and reject stale callbacks',()=>{
 let callbacks=[],saves=0;
 const state={introComplete:true,badges:1};
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:state,say:(lines,cb)=>callbacks.push(cb),save:()=>saves++});
 assert.equal(ctx.storyScene('researchDebrief',['test']),true);
 assert.equal(ctx.storyScene('researchDebrief',['test']),false);
 assert.equal(ctx.storyFlag('researchDebrief',state),false);callbacks.shift()();
 assert.equal(ctx.storyFlag('researchDebrief',state),true);assert.equal(saves,1);
 assert.equal(ctx.storyScene('researchDebrief',['test']),false);
 assert.equal(ctx.storyScene('grassCeremony',['test']),true);ctx.s={};callbacks.shift()();
 assert.equal(ctx.storyFlag('grassCeremony',ctx.s),false);
});

test('Phase 14.2 rival encounters unlock at two, four and six badges without gating the championship',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 for(const q of vm.runInContext('RIVAL_JOURNEY',ctx)){
  for(let badges=0;badges<=8;badges++){
   assert.equal(ctx.rivalEncounterAvailable(q.id,{introComplete:true,badges,starter:'Rock'}),badges>=q.badges);
   assert.equal(ctx.rivalEncounterAvailable(q.id,{introComplete:false,badges,starter:'Rock'}),false);
  }
  assert.equal(ctx.rivalEncounterAvailable(q.id,{introComplete:true,badges:8,starter:'Rock',paragonProgress:{championDefeated:true}}),false);
  for(const [id,level] of q.team){assert.ok(species.some(p=>p.speciesId===id));assert.ok(level<q.level);}
  const state={introComplete:true,badges:q.badges,defeated:{[q.id]:true}};
  ctx.normalizeStoryState(state);assert.equal(state.story.flags[q.id+'Won'],true);
  assert.equal(ctx.normalizeStoryState(JSON.parse(JSON.stringify(state))).flags[q.id+'Won'],true);
 }
});
test('Phase 14.2 rival retains the same starter family through evolution',()=>{
 const registry=new Map(species.map(p=>[p.speciesId,p]));
 for(const [rival,id] of [['Water','cr-001-starter-water-1'],['Rock','cr-004-starter-rock-1'],['Electric','cr-007-starter-electric-1']]){
  const ctx=extract('function rivalPartnerAtLevel(','function startTrainer(',{s:{rival},starterSpeciesId:()=>id,speciesRegistry:registry,critter:(speciesId,level)=>({speciesId,level})});
  const second=registry.get(id).evolvesTo.speciesId,third=registry.get(second).evolvesTo.speciesId;
  assert.equal(ctx.rivalPartnerAtLevel(24).speciesId,second);
  assert.equal(ctx.rivalPartnerAtLevel(42).speciesId,third);
  assert.equal(ctx.rivalPartnerAtLevel(56).speciesId,third);
 }
});

test('Phase 14.3 Eclipse first contact is badge gated, persistent and recoverable',()=>{
 let callbacks=[],saves=0;
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:{},say:(lines,cb)=>{if(cb)callbacks.push(cb)},save:()=>saves++});
 for(let badges=0;badges<=8;badges++){
  assert.equal(ctx.eclipseIntroAvailable({introComplete:true,badges}),badges>=1);
  assert.equal(ctx.eclipseIntroAvailable({introComplete:false,badges}),false);
 }
 for(const q of vm.runInContext('ECLIPSE_INTRO_SITES',ctx)){
  const state={introComplete:true,badges:1,area:q.area};ctx.s=state;
  assert.equal(ctx.storyChapterStatus('eclipseIntro',state),'available');
  ctx.eclipseContactDialogue(q.id);assert.equal(ctx.storyFlag('eclipseIntroduced',state),false);
  callbacks.shift()();assert.equal(ctx.storyFlag('eclipseIntroduced',state),true);
  assert.equal(ctx.storyFlag('eclipseContact:'+q.id,state),true);
  assert.equal(ctx.storyChapterStatus('eclipseOperations',state),'available');
  assert.equal(ctx.storyFlag('eclipseIntroduced',JSON.parse(JSON.stringify(state))),true);
  const before=saves;ctx.eclipseContactDialogue(q.id);assert.equal(saves,before);
  delete state.story.flags.eclipseIntroduced;ctx.eclipseContactDialogue(q.id);
  assert.equal(ctx.storyFlag('eclipseIntroduced',state),true);
 }
});

test('Phase 14.4 Eclipse operations require introduction and badge thresholds, persist independently, and unlock no reserved chapters',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const ops=vm.runInContext('ECLIPSE_OPERATIONS',ctx);
 assert.equal(ops.length,3);
 const state={introComplete:true,badges:8,defeated:{}};
 ctx.normalizeStoryState(state);
 for(const q of ops){
  assert.equal(ctx.eclipseOperationAvailable(q.id,state),false);
  assert.ok(q.team.every(([id,level])=>species.some(p=>p.speciesId===id)&&level>=1&&level<=100));
 }
 assert.equal(ctx.setStoryFlag('eclipseIntroduced',state),true);
 for(const q of ops){
  for(let badges=0;badges<=8;badges++)assert.equal(ctx.eclipseOperationAvailable(q.id,{...state,badges}),badges>=q.badges);
  assert.equal(ctx.eclipseOperationAvailable(q.id,{...state,introComplete:false}),false);
 }
 for(const q of [...ops].reverse()){
  assert.equal(ctx.storyChapterStatus('eclipseOperations',state),'available');
  state.defeated[q.id]=true;ctx.normalizeStoryState(state);
  assert.equal(ctx.storyFlag(q.id+'Won',state),true);
 }
 assert.equal(ctx.storyChapterStatus('eclipseOperations',state),'complete');
 assert.equal(ctx.storyChapterStatus('eclipseOperations',JSON.parse(JSON.stringify(state))),'complete');
 assert.equal(ctx.storyChapterStatus('eclipseFinale',state),'locked');
 assert.equal(ctx.storyChapterStatus('regionalHistory',state),'available');
});
test('Phase 14.4 completed operations cannot start another battle and loss leaves progress unchanged',()=>{
 let starts=0,callbacks=[];
 const state={introComplete:true,badges:8,area:'harborTown',defeated:{},story:{flags:{eclipseIntroduced:true}}};
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:state,battle:null,speciesDataReady:true,moveDataReady:true,speciesRegistry:new Map(species.map(p=>[p.speciesId,p])),firstAlive:()=>0,critter:(id,level)=>({id,level}),startBattle:()=>starts++,say:(lines,cb)=>{if(cb)callbacks.push(cb)}});
 ctx.eclipseOperationDialogue('eclipse-op-harbor');callbacks.shift()();assert.equal(starts,1);
 assert.equal(ctx.storyFlag('eclipse-op-harborWon',state),false);
 ctx.startEclipseOperation('eclipse-op-harbor');assert.equal(starts,2);
 state.defeated['eclipse-op-harbor']=true;
 ctx.startEclipseOperation('eclipse-op-harbor');assert.equal(starts,2);
 ctx.eclipseOperationDialogue('eclipse-op-harbor');assert.equal(callbacks.length,0);
});

test('Phase 14.5 history requires the first badge, both solved puzzles and both translations',()=>{
 const state={introComplete:true,badges:1,area:'ruins',puzzles:{},story:{flags:{}}};
 let callbacks=[],saves=0;
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:state,say:(lines,cb)=>{if(cb)callbacks.push(cb)},save:()=>{ctx.normalizeStoryState(state);saves++}});
 assert.equal(ctx.regionalHistoryAvailable({...state,badges:0}),false);
 assert.equal(ctx.regionalHistoryAvailable({...state,introComplete:false}),false);
 assert.equal(ctx.storyChapterStatus('regionalHistory',state),'available');
 assert.equal(ctx.setStoryFlag('regionalHistoryRevealed',state),false);
 ctx.regionalHistoryDialogue('history-ruins-tablet');assert.equal(callbacks.length,0);
 state.puzzles.ruinsOpened=true;
 ctx.regionalHistoryDialogue('history-archive-tablet');assert.equal(callbacks.length,0);
 ctx.regionalHistoryDialogue('history-ruins-tablet');assert.equal(callbacks.length,1);
 assert.equal(ctx.storyFlag('history-ruins-tablet',state),false);callbacks.shift()();
 assert.equal(ctx.storyFlag('history-ruins-tablet',state),true);
 assert.equal(ctx.storyFlag('regionalHistoryRevealed',state),false);
 state.area='oldArchive';state.puzzles.archiveOpened=true;
 ctx.regionalHistoryDialogue('history-archive-tablet');callbacks.shift()();
 assert.equal(ctx.storyChapterStatus('regionalHistory',state),'complete');
 const reload=JSON.parse(JSON.stringify(state));
 assert.equal(ctx.storyChapterStatus('regionalHistory',reload),'complete');
 delete reload.story.flags.regionalHistoryRevealed;
 assert.equal(ctx.storyChapterStatus('regionalHistory',reload),'complete');
 const before=saves;ctx.regionalHistoryDialogue('history-archive-tablet');assert.equal(saves,before);
 assert.equal(ctx.storyChapterStatus('legendaryDragon',state),'available');
 assert.equal(ctx.storyChapterStatus('legendaryPrimordial',state),'available');
 assert.equal(ctx.storyChapterStatus('legendaryBeast',state),'available');
 assert.equal(ctx.storyChapterStatus('eclipseFinale',state),'locked');
});
test('Phase 14.5 previously solved puzzles do not auto-grant lore or duplicate caches',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const state={introComplete:true,badges:8,puzzles:{ruinsOpened:true,archiveOpened:true},discoveries:{'ruins-cache':true,'oldArchive-cache':true}};
 assert.equal(ctx.storyChapterStatus('regionalHistory',state),'available');
 assert.equal(ctx.storyFlag('history-ruins-tablet',state),false);
 assert.equal(ctx.storyFlag('history-archive-tablet',state),false);
 assert.equal(state.discoveries['ruins-cache'],true);
 assert.equal(state.discoveries['oldArchive-cache'],true);
});

test('Phase 14.6 Drakoryn is a unique story encounter and older captures remain valid',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const state={introComplete:true,badges:1,story:{flags:{regionalHistoryRevealed:true}},party:[],storage:[]};
 assert.equal(ctx.dragonEncounterAvailable(state),true);
 assert.equal(ctx.dragonEncounterAvailable({...state,badges:0}),false);
 assert.equal(ctx.dragonEncounterAvailable({...state,story:{flags:{}}}),false);
 assert.equal(ctx.setStoryFlag('dragonStoryComplete',state),false);
 assert.equal(ctx.storyChapterStatus('legendaryDragon',state),'available');
 for(const id of ['cr-209-drakoryn','cr-198-drakoryn']){
  const old={...state,story:{flags:{regionalHistoryRevealed:true}},storage:[{speciesId:id}]};
  assert.equal(ctx.dragonAlreadyCaptured(old),true);
  assert.equal(ctx.dragonEncounterAvailable(old),false);
  assert.equal(ctx.storyChapterStatus('legendaryDragon',old),'complete');
  assert.equal(ctx.storyChapterStatus('legendaryDragon',JSON.parse(JSON.stringify(old))),'complete');
 }
 const sp=species.find(p=>p.speciesId==='cr-209-drakoryn');
 assert.deepEqual(sp.types,['Dragon','Fire']);
 assert.equal(sp.habitats[0].areaId,'legendaryReserveC');
 assert.equal(sp.habitats[0].maxLevel,29);
});
test('Phase 14.6 encounter retries until captured and uses the wild battle path',()=>{
 let starts=[];
 const state={introComplete:true,badges:8,area:'legendaryReserveC',story:{flags:{regionalHistoryRevealed:true}},party:[],storage:[]};
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:state,battle:null,speciesDataReady:true,moveDataReady:true,speciesRegistry:new Map(species.map(p=>[p.speciesId,p])),firstAlive:()=>0,critter:(id,level)=>({speciesId:id,level}),startBattle:b=>starts.push(b)});
 ctx.startDragonEncounter();ctx.startDragonEncounter();
 assert.equal(starts.length,2);assert.equal(starts[0].kind,'wild');assert.equal(starts[0].enemies[0].speciesId,'cr-209-drakoryn');assert.equal(starts[0].enemies[0].level,70);
 state.storage.push({speciesId:'cr-209-drakoryn'});
 ctx.startDragonEncounter();assert.equal(starts.length,2);
});

test('Phase 14.7 Eonolith unlocks independently and recognizes older captures',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const state={introComplete:true,badges:1,story:{flags:{regionalHistoryRevealed:true}},party:[],storage:[]};
 assert.equal(ctx.primordialEncounterAvailable(state),true);
 assert.equal(ctx.primordialEncounterAvailable({...state,badges:0}),false);
 assert.equal(ctx.primordialEncounterAvailable({...state,story:{flags:{}}}),false);
 assert.equal(ctx.setStoryFlag('primordialStoryComplete',state),false);
 assert.equal(ctx.storyChapterStatus('legendaryPrimordial',state),'available');
 for(const id of ['cr-101-eonolith','cr-199-eonolith']){
  const old={...state,story:{flags:{regionalHistoryRevealed:true}},storage:[{speciesId:id}]};
  assert.equal(ctx.primordialAlreadyCaptured(old),true);
  assert.equal(ctx.primordialEncounterAvailable(old),false);
  assert.equal(ctx.storyChapterStatus('legendaryPrimordial',old),'complete');
  assert.equal(ctx.storyChapterStatus('legendaryPrimordial',JSON.parse(JSON.stringify(old))),'complete');
  assert.equal(ctx.storyChapterStatus('legendaryDragon',old),'available');
 }
 const sp=species.find(p=>p.speciesId==='cr-101-eonolith');
 assert.deepEqual(sp.types,['Primordial','Rock']);
 assert.equal(sp.habitats[0].areaId,'legendaryReserveA');
 assert.equal(sp.habitats[0].maxLevel,36);
});
test('Phase 14.7 Eonolith is retryable until capture and cannot spawn again afterward',()=>{
 let starts=[];
 const state={introComplete:true,badges:8,area:'legendaryReserveA',story:{flags:{regionalHistoryRevealed:true}},party:[],storage:[]};
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:state,battle:null,speciesDataReady:true,moveDataReady:true,speciesRegistry:new Map(species.map(p=>[p.speciesId,p])),firstAlive:()=>0,critter:(id,level)=>({speciesId:id,level}),startBattle:b=>starts.push(b)});
 ctx.startPrimordialEncounter();ctx.startPrimordialEncounter();
 assert.equal(starts.length,2);assert.equal(starts[0].kind,'wild');assert.equal(starts[0].enemies[0].speciesId,'cr-101-eonolith');assert.equal(starts[0].enemies[0].level,70);
 state.storage.push({speciesId:'cr-101-eonolith'});
 ctx.startPrimordialEncounter();assert.equal(starts.length,2);
});

test('Phase 14.8 Feralune unlocks independently and recognizes legacy captures',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const state={introComplete:true,badges:1,story:{flags:{regionalHistoryRevealed:true}},party:[],storage:[]};
 assert.equal(ctx.beastEncounterAvailable(state),true);
 assert.equal(ctx.beastEncounterAvailable({...state,badges:0}),false);
 assert.equal(ctx.beastEncounterAvailable({...state,story:{flags:{}}}),false);
 assert.equal(ctx.setStoryFlag('beastStoryComplete',state),false);
 assert.equal(ctx.storyChapterStatus('legendaryBeast',state),'available');
 for(const id of ['cr-153-feralune','cr-200-feralune']){
  const old={...state,story:{flags:{regionalHistoryRevealed:true}},storage:[{speciesId:id}]};
  assert.equal(ctx.beastAlreadyCaptured(old),true);
  assert.equal(ctx.beastEncounterAvailable(old),false);
  assert.equal(ctx.storyChapterStatus('legendaryBeast',old),'complete');
  assert.equal(ctx.storyChapterStatus('legendaryBeast',JSON.parse(JSON.stringify(old))),'complete');
  assert.equal(ctx.storyChapterStatus('legendaryDragon',old),'available');
  assert.equal(ctx.storyChapterStatus('legendaryPrimordial',old),'available');
 }
 const sp=species.find(p=>p.speciesId==='cr-153-feralune');
 assert.deepEqual(sp.types,['Beast','Shadow']);
 assert.equal(sp.habitats[0].areaId,'legendaryReserveB');
 assert.equal(sp.habitats[0].maxLevel,42);
});
test('Phase 14.8 Feralune retries until captured and uses standard wild battle',()=>{
 let starts=[];
 const state={introComplete:true,badges:8,area:'legendaryReserveB',story:{flags:{regionalHistoryRevealed:true}},party:[],storage:[]};
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:state,battle:null,speciesDataReady:true,moveDataReady:true,speciesRegistry:new Map(species.map(p=>[p.speciesId,p])),firstAlive:()=>0,critter:(id,level)=>({speciesId:id,level}),startBattle:b=>starts.push(b)});
 ctx.startBeastEncounter();ctx.startBeastEncounter();
 assert.equal(starts.length,2);assert.equal(starts[0].kind,'wild');assert.equal(starts[0].enemies[0].speciesId,'cr-153-feralune');assert.equal(starts[0].enemies[0].level,70);
 state.storage.push({speciesId:'cr-153-feralune'});
 ctx.startBeastEncounter();assert.equal(starts.length,2);
});

test('Phase 14.9 headquarters requires all four preceding chapters and sequential victories',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const flags={eclipseOperationsComplete:true,dragonStoryComplete:true,primordialStoryComplete:true,beastStoryComplete:true};
 const state={introComplete:true,badges:8,area:'eclipseHQ',story:{flags:{...flags}},defeated:{}};
 for(const key of Object.keys(flags))assert.equal(ctx.eclipseHQAvailable({...state,story:{flags:{...flags,[key]:false}}}),false);
 assert.equal(ctx.eclipseHQAvailable(state),true);
 const ops=vm.runInContext('ECLIPSE_HQ_OPPONENTS',ctx);
 for(const [i,q] of ops.entries()){
  assert.equal(ctx.eclipseHQOpponentReady(q.id,state),true);
  for(const later of ops.slice(i+1))assert.equal(ctx.eclipseHQOpponentReady(later.id,state),false);
  assert.ok(q.team.every(([id,level])=>species.some(p=>p.speciesId===id&&!p.types.some(t=>['Dragon','Primordial','Beast'].includes(t)))&&level<=100));
  assert.equal(ctx.completeEclipseShutdown(state),false);
  state.defeated[q.id]=true;
  assert.equal(ctx.eclipseHQOpponentReady(q.id,state),false);
 }
 assert.equal(ctx.storyChapterStatus('eclipseFinale',state),'available');
 assert.equal(ctx.setStoryFlag('eclipseResolved',state),false);
 assert.equal(ctx.completeEclipseShutdown({...state,area:'lab'}),false);
 assert.equal(ctx.completeEclipseShutdown(state),true);
 assert.equal(ctx.completeEclipseShutdown(state),false);
 assert.equal(ctx.storyChapterStatus('eclipseFinale',JSON.parse(JSON.stringify(state))),'complete');
 assert.equal(ctx.storyChapterStatus('resolution',state),'available');
});
test('Phase 14.9 headquarters gates physically separate the three divisions',()=>{
 const T={wall:1,stone:2,path:3,door:4};
 const ctx=extract('function eclipseHQGeometry(','function buildEclipseHQ(',{T,W:34,H:26,tiles:[],roomExit:()=>[17,25]});
 vm.runInContext('function put(x,y,t){tiles[y][x]=t}function rect(x,y,w,h,t){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,t)}function borders(t){rect(0,0,W,H,t)}',ctx);
 for(let stage=0;stage<=2;stage++){
  ctx.state={defeated:{'eclipse-hq-guard':stage>=1,'eclipse-hq-research':stage>=2}};
  const tiles=vm.runInContext('(()=>{tiles=Array.from({length:H},()=>Array(W).fill(T.wall));eclipseHQGeometry(state);return tiles})()',ctx);
  const seen=new Set(['17,23']),q=[[17,23]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,key=a+','+b;if(![T.stone,T.path,T.door].includes(tiles[b]?.[a])||seen.has(key))continue;seen.add(key);q.push([a,b]);}}
  assert.ok(seen.has('17,25'));assert.ok(seen.has('15,19'));
  assert.equal(seen.has('15,12'),stage>=1);assert.equal(seen.has('15,6'),stage>=2);
 }
});

test('Phase 14.10 epilogue is gated, persistent and grants its reward once',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const state={introComplete:true,badges:8,area:'lab',worldDay:12,money:50,inventory:{Revive:1},story:{flags:{}}};
 assert.equal(ctx.completeStoryResolution(state),false);
 state.story.flags.eclipseResolved=true;
 assert.equal(ctx.setStoryFlag('storyResolved',state),false);
 assert.equal(ctx.completeStoryResolution({...state,area:'eclipseHQ'}),false);
 assert.equal(ctx.completeStoryResolution(state),true);
 assert.equal(state.money,1550);assert.equal(state.inventory.Revive,4);assert.equal(state.story.resolutionDay,12);
 assert.equal(ctx.completeStoryResolution(state),false);
 assert.equal(ctx.storyChapterStatus('resolution',JSON.parse(JSON.stringify(state))),'complete');
 assert.equal(ctx.postgameRivalAvailable(state),false);
});
test('Phase 14.10 restoration surveys and veteran rival unlock independently',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const state={area:'lab',money:0,inventory:{},story:{flags:{eclipseResolved:true,storyResolved:true}},defeated:{}};
 const surveys=vm.runInContext('POSTGAME_SANCTUARIES',ctx);
 for(const q of surveys){
  assert.equal(ctx.claimPostgameSurvey(state),false);
  state.story.flags[q.flag]=true;
 }
 assert.equal(ctx.claimPostgameSurvey(state),true);
 assert.equal(state.money,1200);assert.equal(state.inventory['PP Potion'],3);
 assert.equal(ctx.claimPostgameSurvey(JSON.parse(JSON.stringify(state))),false);
 assert.equal(ctx.postgameRivalAvailable(state),false);
 state.story.flags.championVictory=true;
 assert.equal(ctx.postgameRivalAvailable(state),true);
 state.defeated['postgame-rival']=true;ctx.normalizeStoryState(state);
 assert.equal(ctx.storyFlag('postgameRivalWon',state),true);
 assert.ok(vm.runInContext('POSTGAME_RIVAL_TEAM',ctx).every(([id,level])=>species.some(p=>p.speciesId===id)&&level<=100));
});

test('Phase 14.11 cancelled story scene cannot commit stale dialogue or prevent restart',()=>{
 const state={introComplete:true,badges:1};let callbacks=[],saves=0;
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{s:state,say:(lines,cb)=>callbacks.push(cb),save:()=>saves++});
 assert.equal(ctx.storyScene('researchDebrief',['first']),true);
 vm.runInContext('pendingStoryScene=null',ctx);
 assert.equal(ctx.storyScene('researchDebrief',['second']),true);
 callbacks.shift()();assert.equal(ctx.storyFlag('researchDebrief',state),false);
 callbacks.shift()();assert.equal(ctx.storyFlag('researchDebrief',state),true);
 assert.equal(saves,1);
 assert.match(game,/function clearWorldNarrator\(\)\{[^\n]*pendingStoryScene=null/);
});
test('Phase 14.11 malformed collections cannot crash story migration',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 const state={introComplete:true,badges:1,party:{},storage:42,captureLog:'bad',story:{flags:{storyResolved:true,postgameSanctuariesComplete:true,postgameRivalWon:true}}};
 assert.doesNotThrow(()=>ctx.normalizeStoryState(state));
 assert.equal(ctx.storyFlag('storyResolved',state),false);
 assert.equal(ctx.storyFlag('postgameSanctuariesComplete',state),false);
 assert.equal(ctx.storyFlag('postgameRivalWon',state),false);
});
test('Phase 14.11 story journey survives reloads from opening through epilogue and postgame',()=>{
 const ctx=extract('const STORY_STRUCTURE=','function researcherStoryDialogue(',{});
 let state={introComplete:true,badges:1,area:'lab',party:[],storage:[],puzzles:{},defeated:{},money:0,inventory:{}};
 const reload=()=>{state=JSON.parse(JSON.stringify(state));ctx.normalizeStoryState(state)};
 assert.equal(ctx.storyChapterStatus('eclipseIntro',state),'available');
 assert.equal(ctx.setStoryFlag('eclipseIntroduced',state),true);
 for(const q of vm.runInContext('ECLIPSE_OPERATIONS',ctx)){state.badges=q.badges;state.defeated[q.id]=true;reload()}
 assert.equal(ctx.storyChapterStatus('eclipseOperations',state),'complete');
 for(const q of vm.runInContext('REGIONAL_HISTORY_RECORDS',ctx)){state.puzzles[q.puzzle]=true;ctx.setStoryFlag(q.id,state);reload()}
 assert.equal(ctx.storyChapterStatus('regionalHistory',state),'complete');
 for(const id of ['cr-209-drakoryn','cr-101-eonolith','cr-153-feralune']){state.storage.push({speciesId:id});reload()}
 assert.equal(ctx.eclipseHQAvailable(state),true);
 assert.equal(ctx.eclipseHQAvailable({...state,badges:5}),false);
 state.area='eclipseHQ';
 for(const q of vm.runInContext('ECLIPSE_HQ_OPPONENTS',ctx)){assert.equal(ctx.eclipseHQOpponentReady(q.id,state),true);state.defeated[q.id]=true;reload()}
 assert.equal(ctx.completeEclipseShutdown(state),true);reload();
 state.area='lab';assert.equal(ctx.completeStoryResolution(state),true);reload();
 assert.equal(ctx.completeStoryResolution(state),false);
 for(const q of vm.runInContext('POSTGAME_SANCTUARIES',ctx)){ctx.setStoryFlag(q.flag,state);reload()}
 assert.equal(ctx.claimPostgameSurvey(state),true);reload();
 assert.equal(ctx.claimPostgameSurvey(state),false);
 assert.equal(state.money,2700);
 assert.equal(ctx.postgameRivalAvailable(state),false);
});
test('Phase 14.11 legendary overworld markers use species art rather than human sprites',()=>{
 for(const name of ['DRAGON','PRIMORDIAL','BEAST'])assert.ok(game.includes('legendarySpeciesId='+name+'_LEGEND.speciesId'));
 assert.match(game,/if\(p.legendarySpeciesId\)\{/);
});

test('Phase 15 wild encounters have recovery steps, bounded droughts and no encounters in safe areas',()=>{
 const ctx=extract('function shouldStartWildEncounter(','function wildEncounterChance(',{});
 for(const rate of [.075,.085,.105,.11]){
  for(let n=0;n<=3;n++)assert.equal(ctx.shouldStartWildEncounter(n,rate,0),false);
  assert.equal(ctx.shouldStartWildEncounter(4,rate,0),true);
  assert.equal(ctx.shouldStartWildEncounter(4,rate,.99),false);
  assert.equal(ctx.shouldStartWildEncounter(20,rate,rate*1.25),true);
  assert.equal(ctx.shouldStartWildEncounter(Math.ceil(3/rate),rate,.99),true);
 }
 assert.equal(ctx.shouldStartWildEncounter(100,0,0),false);
 assert.equal(ctx.shouldStartWildEncounter(100,NaN,0),false);
});
test('Phase 15 bounded chunk cache preserves active world geometry',()=>{
 const start=game.indexOf('const outdoorChunks=new Map();'),at=game.indexOf('function rememberOutdoorChunk(',start),end=game.indexOf('\n',at);
 const ctx=vm.createContext({});
 vm.runInContext(game.slice(start,end),ctx);
 ctx.rememberOutdoorChunk('active',{marker:1},'active');
 for(let i=0;i<20;i++)ctx.rememberOutdoorChunk('chunk'+i,{marker:i},'active');
 assert.equal(vm.runInContext('outdoorChunks.size',ctx),8);
 assert.equal(vm.runInContext("outdoorChunks.get('active').marker",ctx),1);
 assert.equal(vm.runInContext("outdoorChunks.has('chunk0')",ctx),false);
 assert.equal(vm.runInContext("outdoorChunks.has('chunk19')",ctx),true);
});

test('Phase 15 invalid or fainted targets cannot produce capture probability',()=>{
 const ctx=captureFixture();
 for(const hp of [0,-1,NaN,Infinity,undefined])assert.equal(ctx.captureChance({hp,maxHp:100}),0);
 assert.equal(ctx.captureChance({hp:100,maxHp:100}),(Math.floor(1048560/25)/65536)**4);
 assert.ok(ctx.captureChance({hp:1,maxHp:100})>ctx.captureChance({hp:100,maxHp:100}));
});

test('Phase 16.2 active stat catalog matches the approved staged budgets without changing species identity',async()=>{
 const {auditBaseStats,standards}=await import('../scripts/audit-base-stats.mjs');
 const draft=JSON.parse(readFileSync(new URL('../data/critters-rebalanced.json',import.meta.url),'utf8'));
 assert.equal(draft.baseStatBalanceVersion,2);
 assert.equal(draft.species.length,species.length);
 assert.equal(new Set(draft.species.map(p=>standards.statKeys.map(k=>p.baseStats[k]).join(','))).size,species.length);
 const report=auditBaseStats(draft.species);
 assert.deepEqual(report.issues,[]);
 const map=new Map(draft.species.map(p=>[p.speciesId,p]));
 for(let i=0;i<species.length;i++){
  const {baseStats:before,...oldMeta}=species[i],{baseStats:after,...newMeta}=draft.species[i];
  assert.deepEqual(newMeta,oldMeta);
  assert.deepEqual(after,before);
  if(newMeta.evolvesTo)for(const key of standards.statKeys)assert.ok(map.get(newMeta.evolvesTo.speciesId).baseStats[key]>=after[key],newMeta.name+' '+key);
 }
 assert.match(game,/const STAT_FORMULA_VERSION=2;/);
});

test('Phase 16.3 scaled stat formulas account for level, IVs, EVs and Nature',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const calc=ctx.calculateScaledStat;
 assert.equal(calc('hp',60,50,31,252),167);
 assert.equal(calc('attack',100,50,31,252),152);
 assert.equal(calc('attack',100,50,31,252,{increasedStat:'attack',decreasedStat:'speed'}),167);
 assert.equal(calc('speed',100,50,31,252,{increasedStat:'attack',decreasedStat:'speed'}),136);
 assert.equal(calc('hp',60,50,31,252,{increasedStat:'hp',decreasedStat:'speed'}),167);
 assert.equal(calc('attack',100,50,31,252,{increasedStat:'attack',decreasedStat:'hp'}),152);
 assert.equal(calc('attack',100,100,31,252),299);
 assert.equal(calc('attack',100,100,100,999),299);
 assert.equal(calc('hp',60,1),12);
 assert.equal(calc('attack',100,1),7);
 assert.equal(calc('attack',100,100,0,3),205);
 assert.equal(calc('attack',100,100,0,4),206);
 assert.equal(calc('hp',60,1000),230);
 assert.equal(calc('attack',100,-1),7);
 assert.equal(calc('attack',100,NaN,NaN,NaN),7);
 assert.ok(calc('attack',100,100)-calc('attack',50,100)>calc('attack',100,5)-calc('attack',50,5));
 assert.equal(calc('invalid',100,50),0);
});
test('Phase 16.3 scaled HP recalculation preserves damage, full health and fainting',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 assert.equal(ctx.resizedCritterHP(30,50,80),60);
 assert.equal(ctx.resizedCritterHP(30,50,80,true),48);
 assert.equal(ctx.resizedCritterHP(0,50,80),0);
 assert.equal(ctx.resizedCritterHP(50,50,80),80);
 assert.equal(ctx.resizedCritterHP(1,50,10),1);
 const p={level:5,baseStats:{hp:60},hp:10,maxHp:20,individualValues:{hp:31},effortValues:{hp:0}};
 ctx.recalculateCritterHP(p,2);
 assert.equal(p.maxHp,22);assert.equal(p.hp,12);
 ctx.recalculateCritterHP(p,2);assert.equal(p.hp,12);
 p.hp=0;p.level=6;ctx.recalculateCritterHP(p,2);assert.equal(p.hp,0);
});
test('Phase 16.3 all staged species have valid monotonic scaled stats through level 100',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const draft=JSON.parse(readFileSync(new URL('../data/critters-rebalanced.json',import.meta.url),'utf8')).species;
 for(const sp of draft)for(const [key,base] of Object.entries(sp.baseStats)){
  let last=0;
  for(let level=1;level<=100;level++){
   const n=ctx.calculateScaledStat(key,base,level,31,252);
   assert.ok(Number.isInteger(n)&&n>=last&&n>0,sp.name+' '+key+' '+level);last=n;
  }
 }
 assert.match(game,/const STAT_FORMULA_VERSION=2;/);
});
test('Phase 16.3 fainted Critters do not revive when receiving experience',()=>{
 const ctx=extract('function growthExperience(','function endBattle(',{boundedStatInteger:(v,min,max,fallback=min)=>Number.isFinite(v)?Math.min(max,Math.max(min,Math.floor(v))):fallback,speciesFor:()=>null,MAX_CRITTER_LEVEL:100,STAT_FORMULA_VERSION:1,isEgg:()=>false,geneticValue:()=>0,gainLevelMoves:()=>[],tryEvolveChain:()=>[]});
 const p={level:5,hp:0,maxHp:40,xp:0,name:'Test'};
 ctx.awardExperience(p,91);assert.equal(p.level,6);assert.equal(p.maxHp,44);assert.equal(p.hp,0);
});

test('Phase 16.4 all 25 Natures cover the 20 distinct pairs and five neutral outcomes',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const natures=vm.runInContext('CRITTER_NATURES',ctx),keys=['attack','defense','specialAttack','specialDefense','speed'];
 assert.equal(natures.length,25);assert.equal(new Set(natures.map(n=>n.id)).size,25);
 const neutral=natures.filter(n=>!n.increasedStat);assert.equal(neutral.length,5);
 assert.equal(new Set(natures.filter(n=>n.increasedStat).map(n=>n.increasedStat+'/'+n.decreasedStat)).size,20);
 for(const [i,n] of natures.entries()){
  assert.equal(ctx.rollNature(()=>(i+.5)/25),n.id);
  assert.equal(ctx.scaledNaturePercent('hp',n.id),100);
  for(const key of keys){
   const expected=key===n.increasedStat?110:key===n.decreasedStat?90:100;
   assert.equal(ctx.scaledNaturePercent(key,n.id),expected);
   assert.equal(ctx.calculateScaledStat(key,100,100,0,0,n.id),Math.floor(205*expected/100));
  }
 }
});
test('Phase 16.4 Nature IDs persist, malformed legacy Natures become neutral and eggs hide their Nature until hatching',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 for(const v of [undefined,null,{},'invalid','__proto__']){
  const p={nature:v};assert.equal(ctx.normalizeNature(p),'hardy');assert.equal(p.nature,'hardy');
 }
 const p={nature:'Adamant'};assert.equal(ctx.normalizeNature(p),'adamant');assert.equal(ctx.normalizeNature(JSON.parse(JSON.stringify(p))),'adamant');
 assert.match(ctx.natureHTML(p),/Adamant/);assert.doesNotMatch(ctx.natureHTML(p),/pending stat overhaul/);
 assert.equal(ctx.natureHTML({isEgg:true,nature:'adamant'}),'');
 assert.match(game,/nature:rollNature\(\)/);
 assert.match(game,/newborn\.nature=normalizeNature\(e\)/);
 assert.match(game,/normalizeNature\(pair\.egg\)/);
});

test('Phase 16.5 generated IVs span every integer from 0 through 31',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 for(let i=0;i<32;i++)assert.deepEqual(Object.values(ctx.rollIndividualValues(()=>(i+.5)/32)),Array(6).fill(i));
 assert.equal(Object.values(ctx.rollIndividualValues(()=>1)).every(v=>v===31),true);
 assert.equal(Object.values(ctx.rollIndividualValues(()=>NaN)).every(v=>v===0),true);
});
test('Phase 16.5 legacy genetics migrate once, safely and monotonically',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const p={genetics:{hp:0,attack:5,defense:10}};
 const before=JSON.stringify(p.genetics),values=ctx.normalizeIndividualValues(p);
 assert.deepEqual(Object.values(values),[15,23,31,15,15,15]);
 assert.equal(JSON.stringify(p.genetics),before);
 assert.deepEqual(Object.values(ctx.normalizeIndividualValues(JSON.parse(JSON.stringify(p)))),Object.values(values));
 const q={individualValues:{hp:0,attack:99,defense:-1,speed:NaN}};
 assert.deepEqual(Object.values(ctx.normalizeIndividualValues(q)),[0,31,0,15,15,15]);
});
test('Phase 16.5 breeding inherits three distinct parental stats and randomizes the other three',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const keys=['hp','attack','defense','specialAttack','specialDefense','speed'];
 const a={individualValues:Object.fromEntries(keys.map(k=>[k,31]))},b={individualValues:Object.fromEntries(keys.map(k=>[k,0]))};
 const rolls=[.5,.5,.5,.5,.5,.5,0,0,0,.99,0,0];
 assert.deepEqual(Object.values(ctx.inheritIndividualValues([a,b],()=>rolls.shift())),[31,0,31,16,16,16]);
 assert.equal(a.individualValues.hp,31);assert.equal(b.individualValues.hp,0);
 let seed=123456789;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<1000;i++){
  const values=Object.values(ctx.inheritIndividualValues([a,b],rng));
  assert.equal(values.length,6);assert.ok(values.every(v=>Number.isInteger(v)&&v>=0&&v<=31));
  assert.ok(values.filter(v=>v===0||v===31).length>=3);
 }
});
test('Phase 16.5 scaled stats use IVs without double-counting legacy genetics',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const p={level:100,baseStats:{attack:100},genetics:{attack:10},individualValues:{attack:31}};
 assert.equal(ctx.combatStat(p,'attack',2),236);
 assert.match(ctx.geneticsHTML(p),/Individual Values/);
 assert.doesNotMatch(ctx.geneticsHTML(p),/pending stat overhaul/);
 assert.equal(ctx.geneticsHTML({isEgg:true,individualValues:{hp:31}}),'');
 assert.match(game,/individualValues:rollIndividualValues\(\)/);
 assert.match(game,/individualValues:inheritIndividualValues\(pair.parents\)/);
 assert.match(game,/newborn\.individualValues=\{\.\.\.normalizeIndividualValues\(e\)\}/);
 assert.equal((game.match(/individualValues:p\.individualValues\?\?null/g)||[]).length,2);
});

test('Phase 16.6 all registered species grant 1–3 EVs in a valid stat',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 assert.equal(vm.runInContext('SPECIES_EFFORT_YIELDS.size',ctx),species.length);
 for(const p of species){
  const y=ctx.effortYieldFor(p);
  assert.equal(Object.keys(y).length,1);
  assert.ok(['hp','attack','defense','specialAttack','specialDefense','speed'].includes(Object.keys(y)[0]));
  assert.ok(ctx.effortTotal(y)>=1&&ctx.effortTotal(y)<=3);
 }
 assert.equal(ctx.effortTotal(ctx.effortYieldFor({speciesId:'unknown'})),0);
});
test('Phase 16.6 EV gain clamps each stat and the combined total, including partial rewards',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const p={effortValues:{hp:254,attack:250,speed:4}};
 const gain=ctx.grantEffortValues(p,{hp:3,defense:3});
 assert.equal(gain.hp,1);assert.equal(gain.defense,1);assert.equal(ctx.effortTotal(p.effortValues),510);
 assert.equal(ctx.effortTotal(ctx.grantEffortValues(p,{speed:3})),0);
 assert.equal(ctx.effortTotal(ctx.normalizeEffortValues({effortValues:{hp:999,attack:999,defense:999}})),510);
 assert.equal(ctx.effortTotal(ctx.normalizeEffortValues({})),0);
 assert.equal(ctx.effortTotal(ctx.grantEffortValues({isEgg:true},{hp:3})),0);
});
test('Phase 16.6 rewards are once per defeated foe and only living participants earn EVs',()=>{
 const stats=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const state={party:[{hp:20,name:'A'},{hp:20,name:'B'},{hp:0,name:'Fainted'},{hp:20,name:'Bench'},{hp:20,isEgg:true}]};
 const battle={participants:[0,1,2,3,4],effortParticipants:{0:[0,0,1,2,4],1:[1,3]},enemies:[{...species[0],hp:0,level:5},{...species[1],hp:0,level:10}]};
 let xp=0;
 const ctx=extract('function defeatFoe(','// One effect executor',{battle,s:state,isEgg:p=>!!p?.isEgg,awardExperience:()=>{xp++;return []},effortYieldFor:stats.effortYieldFor,grantEffortValues:stats.grantEffortValues,effortTotal:stats.effortTotal});
 ctx.speciesFor=()=>null;ctx.boundedStatInteger=stats.boundedStatInteger;
 vm.runInContext(game.slice(game.indexOf('function emeraldExperienceGain('),game.indexOf('function nextLevelMove(')),ctx);
 ctx.defeatFoe(0,[]);ctx.defeatFoe(0,[]);ctx.defeatFoe(1,[]);
 assert.equal(xp,4);assert.equal(state.party[0].effortValues.specialAttack,1);assert.equal(state.party[1].effortValues.specialAttack,3);
 assert.equal(state.party[2].effortValues,undefined);assert.equal(state.party[3].effortValues.specialAttack,2);assert.equal(state.party[4].effortValues,undefined);
});

test('Phase 16.7 all six vitamins and tonics modify only their intended training stat',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const items=vm.runInContext('TRAINING_ITEMS',ctx);
 assert.equal(Object.keys(items).length,12);
 for(const [name,item] of Object.entries(items)){
  const p={level:50,hp:20,maxHp:30,nature:'hardy',individualValues:{hp:31},effortValues:{[item.stat]:15}};
  p.maxHp=ctx.combatStat(p,'hp');p.hp=p.maxHp-10;
  assert.equal(ctx.trainingItemChange(p,name),item.delta);
  assert.equal(ctx.applyTrainingItem(p,name),item.delta);
  assert.equal(p.effortValues[item.stat],15+item.delta);
  assert.equal(ctx.effortTotal(p.effortValues),15+item.delta);
  assert.equal(p.maxHp-p.hp,10);assert.equal(p.nature,'hardy');assert.equal(p.individualValues.hp,31);
  assert.equal(ctx.effortTotal(ctx.effortValuesFor(JSON.parse(JSON.stringify(p)))),15+item.delta);
 }
 assert.equal(ctx.trainingItemChange({isEgg:true},'Vitality Vitamin'),0);
 assert.equal(ctx.trainingItemChange({},'HP Tonic'),0);
 assert.equal(ctx.trainingItemChange({},'__proto__'),0);
});
test('Phase 16.7 vitamins respect both EV limits and tonics free capacity without underflow',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const p={effortValues:{hp:98,attack:255,defense:148,speed:8}};
 assert.equal(ctx.applyTrainingItem(p,'Vitality Vitamin'),1);
 assert.equal(ctx.applyTrainingItem(p,'Swift Vitamin'),0);
 assert.equal(ctx.applyTrainingItem(p,'Speed Tonic'),-8);
 assert.equal(ctx.applyTrainingItem(p,'Speed Tonic'),0);
 assert.equal(ctx.applyTrainingItem(p,'Vitality Vitamin'),1);
 assert.equal(ctx.applyTrainingItem(p,'Vitality Vitamin'),0);
 assert.equal(ctx.applyTrainingItem(p,'Swift Vitamin'),7);
 assert.equal(ctx.effortTotal(p.effortValues),510);
});
test('Phase 16.7 field training consumes one item only on a real modification and saves',()=>{
 let saves=0;
 const state={party:[{name:'Test',hp:10,maxHp:20,effortValues:{hp:98}},{isEgg:true}],inventory:{'Vitality Vitamin':2,'HP Tonic':1}};
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg,s:state,battle:null,EVOLUTION_STONES:{},save:()=>{saves++},indexNotice:()=>{}});
 vm.runInContext(game.slice(game.indexOf('const NATURE_STONE='),game.indexOf('function emeraldTrait(')),ctx);
 vm.runInContext(game.slice(game.indexOf('const STATUS_REMEDIES='),game.indexOf('function fieldBagUI(')),ctx);
 assert.equal(ctx.fieldBagItemUsable('Vitality Vitamin'),true);
 assert.equal(ctx.useFieldBagItem('Vitality Vitamin',1),false);
 assert.equal(ctx.useFieldBagItem('Vitality Vitamin',0),true);
 assert.equal(state.party[0].effortValues.hp,100);
 assert.equal(state.inventory['Vitality Vitamin'],1);
 assert.equal(ctx.useFieldBagItem('Vitality Vitamin',0),false);
 assert.equal(ctx.fieldBagItemUsable('Vitality Vitamin'),false);
 ctx.battle={};assert.equal(ctx.useFieldBagItem('HP Tonic',0),false);
 ctx.battle=null;assert.equal(ctx.useFieldBagItem('HP Tonic',0),true);
 assert.equal(state.party[0].effortValues.hp,90);
 assert.equal(state.inventory['HP Tonic'],0);assert.equal(saves,2);
 assert.match(game,/section\('Training vitamins'/);
 assert.match(game,/section\('Training tonics'/);
});

test('Phase 16.8 shared order uses command priority, move priority, Speed and one random tie draw per action',()=>{
 const moves={normal:{priority:0},quick:{priority:1},slow:{priority:-1}};
 const ctx=extract('function orderBattleActions(','function recentBattleLog(',{});
 const allies=[{actor:0,kind:'move',moveId:'normal'},{actor:1,kind:'switch'}];
 const enemies=[{enemyIndex:0,move:moves.quick},{enemyIndex:1,move:moves.normal}];
 const speed=(side,i)=>side==='ally'?[20,5][i]:[10,40][i];
 let calls=0;
 const result=ctx.orderBattleActions(allies,enemies,speed,id=>moves[id],()=>{calls++;return .5});
 assert.deepEqual(Array.from(result,e=>e.side+e.index),['ally1','enemy0','enemy1','ally0']);
 assert.equal(calls,4);
 assert.deepEqual(Array.from(ctx.orderBattleActions([{actor:0,kind:'move',moveId:'slow'}],[{enemyIndex:0,move:moves.normal}],()=>50,id=>moves[id],()=>.5),e=>e.side),['enemy','ally']);
 for(const rolls of [[.1,.9],[.9,.1]]){
  const expected=rolls[0]<rolls[1]?'ally':'enemy';
  const queue=ctx.orderBattleActions([{actor:0,kind:'move',moveId:'normal'}],[{enemyIndex:0,move:moves.normal}],()=>50,id=>moves[id],()=>rolls.shift());
  assert.equal(queue[0].side,expected);
  assert.equal(queue[0].tie,.1);
 }
 assert.equal(allies[0].moveId,'normal');
});
test('Phase 16.8 effective Speed uses the live stat and existing speed modifier',()=>{
 const actors=[{hp:20,speed:51},{hp:0,speed:99}];
 const ctx=extract('function heldSpeedFactor(','function refreshSpeciesMetadata(',{getCombatant:(_side,i)=>actors[i],combatStat:p=>p.speed,statFactor:()=>.8,abilitySpeedFactor:()=>1,battle:null});
 assert.equal(ctx.combatSpeed('ally',0),40);
 assert.equal(ctx.combatSpeed('ally',1),0);
 assert.equal(ctx.combatSpeed('enemy',2),0);
});
test('Phase 16.8 faster opponents can prevent a queued attack; switches retarget and reserves cannot act early',async()=>{
 const state={party:[{hp:10},{hp:10}]};
 const battle={phase:'choose',pending:[{actor:0,kind:'move',moveId:'normal'}],allySlots:[0],enemySlots:[0],enemies:[{hp:10}],mode:1,turn:1};
 const events=[];
 const ctx=extract('function orderBattleActions(','function recentBattleLog(',{});
 const context={battle,s:state,isEgg:()=>false,
  activeAllies:()=>battle.allySlots.filter(i=>state.party[i].hp>0),activeEnemies:()=>battle.enemySlots.filter(i=>battle.enemies[i].hp>0),
  orderBattleActions:(actions,enemies)=>ctx.orderBattleActions(actions,enemies,side=>side==='enemy'?80:20,()=>({priority:0}),()=>.5),
  planEnemyTeam:()=>{events.push('plan');return [{enemyIndex:0,move:{priority:0},target:0}]},
  performPlayerAction:(action)=>{events.push(action.kind);if(action.kind==='switch')battle.allySlots[0]=action.target},
  performMove:()=>{events.push('enemy attack');state.party[battle.allySlots[0]].hp=0},
  narrateCombatEvents:async()=>{},endOfTeamTurn:()=>{},refillEnemyTeam:()=>{},refillAllyTeam:()=>{battle.allySlots=[1]},save:()=>{},renderBattle:()=>{},blackout:()=>{events.push('blackout')},endBattle:()=>{events.push('victory')}
 };
 const turn=extract('async function resolveTeamTurn(','function capture(){',context);
 await turn.resolveTeamTurn();
 assert.deepEqual(events,['plan','enemy attack']);
 assert.equal(battle.allySlots[0],1);
 state.party[0].hp=10;state.party[1].hp=10;battle.allySlots=[0];battle.pending=[{actor:0,kind:'switch',target:1}];events.length=0;
 await turn.resolveTeamTurn();
 assert.deepEqual(events,['plan','switch','enemy attack']);
 assert.equal(state.party[0].hp,10);assert.equal(state.party[1].hp,0);
});

test('Phase 16.9 all thirteen stat and accuracy stages have the correct multipliers',()=>{
 const ctx=extract('const STAGE_LIMIT=','function enemySide(',{});
 for(let stage=-6;stage<=6;stage++){
  const standard=stage>=0?(2+stage)/2:2/(2-stage);
  const accuracy=stage>=0?(3+stage)/3:3/(3-stage);
  for(const key of ['attack','defense','special_attack','special_defense','speed'])assert.equal(ctx.stageMultiplier(key,stage),standard);
  for(const key of ['accuracy','evasion'])assert.equal(ctx.stageMultiplier(key,stage),accuracy);
 }
 assert.equal(ctx.stageMultiplier('speed',100),4);
 assert.equal(ctx.stageMultiplier('speed',-100),.25);
 assert.equal(ctx.stageMultiplier('speed',NaN),1);
});
test('Phase 16.9 stage changes clamp at six, report actual changes and remain independent of permanent stats',()=>{
 const p={name:'Test',hp:20,baseStats:{attack:50},effortValues:{attack:10}};
 const battle={statStages:{ally:{},enemy:{}}},log=[];
 const ctx=extract('const STAGE_LIMIT=','function enemySide(',{battle,getCombatant:()=>p});
 assert.equal(ctx.changeBattleStage('ally',0,'attack',5,log),5);
 assert.equal(ctx.changeBattleStage('ally',0,'attack',2,log),1);
 assert.equal(ctx.changeBattleStage('ally',0,'attack',1,log),0);
 assert.match(log.at(-1),/cannot rise further/);
 assert.equal(ctx.statFactor('ally',0,'attack'),4);
 assert.equal(ctx.changeBattleStage('ally',0,'attack',-20,log),-12);
 assert.equal(ctx.statFactor('ally',0,'attack'),.25);
 assert.equal(ctx.changeBattleStage('ally',0,'specialAttack',2,log),2);
 assert.equal(ctx.statFactor('ally',0,'special_attack'),2);
 assert.equal(ctx.changeBattleStage('ally',0,'hp',2,log),0);
 assert.equal(ctx.statFactor('enemy',0,'attack'),1);
 ctx.resetBattleStages('ally',0);assert.equal(ctx.statFactor('ally',0,'attack'),1);
 assert.equal(p.baseStats.attack,50);assert.equal(p.effortValues.attack,10);
 p.hp=0;assert.equal(ctx.changeBattleStage('ally',0,'attack',2,log),0);
});
test('Phase 16.9 accuracy and evasion cancel, clamp together and leave friendly utility reliable',()=>{
 const battle={statStages:{ally:{0:{accuracy:0,evasion:6}},enemy:{0:{evasion:0}}}};
 const ctx=extract('const STAGE_LIMIT=','function enemySide(',{battle,getCombatant:()=>null,abilityHitFactor:()=>1});
 const hit=()=>ctx.moveHitChance({target:'enemy',accuracy:90},'ally',0,'enemy',0);
 assert.equal(hit(),90);
 battle.statStages.ally[0].accuracy=2;battle.statStages.enemy[0].evasion=2;assert.equal(hit(),90);
 battle.statStages.ally[0].accuracy=-6;battle.statStages.enemy[0].evasion=6;assert.equal(hit(),30);
 battle.statStages.ally[0].accuracy=6;battle.statStages.enemy[0].evasion=-6;assert.equal(hit(),100);
 battle.statStages.ally[0].accuracy=-6;
 assert.equal(ctx.moveHitChance({target:'self',accuracy:100},'ally',0,'ally',0),100);
 assert.equal(ctx.moveHitChance({target:'enemy',accuracy:null},'ally',0,'enemy',0),100);
 assert.equal(ctx.moveHitChance({target:'enemy',accuracy:0},'ally',0,'enemy',0),0);
 assert.match(game,/const hitChance=moveHitChance\(move,side,actorIndex,targetSide,targetIndex\)/);
 assert.match(game,/const accuracy=moveHitChance\(move,'enemy',enemyIndex,'ally',allyIndex\)/);
});
test('Phase 16.9 team buffs, reveal, switching and fainting reset only the intended stages',()=>{
 const state={party:[{name:'A',hp:20},{name:'B',hp:20},{name:'C',hp:20}]};
 const battle={allySlots:[0,1],enemySlots:[0],enemies:[{name:'Foe',hp:20}],statStages:{ally:{0:{speed:4},1:{speed:1},2:{attack:3}},enemy:{0:{evasion:4}}}};
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{s:state,battle,isEgg:()=>false,claimParticipant:()=>{},defeatFoe:()=>{},abilityBlocksStatus:()=>false});
 const log=[];
 ctx.runMoveEffect({id:'team_buff',stat:'speed',stages:2,chance:100},'ally',0,'ally',0,log);
 assert.equal(ctx.statFactor('ally',0,'speed'),4);
 assert.equal(ctx.statFactor('ally',1,'speed'),2.5);
 ctx.runMoveEffect({id:'reveal',chance:100},'ally',0,'enemy',0,log);
 assert.equal(ctx.statFactor('enemy',0,'evasion'),1);
 ctx.runMoveEffect({id:'switch',chance:100},'ally',0,'ally',0,log);
 assert.equal(battle.allySlots[0],2);assert.equal(ctx.statFactor('ally',0,'speed'),1);
 assert.equal(ctx.statFactor('ally',2,'attack'),1);assert.equal(ctx.statFactor('ally',1,'speed'),2.5);
 state.party[1].hp=0;ctx.recordFaint('ally',1,log);assert.equal(ctx.statFactor('ally',1,'speed'),1);
 assert.match(game,/resetBattleStages\('ally',action.actor\);resetBattleStages\('ally',to\)/);
});

test('Phase 16.10 scaled damage uses level, move power, the appropriate stat ratio and integer rounding',()=>{
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{boundedStatInteger:(v,min,max,fallback=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback});
 const m={version:2,level:50,targetLevel:50,power:80,attack:100,defense:100,offenseStage:0,defenseStage:0,typeFactor:1,stab:1,other:1};
 assert.equal(ctx.damageBase(m),37);
 assert.equal(ctx.calculateMoveDamage(m,false,100),37);
 assert.equal(ctx.calculateMoveDamage(m,false,85),31);
 assert.equal(ctx.calculateMoveDamage({...m,stab:1.5},false,100),55);
 assert.equal(ctx.calculateMoveDamage({...m,typeFactor:4},false,100),148);
 assert.equal(ctx.calculateMoveDamage({...m,typeFactor:.25},false,100),9);
 assert.equal(ctx.calculateMoveDamage({...m,typeFactor:0}),0);
 assert.equal(ctx.calculateMoveDamage({...m,power:0}),0);
 assert.equal(ctx.calculateMoveDamage({...m,power:1,typeFactor:.25,other:.5},false,85),1);
 assert.ok(ctx.calculateMoveDamage({...m,level:100})>ctx.calculateMoveDamage(m));
 assert.ok(ctx.calculateMoveDamage({...m,attack:200})>ctx.calculateMoveDamage(m));
 assert.ok(ctx.calculateMoveDamage({...m,defense:200})<ctx.calculateMoveDamage(m));
 assert.equal(ctx.damageBase({...m,version:1}),80/11);
});
test('Phase 16.10 critical hits ignore only unfavorable stat stages and respect other damage modifiers',()=>{
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{boundedStatInteger:(v,min,max,fallback=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback});
 const m={version:2,level:50,power:80,attack:100,defense:100,offenseStage:0,defenseStage:0,typeFactor:1,stab:1,other:1};
 assert.equal(ctx.calculateMoveDamage(m,true,100),74);
 assert.equal(ctx.calculateMoveDamage({...m,offenseStage:-4,defenseStage:4},true,100),74);
 assert.ok(ctx.calculateMoveDamage({...m,offenseStage:-4,defenseStage:4})<37);
 assert.ok(ctx.calculateMoveDamage({...m,offenseStage:2,defenseStage:-2},true,100)>74);
 assert.equal(ctx.calculateMoveDamage({...m,other:.5},true,100),37);
 for(const [rolls,crit,percent] of [[[0,0],true,85],[[1/16,.999],false,100]]){
  const result=ctx.rollMoveDamage(m,()=>rolls.shift());
  assert.equal(result.critical,crit);assert.equal(result.randomPercent,percent);
  assert.equal(result.damage,ctx.calculateMoveDamage(m,crit,percent));
 }
 let total=0;
 for(let r=85;r<=100;r++)total+=(15*ctx.calculateMoveDamage(m,false,r)+ctx.calculateMoveDamage(m,true,r))/256;
 assert.ok(Math.abs(ctx.expectedMoveDamage(m,100)-total)<1e-9);
 assert.ok(Math.abs(ctx.expectedMoveDamage(m,50)-total/2)<1e-9);
 assert.equal(ctx.expectedMoveDamage(m,0),0);
});
test('Phase 16.10 dual-type STAB, physical/special selection and live AI use the same damage model',()=>{
 const battle={statStages:{ally:{0:{attack:2,special_attack:-1}},enemy:{0:{defense:1,special_defense:3}}},focus:{0:.2},guards:{},enemyGuards:{0:true},terrain:{type:'Water'}};
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{battle,STAT_FORMULA_VERSION:1,damageCategory:m=>m.category,weatherDamageFactor:()=>1,defendTypes:p=>p.types,mult:()=>2,combatStat:(p,key)=>p[key],activeModifier:()=>1,abilityCriticalChance:()=>1/16,abilityDamageFactor:()=>1});
 const a={level:50,types:['Water','Rock'],attack:100,specialAttack:80};
 const d={level:50,defense:40,specialDefense:60};
 assert.equal(ctx.sameTypeBonus(a,{type:'Water'}),1.5);
 assert.equal(ctx.sameTypeBonus(a,{type:'Rock'}),1.5);
 assert.equal(ctx.sameTypeBonus(a,{type:'Fire'}),1);
 assert.equal(ctx.sameTypeBonus(a,{type:'Typeless'}),1);
 const p=ctx.battleDamageModel(a,d,{type:'Rock',category:'physical',power:80},'ally',0,'enemy',0,2);
 const s=ctx.battleDamageModel(a,d,{type:'Water',category:'special',power:80},'ally',0,'enemy',0,2);
 assert.equal(p.attack,100);assert.equal(p.defense,40);assert.equal(p.offenseStage,2);assert.equal(p.defenseStage,1);
 assert.equal(s.attack,80);assert.equal(s.defense,60);assert.equal(s.offenseStage,-1);assert.equal(s.defenseStage,3);
 assert.equal(s.stab,1.5);assert.equal(s.typeFactor,2);
 assert.ok(Math.abs(s.other-.672)<1e-9);
 assert.match(game,/rollMoveDamage\(model\)/);
 assert.match(game,/expectedMoveDamage\(model,accuracy\)/);
 assert.match(game,/log.push\('A critical hit!'\)/);
});

test('Phase 16.11 every registered species has exactly one deterministic passive ability',()=>{
 const ctx=extract('const PASSIVE_ABILITIES=','function combatSpeed(',{CRITICAL_HIT_CHANCE:1/16});
 const map=vm.runInContext('SPECIES_ABILITIES',ctx);
 assert.equal(map.size,212);
 for(const sp of species){
  const a=ctx.abilityFor(sp);
  assert.ok(a?.name&&a.description,sp.name);
  assert.equal(ctx.abilityFor(JSON.parse(JSON.stringify(sp))).name,a.name);
 }
 assert.equal(ctx.abilityFor({speciesId:'unknown'}),null);
 assert.equal(ctx.abilityFor({isEgg:true}),null);
 assert.equal(ctx.abilityFor({speciesId:'cr-001-starter-water-1'}).name,ctx.abilityFor({speciesId:'cr-003-starter-water-3'}).name);
});
test('Phase 16.11 passive ability hooks respect thresholds, categories, immunities and fainting',()=>{
 const ctx=extract('const PASSIVE_ABILITIES=','function combatSpeed(',{CRITICAL_HIT_CHANCE:1/16});
 const groups=vm.runInContext('SPECIES_ABILITY_GROUPS',ctx),p=(key,hp=100)=>({speciesId:groups[key][0],hp,maxHp:100,name:key});
 const water=p('Water',33),rock=p('Rock'),neutral={hp:100,maxHp:100};
 assert.equal(ctx.abilityDamageFactor(water,neutral,{category:'special',type:'Water'}),1.25);
 water.hp=34;assert.equal(ctx.abilityDamageFactor(water,neutral,{category:'special',type:'Water'}),1);
 assert.equal(ctx.abilityDamageFactor(p('Ground'),rock,{category:'physical',type:'Ground'}),1.1*.9);
 assert.equal(ctx.abilityDamageFactor(p('Psychic'),rock,{category:'special',type:'Psychic'}),1.1);
 assert.equal(ctx.abilitySpeedFactor(p('Flying')),1.1);
 assert.equal(ctx.abilityHitFactor(p('Normal'),p('Ghost')),1.1*.9);
 assert.equal(ctx.abilityBlocksStatus(p('Venom'),'poison'),true);
 assert.equal(ctx.abilityBlocksStatus(p('Venom'),'scorch'),false);
 assert.equal(ctx.abilityCriticalChance(p('Shadow')),1/8);
 assert.equal(ctx.abilityCriticalChance(neutral),1/16);
 const ancient=p('Primordial',50),log=[];
 assert.equal(ctx.abilityEndTurn(ancient,log),6);assert.equal(ancient.hp,56);
 ancient.hp=99;assert.equal(ctx.abilityEndTurn(ancient,log),1);
 ancient.hp=0;assert.equal(ctx.abilityEndTurn(ancient,log),0);
 assert.equal(ancient.hp,0);
});
test('Phase 16.11 ability-adjusted critical chance is shared by actual rolls and AI expectation',()=>{
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{boundedStatInteger:(v,min,max,fallback=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback});
 const model={version:2,level:50,power:80,attack:100,defense:100,criticalChance:1/8};
 const rolls=[.1,.99];assert.equal(ctx.rollMoveDamage(model,()=>rolls.shift()).critical,true);
 assert.ok(ctx.expectedMoveDamage(model)>ctx.expectedMoveDamage({...model,criticalChance:1/16}));
});

test('Phase 16.12 stat snapshots match the active formula and saved HP without changing Critters',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{speciesFor:()=>null,isEgg:p=>!!p?.isEgg});
 const p={level:50,hp:31,maxHp:140,baseStats:{hp:60,attack:100,defense:80,specialAttack:70,specialDefense:65,speed:55},nature:'adamant',individualValues:{hp:31,attack:31},effortValues:{hp:252,attack:252},genetics:{attack:5}};
 const before=JSON.stringify(p),legacy=ctx.indexStatSnapshot(p,1);
 assert.equal(legacy.rows.length,6);
 assert.equal(legacy.hp,31);assert.equal(legacy.maxHp,140);
 assert.equal(legacy.rows[0].value,140);
 assert.equal(legacy.rows.find(r=>r.key==='attack').value,ctx.combatStat(p,'attack',1));
 assert.equal(legacy.personalEffectsActive,false);
 assert.equal(legacy.evTotal,504);assert.equal(legacy.evRemaining,6);
 const scaled=ctx.indexStatSnapshot(p,2);
 assert.equal(scaled.personalEffectsActive,true);
 assert.equal(scaled.rows.find(r=>r.key==='attack').value,ctx.combatStat(p,'attack',2));
 assert.equal(scaled.rows.find(r=>r.key==='attack').naturePercent,110);
 assert.equal(scaled.rows.find(r=>r.key==='specialAttack').naturePercent,90);
 assert.equal(scaled.rows.find(r=>r.key==='hp').naturePercent,100);
 assert.equal(JSON.stringify(p),before);
 assert.equal(ctx.indexStatSnapshot({isEgg:true}),null);
 assert.equal(ctx.indexStatSnapshot(null),null);
 p.hp=0;assert.equal(ctx.indexStatSnapshot(p).hp,0);
});
test('Phase 16.12 species base totals are independent of individual level, IVs and EVs',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{});
 for(const sp of species){
  const stats=ctx.indexSpeciesStatSnapshot(sp);
  assert.equal(stats.rows.length,6);
  assert.equal(stats.total,Object.values(sp.baseStats).reduce((sum,n)=>sum+n,0));
 }
 assert.equal(ctx.indexSpeciesStatSnapshot({baseStats:{hp:10}}).total,null);
 assert.match(game,/Species base stats/);
 assert.doesNotMatch(game,/Level 1 base stats/);
});
test('Phase 16.12 clock stat display distinguishes temporary modifiers and handles maximum level',()=>{
 const battle={allySlots:[0],statStages:{ally:{0:{speed:2,attack:-1}}}};
 const p={level:100,hp:20,maxHp:50,xp:0};
 const before=JSON.stringify(battle);
 const ctx=extract('function indexCurrentStatsHTML(','function indexClock(',{
  indexStatSnapshot:()=>({level:100,personalEffectsActive:false,rows:[{label:'HP',value:50},{label:'Speed',value:100}]}),
  battleIndexActive:()=>true,isEgg:()=>false,battle,
  BATTLE_STAGE_LABELS:{speed:'Speed',attack:'Attack'},clampStage:n=>n||0,
  combatStat:()=>100,combatSpeed:()=>220,stageMultiplier:(_key,n)=>n===2?2:1,abilitySpeedFactor:()=>1.1,
  MAX_CRITTER_LEVEL:100,experienceToNextLevel:q=>q.level*12
 });
 assert.match(ctx.indexCurrentStatsHTML(p),/Before temporary battle modifiers/);assert.doesNotMatch(ctx.indexCurrentStatsHTML(p),/\b(?:IV|EV)\b/);
 assert.match(ctx.indexCurrentStatsHTML(p,true),/HP 50 · Speed 100/);
 assert.match(ctx.indexBattleStagesHTML(p,0),/Speed \+2 · Attack -1 · Effective Speed 220/);
 assert.equal(ctx.indexBattleStagesHTML(p,1),'');
 assert.equal(ctx.indexProgressLabel(p),'MAX LEVEL · Lv 100');
 assert.equal(ctx.indexProgressLabel({level:5,xp:17}),'XP 17 / 60');
 assert.equal(JSON.stringify(battle),before);
 assert.match(game,/indexCurrentStatsHTML\(p,battleIndexActive\(\)\)\+indexBattleStagesHTML\(p,i\)/);
});

test('Phase 16.13 generated trainers respect habitat and evolution level, exclusions and unique teams',()=>{
 const registry=new Map([
  ['early',{speciesId:'early',types:['Flying'],habitats:[{areaId:'route1',minLevel:2}]}],
  ['late',{speciesId:'late',types:['Flying'],habitats:[{areaId:'route1',minLevel:30}]}],
  ['wild',{speciesId:'wild',types:['Flying'],habitats:[{areaId:'route1',minLevel:2,wildOnly:true}]}],
  ['foreign',{speciesId:'foreign',types:['Flying'],habitats:[{areaId:'route2',minLevel:5}]}],
  ['parent',{speciesId:'parent',types:['Flying'],habitats:[{areaId:'route2',minLevel:5}],evolvesTo:{speciesId:'evolved',minLevel:20}}],
  ['evolved',{speciesId:'evolved',types:['Flying'],evolvesFrom:'parent',habitats:[{areaId:'route1',minLevel:5}]}],
  ['legend',{speciesId:'legend',types:['Flying','Dragon'],habitats:[{areaId:'route1',minLevel:2}]}],
  ['starter',{speciesId:'starter',types:['Flying'],starterFamily:'Flying',habitats:[{areaId:'route1',minLevel:2}]}]
 ]);
 const ctx=extract('function trainerCandidatePool(','function rivalPartnerAtLevel(',{breedingLegendary:p=>p.types.includes('Dragon')});
 assert.deepEqual(Array.from(ctx.trainerCandidatePool(registry,'Flying',5,'route1'),p=>p.speciesId),['early']);
 assert.deepEqual(Array.from(ctx.trainerCandidatePool(registry,'Flying',5,'route1',new Set(['early'])),p=>p.speciesId),['foreign','parent']);
 assert.deepEqual(Array.from(ctx.trainerCandidatePool(registry,'Flying',20,'route1'),p=>p.speciesId),['early','evolved']);
 assert.equal(ctx.trainerCandidatePool(registry,'Water',50,'route1').length,0);
});
test('Phase 16.13 opponent training scales by encounter role without modifying wild catches',()=>{
 const fields=['hp','attack','defense','specialAttack','specialDefense','speed'];
 const ctx=extract('const OPPONENT_TRAINING_PROFILES=','function beginBattleAfterFade(',{
  GYM_CHALLENGES:[{leaderId:'leader',trainerIds:['g1']}],COMBAT_STAT_NAMES:fields,
  STAT_FORMULA_VERSION:2,validMove:()=>({category:'special',power:50}),speciesFor:()=>({role:'attacker'}),
  effortValuesFor:p=>Object.fromEntries(fields.map(k=>[k,p.effortValues[k]||0])),combatStat:()=>100
 });
 const wild={level:40,nature:'adamant',hp:17,maxHp:80,individualValues:{hp:31}};
 const before=JSON.stringify(wild);
 ctx.prepareOpponentTraining(wild,{kind:'wild',dragonLegend:true});
 assert.equal(JSON.stringify(wild),before);
 const gym={kind:'trainer',id:'leader'},paragon={kind:'trainer',paragon:true},champion={kind:'trainer',paragon:true,champion:true};
 assert.equal(ctx.opponentTrainingProfile({kind:'tutorial'},5).ev,0);
 assert.ok(ctx.opponentTrainingProfile(gym,18).ev<ctx.opponentTrainingProfile(gym,62).ev);
 assert.ok(ctx.opponentTrainingProfile(paragon,70).ev<ctx.opponentTrainingProfile(champion,85).ev);
 for(const data of [gym,paragon,champion,{kind:'trainer',id:'rt1'}]){
  const p={level:85,moves:['test'],hp:1,maxHp:20};
  ctx.prepareOpponentTraining(p,data);
  assert.equal(p.hp,100);assert.equal(p.maxHp,100);
  assert.equal(p.nature,'hardy');
  assert.ok(Object.values(p.individualValues).every(v=>v>=0&&v<=31));
  assert.equal(Object.values(p.effortValues).reduce((a,b)=>a+b,0),ctx.opponentTrainingProfile(data,p.level).ev);
  assert.ok(p.effortValues.specialAttack>0);
 }
});
test('Phase 16.13 Potion uses the same staged healing calculation in battle and field',()=>{
 const ctx=extract('function potionHealingAmount(','function fieldBagItemUsable(',{STAT_FORMULA_VERSION:1});
 assert.equal(ctx.potionHealingAmount({maxHp:400}),20);
 assert.equal(ctx.potionHealingAmount({maxHp:40},2),20);
 assert.equal(ctx.potionHealingAmount({maxHp:400},2),80);
 assert.match(game,/p.hp\+potionHealingAmount\(p\)/);
 assert.match(game,/Math.min\(potionHealingAmount\(actor\),actor.maxHp-actor.hp\)/);
});
test('Phase 16.13 scaled catalog and learned attacks produce finite damage throughout progression',()=>{
 const statCtx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{});
 const damageCtx=extract('const STAGE_LIMIT=','function performMove(',{boundedStatInteger:statCtx.boundedStatInteger});
 const draft=JSON.parse(readFileSync(new URL('../data/critters-rebalanced.json',import.meta.url),'utf8')).species;
 const moveMap=new Map(moves.map(m=>[m.id,m]));
 for(const p of draft)for(const level of [5,20,40,65,85,100]){
  const get=key=>statCtx.calculateScaledStat(key,p.baseStats[key],level,15,0,'hardy');
  for(const entry of p.levelUp.filter(e=>e.level<=level)){
   const move=moveMap.get(entry.moveId);
   if(!move?.power||move.category==='status')continue;
   const physical=move.category==='physical';
   const model={version:2,level,targetLevel:level,power:move.power,attack:get(physical?'attack':'specialAttack'),defense:get(physical?'defense':'specialDefense'),stab:p.types.includes(move.type)?1.5:1,typeFactor:1,other:1};
   const damage=damageCtx.calculateMoveDamage(model,false,85);
   assert.ok(Number.isInteger(damage)&&damage>=1&&damage<10000,p.name+' '+move.name);
  }
 }
});

test('Phase 16.14 validates the complete active stat catalog, rejects stale or invalid catalogs',()=>{
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{isKnownType:()=>true});
 const data=JSON.parse(readFileSync(new URL('../data/critters.json',import.meta.url),'utf8'));
 assert.equal(ctx.validateActiveStatCatalog(data).length,212);
 assert.equal(ctx.validateActiveStatCatalog({...data,baseStatBalanceVersion:1}),null);
 assert.equal(ctx.validateActiveStatCatalog({...data,species:data.species.slice(0,211)}),null);
 assert.equal(ctx.validateActiveStatCatalog({...data,species:[...data.species.slice(0,211),data.species[0]]}),null);
 const bad=JSON.parse(JSON.stringify(data));bad.species[0].baseStats.hp=0;
 assert.equal(ctx.validateActiveStatCatalog(bad),null);
});
test('Phase 16.14 backup protects the original save and refuses overwrite on storage failure',()=>{
 const ctx=extract('function backUpStatSaveBeforeMigration(','let saveWarningShown=',{console:{warn:()=>{}}});
 const raw=JSON.stringify({version:4,party:[{hp:12,maxHp:40}],money:500});
 const map=new Map([['critters-v1',raw]]);
 const store={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
 assert.equal(ctx.backUpStatSaveBeforeMigration(store),true);
 assert.equal(map.get('critters-v1-before-stat-migration'),raw);
 map.set('critters-v1',JSON.stringify({statSchema:2,party:[]}));
 assert.equal(ctx.backUpStatSaveBeforeMigration(store),true);
 assert.equal(map.get('critters-v1-before-stat-migration'),raw);
 assert.equal(ctx.backUpStatSaveBeforeMigration({getItem:k=>k==='critters-v1'?raw:null,setItem:()=>{throw Error('quota')}}),false);
});
test('Phase 16.14 saved Critters retain HP proportion, fainting, nature, IVs, EVs and identity across reloads',()=>{
 const registry=new Map(species.map(sp=>[sp.speciesId,sp]));
 const ctx=extract('const STAT_FORMULA_VERSION=','function defendTypes(',{
  speciesFor:p=>registry.get(p?.speciesId),isEgg:p=>!!p?.isEgg,normalizeCritterGender:()=>{},defendTypes:p=>p.types||[p.type]
 });
 vm.runInContext(game.slice(game.indexOf('const NATURE_STONE='),game.indexOf('function emeraldTrait(')),ctx);
 vm.runInContext(game.slice(game.indexOf('function growthExperience('),game.indexOf('function nextLevelMove(')),ctx);
 ctx.speciesDataReady=true;ctx.MAX_CRITTER_LEVEL=100;
 vm.runInContext(game.slice(game.indexOf('function refreshSpeciesMetadata('),game.indexOf('function activeModifier(')),ctx);
 for(const hp of [0,1,50,100]){
  const p={speciesId:species[0].speciesId,level:25,hp,maxHp:100,xp:47,xpSchema:1,nature:'adamant',individualValues:{hp:31,attack:25},effortValues:{hp:40,attack:80},genetics:{hp:10},moves:['opening-flick'],movePP:{'opening-flick':12},status:'poison'};
  ctx.refreshSpeciesMetadata(p);
  assert.equal(p.statSchema,2);assert.equal(p.maxHp,ctx.combatStat(p,'hp'));
  assert.equal(p.hp,ctx.resizedCritterHP(hp,100,p.maxHp,true));
  assert.equal(p.xp,47);assert.equal(p.nature,'adamant');assert.equal(p.individualValues.hp,31);
  assert.equal(p.effortValues.attack,80);assert.equal(p.status,'poison');assert.equal(p.movePP['opening-flick'],12);
  const saved=JSON.stringify(p);ctx.refreshSpeciesMetadata(p);assert.equal(JSON.stringify(p),saved);
  const loaded=JSON.parse(saved);ctx.refreshSpeciesMetadata(loaded);assert.equal(JSON.stringify(loaded),saved);
 }
 const unknown={type:'Rock',speciesId:null,level:10,hp:20,maxHp:40,baseStats:{hp:20}};
 ctx.refreshSpeciesMetadata(unknown);
 assert.equal(unknown.speciesId,null);assert.equal(unknown.baseStats.hp,60);
 const egg={isEgg:true,egg:{incubationUnits:10}};const before=JSON.stringify(egg);
 ctx.refreshSpeciesMetadata(egg);assert.equal(JSON.stringify(egg),before);
});
test('Phase 16.14 scaled stats activate in damage, potion and Index code with catalog guard',()=>{
 assert.match(game,/const STAT_FORMULA_VERSION=2;/);
 assert.match(game,/if\(!await ensureStatCatalogReady\(\)\)return/);
 assert.match(game,/if\(!backUpStatSaveBeforeMigration\(\)\)/);
 assert.match(game,/s\.statSchema=STAT_FORMULA_VERSION/);
 const ctx=extract('function potionHealingAmount(','function fieldBagItemUsable(',{STAT_FORMULA_VERSION:2});
 assert.equal(ctx.potionHealingAmount({maxHp:300}),60);
});

test('Phase 17 major and volatile status conditions coexist, major conditions are exclusive, type immunity works',()=>{
 const p={name:'Test',types:['Water'],hp:100,maxHp:100,level:30,gender:'female'},a={name:'Source',types:['Normal'],hp:100,maxHp:100,level:30,gender:'male'};
 const battle={allySlots:[0],enemySlots:[0],enemies:[a],statStages:{ally:{},enemy:{}},acted:{ally:{},enemy:{}}};
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{battle,s:{party:[p]},isEgg:q=>!!q?.isEgg,defendTypes:q=>q.types,abilityBlocksStatus:()=>false,STAT_FORMULA_VERSION:2,combatStat:()=>60,boundedStatInteger:(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback,defeatFoe:()=>{}});
 const log=[],inflict=(status,rng=()=>.5)=>ctx.inflictStatus(p,status,'ally',0,a,'enemy',0,log,rng);
 assert.equal(inflict('scorch'),true);assert.equal(p.status,'burn');
 assert.equal(inflict('poison'),false);
 assert.equal(inflict('confuse'),true);assert.equal(p.status,'burn');
 assert.equal(inflict('infatuation'),true);
 assert.equal(ctx.statusLabel(p,'ally'),'Burn / Confusion / Infatuation');
 ctx.resetBattleStages('enemy',0);assert.equal(ctx.volatileState('ally',0).infatuation,undefined);
 ctx.resetBattleStages('ally',0);assert.equal(p.status,'burn');assert.equal(ctx.volatileState('ally',0).confusion,undefined);
 ctx.cureMajorStatus(p);
 for(const [type,status] of [['Fire','burn'],['Ice','freeze'],['Electric','paralysis'],['Venom','poison'],['Steel','toxic']]){
  p.types=[type];assert.equal(inflict(status),false);assert.equal(p.status,'');
 }
 p.types=['Water'];p.gender='male';assert.equal(inflict('infatuation'),false);
 p.gender='genderless';assert.equal(inflict('infatuation'),false);
 assert.equal(inflict('flinch'),true);
 assert.equal(ctx.statusPreventsMove(p,{},'ally',0,log,()=>.9),true);
 battle.acted.ally[0]=true;assert.equal(inflict('flinch'),false);
});
test('Phase 17 burn, poison and toxic residual damage, sleep, freeze and confusion respect action timing',()=>{
 const p={name:'Test',types:['Water'],hp:160,maxHp:160,level:40,gender:'female'},a={name:'Source',types:['Normal'],hp:160,maxHp:160,level:40,gender:'male'};
 const battle={allySlots:[0],enemySlots:[0],enemies:[a],statStages:{ally:{},enemy:{}},acted:{ally:{},enemy:{}}};
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{battle,s:{party:[p]},isEgg:q=>!!q?.isEgg,defendTypes:q=>q.types,abilityBlocksStatus:()=>false,STAT_FORMULA_VERSION:2,combatStat:()=>60,boundedStatInteger:(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.floor(v))):fallback,defeatFoe:()=>{}});
 const log=[],inflict=(status,rng=()=>.5)=>ctx.inflictStatus(p,status,'ally',0,a,'enemy',0,log,rng);
 for(const status of ['burn','poison']){p.hp=160;ctx.cureMajorStatus(p);assert.equal(inflict(status),true);ctx.applyResidualStatus(p,'ally',0,log);assert.equal(p.hp,140);}
 p.hp=160;ctx.cureMajorStatus(p);assert.equal(inflict('toxic'),true);
 ctx.applyResidualStatus(p,'ally',0,log);assert.equal(p.hp,150);
 ctx.applyResidualStatus(p,'ally',0,log);assert.equal(p.hp,130);
 ctx.resetBattleStages('ally',0);ctx.applyResidualStatus(p,'ally',0,log);assert.equal(p.hp,120);
 ctx.cureMajorStatus(p);assert.equal(inflict('sleep',()=>.99),true);assert.equal(p.statusTurns,3);
 assert.equal(ctx.statusPreventsMove(p,{usableWhileAsleep:true},'ally',0,log,()=>.9),false);assert.equal(p.statusTurns,2);
 assert.equal(ctx.statusPreventsMove(p,{},'ally',0,log,()=>.9),true);
 assert.equal(ctx.statusPreventsMove(p,{},'ally',0,log,()=>.9),true);assert.equal(p.status,'');
 assert.equal(inflict('freeze'),true);assert.equal(ctx.statusPreventsMove(p,{},'ally',0,log,()=>.99),true);
 assert.equal(ctx.statusPreventsMove(p,{thawsUser:true},'ally',0,log,()=>.99),false);assert.equal(p.status,'');
 assert.equal(inflict('paralysis'),true);
 assert.equal(ctx.statusPreventsMove(p,{},'ally',0,log,()=>.24),true);
 assert.equal(ctx.statusPreventsMove(p,{},'ally',0,log,()=>.25),false);
 ctx.cureMajorStatus(p);assert.equal(inflict('confusion'),true);
 const old=p.hp;assert.equal(ctx.statusPreventsMove(p,{},'ally',0,log,()=>0),true);assert.ok(p.hp<old);
});
test('Phase 17 major status migration and walking poison are safe, capture bonuses only apply to major conditions',()=>{
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{isEgg:q=>!!q?.isEgg});
 const p={hp:3,maxHp:40,status:'scorch'};ctx.normalizeMajorStatus(p);assert.equal(p.status,'burn');
 p.status='confuse';ctx.normalizeMajorStatus(p);assert.equal(p.status,'');
 p.status='poison';const egg={isEgg:true,hp:3,status:'poison'};
 assert.equal(ctx.applyWalkingPoison([p,egg]),true);assert.equal(p.hp,2);assert.equal(egg.hp,3);
 ctx.applyWalkingPoison([p]);ctx.applyWalkingPoison([p]);assert.equal(p.hp,1);
 const capture=captureFixture().captureChance;
 const base=capture({hp:100,maxHp:100});
 assert.equal(capture({hp:100,maxHp:100,status:'sleep'}),(Math.floor(1048560/21)/65536)**4);
 assert.ok(capture({hp:100,maxHp:100,status:'sleep'})>base);
 assert.ok(capture({hp:100,maxHp:100,status:'burn'})>base);
 assert.equal(capture({hp:100,maxHp:100,status:'confusion'}),base);
 assert.equal(capture({hp:0,maxHp:100,status:'sleep'}),0);
});
test('Phase 17 all nine standard statuses are reachable using the existing move catalog',()=>{
 const conditions=new Set(moves.filter(m=>m.effect?.id==='ailment').map(m=>m.effect.name));
 for(const key of ['burn','freeze','paralysis','poison','toxic','sleep','confusion','flinch','infatuation'])assert.ok(conditions.has(key),key);
 assert.ok(moves.some(m=>m.usableWhileAsleep));assert.ok(moves.some(m=>m.thawsUser));
 assert.equal(moves.length,318);
 assert.match(game,/majorStatus\(actor\)==='burn'\?0?\.5:1/);
 assert.match(game,/actor.status==='paralysis'\?\.25:1/);
});

function statusRemedyTestContext(state,battle=null){
 const ctx=extract('const STAGE_LIMIT=','function performMove(',{
  s:state,battle,isEgg:p=>!!p?.isEgg,STAT_FORMULA_VERSION:2,
  itemQty:name=>state.inventory[name]||0,
  trainingItemDefinition:()=>null,EVOLUTION_STONES:{},indexNotice:()=>{},save:()=>{}
 });
 vm.runInContext(game.slice(game.indexOf('const NATURE_STONE='),game.indexOf('function emeraldTrait(')),ctx);
 vm.runInContext(game.slice(game.indexOf('const STATUS_REMEDIES='),game.indexOf('function fieldBagUI(')),ctx);
 return ctx;
}
test('Status remedies cure only their intended conditions without affecting HP or unrelated volatile states',()=>{
 const p={name:'Test',hp:50,maxHp:100,status:'burn'},v={confusion:3,infatuation:{sourceSide:'enemy',sourceIndex:0},bleed:2,toxicCounter:4};
 const ctx=statusRemedyTestContext({party:[p],inventory:{}});
 const all=vm.runInContext('STATUS_REMEDIES',ctx);
 assert.equal(Object.keys(all).length,7);
 for(const [item,status] of [['Burn Salve','burn'],['Thaw Drops','freeze'],['Nerve Tonic','paralysis'],['Antidote','poison'],['Antidote','toxic'],['Wake Drops','sleep']]){
  p.status=status;p.statusTurns=2;v.toxicCounter=4;
  assert.equal(ctx.canUseStatusRemedy(p,item,v),true);
  assert.equal(ctx.applyStatusRemedy(p,item,v).length,1);
  assert.equal(p.status,'');assert.equal(p.statusTurns,undefined);assert.equal(v.toxicCounter,undefined);
  assert.equal(p.hp,50);assert.equal(v.confusion,3);assert.equal(v.bleed,2);
 }
 p.status='burn';assert.equal(ctx.applyStatusRemedy(p,'Clarity Tonic',v).length,2);
 assert.equal(p.status,'burn');assert.equal(v.bleed,2);
 assert.equal(ctx.applyStatusRemedy(p,'Full Cleanse',v).length,2);
 assert.equal(p.status,'');assert.equal(Object.keys(v).length,0);
 assert.equal(ctx.canUseStatusRemedy(p,'Full Cleanse'),false);
 assert.equal(ctx.canUseStatusRemedy({hp:0,status:'burn'},'Burn Salve'),false);
 assert.equal(ctx.canUseStatusRemedy({isEgg:true,hp:10,status:'burn'},'Burn Salve'),false);
 assert.equal(ctx.statusRemedy('__proto__'),null);
});
test('Status remedies work through the existing field inventory and are consumed only on success',()=>{
 const a={hp:20,maxHp:40,status:'toxic'},b={hp:30,maxHp:40,status:'burn'},state={party:[a,b],inventory:{Antidote:2,'Burn Salve':1,'Clarity Tonic':1}};
 const ctx=statusRemedyTestContext(state);
 assert.equal(ctx.fieldBagItemUsable('Antidote'),true);
 assert.deepEqual(Array.from(ctx.fieldBagTargets('Antidote'),q=>q.i),[0]);
 assert.equal(ctx.useFieldBagItem('Antidote',1),false);assert.equal(state.inventory.Antidote,2);
 assert.equal(ctx.useFieldBagItem('Antidote',0),true);assert.equal(state.inventory.Antidote,1);assert.equal(a.status,'');
 assert.equal(ctx.useFieldBagItem('Antidote',0),false);assert.equal(state.inventory.Antidote,1);
 assert.equal(ctx.fieldBagItemUsable('Clarity Tonic'),false);
 assert.equal(ctx.useFieldBagItem('Burn Salve',1),true);assert.equal(b.status,'');assert.equal(state.inventory['Burn Salve'],0);
});
test('Battle remedies honor queued stock, party targets and no-op consumption protection',()=>{
 const a={hp:50,maxHp:80,status:'burn'},b={hp:30,maxHp:50,status:'poison'},state={party:[a,b],inventory:{'Full Cleanse':1,Antidote:1}};
 const battle={pending:[],allySlots:[0],enemySlots:[],volatileStatuses:{ally:{1:{confusion:2}},enemy:{}}};
 const ctx=statusRemedyTestContext(state,battle);
 vm.runInContext(game.slice(game.indexOf('function performPlayerAction('),game.indexOf('function refillEnemyTeam(')),ctx);
 assert.deepEqual(Array.from(ctx.battleRemedyTargets('Full Cleanse'),q=>q.i),[0,1]);
 battle.pending.push({kind:'statusRemedy',item:'Full Cleanse',target:0});
 assert.equal(ctx.battleRemedyTargets('Full Cleanse').length,0);
 assert.deepEqual(Array.from(ctx.battleRemedyTargets('Antidote'),q=>q.i),[1]);
 battle.pending=[];
 ctx.performPlayerAction({kind:'statusRemedy',item:'Full Cleanse',actor:0,target:1},[]);
 assert.equal(b.status,'');assert.equal(battle.volatileStatuses.ally[1].confusion,undefined);
 assert.equal(a.status,'burn');assert.equal(state.inventory['Full Cleanse'],0);
 ctx.performPlayerAction({kind:'statusRemedy',item:'Antidote',actor:0,target:1},[]);
 assert.equal(state.inventory.Antidote,1);
 assert.match(game,/section\('Status remedies',remedies\)/);
 assert.match(game,/data-battle-remedy/);
});

test('Index watch cosmetics are permanent, affordable and save-compatible',()=>{
 const s={money:1200,badges:0,trainerProgress:{indexStyle:'classic'}};
 const c=extract('const INDEX_WATCH_DESIGNS=','let lastWatchHUDKey=',{s});
 assert.equal(c.activeWatchDesign(),'classic');
 assert.equal(c.equipWatchDesign('industrial'),false);
 assert.equal(c.purchaseWatchDesign('industrial'),true);
 assert.equal(s.money,600);
 assert.equal(c.purchaseWatchDesign('industrial'),false);
 assert.equal(s.money,600);
 assert.equal(c.equipWatchDesign('industrial'),true);
 assert.equal(c.activeWatchDesign(JSON.parse(JSON.stringify(s))),'industrial');
 assert.equal(c.equipWatchDesign('classic'),true);
 assert.equal(c.purchaseWatchDesign('explorer'),true);
 assert.equal(c.equipWatchDesign('explorer'),true);
 assert.equal(s.money,0);
 assert.equal(c.purchaseWatchDesign('jade'),false);
 assert.equal(c.equipWatchDesign('jade'),false);
 s.badges=1;assert.equal(c.equipWatchDesign('jade'),true);
 const legacy={badges:1,trainerProgress:{indexStyle:'slate'}};
 c.normalizeWatchDesigns(legacy);assert.equal(c.activeWatchDesign(legacy),'slate');
 const invalid={badges:0,trainerProgress:{indexStyle:'industrial',watchDesigns:['invalid']}};
 c.normalizeWatchDesigns(invalid);assert.equal(c.activeWatchDesign(invalid),'classic');
});
test('Index watch uses 12-hour time and icon-only weather keys',()=>{
 const c=extract('const INDEX_WATCH_DESIGNS=','let lastWatchHUDKey=',{});
 assert.equal(c.watchClockLabel(0),'12:00 AM');
 assert.equal(c.watchClockLabel(720),'12:00 PM');
 assert.equal(c.watchClockLabel(1439),'11:59 PM');
 assert.equal(c.watchWeatherKey('clear',120),'night');
 assert.equal(c.watchWeatherKey('clear',480),'clear');
 for(const key of ['clear','night','rain','storm','fog','snow','sheltered'])assert.match(c.watchWeatherSVG(key),/^<svg/);
});
test('Index watch replaces the bottom Index button',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.equal((html.match(/id="index2"/g)||[]).length,1);
 assert.match(html,/<button class="indexWatch" id="index2"/);
 assert.doesNotMatch(html,/<div class="actions">[^\n]*id="index2"/);
 assert.match(game,/\$\('index2'\)\.onclick=index/);
});

test('watch position is normalized, clamped and responsive to resized viewports',()=>{
 const c=extract('const WATCH_HOLD_MS=','function watchBounds(',{});
 const bounds={left:8,top:23,right:280,bottom:440};
 assert.equal(c.watchSavedPosition({}).x,1);
 assert.equal(c.watchSavedPosition({}).y,0);
 const p=c.watchPositionFromPixels(144,231.5,bounds);
 assert.equal(p.x,.5);assert.equal(p.y,.5);
 const resized=c.watchPositionPixels(p,{left:12,top:23,right:612,bottom:223});
 assert.equal(resized.left,312);assert.equal(resized.top,123);
 const limited=c.watchPositionFromPixels(-100,999,bounds);
 assert.equal(limited.x,0);assert.equal(limited.y,1);
 const saved=c.watchSavedPosition(JSON.parse(JSON.stringify({watchHUDPosition:p})));
 assert.equal(saved.x,.5);assert.equal(saved.y,.5);
});
test('watch fades only for real movement, with a short anti-flicker grace period',()=>{
 const c=extract('const WATCH_HOLD_MS=','function watchBounds(',{});
 const still={ready:true,x:2,y:4,toX:2,toY:4};
 const walking={...still,toX:3};
 assert.equal(c.watchPlayerMoving(1000,0,still),false);
 assert.equal(c.watchPlayerMoving(1000,0,walking),true);
 assert.equal(c.watchPlayerMoving(1000,950,still),true);
 assert.equal(c.watchPlayerMoving(1000,821,still),true);
 assert.equal(c.watchPlayerMoving(1000,819,still),false);
 assert.equal(c.watchPlayerMoving(1000,0,still,true),true);
 assert.equal(c.watchPlayerMoving(1000,800,still,false,true,135),true);
 assert.equal(c.watchPlayerMoving(1000,750,still,false,true,235),true);
 assert.equal(c.watchPlayerMoving(1000,600,still,false,true,235),false);
 assert.equal(c.watchPlayerMoving(1000,800,still,false,false,135),false);
});

test('captured world movement ignores the watch but respects other controls',()=>{
 const c=extract('function worldDragHitsControl(','function aimStick(',{});
 const watch={closest:selector=>selector==='#index2'||selector.includes('button')?{}:null};
 const other={closest:selector=>selector.includes('button')?{}:null};
 const world={closest:()=>null};
 assert.equal(c.worldDragHitsControl(watch),false);
 assert.equal(c.worldDragHitsControl(other),true);
 assert.equal(c.worldDragHitsControl(world),false);
 assert.equal(c.worldDragHitsControl(null),false);
});
test('watch drag handles point in all four directions and are noninteractive',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const direction of ['up','down','left','right']){
  assert.ok(game.includes('class="watchDragArrow '+direction+'"'));
  assert.ok(html.includes('.watchDragArrow.'+direction+'{'));
 }
 assert.match(html,/watchMoving\{opacity:0;pointer-events:none!important\}/);
 assert.match(html,/watchDragArrows\{[^}]*pointer-events:none/);
});

test('overworld narrator fades without discarding the outgoing text or clearing new dialogue',()=>{
 let next=0;const timers=new Map();
 const elements={};
 for(const id of ['dialog','dialogText','dialogHint','game']){
  const classes=new Set();const attributes={};
  elements[id]={textContent:'',attributes,classList:{add:(...names)=>names.forEach(n=>classes.add(n)),remove:(...names)=>names.forEach(n=>classes.delete(n)),contains:n=>classes.has(n),toggle:(n,v)=>v?classes.add(n):classes.delete(n)},setAttribute:(k,v)=>attributes[k]=v,removeAttribute:k=>delete attributes[k]};
 }
 const ctx=extract('const NARRATOR_CHAR_MS=','// Extract each sprite',{window:{matchMedia:()=>({matches:true})},$:id=>elements[id],screen:'game',modal:false,releaseMovement:()=>{},setTimeout:(fn,ms)=>{timers.set(++next,{fn,ms});return next},clearTimeout:id=>timers.delete(id)});
 ctx.say(['First','Second']);
 assert.equal(elements.dialog.classList.contains('idle'),false);
 ctx.advance();assert.equal(elements.dialogText.textContent,'Second');
 ctx.advance();assert.equal(elements.dialog.classList.contains('idle'),true);
 assert.equal(elements.dialogText.textContent,'Second');
 assert.equal(elements.dialog.attributes['aria-hidden'],'true');
 assert.equal([...timers.values()][0].ms,150);
 ctx.say(['New interaction']);assert.equal(timers.size,0);
 assert.equal(elements.dialogText.textContent,'New interaction');
 assert.equal(elements.dialog.attributes['aria-hidden'],undefined);
 ctx.advance();for(const timer of timers.values())timer.fn();
 assert.equal(elements.dialogText.textContent,'');
});
test('watch has a slower fade than the overworld narrator, with responsive fade-out',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/--world-hud-fade:150ms/);
 assert.match(html,/#index2\.indexWatch\{[^}]*transition:opacity var\(--watch-fade-in,450ms\)/);
 assert.match(html,/--watch-fade-in:450ms;--watch-fade-out:250ms/);
 assert.match(html,/#index2\.indexWatch\.watchMoving\{transition-duration:var\(--watch-fade-out\)/);
 assert.match(html,/#game #dialog\.dialog\{transition:opacity var\(--world-hud-fade\)/);
 assert.match(html,/#game #dialog\.dialog\.idle\{opacity:0!important;pointer-events:none!important/);
});

test('direct interactions share the adjacent target resolver and prioritize the facing target',()=>{
 const c=extract('function worldInteractionHitAt(','function tapWorldInteraction(',{});
 const facing={face:'up',left:10,right:50,top:10,bottom:50,mx:30,my:4};
 const side={face:'right',left:40,right:80,top:10,bottom:50,mx:60,my:4};
 assert.equal(c.worldInteractionHitAt([facing,side],45,30,'up'),facing);
 assert.equal(c.worldInteractionHitAt([facing,side],65,30,'up'),side);
 assert.equal(c.worldInteractionHitAt([facing,side],30,2,'up'),facing);
 assert.equal(c.worldInteractionHitAt([facing,side],150,150,'up'),null);
 assert.match(game,/const x=s\.x\+v\[0\],y=s\.y\+v\[1\],target=worldInteractionAt\(x,y\)/);
 assert.match(game,/tapWorldInteraction\(first\.x,first\.y\)/);
});

test('full-screen narrator tap is limited to blocking overworld dialogue',()=>{
 const c=extract('function dialogueTapAllowed(','function bindWorldDialogueTap(',{});
 assert.equal(c.dialogueTapAllowed('game',false,false,true),true);
 assert.equal(c.dialogueTapAllowed('game',false,false,false),false);
 assert.equal(c.dialogueTapAllowed('game',true,false,true),false);
 assert.equal(c.dialogueTapAllowed('game',false,true,true),false);
 assert.equal(c.dialogueTapAllowed('title',false,false,true),false);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/#game\.dialogue-active #worldDialogueTap\{display:block\}/);
 assert.match(game,/classList\.toggle\('dialogue-active',!n\.notice\)/);
 assert.match(game,/classList\.remove\('narrating','dialogue-active'\)/);
});

test('Index scenery shares battle scene selection and uses suitable parent areas indoors',()=>{
 const c=extract('function indexBackdropEnvironment(','function updateIndexBackdrop(',{});
 const base={area:'route1',terrain:'field',phase:'Night'};
 assert.equal(c.indexBackdropEnvironment(base,'snowTownShop',{snowTownShop:{parent:'snowTown',kind:'shop'}},{snowTown:{biome:'snow'}}).area,'snowTown');
 assert.equal(c.indexBackdropEnvironment(base,'homesteadHome',{},{}).area,'home');
 assert.equal(c.indexBackdropEnvironment(base,'homestead',{},{}).area,'village');
 assert.equal(c.indexBackdropEnvironment(base,'route1',{},{}),base);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/id="indexScene" class="indexScene combatArena"/);
 assert.match(game,/node\.className='indexScene combatArena '\+battleEnvironmentClass\(env\)/);
 for(const id of ['rice','bamboo','hidden-forest','foothills','cave','town','gym','laboratory'])assert.ok(html.includes('#shade .indexScene.combatArena.scene-image.scene-'+id));
});
test('all five Index finishes theme the same live tabs, slots and screen',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const id of ['slate','jade','explorer','industrial'])assert.ok(html.includes('.watchShell.index-finish-'+id+'{--ix-accent:'));
 assert.match(game,/for\(let i=0;i<12;i\+\+\)/);
 assert.match(game,/const party=s\.party\[i\],module=s\.installed\[i-8\]/);
 assert.match(game,/indexModuleIcon\(module\)/);
 assert.match(game,/indexDeviceHeader\(battleViewing\)/);
 assert.match(game,/updateIndexBackdrop\(battleViewing\)/);
});

test('expanded biome battle and Index scenery share regional palettes',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const biome of ['coast','marsh','canyon','volcanic','snow','ancient','highland']){
  assert.ok(html.includes('#shade:has(.combatTop) .combatArena.biome-'+biome+',#shade .indexScene.combatArena.biome-'+biome));
 }
});

test('victory closes the battle without a duplicate completion modal and preserves unique rewards',()=>{
 const state={money:100,trainerProgress:{wins:0,losses:0},defeated:{},party:[]},notices=[],opened=[];
 let closes=0,saves=0;
 const c=extract('function recordDuskrayNightVictory(','function blackout(',{s:state,battle:{kind:'trainer',id:'route-test',award:75},clearCombatNarrator:()=>{},$:()=>({}),GYM_CHALLENGES:[],evolutionNotification:()=>'',save:()=>saves++,close:()=>closes++,notifyWorld:lines=>notices.push(...lines),open:(...args)=>opened.push(args)});
 c.endBattle(true,'Victory!',true);
 assert.equal(closes,1);assert.equal(saves,1);assert.equal(opened.length,0);
 assert.equal(state.money,175);assert.equal(state.defeated['route-test'],true);assert.equal(state.trainerProgress.wins,1);
 assert.deepEqual(notices,['You received 75 money.']);
 assert.doesNotMatch(game,/open\(won\?'Battle Complete'/);
});
test('capture success is reported in the narrator instead of the victory modal',()=>{
 const state={money:100,trainerProgress:{wins:0,losses:0},defeated:{},party:[]},notices=[];
 let closes=0;
 const c=extract('function recordDuskrayNightVictory(','function blackout(',{s:state,battle:{kind:'wild'},clearCombatNarrator:()=>{},$:()=>({}),evolutionNotification:()=>'',save:()=>{},close:()=>closes++,notifyWorld:lines=>notices.push(...lines),open:()=>assert.fail('Unexpected popup')});
 c.endBattle(true,'Capture successful! Test Critter joined your party.',false);
 assert.equal(closes,1);
 assert.equal(notices[0],'Capture successful! Test Critter joined your party.');
});

test('contextual double-tap prioritizes interaction over the equipped item',()=>{
 const state={movementMode:'run',equippedHandItem:null},events=[];
 let allowed=true,ahead=true;
 const c=extract('const FISHING_ROD=','function interact(',{s:state,worldInteractionAllowed:()=>allowed,canInteractAhead:()=>ahead,releaseMovement:()=>{},interact:()=>events.push('interact'),notifyWorld:msg=>events.push(msg)});
 assert.equal(c.handleWorldDoubleTap(),true);
 assert.deepEqual(events,['interact']);
 ahead=false;assert.equal(c.handleWorldDoubleTap(),true);
 assert.equal(events.at(-1),'You have no item equipped');
 state.equippedHandItem='Test tool';
 vm.runInContext("HAND_ITEM_ACTIONS.set('Test tool',()=>notifyWorld('tool used'))",c);
 assert.equal(c.handleWorldDoubleTap(),true);assert.equal(events.at(-1),'tool used');
 allowed=false;assert.equal(c.handleWorldDoubleTap(),false);
 assert.equal(events.length,3);assert.equal(state.movementMode,'run');
});
test('fishing hand action resolves edited aquatic habitat and does not require owning a swimming mount',()=>{
 const calls=[],pos={map:'chart',x:4,y:5},target={map:'chart',x:5,y:5},config={rate:100,entries:[{speciesId:'fish',minLevel:3,maxLevel:4,weight:1}]};
 const state={introComplete:true,inventory:{'Fishing Rod':1},face:'right',equippedHandItem:'Fishing Rod'},nav={position:()=>pos,valid:(p,cap)=>p.x===4||cap.waterCritter&&cap.saddle,tile:()=> 'grass',detail:()=>({})};
 const runtime={nav,surface:{project:p=>p,sample:()=>({position:target,tile:'water'})},population:{props:()=>[],actors:()=>[]}};
 const c=extract('const FISHING_ROD=','function interact(',{s:state,hoshinoActive:()=>true,worldInteractionAllowed:()=>true,speciesDataReady:true,moveDataReady:true,firstAlive:()=>0,hoshinoRuntime:runtime,dirs:{right:[1,0]},hoshinoCapabilities:()=>({}),canSwim:()=>false,window:{CRITTERS_WORLD_EDITS:{aquaticTarget:()=>({config})}},hoshinoHabitatRule:()=> 'water',resolveHoshinoHabitat:(value,registry,wet)=>{assert.equal(value,config);assert.equal(wet,true);return {rate:1,entries:value.entries}},addApprovedHoshinoEncounters:zone=>zone,speciesRegistry:{},playtestSession:{encounters:'force'},startWild:zone=>calls.push(zone),save:()=>calls.push('saved'),notifyWorld:msg=>calls.push(msg)});
 assert.equal(c.useEquippedHandItem(),'used');assert.equal(calls[0].method,'Fishing');assert.equal(calls[1],'saved');assert.equal(state.inventory['Fishing Rod'],1);
 state.inventory['Fishing Rod']=0;c.castHoshinoRod();assert.equal(calls[2],'You cannot fish here.');
});
test('hand slot defaults to empty and is independent of inventory and modules',()=>{
 const c=extract('const FISHING_ROD=','function interact(',{});
 assert.equal(c.equippedHandItem({inventory:{Potion:2},installed:['Power Coil']}),null);
 assert.equal(c.equippedHandItem({equippedHandItem:'  '}),null);
 assert.equal(c.equippedHandItem({equippedHandItem:'Test tool'}),'Test tool');
 assert.match(game,/equippedHandItem:null/);
 assert.match(game,/id="settingsMovementMode"/);
 assert.match(game,/clearWorldTap\(\);endStick\(e\.pointerId\);handleWorldDoubleTap\(\)/);
});

test('closing a finished battle clears its overlay and restores overworld controls',()=>{
 const classes=new Set(['show']),panel={dataset:{screenMode:'watch'},scrollTop:80};
 const elements={shade:{classList:{remove:key=>classes.delete(key)},querySelector:()=>panel},modalBody:{innerHTML:'<div class="combatTop">Victory!</div>'},modalTitle:{textContent:'Wild Encounter'},close:{hidden:true}};
 let releases=0,pumps=0;
 const c=extract('function close(){','function firstAlive(',{battle:null,modal:true,$:id=>elements[id],releaseMovement:()=>releases++,pumpWorldNarrator:()=>pumps++});
 c.close();
 assert.equal(c.modal,false);assert.equal(classes.has('show'),false);
 assert.equal(elements.modalBody.innerHTML,'');assert.equal(elements.modalTitle.textContent,'');
 assert.equal(panel.dataset.screenMode,'other');assert.equal(panel.scrollTop,0);
 assert.equal(elements.close.hidden,false);assert.equal(releases,1);assert.equal(pumps,1);
});
test('closed battle and Index overlays cannot override their hidden state',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/#shade\.show:has\(\.combatTop\),#shade\.show:has\(\.battleIndexShell\)\{/);
 assert.match(html,/#shade:not\(\.show\)\{display:none!important;pointer-events:none!important\}/);
});

test('Bloom Berry grants precisely one level and respects existing XP, eggs and level cap',()=>{
 const a={level:5,xp:53,hp:20,maxHp:40,name:'Test'},b={level:99,xp:0,hp:0,maxHp:90,name:'Fainted'},c={level:100,xp:0,hp:1,maxHp:100},egg={isEgg:true};
 const state={party:[a,b,c,egg],inventory:{'Bloom Berry':3}};
 let saves=0;const notices=[];
 const ctx=extract('function growthExperience(','function endBattle(',{boundedStatInteger:(v,min,max,fallback=min)=>Number.isFinite(v)?Math.min(max,Math.max(min,Math.floor(v))):fallback,speciesFor:()=>null,MAX_CRITTER_LEVEL:100,STAT_FORMULA_VERSION:1,isEgg:p=>!!p?.isEgg,geneticValue:()=>0,gainLevelMoves:()=>['New move'],tryEvolveChain:()=>[],s:state,battle:null,save:()=>saves++,indexNotice:msg=>notices.push(msg),routeEvolutionNotices:()=>{}});
 vm.runInContext(game.slice(game.indexOf('const NATURE_STONE='),game.indexOf('function emeraldTrait(')),ctx);
 vm.runInContext(game.slice(game.indexOf('let fieldBagItem='),game.indexOf('function fieldBagUI(')),ctx);
 assert.equal(ctx.bloomBerryXP(a),38);
 assert.deepEqual(Array.from(ctx.fieldBagTargets('Bloom Berry'),q=>q.i),[0,1]);
 assert.equal(ctx.useFieldBagItem('Bloom Berry',2),false);
 assert.equal(ctx.useFieldBagItem('Bloom Berry',3),false);
 ctx.battle={};assert.equal(ctx.useFieldBagItem('Bloom Berry',0),false);ctx.battle=null;
 assert.equal(state.inventory['Bloom Berry'],3);
 assert.equal(ctx.useFieldBagItem('Bloom Berry',0),true);
 assert.equal(a.level,6);assert.equal(a.xp,0);assert.equal(a.maxHp,44);
 assert.equal(state.inventory['Bloom Berry'],2);assert.ok(notices.some(n=>n.includes('learned New move')));
 assert.equal(ctx.useFieldBagItem('Bloom Berry',1),true);
 assert.equal(b.level,100);assert.equal(b.xp,0);assert.equal(b.hp,0);
 assert.equal(state.inventory['Bloom Berry'],1);assert.equal(saves,2);
 assert.equal(ctx.useFieldBagItem('Bloom Berry',1),false);
 assert.match(game,/const growth=\[\['Bloom Berry',1200\]\]/);
 assert.match(game,/section\('Growth items',growth\)/);
});

test('existing Growth Capsules migrate to Bloom Berries without losing inventory',()=>{
 const ctx=extract('function migrateBloomBerryInventory(','function migrate(){',{});
 const bag={'Growth Capsule':3,'Bloom Berry':2,Potion:4};
 ctx.migrateBloomBerryInventory(bag);
 assert.equal(bag['Bloom Berry'],5);assert.equal(bag.Potion,4);
 assert.equal(Object.hasOwn(bag,'Growth Capsule'),false);
 ctx.migrateBloomBerryInventory(bag);assert.equal(bag['Bloom Berry'],5);
});

test('starting home chest grants 99 Bloom Berries once without blocking the doorway',()=>{
 const state={area:'village',discoveries:{},inventory:{'Bloom Berry':2},money:250};
 let saves=0;const messages=[];
 const ctx=extract('const EXPLORATION_OBJECTS=[','// Quest objects are separate', {});
 const chest=vm.runInContext("EXPLORATION_OBJECTS.find(o=>o.id==='starting-home-bloom-berry-chest')",ctx);
 assert.equal(chest.area,'village');assert.equal(chest.x,6);assert.equal(chest.y,10);
 assert.equal(chest.kind,'chest');assert.equal(chest.reward,'Bloom Berry');assert.equal(chest.quantity,99);
 const rewards=extract('function discoverExplorationSite(','// Detail art is bounded',{s:state,save:()=>saves++,notifyWorld:lines=>messages.push(...lines)});
 assert.equal(rewards.discoverExplorationSite(chest),true);
 assert.equal(state.inventory['Bloom Berry'],101);
 assert.equal(state.discoveries[chest.id],true);
 assert.equal(rewards.discoverExplorationSite(chest),false);
 assert.equal(state.inventory['Bloom Berry'],101);assert.equal(saves,1);
 assert.ok(messages.includes('Found Bloom Berry ×99!'));
 assert.match(game,/rect\(7,10,2,3,T.path\)/);
});


test('v2.31 volcanic mole pair is live, evolves and retains legacy identities of replaced draft species',()=>{
 const a=species.find(s=>s.speciesId==='cr-210-magmole'), b=species.find(s=>s.speciesId==='cr-211-volcanmole');
 assert.equal(a.name,'Magmole');assert.equal(b.name,'Volcanmole');
 assert.deepEqual(a.types,['Ground','Fire']);assert.deepEqual(b.types,a.types);
 assert.deepEqual(a.evolvesTo,{speciesId:b.speciesId,minLevel:22});assert.equal(b.evolvesFrom,a.speciesId);
 assert.equal(b.baseStats.specialAttack,112);
 for(const [i,p] of [a,b].entries()){assert.equal(p.art.status,'ready');assert.equal(p.art.spritePath,'assets/critters/pending-battle/volcanic-mole-stage-'+(i+1)+'-front.png');assert.equal(p.art.rearSpritePath,'assets/critters/pending-battle/volcanic-mole-stage-'+(i+1)+'-back.png');}
 assert.equal(species.find(s=>s.speciesId==='cr-109-cliffmole').legacyDisplayName,'Cliffmole');assert.equal(species.find(s=>s.speciesId==='cr-149-rubblit').legacyDisplayName,'Rubblit');
});


test('approved early artwork families retain their evolution links and levels',()=>{
 const expected=[["cr-010-falquill",{"speciesId":"cr-011-falrift","minLevel":14}],["cr-011-falrift",{"speciesId":"cr-012-falgrath","minLevel":25}],["cr-013-toxidot",{"speciesId":"cr-014-mothoxin","minLevel":10}],["cr-015-scruffin",{"speciesId":"cr-016-ruffguard","minLevel":16}],["cr-016-ruffguard",{"speciesId":"cr-017-barkwarden","minLevel":22}],["cr-018-mossplate",{"speciesId":"cr-019-bramblevault","minLevel":16}],["cr-020-sparkhorn",{"speciesId":"cr-021-thundelope","minLevel":15}],["cr-022-pebblusk",{"speciesId":"cr-023-mastolith","minLevel":20}],["cr-024-quilldash",{"speciesId":"cr-025-aerosaur","minLevel":16}],["cr-027-sludgip",{"speciesId":"cr-028-toxotter","minLevel":12}],["cr-028-toxotter",{"speciesId":"cr-029-venomwake","minLevel":24}],["cr-031-wispurr",{"speciesId":"cr-032-phantompaw","minLevel":18}],["cr-033-mindwink",{"speciesId":"cr-034-seerclaw","minLevel":20}],["cr-035-duskhound",{"speciesId":"cr-036-noctirush","minLevel":20}],["cr-044-kiteclaw",{"speciesId":"cr-045-soarwhisk","minLevel":8}],["cr-045-soarwhisk",{"speciesId":"cr-046-flitwing","minLevel":16}]];
 for(const [id,rule] of expected){const from=species.find(s=>s.speciesId===id),to=species.find(s=>s.speciesId===rule.speciesId);assert.deepEqual(from.evolvesTo,rule);assert.equal(to.evolvesFrom,id);}
});

function finalRegionalGeometryFixture(sites=[]){
 const T=vm.runInNewContext('('+game.match(/const T=(\{[^;]+\});/)[1]+')');
 const context={T,TOWN_ROOMS:{},mapEditor:null,s:{},villageObstacles:new Set(),route1Blocked:new Set(),key:(x,y)=>x+','+y,VILLAGE_HOUSES:[],TOWN_EXTERIORS:{},EXPLORATION_OBJECTS:[],EXPLORATION_SITES:sites,SECRET_AREAS:{},settlementPublicProps:()=>[],settlementLots:()=>[],npcs:[],EXPANSION_TRAINERS:{},naturalSeed:(x,y)=>Math.abs((x*73856093^y*19349663)>>>0),W:0,H:0,tiles:[]};
 const sandbox=extract('const REGIONAL_EXPANSION=','const outdoorChunks=',context);
 const planStart=game.indexOf('const SETTLEMENT_PLANS='),planEnd=game.indexOf('const TOWN_ROOMS=',planStart);
 vm.runInContext(game.slice(planStart,planEnd),sandbox);
 vm.runInContext(game.slice(game.indexOf('const ELEVATION_DIRECTIONS='),game.indexOf('function terrainArtPath(')),sandbox);
 vm.runInContext(game.slice(game.indexOf('function carveOutdoorPortal('),game.indexOf('function buildExpansionArea(')),sandbox);
 const reserveStart=game.indexOf('function npcReservedCell('),reserveEnd=game.indexOf('function npcStepAllowed(',reserveStart);
 vm.runInContext(game.slice(reserveStart,reserveEnd),sandbox);
 const start=game.indexOf('function buildExpansionArea('),end=game.indexOf('function outdoorChunk(',start);
 vm.runInContext(game.slice(start,end),sandbox);
 vm.runInContext(`
 function put(x,y,t){if(x>=0&&y>=0&&x<W&&y<H)tiles[y][x]=t}
 function rect(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)put(xx,yy,t)}
 function borders(t){rect(0,0,W,1,t);rect(0,H-1,W,1,t);rect(0,0,1,H,t);rect(W-1,0,1,H,t)}
 function npc(x,y,text,kind,id){npcs.push({x,y,text,kind,id})}
 function yardContains(o,x,y){return x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h}
 // Geometry test only; story population has independent state and tests.
 function populateExpansionArea(){}
 `,sandbox);

 return sandbox;
}
function reachableRegionalTiles(sandbox,tiles,start){
 const q=[start],seen=new Set([start.join(',')]);
 assert.ok(!sandbox.terrainSolid(tiles[start[1]]?.[start[0]]),'blocked starting tile');
 for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy,dir] of [[1,0,'right'],[-1,0,'left'],[0,1,'down'],[0,-1,'up']]){
  const nx=x+dx,ny=y+dy,k=nx+','+ny;
  if(!seen.has(k)&&!sandbox.terrainSolid(tiles[ny]?.[nx])&&sandbox.elevationStepAllowed(tiles[y][x],tiles[ny][nx],dir)){seen.add(k);q.push([nx,ny])}
 }}
 return seen;
}
function finalRegionalGeometry(sandbox,area){
 sandbox.area=area;
 return vm.runInContext(`(()=>{const old=legacyOutdoorSize(area);W=old.w;H=old.h;npcs=[];s.area=area;tiles=Array.from({length:H},()=>Array(W).fill(T.grass));
 if(REGIONAL_EXPANSION[area])buildExpansionArea(area);
 prepareOutdoorPortals();expandPlayableOutdoor(area);shapeRegionalWorld(area);
 return {tiles,W,H,old,links:OUTDOOR_LINKS[area]||{},town:!!WORLD_TOWN_LAYOUTS[area]};
 })()`,sandbox);
}
test('v2.32 map extensions connect every outdoor gate, preserve core tiles and vary town footprints',()=>{
 const sandbox=finalRegionalGeometryFixture(),ids=vm.runInContext('Object.keys(OUTDOOR_GRID)',sandbox),towns=[];
 assert.equal(ids.length,33);
 for(const area of ids){
  const d=finalRegionalGeometry(sandbox,area);
  assert.ok(d.W*d.H>d.old.w*d.old.h,area+' failed to grow');
  const seen=reachableRegionalTiles(sandbox,d.tiles,[18,13]);
  for(const [side,[dest,a,b]] of Object.entries(d.links))for(let n=a;n<=b;n++){
   const x=side==='left'?0:side==='right'?d.W-1:n,y=side==='up'?0:side==='down'?d.H-1:n;
   assert.ok(seen.has(x+','+y),area+' disconnected '+dest+' '+x+','+y);
  }
  if(d.town)towns.push(d.W+'x'+d.H);
 }
 assert.equal(towns.length,9);
 assert.ok(new Set(towns).size>1);
 // Extension alone must preserve an authored interior door.
 vm.runInContext(`(()=>{const old=legacyOutdoorSize('town');W=old.w;H=old.h;tiles=Array.from({length:H},()=>Array(W).fill(T.grass));tiles[5][5]=T.door;expandPlayableOutdoor('town')})()`,sandbox);
 assert.equal(vm.runInContext('tiles[5][5]===T.door',sandbox),true);
});
test('v2.32 extended route discoveries are reachable on optional trails',()=>{
 const locations=extract('const EXPLORATION_SITES=[','// Optional pocket areas',{});
 const sites=vm.runInContext("EXPLORATION_SITES.filter(o=>o.id.startsWith('longtrail-'))",locations);
 assert.equal(sites.length,14);
 const sandbox=finalRegionalGeometryFixture(sites);
 for(const site of sites){
  const d=finalRegionalGeometry(sandbox,site.area);
  assert.ok(site.x>=d.old.w||site.y>=d.old.h,site.id+' is not on an extension');
  assert.ok(site.x>0&&site.y>0&&site.x<d.W-1&&site.y<d.H-1,site.id+' outside region');
  assert.ok(reachableRegionalTiles(sandbox,d.tiles,[18,13]).has(site.x+','+site.y),site.id+' landmark is not connected');
 }
});

test('v2.33 atlas uses exact tile coordinates and scaled area footprints',()=>{
 const ctx=extract('const REGIONAL_EXPANSION=','const outdoorChunks=',{TOWN_ROOMS:{},mapEditor:null});
 const start=game.indexOf('const ATLAS_PADDING='),end=game.indexOf('for(const p of REGION_MAP_PLACES)Object.assign',start);
 vm.runInContext(game.slice(start,end),ctx);
 const data=vm.runInContext(`(()=>{const b=atlasBounds(),a=atlasPoint('route1',0,0),z=atlasPoint('route1',outdoorSize('route1').w,0),next=atlasPoint('town',0,0),c=atlasPlacePoint('cave');return {b,a,z,next,c,areas:Object.keys(OUTDOOR_GRID).length}})()`,ctx);
 assert.equal(data.areas,33);assert.ok(Math.abs(data.z.x-data.next.x)<1e-10);assert.ok(data.a.x<data.z.x);assert.ok(data.c.y>0);assert.ok(data.c.y<data.a.y);
 assert.match(game,/outdoorChunk\(area\)/);assert.match(game,/chunk\.tiles\[y\]\[x\]/);assert.match(game,/if\(s\.discoveredAreas\[area\]\)/);assert.match(game,/atlasPoint\(state\.area,state\.x\+\.5,state\.y\+\.5\)/);
 assert.doesNotMatch(game,/id="atlasLocate"/);assert.doesNotMatch(game,/id="atlas(?:ZoomIn|ZoomOut|Overview)"/);assert.match(game,/function atlasZoomAnchor/);assert.match(game,/id="regionMapConfirm"/);
});


test('v2.34 temporary editor loads separately and applies portable map patches',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),editor=readFileSync(new URL('../map-editor.js',import.meta.url),'utf8');
 assert.doesNotThrow(()=>new Function(editor));
 assert.match(html,/map-editor-assets\.js/);assert.match(html,/map-editor\.js/);
 assert.match(game,/if\(mapEditor\)applyEditorBuild\(s\.area\)/);
 assert.match(game,/if\(mapEditor\?\.active\)\{mapEditor\.tick\(now\)/);
 assert.match(game,/Object\.assign\(s,session\);.*snapVisual\(\)/);
 assert.match(game,/editorPlacedAt\(s\.area,x,y,true\)/);
 assert.match(editor,/critters-map-editor-v1/);assert.match(editor,/critters-map-edits\.json/);
 assert.match(editor,/setPointerCapture/);assert.match(editor,/function history\(from,to\)/);assert.match(editor,/if\(canvas\)clampCamera\(\)/);assert.match(editor,/History restored:/);
 const manifest=readFileSync(new URL('../data/map-editor-assets.js',import.meta.url),'utf8'),context={window:{}};
 vm.runInNewContext(manifest,context);assert.ok(context.window.CRITTERS_EDITOR_ASSETS.length>1000);
 for(const path of context.window.CRITTERS_EDITOR_ASSETS)assert.ok(readFileSync(new URL('../'+path,import.meta.url)).length>0,path);
});


test('v2.34 editor patch validation, native object identity and tile writes are independent of the save',()=>{
 const editor=readFileSync(new URL('../map-editor.js',import.meta.url),'utf8');
 const initial={version:1,areas:{town:{tiles:{'3,4':1,'999,999':2},native:{'object:chest':{x:7,y:9,art:'assets/barrel.png'},'npc:guard':{deleted:true}},added:[{id:'editor-abc',type:'sign',art:'assets/barrel.png',x:3,y:6,w:1,h:1,text:'Hello'}]}}};
 const window={CRITTERS_EDITOR_ASSETS:['assets/barrel.png']},storage={getItem:k=>k==='critters-map-editor-v1'?JSON.stringify(initial):null,setItem(){throw Error('Not used during validation')}};
 const editorContext=vm.createContext({window,localStorage:storage});
 vm.runInContext(readFileSync(new URL('../world-map-data.js',import.meta.url),'utf8'),editorContext);
 vm.runInContext(editor,editorContext);
 const e=window.createCrittersMapEditor({tileTypes:{grass:0,path:1},artPath:s=>s,areas:()=>[{id:'town'}],size:()=>({w:20,h:20})});
 const tiles=Array.from({length:20},()=>Array(20).fill(0));e.applyTilePatch('town',tiles);assert.equal(tiles[4][3],1);
 assert.equal(e.areaPatch('town').tiles['999,999'],undefined);
 const objects=e.patchList('town',[{id:'chest',x:1,y:2,reward:'Potion'},{id:'guard',x:2,y:2}],o=>o.id==='guard'?'npc:guard':'object:chest');
 assert.equal(objects.length,1);assert.equal(objects[0].x,7);assert.equal(objects[0].y,9);assert.equal(objects[0].reward,'Potion');assert.equal(objects[0].editorRef,'object:chest');
 assert.equal(e.added('town')[0].text,'Hello');
 assert.match(game,/function editorResolveWorld\(x,y\)/);
 assert.match(game,/function editorVillageProps\(\)/);
});


test('v2.35 all elevation tiles have four orientations and enforce traversal',()=>{
 const c=extract('const ELEVATION_DIRECTIONS=','function drawTile(',{T:{void:29,tree:2,roof:3,wall:4,desk:9,rock:12,water:13,hedge:14,gate:15}});
 const result=vm.runInContext(`(()=>{const rows=[];for(let i=0;i<4;i++){const d=ELEVATION_DIRECTIONS[i],reverse=ELEVATION_DIRECTIONS[(i+2)%4],side=ELEVATION_DIRECTIONS[(i+1)%4];rows.push([stairAllows(17+i,d),stairAllows(17+i,reverse),!stairAllows(17+i,side),terrainSolid(21+i),terrainSolid(25+i),ledgeAllows(25+i,d),!ledgeAllows(25+i,reverse),!ledgeAllows(25+i,side)])}return rows})()`,c);
 assert.ok(result.every(row=>row.every(Boolean)));assert.equal(vm.runInContext('terrainSolid(29)',c),true);
 for(let n=17;n<=29;n++){const path=vm.runInContext('terrainArtPath('+n+')',c);assert.match(readFileSync(new URL('../'+path,import.meta.url),'utf8'),/<svg/)}
});
test('v2.35 blank land fills vacant sectors without moving authored map origins',()=>{
 const c=extract('const REGIONAL_EXPANSION=','const outdoorChunks=',{TOWN_ROOMS:{},mapEditor:null});
 const info=vm.runInContext(`(()=>{const ids=Object.keys(EDITOR_LAND_SLOTS),first=ids[0],a=outdoorOrigin(first),size=outdoorSize(first);return {count:ids.length,first,origin:a,size,anchor:editorLandAnchor(first),existing:Object.keys(OUTDOOR_GRID).length}})()`,c);
 assert.equal(info.count,12);assert.equal(info.existing,33);assert.ok(info.size.w>0&&info.size.h>0);assert.ok(info.anchor);
 assert.match(game,/Array\(w\)\.fill\(T\.void\)/);assert.match(game,/editorLandAnchor\(from\)!==editorLandAnchor\(q\.area\)/);
});


test('v2.36 animated asset presets have stable IDs and existing frames',()=>{
 const manifest=readFileSync(new URL('../data/map-editor-assets.js',import.meta.url),'utf8'),context={window:{}};
 vm.runInNewContext(manifest,context);
 const defs=context.window.CRITTERS_EDITOR_ANIMATIONS,paths=new Set(context.window.CRITTERS_EDITOR_ASSETS);
 assert.ok(defs.length>=100);assert.equal(new Set(defs.map(a=>a.id)).size,defs.length);
 for(const a of defs){assert.ok(a.frames.length);for(const path of a.frames){assert.ok(paths.has(path));assert.ok(readFileSync(new URL('../'+path,import.meta.url)).length>0,path)}}
 for(const kind of ['sway','water','loop','door','open'])assert.ok(defs.some(a=>a.kind===kind));
 const code=game.slice(game.indexOf('function editorAnimationFrame('),game.indexOf('function editorToggleAnimation('));
 const c={};vm.createContext(c);vm.runInContext(code,c);
 const frame=(a,now,preview,opened,transition,reduce)=>{c.a=a;c.now=now;c.preview=preview;c.opened=opened;c.transition=transition;c.reduce=reduce;return vm.runInContext('editorAnimationFrame(a,now,0,preview,opened,transition,reduce)',c)};
 const door=defs.find(a=>a.kind==='door'),loop=defs.find(a=>a.kind==='loop');
 assert.equal(frame(door,0,false,false,null,false),0);assert.equal(frame(door,0,false,true,null,false),3);
 assert.equal(frame(door,door.ms*2,false,true,{start:0,open:true},false),2);
 assert.equal(frame(door,door.ms*2,false,false,{start:0,open:false},false),1);
 assert.equal(frame(door,door.ms*4,true,false,null,false),3);
 assert.equal(frame(loop,loop.ms*2,false,false,null,false),2);
 assert.equal(frame(loop,loop.ms*2,false,false,null,true),0);
 assert.match(game,/drawAtmosphericMotion\(ox,oy,vw,vh,performance\.now\(\)\)/);
});
test('v2.36 animation selection is persisted and untrusted IDs are rejected',()=>{
 const editor=readFileSync(new URL('../map-editor.js',import.meta.url),'utf8'),manifest=readFileSync(new URL('../data/map-editor-assets.js',import.meta.url),'utf8');
 const context={window:{},localStorage:{getItem:()=>null}};vm.runInNewContext(manifest,context);
 const a=context.window.CRITTERS_EDITOR_ANIMATIONS.find(a=>a.kind==='door');
 const base={id:'editor-a',type:'sign',art:a.frames[0],x:2,y:2,w:1,h:1,text:''};
 context.localStorage.getItem=()=>JSON.stringify({version:1,areas:{town:{added:[{...base,animation:a.id},{...base,id:'editor-b',animation:'bogus'}]}}});
 vm.runInNewContext(readFileSync(new URL('../world-map-data.js',import.meta.url),'utf8'),context);
 vm.runInNewContext(editor,context);
 const e=context.window.createCrittersMapEditor({tileTypes:{grass:0},artPath:s=>s,areas:()=>[{id:'town'}],size:()=>({w:20,h:20})});
 assert.equal(e.added('town')[0].animation,a.id);assert.equal(e.added('town')[1].animation,undefined);
});

test('Tufto reuses 16 stable roster IDs with all 15 reciprocal, distinct evolutions and sprite pairs',()=>{
 const base=species.find(x=>x.speciesId==='cr-127-aerobun'), byId=new Map(species.map(x=>[x.speciesId,x]));
 assert.equal(base.name,'Tufto');assert.deepEqual(base.types,['Normal']); assert.equal(base.evolvesTo,undefined);
 assert.equal(base.evolutionBranches.length,15);
 const types=base.evolutionBranches.map(r=>byId.get(r.speciesId).types[0]);assert.equal(new Set(types).size,15);
 assert.deepEqual(types.slice().sort(),['Fire','Water','Electric','Grass','Ice','Steel','Fighting','Ground','Rock','Flying','Psychic','Ghost','Shadow','Venom','Beast'].sort());
 const sum=sp=>Object.values(sp.baseStats).reduce((a,b)=>a+b,0);
 for(const rule of base.evolutionBranches){
  const sp=byId.get(rule.speciesId);assert.equal(sp.evolvesFrom,base.speciesId);
  assert.equal(sp.types.length,1);assert.equal(sp.evolutionBranches,undefined);
  assert.ok(sum(sp)-sum(base)>=50);
  if(sp.types[0]!=='Beast'){assert.equal(rule.stone,sp.types[0]+' Stone');assert.equal(rule.minLevel,18);assert.ok(sp.habitats.every(h=>h.minLevel>=18));}
  else {assert.equal(sp.name,'Crownmane');assert.deepEqual(sp.habitats,[]);assert.equal(rule.manualOnly,true);assert.equal(rule.condition.minimum,8);assert.equal(rule.minLevel,45);}
  assert.ok(sp.levelUp.some(e=>e.level<=18&&moves.some(m=>m.id===e.moveId&&m.type===sp.types[0]&&m.power>0)));
  for(const path of [sp.art.spritePath,sp.art.rearSpritePath]){const png=readFileSync(new URL('../'+path,import.meta.url));assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),96);assert.equal(png[25],6);}
 }
 assert.equal(species.filter(x=>x.art?.spritePath?.startsWith('assets/critters/tufto/')).length,16);
 assert.equal(byId.get('cr-143-boxibun').name,'Brawlmane');
 assert.equal(byId.get('cr-153-feralune').name,'Feralune');
 assert.ok(byId.get('cr-150-buzzmink').baseStats.speed>Math.max(...base.evolutionBranches.filter(r=>r.speciesId!=='cr-150-buzzmink').map(r=>byId.get(r.speciesId).baseStats.speed)));
});
test('Tufto branch selection consumes only matching stone, no auto-evolution, and preserves save identity metadata',()=>{
 const registry=new Map(species.map(x=>[x.speciesId,x])),base=registry.get('cr-127-aerobun');
 const state={inventory:{},badges:0,worldDay:1,area:'route3',party:[]};
 const ctx=extract('const EVOLUTION_STONE_TYPES=','// Gen III growth curves;',{
  s:state,speciesRegistry:registry,speciesFor:p=>registry.get(p.speciesId),worldHour:()=>12,
  refreshSpeciesMetadata:p=>{const sp=registry.get(p.speciesId);p.name=sp.name;p.type=sp.types[0];p.types=sp.types;},
  recalculateCritterHP:(p,v,proportional,hp,max)=>{assert.equal(proportional,true);p.maxHp=max+30;p.hp=Math.floor(hp/max*p.maxHp);},
  normalizeMoves:()=>{},registerEvolution:()=>{},validCollectionSpecies:()=>false,save:()=>{},STAT_FORMULA_VERSION:2,
  escapeHtml:v=>String(v),critterTypeLabels:p=>p.types?.join(' / ')||p.type||'',critterIndexNumber:sp=>Number(sp.speciesId.slice(3,6))
 });
 const fresh=(lv=18)=>({speciesId:base.speciesId,name:base.name,level:lv,hp:40,maxHp:80,nature:'jolly',individualValues:{speed:31},effortValues:{speed:10},moves:['quick-nudge'],movePP:{'quick-nudge':5}});
 for(const rule of base.evolutionBranches.filter(r=>r.stone)){
  const p=fresh();state.inventory={[rule.stone]:1,'Normal Stone':2};
  assert.equal(ctx.evolutionReady(fresh(17),true,rule.speciesId),false);
  assert.equal(ctx.evolutionReady(p,true),false);
  assert.equal(ctx.evolutionReady(p,false,rule.speciesId),false);
  assert.equal(ctx.evolutionReady(p,true,'Normal Stone'),false);
  assert.equal(ctx.evolutionReady(p,true,rule.stone),true);
  const result=ctx.tryEvolveChain(p,2,true,rule.stone);
  assert.equal(result.length,1);assert.equal(p.speciesId,rule.speciesId);
  assert.equal(state.inventory[rule.stone],0);assert.equal(state.inventory['Normal Stone'],2);
  assert.equal(p.nature,'jolly');assert.equal(p.individualValues.speed,31);assert.equal(p.effortValues.speed,10);
  assert.equal(p.hp/p.maxHp,.5);assert.equal(p.evolutionHistory[0].from,base.speciesId);
  assert.equal(ctx.evolutionReady(p,true,rule.stone),false);
  assert.equal(ctx.evolutionReady(fresh(),true,rule.stone),false);
  assert.equal(ctx.evolutionReady({...fresh(),hp:0},true,rule.stone),false);
 }
 const beast=base.evolutionBranches.find(r=>r.manualOnly),p=fresh(45);
 state.badges=7;assert.equal(ctx.evolutionReady(p,true,beast.speciesId),false);
 state.badges=8;assert.equal(ctx.evolutionReady(fresh(44),true,beast.speciesId),false);
 assert.equal(ctx.evolutionReady(p,false,beast.speciesId),false);
 assert.equal(ctx.evolutionReady(p,true),false);assert.equal(ctx.evolutionReady(p,true,beast.speciesId),true);
 assert.equal(ctx.tryEvolveChain(p,2,true,beast.speciesId).length,1);assert.equal(p.name,'Crownmane');
 assert.equal(ctx.partyEvolutionControls(fresh(),0).match(/data-evolve-target=/g).length,15);
 assert.ok(ctx.evolutionChainInfo(base).includes('Brawlmane'));assert.ok(ctx.evolutionChainInfo(registry.get(beast.speciesId)).includes('Tufto'));
});


test("Eleven approved evolution families are reciprocal, stronger and encounter-level compatible",()=>{
 const links=[["cr-182-quartzling","cr-144-gemhorn","Gemhorn",18],["cr-090-sludgekip","cr-175-marshling","Marshling",18],["cr-026-emberpuff","cr-160-ashwhirl","Sootsnooze",20],["cr-037-froststoat","cr-208-blizzlet","Glacifang",22],["cr-040-driftkip","cr-098-echomind","Steelmaw",22],["cr-038-brinefin","cr-113-stormew","Voltbloom",20],["cr-039-coraloo","cr-168-astralkip","Psybell",18],["cr-030-thornix","cr-204-shiverkin","Venofrill",22],["cr-041-glintgill","cr-145-ohmlet","Lumivolt",18],["cr-042-wavetail","cr-096-dimling","Chirronin",22],["cr-043-icicleaf","cr-173-stinglet","Emberwing",18]];
 for(const file of ["critters.json","critters-rebalanced.json"]){
  const data=JSON.parse(readFileSync(new URL("../data/"+file,import.meta.url),"utf8"));const by=new Map(data.species.map(x=>[x.speciesId,x]));
  for(const [b,a,name,level] of links){const base=by.get(b),adult=by.get(a);assert.deepEqual(base.evolvesTo,{speciesId:a,minLevel:level});assert.equal(adult.evolvesFrom,b);assert.equal(adult.name,name);assert.ok(Object.values(adult.baseStats).reduce((x,y)=>x+y,0)>=Object.values(base.baseStats).reduce((x,y)=>x+y,0)+50);assert.ok(adult.habitats.every(h=>h.minLevel>=level));assert.equal(adult.art.status,"ready");}
 }
});


test("Three approved evolution families have all nine sprite pairs and valid progression",()=>{
 const families=[{"ids":["cr-083-shadeleaf","cr-104-furnacat","cr-084-blacket"],"names":["Spikitt","Fangburrow","Tyranmire"],"types":["Venom","Ground"],"levels":[16,30]},{"ids":["cr-157-splashowl","cr-159-brookettle","cr-133-fogwisp"],"names":["Pebblit","Ferradon","Titanclad"],"types":["Rock","Steel"],"levels":[18,32]},{"ids":["cr-086-spiritick","cr-170-fistip","cr-082-nightquill"],"names":["Tuskitt","Ravorn","Carnaxe"],"types":["Ground","Fighting"],"levels":[24,44]}];
 for(const file of ["critters.json","critters-rebalanced.json"]){
 const {species:roster}=JSON.parse(readFileSync(new URL("../data/"+file,import.meta.url),"utf8"));const by=new Map(roster.map(s=>[s.speciesId,s]));assert.equal(roster.length,212);
 for(const f of families){let prev=0;for(let i=0;i<3;i++){const sp=by.get(f.ids[i]);assert.equal(sp.name,f.names[i]);assert.deepEqual(sp.types,f.types);assert.equal(sp.art.status,"ready");for(const p of [sp.art.spritePath,sp.art.rearSpritePath]){const png=readFileSync(new URL("../"+p,import.meta.url));assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),96);assert.equal(png[25],6);}
 const bst=Object.values(sp.baseStats).reduce((a,b)=>a+b,0);assert.ok(bst>prev&&bst<=550);prev=bst;assert.equal(sp.evolvesFrom,f.ids[i-1]);if(i<2)assert.deepEqual(sp.evolvesTo,{speciesId:f.ids[i+1],minLevel:f.levels[i]});else assert.equal(sp.evolvesTo,undefined);assert.ok(sp.habitats.every(h=>h.minLevel>=(f.levels[i-1]||1)&&h.maxLevel<(f.levels[i]||100)));for(const l of sp.levelUp)assert.ok(moves.some(m=>m.id===l.moveId&&sp.types.includes(m.type)));}}
 }
});

test('Critter gender labels use accessible inline blue and pink glyphs without genderless text',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const source=game.match(/^function critterGenderLabel\(p\)\{[^\n]+\}$/m)?.[0];
 assert.ok(source);
 const ctx=vm.createContext({});
 vm.runInContext(source,ctx);
 for(const [gender,glyph,label] of [['male','♂','Male'],['female','♀','Female']]){
  const markup=ctx.critterGenderLabel({gender});
  assert.ok(markup.includes(glyph));
  assert.ok(markup.includes('critterGenderSymbol gender-'+gender));
  assert.ok(markup.includes('aria-label="'+label+'"'));
  assert.doesNotMatch(markup,/>\s*(Male|Female)\s*</);
 }
 for(const p of [null,{}, {gender:'genderless'}])assert.equal(ctx.critterGenderLabel(p),'');
 assert.match(html,/\.critterGenderSymbol\.gender-male\{color:#4da6ff\}/);
 assert.match(html,/\.critterGenderSymbol\.gender-female\{color:#ff7fb8\}/);
});
