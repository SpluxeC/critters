import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1','QA must target a local checkout');
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const catalog=JSON.parse(await readFile(new URL('../data/critters.json',import.meta.url),'utf8'));
const revision=catalog.baseStatBalanceRevision==='pokemon-scale-v1';
const changedId='cr-174-psychelet';
const auditedBase=catalog.species.find(sp=>sp.speciesId===changedId).baseStats;
// Fixture setup and read-only observations only. All player actions use real UI.
const hook=`
window.combatQA={
 ready:()=>speciesDataReady&&moveDataReady,
 stageLegacyStats:()=>{
  clearWorldNarrator();
  s.introComplete=true;s.starter='Water';
  s.party=[critter('cr-174-psychelet',25),critter('cr-174-psychelet',25)];
  for(const [i,p] of s.party.entries()){
   p.baseStats={hp:63,attack:88,defense:44,specialAttack:63,specialDefense:65,speed:89};
   p.hp=i===0?92:0;p.maxHp=100;
  }
  return save();
 },
 setup:(kind,levels,enemyLevels)=>{
  clearWorldNarrator();
  s.party=levels.map(l=>critter('cr-001-starter-water-1',l));
  s.introComplete=true;s.starter='Water';s.beamBattery={tier:0,charge:10};
  const enemies=enemyLevels.map(l=>critter('cr-004-starter-rock-1',l));
  enemies.forEach(p=>p.hp=1);
  save();
  startBattle({kind,id:kind==='trainer'?'rt2':undefined,name:'QA opponent',enemies,award:0},'QA encounter');
 },
 state:()=>JSON.parse(JSON.stringify({party:s.party,charge:beamStatus().charge,battle:battle&&{mode:battle.mode,turn:battle.turn,phase:battle.phase,acting:battle.acting,pending:battle.pending,allySlots:battle.allySlots,enemySlots:battle.enemySlots},busy:worldTransitionBusy,modal})),
 damageMove:()=>{const p=s.party[battle.allySlots[battle.acting]];return p.moves.find(id=>{const m=validMove(id);return m.power>0&&m.target==='enemy'&&!m.chargeState&&!m.solarCharge&&!m.spread&&m.accuracy===100})},
 rng:()=>{Math.random=()=>0.01;}
};
`;
const instrumented=source.replace(/\}\)\(\);\s*$/,hook+'})();');
assert.notEqual(instrumented,source);
const browser=await chromium.launch({headless:true});
try{
 for(const [name,profile] of [['phone',devices['iPhone 13']],['android',devices['Pixel 5']]]){
  const ctx=await browser.newContext(profile),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.combatQA?.ready());
  await page.locator('#new').tap();await page.locator('#playerName').fill('Combat QA');await page.locator('#begin').tap();
  await page.locator('#game.show').waitFor();
  const state=()=>page.evaluate(()=>window.combatQA.state());
  if(revision){
   assert.equal(await page.evaluate(()=>window.combatQA.stageLegacyStats()),true);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.combatQA?.ready());
   await page.locator('#continue').tap();
   await page.locator('#game.show').waitFor();
   await page.waitForFunction(()=>window.combatQA.state().party[0]?.baseStats?.hp===64);
   const {party}=await state();
   assert.deepEqual(party[0].baseStats,auditedBase);
   assert.equal(party[0].maxHp-party[0].hp,8);
   assert.equal(party[1].hp,0);
   console.log(name+': older save reloaded with revised stats; HP deficit and fainted state preserved');
  }
  const start=async(kind,levels,foes)=>{
   await page.evaluate(({kind,levels,foes})=>{window.combatQA.setup(kind,levels,foes);window.combatQA.rng()},{kind,levels,foes});
   await page.locator('#menuBattle').waitFor({state:'visible'});
   await page.waitForFunction(()=>!window.combatQA.state().busy);
  };
  const attack=async(target)=>{
   const id=await page.evaluate(()=>window.combatQA.damageMove());
   assert.ok(id,'Fixture must have a reliable damaging move');
   await page.locator('#menuBattle').tap();
   const button=page.locator('[data-use-move="'+id+'"][data-move-target="'+target+'"]');
   await button.tap();
   return id;
  };
  const returned=async()=>{
   await page.waitForFunction(()=>{const q=window.combatQA.state();return !q.battle&&!q.busy&&!q.modal},null,{timeout:90000});
   await page.locator('#shade.show').waitFor({state:'hidden'});
   assert.equal(await page.locator('#modalBody').innerHTML(),'');
   assert.ok(await page.locator('#world').isVisible());
  };
  await start('wild',[20],[2]);
  const before=await state();
  const id=await attack(0);
  await returned();
  assert.equal((await state()).party[0].movePP[id],before.party[0].movePP[id]-1);
  await start('trainer',[20,20],[2,2]);
  assert.equal((await state()).battle.mode,2);
  assert.equal(await page.locator('#menuEscape').isDisabled(),true);
  await attack(0);
  assert.equal((await state()).battle.pending.length,1);
  await page.locator('#undoBattleAction').tap();
  assert.equal((await state()).battle.pending.length,0);
  await attack(0);await attack(1);
  await returned();
  await start('wild',[20],[2]);
  assert.equal((await state()).battle.turn,1);
  assert.equal((await state()).battle.pending.length,0);
  await page.locator('#menuUse').tap();
  await page.locator('#watchBattleBeam').tap();
  await returned();
  assert.equal((await state()).charge,9);
  assert.equal((await state()).party.length,2);
  await start('wild',[20],[2]);
  await page.locator('#menuEscape').tap();await returned();
  assert.equal((await state()).charge,10);
  assert.deepEqual(errors,[]);
  console.log(name+': single victory, PP, doubles queue/undo, capture, escape and consecutive battle cleanup passed');
  await ctx.close();
 }
}finally{await browser.close()}
