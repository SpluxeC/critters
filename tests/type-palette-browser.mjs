import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1');
const out='type-palette-screenshots';
await mkdir(out,{recursive:true});
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
// Screenshot-only fixture, no production debug controls or save changes.
const hook=`
window.paletteQA={
 ready:()=>speciesDataReady&&moveDataReady,
 setup:()=>{
  clearWorldNarrator();
  s.introComplete=true;s.starter='Water';s.beamBattery={tier:0,charge:10};
  const dual=[...speciesRegistry.values()].find(sp=>sp.types?.length===2);
  s.party=['cr-001-starter-water-1','cr-004-starter-rock-1','cr-007-starter-electric-1',dual.speciesId].map(id=>critter(id,20));
  s.party[0].status='burn';s.party[3].status='paralysis';
  for(const name of ['Potion','Revive','PP Potion','Bloom Berry',...Object.keys(STATUS_REMEDIES),...Object.keys(TRAINING_ITEMS),...Object.keys(EVOLUTION_STONES)])s.inventory[name]=3;
  s.party[0].hp=Math.max(1,s.party[0].maxHp-5);
  indexTab='clock';indexMainSection='clock';indexSelection=0;indexPartyDetail=false;renderIndex();
 },
 battle:()=>{
  close();
  const dual=s.party[3];s.party=[dual,...s.party.slice(0,3)];
  const foe=critter('cr-004-starter-rock-1',20);foe.status='poison';
  startBattle({kind:'wild',name:'QA encounter',enemies:[foe],award:0},'QA encounter');
 },
 weatherArtChecks:()=>Object.keys(WATCH_WEATHER_ART).concat('night','sheltered').map(key=>({key,html:watchWeatherSVG(key)})),
 watchLocationChecks:()=>{
  const bp={region:{routes:[{id:'r1',name:'Route 1'},{id:'r2',name:'Route 2 '},{id:'pass',name:'Ascension Pass'}]}};
  const label=(map,ids,name)=>hoshinoWatchLocation({position:()=>({map,x:1,y:2}),tile:()=>({routeIds:ids}),mapName:()=>name},bp);
  return [label('region',['r1'],'Hoshino Region'),label('region',['r2'],'Hoshino Region'),label('region',['pass'],'Hoshino Region'),label('town',[],'Komorebi Town'),label('region',[],'Hoshino Region')];
 },
 palette:()=>({types:Object.keys(TYPE_DAMAGE_CATEGORY),colors:CRITTER_TYPE_COLORS,statuses:CRITTER_STATUS_TYPES})
};
`;
const instrumented=source.replace(/\}\)\(\);\s*$/,hook+'})();');
assert.notEqual(instrumented,source);
const browser=await chromium.launch({headless:true});
try{
 for(const [name,profile] of [['iphone',devices['iPhone 13']],['android',devices['Pixel 5']]]){
  const ctx=await browser.newContext(profile),page=await ctx.newPage();
  await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.paletteQA?.ready());
  const weatherArt=await page.evaluate(async()=>{
   const img=new Image();img.src='assets/weather/watch-weather.webp?v=1';await img.decode();
   const extra=new Image();extra.src='assets/weather/watch-night-sheltered.webp?v=1';await extra.decode();
   return {extraWidth:extra.naturalWidth,extraHeight:extra.naturalHeight,width:img.naturalWidth,height:img.naturalHeight,icons:window.paletteQA.weatherArtChecks().map(({key,html})=>{
    const el=new DOMParser().parseFromString(html,'image/svg+xml').documentElement,image=el.querySelector('image');
    return {key,viewBox:el.getAttribute('viewBox'),x:image?.getAttribute('x')??null,y:image?.getAttribute('y')??null};
   })};
  });
  assert.equal(weatherArt.width,120);assert.equal(weatherArt.height,60);
  assert.equal(weatherArt.extraWidth,60);assert.equal(weatherArt.extraHeight,30);
  assert.equal(weatherArt.icons.length,10);
  for(const [i,icon] of weatherArt.icons.entries()){
   assert.equal(icon.viewBox,'0 0 30 30');
   if(i<8){assert.equal(Number(icon.x),-(i%4)*30||0);assert.equal(Number(icon.y),-Math.floor(i/4)*30||0);}
   else {assert.equal(Number(icon.x),i===8?0:-30);assert.equal(Number(icon.y),0);assert.notEqual(icon.x,null);}
  }
  await page.locator('#new').tap();await page.locator('#playerName').fill('Palette QA');await page.locator('#begin').tap();
  await page.locator('#game.show').waitFor();
  const welcome='Welcome to Hoshino, Palette QA!';
  const intro='Touch and slide anywhere in the world to move.';
  const dialogText=page.locator('#dialogText');
  await page.waitForFunction(()=>document.querySelector('#dialogText').textContent.length>0);
  const first=await dialogText.textContent();
  assert.ok(welcome.startsWith(first));
  await page.locator('#worldDialogueTap').tap();
  // Depending on browser scheduling, this tap may reveal or advance.
  if((await dialogText.textContent())!==welcome){
   await page.waitForFunction(()=>document.querySelector('#dialogHint').textContent.includes('continue')||document.querySelector('#dialogText').textContent.startsWith('Touch'));
  }else{
   await page.locator('#worldDialogueTap').tap();
  }
  await page.waitForFunction(()=>document.querySelector('#dialogText').textContent.startsWith('Touch'));
  const partial=await dialogText.textContent();
  assert.ok(partial.length<intro.length||partial.startsWith(intro));
  await page.locator('#worldDialogueTap').tap();
  assert.match(await dialogText.textContent(),/Double-tap the world/);
  assert.match(await dialogText.evaluate(el=>getComputedStyle(el).fontFamily),/Pixelify Sans/);
  await page.evaluate(()=>Promise.all([document.fonts.load('500 16px "Pixelify Sans"'),document.fonts.load('500 16px "Chakra Petch"'),document.fonts.load('700 16px "Chakra Petch"')]));
  assert.equal(await page.evaluate(()=>document.fonts.check('500 16px "Pixelify Sans"')&&document.fonts.check('500 16px "Chakra Petch"')),true);
  await page.screenshot({path:out+'/'+name+'-pixelify-narrator.png'});
  await page.evaluate(()=>window.paletteQA.setup());
  assert.match(await page.locator('.watchShell').evaluate(el=>getComputedStyle(el).fontFamily),/Chakra Petch/);
  const p=await page.evaluate(()=>window.paletteQA.palette());
  assert.deepEqual(Object.keys(p.colors).sort(),p.types.sort());
  assert.equal(new Set(Object.values(p.colors)).size,p.types.length);
  const occupied=page.locator('.watchPosition[data-critter-type]');
  assert.equal(await occupied.count(),4);
  const slots=await occupied.evaluateAll(nodes=>nodes.map(el=>[el.dataset.critterType,getComputedStyle(el).getPropertyValue('--critter-color').trim()]));
  for(const [type,color] of slots)assert.equal(color,p.colors[type]);
  assert.equal(await page.locator('.watchPosition.isModule[data-critter-type]').count(),0);
  assert.equal(await page.locator('.watchPosition.emptySlot[data-critter-type]').count(),0);
  await page.locator('.watchClock').waitFor();
  assert.equal(await page.locator('[data-index-section="clock"]').textContent(),'Party');
  const navIcons=page.locator('.watchTabs .indexNavIcon');
  assert.deepEqual(await navIcons.evaluateAll(nodes=>nodes.map(n=>n.dataset.navIcon)),['clock','player','encyclopedia','settings']);
  assert.equal(await navIcons.evaluateAll(nodes=>new Set(nodes.map(n=>n.innerHTML)).size),4);
  assert.ok(await navIcons.evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().width>=21)));
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
  await page.screenshot({path:out+'/'+name+'-party-index.png'});
  await occupied.first().tap();
  assert.equal(await page.locator('.indexPartyDetail .critterStatusBadge').textContent(),'Burn');
  assert.equal(await page.locator('.indexPartyDetail .critterStatusBadge').getAttribute('data-type'),'Fire');
  await page.screenshot({path:out+'/'+name+'-critter-details.png'});
  await page.locator('#indexPartyBack').tap();
  assert.deepEqual(await page.evaluate(()=>window.paletteQA.watchLocationChecks()),['Route 1','Route 2','Ascension Pass','Komorebi Town','Hoshino Region']);
  await page.locator('[data-index-section="tools"]').tap();
  assert.deepEqual(await page.locator('[data-index-tool]').evaluateAll(nodes=>nodes.map(el=>el.dataset.indexTool)),['beam','modules','designs']);
  const toolsText=await page.locator('.indexPageStage').textContent();
  for(const label of ['Capture Beam','Equipped hand item','Vegetation Cutter'])assert.ok(toolsText.includes(label));
  await page.locator('[data-index-tool="designs"]').tap();
  assert.equal(await page.locator('.indexWatchCard:visible').count(),5);
  assert.equal(await page.locator('.indexPageControls').isVisible(),false);
  assert.ok(await page.locator('.indexContentPage:visible').evaluate(el=>el.scrollHeight<=el.parentElement.clientHeight+2));
  await page.screenshot({path:out+'/'+name+'-compact-watch-designs.png'});
  await page.locator('[data-watch-tab="player"]').tap();
  await page.locator('[data-player-section="bag"]').tap();
  const money=page.locator('.watchPlayerMoney');
  assert.equal(await money.count(),1);
  assert.equal(await money.isVisible(),true);
  assert.equal(await money.locator('span').textContent(),'Money');
  assert.ok(await money.locator('strong').textContent());
  assert.equal(await page.locator('.indexPageStage .watchReadOnly').count(),0,'Bag closing note removed');
  const firstRow=page.locator('.fieldBagRow:visible').first();
  assert.equal(await firstRow.evaluate(el=>getComputedStyle(el).paddingTop),'4px');
  const use=page.locator('.fieldBagRow .btn:visible').first();
  if(await use.count())assert.equal(await use.evaluate(el=>getComputedStyle(el).minHeight),'30px');
  await page.screenshot({path:out+'/'+name+'-compact-bag.png'});
  const nextBag=page.locator('.indexPageControls button').last();
  assert.ok(await nextBag.isVisible()&&await nextBag.isEnabled(),'Fixture must have multiple bag pages');
  await nextBag.tap();
  assert.equal(await money.isVisible(),false,'Balance only appears on first bag page');
  await page.locator('[data-player-section="records"]').tap();
  assert.equal(await money.count(),0,'No money banner in Records');
  assert.deepEqual(await page.locator('[data-player-section]').evaluateAll(nodes=>nodes.map(n=>n.dataset.playerSection)),['bag','records']);
  assert.equal(await page.locator('[data-index-player-detail]:visible').count(),9);
  assert.equal(await page.locator('.watchMetrics>div:visible').count(),8);
  assert.equal(await page.locator('.indexPageControls').isVisible(),false,'Records overview is a single page');
  await page.screenshot({path:out+'/'+name+'-compact-records.png'});
  await page.locator('[data-index-player-detail="captures"]').tap();
  assert.ok(await page.locator('.indexPageStage').textContent().then(t=>t.includes('Recent capture registrations')));
  await page.locator('#indexPlayerDetailBack').tap();
  await page.locator('[data-index-player-detail="achievements"]').tap();
  assert.equal(await page.locator('.indexAchievement').count(),8);
  await page.locator('#indexPlayerDetailBack').tap();
  await page.locator('[data-index-player-detail="gyms"]').tap();
  assert.ok(await page.locator('.indexPageStage').textContent());
  await page.locator('#indexPlayerDetailBack').tap();
  await page.locator('[data-watch-tab="settings"]').tap();
  assert.equal(await page.locator('#settingsSaveGame').count(),1);
  assert.equal(await page.locator('#settingsReturnTitle').textContent(),'Return to Title');
  assert.equal(await page.locator('.indexControlsGuide').count(),0);
  const controls=page.locator('#settingsControls');
  if(!await controls.isVisible()){
   const next=page.locator('.indexPageControls button').last();
   while(!await controls.isVisible()&&await next.isEnabled())await next.tap();
  }
  await controls.tap();
  assert.equal(await page.locator('.indexControlsGuide').count(),1);
  assert.equal(await page.locator('#settingsSaveGame').count(),0);
  await page.screenshot({path:out+'/'+name+'-controls-guide.png'});
  await page.locator('#settingsControlsBack').tap();
  assert.equal(await page.locator('.indexControlsGuide').count(),0);
  await page.locator('[data-watch-tab="encyclopedia"]').tap();
  await page.locator('[data-encyclopedia-section="critters"]').tap();
  assert.ok(await page.locator('.speciesTile:visible').count()>0,'First Critters page has results immediately');
  for(const pageNode of await page.locator('.indexContentPage').all())assert.ok(await pageNode.locator('.speciesTile').count()>0,'No filter-only or empty species pages');
  await page.locator('#indexCatalogFilters').tap();
  assert.equal(await page.locator('#critterSearch:visible').count(),1);
  await page.locator('#indexCatalogFiltersBack').tap();
  const tile=page.locator('.speciesTile:visible').first();
  await tile.waitFor();
  const artSize=await tile.locator('.speciesMiniIcon').evaluate(el=>({w:el.clientWidth,h:el.clientHeight}));
  assert.ok(artSize.w>=46&&artSize.h>=52,'Larger encyclopedia sprite area on mobile');
  assert.ok(await page.locator('.indexContentPage:visible').evaluate(el=>el.scrollHeight<=el.parentElement.clientHeight+2));
  assert.equal(await tile.locator('em').count(),0);
  const types=await tile.locator('.critterTypeBadge').evaluateAll(nodes=>nodes.map(el=>[el.textContent,getComputedStyle(el).getPropertyValue('--critter-color').trim()]));
  assert.ok(types.length>=1);
  for(const [type,color] of types)assert.equal(color,p.colors[type]);
  await page.screenshot({path:out+'/'+name+'-encyclopedia-list.png'});
  await tile.tap();
  const identity=page.locator('.speciesIdentity .critterTypeBadge');
  assert.deepEqual(await identity.allTextContents(),types.map(([type])=>type));
  assert.ok(await page.locator('.evoStage .critterTypeBadge').count()>0);
  assert.ok(await page.locator('.speciesMoveLine .critterTypeBadge').count()>0);
  await page.screenshot({path:out+'/'+name+'-encyclopedia-details.png'});
  await page.locator('[data-encyclopedia-section="moves"]').tap();
  assert.ok(await page.locator('.watchMoveRow:visible').count()>0,'First Moves page has results immediately');
  for(const pageNode of await page.locator('.indexContentPage').all())assert.ok(await pageNode.locator('.watchMoveRow').count()>0,'No filter-only or empty move pages');
  await page.screenshot({path:out+'/'+name+'-encyclopedia-moves.png'});
  await page.locator('#indexCatalogFilters').tap();
  const moveFilters=page.locator('[data-move-type]');
  assert.ok(await moveFilters.count()>0);
  for(const [type,color] of await moveFilters.evaluateAll(nodes=>nodes.map(el=>[el.dataset.moveType,getComputedStyle(el).getPropertyValue('--critter-color').trim()])))assert.equal(color,p.colors[type]);
  await page.screenshot({path:out+'/'+name+'-encyclopedia-move-filters.png'});
  await page.locator('[data-move-type="Fire"]').tap();
  assert.ok(await page.locator('.watchMoveRow:visible').count()>0);
  await page.evaluate(()=>window.paletteQA.battle());
  await page.locator('#menuBattle').waitFor({state:'visible'});
  assert.match(await page.locator('.combatMessage').evaluate(el=>getComputedStyle(el).fontFamily),/Pixelify Sans/);
  assert.match(await page.locator('.combatCard').first().evaluate(el=>getComputedStyle(el).fontFamily),/Chakra Petch/);
  assert.equal(await page.locator('.combatAllyStatus .critterTypeBadge').count(),2);
  assert.equal(await page.locator('.combatAllyStatus .critterStatusBadge').getAttribute('data-type'),'Electric');
  assert.equal(await page.locator('.combatRoster .critterStatusBadge').getAttribute('data-type'),'Venom');
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
  await page.screenshot({path:out+'/'+name+'-battle.png'});
  await ctx.close();
 }
}finally{await browser.close()}
