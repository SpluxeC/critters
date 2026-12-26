import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1','Only use a local checkout and a disposable save');
const out=process.env.QA_OUT||'champion-watch-evidence';
await mkdir(out,{recursive:true});
const game=await readFile(new URL('../game.js',import.meta.url),'utf8');
const hook=`
window.watchQA={
 ready:()=>speciesDataReady&&moveDataReady,
 blocked:()=>worldTransitionBusy||!!doorTransition||narratorBlocking()||!!modal||!!battle,
 progress:n=>{
  clearWorldNarrator();s.introComplete=true;s.starter='Water';s.rival='Electric';
  if(!s.party.length)s.party=[critter('cr-001-starter-water-1',22),critter('cr-007-starter-electric-1',20)];
  s.installed=['Power Coil','Guard Plate',null,null];
  s.trainerProgress.watchDesigns=['industrial'];
  s.badges=n;s.gymProgress={earned:Object.fromEntries(GYM_CHALLENGES.slice(0,n).map(g=>[g.id,true]))};
  s.paragonProgress={registered:n===8,cleared:n===8?PARAGON_MEMBERS.map(m=>m.id):[],championDefeated:false};
  drawAtmosphereHUD();
 },
 stageFinalTurn:()=>{
  if(!championBattleReady(s))return false;
  s.party[0]=critter('cr-001-starter-water-1',100);
  s.party[1].hp=0;
  const last=championRoster(s).at(-1),foe=critter(last.speciesId,last.level);
  opponentLoadouts.set(foe,last.moves);refillMovePP(foe);
  startBattle({kind:'trainer',id:CHAMPION_ID,name:'Champion Rival',award:2500,enemies:[foe],paragon:true,champion:true},'Final turn against the Champion Rival');
  return true;
 },

 resolveFinalKO:()=>{if(!battle?.champion)return false;battle.enemies[0].hp=0;void resolveTeamTurn();return true},
 clear:()=>clearWorldNarrator(),
 state:()=>({style:activeWatchDesign(),positions:watchSavedPosition(),badges:s.badges,modules:s.installed.slice(),owned:watchDesignOwned('industrial'),complete:s.paragonProgress?.championDefeated===true}),
};
`;
const instrumented=game.replace(/\}\)\(\);\s*$/,hook+'})();');assert.notEqual(game,instrumented);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext(devices['iPhone 13']);
 const page=await context.newPage(),errors=[],missing=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().includes('/watch-badges/')&&r.status()>=400)missing.push(r.url())});
 await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.watchQA?.ready(),null,{timeout:60_000});
 await page.locator('#new').tap();
 await page.locator('#playerName').fill('Watch QA');
 await page.locator('#begin').tap();
 await page.locator('#game.show').waitFor({timeout:60_000});
 const count=()=>page.locator('#index2 [data-earned="true"]').count();
 await page.evaluate(()=>window.watchQA.progress(0));
 await page.waitForFunction(()=>!window.watchQA.blocked(),null,{timeout:60_000});
 assert.equal(await page.locator('#index2 [data-watch-badge]').count(),8);
 assert.equal(await count(),0);
 await page.locator('#index2').tap();
 await page.locator('#regionMapScroll').waitFor({state:'visible'});
 await page.locator('#watchClose').tap();
 await page.evaluate(()=>window.watchQA.progress(7));
 assert.equal(await count(),7);
 await page.evaluate(()=>window.watchQA.progress(8));
 assert.equal(await count(),8);
 assert.equal(await page.locator('#index2').getAttribute('data-design'),'classic');
 await page.locator('#index2').tap();
 await page.locator('[data-index-section="tools"]').tap();
 await page.locator('[data-index-tool="designs"]').tap();
 const locked=page.locator('[data-index-style="champion"]');
 assert.equal(await locked.isDisabled(),true);
 await page.locator('#watchClose').tap();
 // Seed the final KO but run the production victory, reward, ceremony and save path.
 assert.equal(await page.evaluate(()=>window.watchQA.stageFinalTurn()),true);
 await page.locator('#menuBattle').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>window.watchQA.resolveFinalKO()),true);
 await page.waitForFunction(()=>window.watchQA.state().complete,null,{timeout:60_000});
 const dialogue=page.locator('#worldDialogueTap'),hallClose=page.locator('#hallFameClose');
 for(let i=0;i<30;i++){
  if(await hallClose.isVisible()){await hallClose.tap();break;}
  if(await dialogue.isVisible())await dialogue.tap({timeout:2000}).catch(()=>{});
  await page.waitForTimeout(180);
 }
 await page.waitForFunction(()=>!window.watchQA.blocked(),null,{timeout:15_000});
 assert.equal(await page.locator('#index2').getAttribute('data-design'),'champion');
 await page.locator('#index2 .watchCrest img').evaluate(img=>img.decode());
 await page.screenshot({path:out+'/champion-hud-iphone.png'});
 await page.locator('#index2').tap();
 await page.locator('.championWatchDial').waitFor({state:'visible'});
 assert.equal(await page.locator('.championWatchDial [data-earned="true"]').count(),8);
 assert.ok(await page.locator('.championPartySlot[aria-label*="HP"]').count()>0);
 await page.locator('.championBuffs [aria-label="Power Coil"]').waitFor({state:'visible'});
 await page.locator('.championBuffs [aria-label="Guard Plate"]').waitFor({state:'visible'});
 const iconEditor=await page.locator('.championBuffs [aria-label="Power Coil"]').evaluate(el=>({slot:el.getBoundingClientRect().width,icon:el.querySelector('svg').getBoundingClientRect().width}));
 assert.ok(iconEditor.icon<iconEditor.slot,'buff glyph stays within its socket');
 const dial=await page.locator('.championWatchDial').boundingBox();
 assert.ok(dial&&dial.width>=175&&dial.x>=0&&dial.x+dial.width<=390);
 await page.screenshot({path:out+'/champion-iphone.png'});
 await page.locator('#championModules').tap();
 await page.locator('.watchModuleRow').first().waitFor({state:'visible'});
 await page.locator('[data-index-section="clock"]').tap();
 await page.locator('[data-index-slot]').first().waitFor({state:'visible'});
 await page.locator('[data-index-section="map"]').tap();
 await page.locator('#regionMapScroll').waitFor({state:'visible'});
 await page.locator('#watchClose').tap();
 const box=await page.locator('#index2').boundingBox();
 const x=box.x+box.width/2,y=box.y+box.height/2;
 const before=await page.evaluate(()=>window.watchQA.state().positions);
 await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(500);
 await page.mouse.move(x-137,y+65,{steps:9});await page.mouse.up();
 const moved=await page.evaluate(()=>window.watchQA.state().positions);
 assert.notDeepEqual(moved,before);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.watchQA?.ready());
 await page.locator('#continue').tap();
 await page.locator('#game.show').waitFor();
 await page.evaluate(()=>window.watchQA.clear());
 await page.waitForFunction(()=>!window.watchQA.blocked());
 assert.deepEqual(await page.evaluate(()=>window.watchQA.state()),{style:'champion',positions:moved,badges:8,modules:['Power Coil','Guard Plate',null,null],owned:true,complete:true});
 await page.locator('#index2').tap();
 await page.locator('.championWatchDial').waitFor({state:'visible'});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Champion Watch browser acceptance passed at iPhone 13 viewport.');
}finally{await browser.close()}
