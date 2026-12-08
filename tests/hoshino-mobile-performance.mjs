import { devices } from 'playwright';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

// The production game is an IIFE. Instrument only the response in this test's
// isolated browser context, as native-combat-browser.mjs does; never expose QA
// controls in the published game or replace the actual rendering/navigation.
const hook=`
window.hoshinoQA={
 ready:()=>speciesDataReady&&moveDataReady&&!worldTransitionBusy,
 enter:()=>enterHoshino(),
 active:()=>hoshinoActive(),
 position:()=>hoshinoRuntime.nav.position(),
 habitat:()=>{const {nav}=hoshinoRuntime,p=nav.position(),tile=nav.tile(p.x,p.y);const zone=hoshinoEncounterZone();return {rule:hoshinoHabitatRule(tile,nav.detail(),p.x,p.y),grass:hoshinoTallGrassTile(tile,nav.detail(),p.x,p.y),zone:zone?{aquatic:zone.aquatic,rate:zone.rate}:null};},
 scenes:()=>{
  const {nav,terrain}=hoshinoRuntime,cap=hoshinoCapabilities(),initial=nav.position();
  const village=hoshinoRuntime.blueprint.region.places.find(p=>p.name==='Village');
  const portal=nav.links().find(l=>l.kind==='settlement'&&l.detailId===village.id);
  if(!portal)throw Error('Starting settlement portal missing');
  const regional={map:'region',...portal.regional};
  const building=nav.buildingLinks().find(l=>l.a.map===village.id&&terrain.meets(l.requirement,cap)&&nav.valid(l.a,cap)&&nav.valid(l.b,cap));
  if(!building)throw Error('Accessible starting building missing');
  const approved=hoshinoRuntime.blueprint.region.places.filter(p=>hoshinoRuntime.blueprint.details[p.id]?.approvedLayout).map(p=>{
   const links=nav.buildingLinks().filter(l=>l.a.map===p.id),link=links.find(l=>['gym','center','lab','public'].includes(l.buildingType))||links[0];
   if(!link)throw Error('Missing approved settlement fixture '+p.name);
   return {name:'approved-'+p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),position:link.a,advanced:true};
  });
  if(approved.length!==14)throw Error('Expected 14 approved settlements');
  return [{name:'settlement',position:{map:village.id,...portal.local}},{name:'region',position:regional},{name:'interior',position:building.b},...approved];
 },
 restore:(p,advanced=false)=>{if(advanced){s.badges=8;s.cut=true;s.inventory={...s.inventory,Saddle:1};}if(!hoshinoRuntime.nav.restore(p,hoshinoCapabilities()))return false;s.hoshinoPosition=hoshinoRuntime.nav.position();return save();},
 sample:async()=>{
  const times=[],costs=[],original=drawHoshino;
  drawHoshino=function(...args){const start=performance.now();try{return original.apply(this,args)}finally{times.push(start);costs.push(performance.now()-start)}};
  const started=performance.now();
  try{await new Promise(resolve=>setTimeout(resolve,3000))}finally{drawHoshino=original}
  const duration=performance.now()-started,gaps=times.slice(1).map((t,i)=>t-times[i]);
  const p95=a=>{const sorted=[...a].sort((x,y)=>x-y);return sorted.length?sorted[Math.ceil(sorted.length*.95)-1]:null};
  return {draws:times.length,durationMs:duration,drawsPerSecond:times.length*1000/duration,p95DrawMs:p95(costs),p95GapMs:p95(gaps),maxGapMs:gaps.length?Math.max(...gaps):null,active:hoshinoActive(),visibility:document.visibilityState};
 }
};
`;

// Headless Chromium mobile emulation; these are CI smoke budgets, not device benchmarks.
// Measure actual Hoshino draw calls (not just browser requestAnimationFrame callbacks).
export async function hoshinoMobilePerformance(browser,url,expected,seed,output){
 const results=[];
 const profiles=[['iPhone-13',devices['iPhone 13']],['Pixel-5',devices['Pixel 5']]];
 try{
  for(const [device,profile] of profiles){
   const context=await browser.newContext(profile);
   try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&/Critters world frame failed|Hoshino navigation initialization failed/.test(m.text()))errors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400&&/\.(png|svg|js|json)(\?|$)/.test(r.url()))errors.push('HTTP '+r.status()+' '+r.url());});
    await page.route(/\/game\.js(?:\?|$)/,async route=>{
     const response=await route.fetch();
     assert.ok(response.ok(),'Game script fetch failed: '+response.status());
     const source=await response.text();
     const instrumented=source.replace(/\}\)\(\);\s*$/,()=>hook+'})();');
     assert.notEqual(instrumented,source,'Game runtime closure not found');
     await route.fulfill({response,contentType:'application/javascript',body:instrumented});
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(v=>document.querySelector('script[src*="game.js"]')?.src.includes(v),expected,{timeout:90000});
    await page.evaluate(seed=>localStorage.setItem('critters-v1',JSON.stringify({...seed,hoshinoWorldVersion:undefined,hoshinoPosition:undefined,hoshinoRivalCompleted:undefined,area:'village',x:17,y:16,face:'up',introComplete:true,starter:'Water',rivalPassed:true,defeated:{...seed.defeated,rival:true},party:[{speciesId:'cr-001-starter-water-1',type:'Water',name:'Drizzlet',level:5,hp:30,maxHp:30}]})),seed);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#continue').tap();
    await page.locator('#game.show').waitFor();
    await page.waitForFunction(()=>window.hoshinoQA?.ready(),null,{timeout:30000});
    assert.ok(await page.evaluate(()=>window.hoshinoQA.active()),device+' Hoshino initialization from Continue');
    await page.waitForFunction(()=>window.hoshinoQA?.active());
    // Pick real authored entrances using production navigation, not fabricated coordinates.
    const scenes=[...await page.evaluate(()=>window.hoshinoQA.scenes()),
     {name:'dense-grass',position:{map:'region',x:3412,y:3212},advanced:true,rule:'land',grass:true},
     {name:'aquatic',position:{map:'region',x:2837,y:3637},advanced:true,rule:'water',grass:false},
     {name:'cave',position:{map:'9fcb15a5-8bc7-4ad8-98db-bfdec6d89161',x:10,y:5},advanced:true,rule:'land',grass:false},
     {name:'safe-road',position:{map:'region',x:1637,y:3787},advanced:true,rule:null,grass:false}];
    for(const scene of scenes){
     // Restore and reload each position through the real save/continue path.
     assert.equal(await page.evaluate(({position,advanced})=>window.hoshinoQA.restore(position,advanced),scene),true,device+' '+scene.name+' restore');
     await page.reload({waitUntil:'domcontentloaded'});
     await page.locator('#continue').tap();
     await page.waitForFunction(()=>window.hoshinoQA?.active()&&window.hoshinoQA.ready(),null,{timeout:30000});
     assert.deepEqual(await page.evaluate(()=>window.hoshinoQA.position()),scene.position,device+' '+scene.name+' persisted position');
     if(Object.hasOwn(scene,'rule')){
      const habitat=await page.evaluate(()=>window.hoshinoQA.habitat());
      assert.equal(habitat.rule,scene.rule,device+' '+scene.name+' habitat');
      assert.equal(habitat.grass,scene.grass,device+' '+scene.name+' grass');
      if(scene.rule){assert.ok(habitat.zone&&habitat.zone.rate>0);assert.equal(habitat.zone.aquatic,scene.rule==='water');}
      else assert.equal(habitat.zone,null);
     }
     await page.waitForTimeout(900);
     const stats=await page.evaluate(()=>window.hoshinoQA.sample());
     const row={device,scene:scene.name,...stats};results.push(row);console.log('Hoshino performance',JSON.stringify(row));
     assert.ok(stats.active&&stats.visibility==='visible',device+' '+scene.name+' inactive');
     assert.ok(stats.drawsPerSecond>=20,device+' '+scene.name+' below 20 draws/s');
     assert.ok(stats.p95DrawMs!==null&&stats.p95DrawMs<=50,device+' '+scene.name+' p95 CPU draw exceeds 50ms');
     assert.ok(stats.p95GapMs!==null&&stats.p95GapMs<=100&&stats.maxGapMs<=500,device+' '+scene.name+' frame gaps too large');
     const canvas=await page.locator('#world').evaluate(c=>{const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const colors=new Set();for(let i=0;i<p.length;i+=400)colors.add(p.slice(i,i+3).join(','));return {width:c.width,height:c.height,colors:colors.size}});
     assert.ok(canvas.width>0&&canvas.height>0&&canvas.colors>3,device+' '+scene.name+' blank canvas');
     await page.screenshot({path:output+'/hoshino-'+device+'-'+scene.name+'.png'});
    }
    assert.deepEqual(errors,[],device+' Hoshino browser errors');
   }finally{await context.close()}
  }
 }finally{await writeFile(output+'/hoshino-performance.json',JSON.stringify({environment:'Chromium mobile emulation',budgets:{minDrawsPerSecond:20,maxP95DrawMs:50,maxP95GapMs:100,maxGapMs:500},results},null,2)+'\n')}
}
