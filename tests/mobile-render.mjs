import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { hoshinoMobilePerformance } from './hoshino-mobile-performance.mjs';

const url=process.env.CRITTERS_URL||'https://spluxec.github.io/critters/';
const output='qa-screenshots';
const localHTML=await readFile(new URL('../index.html',import.meta.url),'utf8');
const expected=process.env.CRITTERS_BUILD||localHTML.match(/game\.js\?v=([^"]+)/)?.[1];
assert.ok(expected,'Missing current game build tag');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const errors=[];
let hoshinoSeed;
const areas=[['home',17,14],['neighbor',17,13],['lab',17,10],['townCenter',12,9],['gardenCenter',12,9],['townShop',10,9],['gardenShop',10,9],['gym',17,19],['village-home-exterior',7,10],['village-lab-exterior',24,11],['village',17,16],['town-center-exterior',25,12],['town-shop-exterior',8,23],['garden-gym-exterior',24,11],['route1',17,12],['route2',17,12],['forest',17,12],['garden',14,13],['coastRoute',18,13],['harborTown',18,13],['marshTown',18,13],['canyonTown',18,13],['volcanicTown',18,13],['snowTown',18,13],['highlandTown',18,13],['harborTownCenter',12,9],['marshTownShop',10,9],['snowTownHouseA',8,10],['harborTownGym',15,20],['marshTownGym',15,20],['canyonTownGym',15,20],['volcanicTownGym',15,20],['snowTownGym',15,20],['highlandTownGym',15,20],['ancientTownGym',15,20],['marshRoute',18,13],['canyonRoute',18,13],['volcanicRoute',18,13],['snowRoute',18,13],['ancientTown',18,13],['victoryRoad',18,13],['leagueGrounds',18,13],['eclipseSite',18,13],['legendaryReserveA',18,13],['legendaryReserveB',18,13],['legendaryReserveC',18,13]];
try{
 for(const [label,profile] of [['portrait',devices['iPhone 13']],['landscape',{...devices['iPhone 13'],viewport:{width:844,height:390},screen:{width:844,height:390}}]]){
  const context=await browser.newContext(profile);
  const page=await context.newPage();
  page.on('pageerror',e=>{const message=label+': '+(e.stack||e.message);errors.push(message);console.error(message)});
  page.on('response',r=>{if(r.status()>=400&&/\.(png|svg|js|json)(\?|$)/.test(r.url()))errors.push(label+': HTTP '+r.status()+' '+r.url())});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(expected=>document.querySelector('script[src*="game.js"]')?.src.includes(expected),expected,{timeout:90000});
  await page.locator('#new').tap();
  await page.locator('#playerName').fill('Mobile QA');
  await page.locator('#begin').tap();
  try { await page.locator('#game.show').waitFor(); } catch(error) {
   console.error(label+' startup state',JSON.stringify(await page.evaluate(()=>({url:location.href,readyState:document.readyState,game:document.querySelector('#game')?.className,begin:document.querySelector('#begin')?.outerHTML,dialog:document.querySelector('#dialogText')?.textContent,savePresent:!!localStorage.getItem('critters-v1'),scripts:[...document.scripts].map(s=>s.src).filter(Boolean)}))));
   console.error(label+' captured browser errors',JSON.stringify(errors));
   await page.screenshot({path:output+'/'+label+'-startup-failed.png'});
   throw error;
  }
  const seed=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));
  assert.equal(seed.name,'Mobile QA');
  assert.equal(seed.hoshinoWorldVersion,1);
  assert.ok(seed.hoshinoPosition,'New adventures must start in Hoshino');
  assert.equal(await page.locator('#hoshinoLegacyReturn').count(),0);
  if(label==='portrait')hoshinoSeed=seed;
  assert.equal(await page.locator('#talk').count(),0);
  // New-game dialogue exercises the overworld narrator, not the battle narrator.
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#dialog')).opacity==='1');
  const fade=await page.evaluate(()=>[getComputedStyle(document.querySelector('#dialog')).transitionDuration,getComputedStyle(document.querySelector('#index2')).transitionDuration]);
  assert.deepEqual(fade,['0.15s','0.45s']);
  const tapSurface=page.locator('#worldDialogueTap');
  await tapSurface.waitFor({state:'visible'});
  const viewport=page.viewportSize();
  const watchBox=await page.locator('#index2').boundingBox();
  // A tap during typing reveals the current line, rather than advancing it.
  const typed=()=>page.waitForFunction(()=>document.querySelector('#dialogHint')?.textContent.includes('Tap anywhere to continue'));
  try{
   await typed();
   const firstLine=await page.locator('#dialogText').innerText();
   await page.touchscreen.tap(24,Math.round(viewport.height/3));
   await typed();
   const secondLine=await page.locator('#dialogText').innerText();
   assert.notEqual(secondLine,firstLine);
   await page.touchscreen.tap(Math.round(watchBox.x+watchBox.width/2),Math.round(watchBox.y+watchBox.height/2));
   await typed();
   assert.notEqual(await page.locator('#dialogText').innerText(),secondLine);
   assert.equal(await page.locator('#shade.show').count(),0);
   await page.touchscreen.tap(Math.round(viewport.width/2),viewport.height-20);
   await tapSurface.waitFor({state:'hidden'});
  }catch(error){
   await page.screenshot({path:output+'/'+label+'-narrator-failed.png'});
   throw error;
  }
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#dialog')).opacity==='0');
  assert.equal(await page.locator('#dialog').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  for(const [scene,x,y] of areas){
   const area=scene.includes('-exterior')?scene.split('-')[0]:scene;
   await page.evaluate(({seed,area,x,y})=>localStorage.setItem('critters-v1',JSON.stringify({...seed,hoshinoPosition:undefined,hoshinoWorldVersion:undefined,hoshinoRivalCompleted:undefined,area,x,y,face:'up',introComplete:true,starter:'Water',rivalPassed:true,party:[{speciesId:'cr-001-starter-water-1',type:'Water',name:'Drizzlet',level:5,hp:30,maxHp:30}],puzzles:{gate:false}})),{seed,area,x,y});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#continue').tap();
   await page.locator('#game.show').waitFor();
   await page.waitForTimeout(1100);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')).hoshinoWorldVersion),1,label+' '+scene+' migrated');
   const canvas=await page.locator('#world').evaluate(c=>{
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const colors=new Set();for(let i=0;i<pixels.length;i+=400)colors.add(pixels.slice(i,i+3).join(','));
    const r=c.getBoundingClientRect();return {w:r.width,h:r.height,colors:colors.size};
   });
   assert.ok(canvas.w>300&&canvas.h>250&&canvas.colors>3,label+' '+area+' blank canvas '+JSON.stringify(canvas));
   for(const id of ['index2']){
    const b=await page.locator('#'+id).boundingBox();const v=page.viewportSize();
    assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,label+' '+id+' offscreen');
   }
   const watch=page.locator('#index2');
   await watch.locator('.indexWatchWeather svg').waitFor();
   assert.match(await watch.locator('.indexWatchClock').innerText(),/^\d{1,2}:\d{2} (AM|PM)$/);
   assert.ok((await watch.locator('.indexWatchLocation').innerText()).trim());
   assert.equal(await page.locator('.actions #index2').count(),0);
   await page.screenshot({path:output+'/'+label+'-'+scene+'.png'});
   console.log(label,area,canvas);
  }
  // Phase 11.22.5: capture actual regional route coordinates, not legacy
  // area migration aliases (which can place the player inside a settlement).
  if(label==='portrait'){
   const opening=[
    ['route-01-road',{map:'region',x:612,y:2287},0],
    ['route-02-wilderness',{map:'region',x:637,y:2362},0],
    ['route-03-forest-road',{map:'region',x:787,y:2712},0],
    ['route-04-cave',{map:'9fcb15a5-8bc7-4ad8-98db-bfdec6d89161',x:20,y:15},1],
    ['route-05-hidden-forest',{map:'region',x:862,y:2512},1]
   ];
   // Phase 11.22.6: all fourteen southern routes at validated regional centers.
   const southern=[
    ['route-06-road',{map:'region',x:1037,y:3262},1],
    ['route-07-terrace',{map:'region',x:1387,y:3212},1],
    ['route-08-channel',{map:'region',x:1562,y:3212},1],
    ['route-09-ridge',{map:'region',x:1737,y:3262},1],
    ['route-10-reedbank',{map:'region',x:1737,y:3087},1],
    ['route-11-meadow',{map:'region',x:1312,y:3562},1],
    ['route-12-river-bridge',{map:'region',x:1412,y:3662},1],
    ['route-13-forest-return',{map:'region',x:1637,y:3787},1],
    ['route-14-coastal-bridge',{map:'region',x:1787,y:4037},1],
    ['route-15-dunes',{map:'region',x:1937,y:4087},1],
    ['route-16-city-bridge',{map:'region',x:1987,y:4037},1],
    ['route-17-gym-pier',{map:'region',x:1912,y:4162},1],
    ['route-18-coast-woodland',{map:'region',x:2187,y:3887},1],
    ['route-19-shore',{map:'region',x:2312,y:3887},1]
   ];
   const eastern=[
    ['route-20-crossing',{map:'region',x:2837,y:3637},2],
    ['route-21-landing',{map:'region',x:3487,y:3412},2],
    ['route-22-grass-crossing',{map:'region',x:3412,y:3212},2],
    ['route-23-marsh-pool',{map:'region',x:3937,y:3187},2],
    ['route-24-wetland-pool',{map:'region',x:4162,y:3037},2]
   ];
   const mountain=[
    ['route-25-forest',{map:'region',x:1037,y:2387},3],
    ['route-26-switchback',{map:'region',x:912,y:1662},3],
    ['route-27-ridge',{map:'region',x:987,y:1512},3],
    ['route-28-badge-ridge',{map:'region',x:1512,y:1062},4],
    ['route-29-mine-approach',{map:'region',x:837,y:1612},3],
    ['route-30-mine',{map:'6fd3c61d-6659-4909-9f42-4fd8a9f1fd2a',x:23,y:26},3],
    ['route-31-tunnel-approach',{map:'region',x:1437,y:1062},4],
    ['route-32-ridge-tunnel',{map:'e8563eb6-01cf-491d-b53d-8d1b0ebc4d49',x:8,y:29},4]
   ];
   const volcanic=[
     [
       "route-33-high-ridge",
       {
         "map": "region",
         "x": 1087,
         "y": 537
       },
       5
     ],
     [
       "route-34-ash-ridge",
       {
         "map": "region",
         "x": 937,
         "y": 437
       },
       5
     ],
     [
       "route-35-fire-gate",
       {
         "map": "region",
         "x": 1212,
         "y": 487
       },
       5
     ],
     [
       "route-36-ash-cave",
       {
         "map": "d57232e4-24e8-4b92-9558-5d0166c148dc",
         "x": 5,
         "y": 32
       },
       5
     ],
     [
       "route-37-descent",
       {
         "map": "region",
         "x": 1787,
         "y": 937
       },
       5
     ],
     [
       "route-38-basin",
       {
         "map": "region",
         "x": 2112,
         "y": 987
       },
       5
     ],
     [
       "route-39-aonagi",
       {
         "map": "region",
         "x": 2687,
         "y": 1212
       },
       5
     ]
   ];
   const alpine=[
     [
       "route-40-canopy",
       {
         "map": "region",
         "x": 2787,
         "y": 1337
       },
       5
     ],
     [
       "route-41-glacier-cave",
       {
         "map": "b275abc7-4b95-4c59-9573-4707245ff48a",
         "x": 6,
         "y": 35
       },
       5
     ],
     [
       "route-42-snow-grass",
       {
         "map": "region",
         "x": 4087,
         "y": 1862
       },
       5
     ],
     [
       "route-43-yukimine",
       {
         "map": "region",
         "x": 4287,
         "y": 1587
       },
       5
     ],
     [
       "route-44-snow-terrace",
       {
         "map": "region",
         "x": 4037,
         "y": 2087
       },
       5
     ],
     [
       "route-45-descent",
       {
         "map": "region",
         "x": 4037,
         "y": 2187
       },
       6
     ]
   ];
   const basin=[
  [
    "route-46-basin",
    {
      "map": "region",
      "x": 2962,
      "y": 2562
    },
    6
  ],
  [
    "route-47-basin",
    {
      "map": "region",
      "x": 2867,
      "y": 2987
    },
    6
  ],
  [
    "route-48-basin",
    {
      "map": "region",
      "x": 2862,
      "y": 3112
    },
    6
  ],
  [
    "route-49-basin",
    {
      "map": "region",
      "x": 2337,
      "y": 2912
    },
    6
  ],
  [
    "route-50-basin",
    {
      "map": "region",
      "x": 2387,
      "y": 2387
    },
    6
  ],
  [
    "route-51-basin",
    {
      "map": "region",
      "x": 2576,
      "y": 2262
    },
    6
  ],
  [
    "route-52-basin",
    {
      "map": "region",
      "x": 2562,
      "y": 2312
    },
    6
  ],
  [
    "route-53-wind-cave",
    {
      "map": "b0cb12dd-9c65-48f2-9cbe-726b4089efef",
      "x": 6,
      "y": 26
    },
    6
  ]
];
   const summit=[
  [
    "ascension-grass",
    {
      "map": "region",
      "x": 3462,
      "y": 487
    },
    8
  ],
  [
    "ascension-drop",
    {
      "map": "region",
      "x": 2837,
      "y": 587
    },
    8
  ],
  [
    "ascension-desert",
    {
      "map": "region",
      "x": 2987,
      "y": 537
    },
    8
  ],
  [
    "ascension-stairs",
    {
      "map": "region",
      "x": 3012,
      "y": 537
    },
    8
  ],
  [
    "route-55-desert",
    {
      "map": "region",
      "x": 2287,
      "y": 862
    },
    7
  ],
  [
    "route-54-desert",
    {
      "map": "region",
      "x": 2137,
      "y": 862
    },
    7
  ],
  [
    "route-54-rock",
    {
      "map": "region",
      "x": 2012,
      "y": 937
    },
    7
  ]
];
   const sanctuary=[
  [
    "route-57-homestead",
    {
      "map": "region",
      "x": 487,
      "y": 2287
    },
    2
  ],
  [
    "route-58-western-swim",
    {
      "map": "region",
      "x": 187,
      "y": 1237
    },
    2
  ],
  [
    "route-59-rock-landing",
    {
      "map": "region",
      "x": 262,
      "y": 1187
    },
    2
  ],
  [
    "route-60-wetland",
    {
      "map": "region",
      "x": 3537,
      "y": 2262
    },
    6
  ],
  [
    "route-60-channel-bridge",
    {
      "map": "region",
      "x": 3537,
      "y": 2312
    },
    6
  ],
  [
    "route-61-summit",
    {
      "map": "region",
      "x": 512,
      "y": 962
    },
    4
  ],
  [
    "route-62-desert-spur",
    {
      "map": "region",
      "x": 3087,
      "y": 562
    },
    8
  ],
  [
    "route-63-island-swim",
    {
      "map": "region",
      "x": 3512,
      "y": 762
    },
    8
  ],
  [
    "route-64-island-landing",
    {
      "map": "region",
      "x": 3687,
      "y": 762
    },
    8
  ]
];
   for(const [name,position,badges] of [...sanctuary,...summit,...basin,...alpine,...volcanic,...mountain,...eastern,...southern,...opening]){
    // Install the fixture on the reloaded title screen so the departing
    // game cannot overwrite it through a final save during navigation.
    await page.reload({waitUntil:'domcontentloaded'});
    await page.evaluate(({seed,position,badges,swim})=>localStorage.setItem('critters-v1',JSON.stringify({...seed,inventory:{...seed.inventory,...(swim?{Saddle:1}:{})},hoshinoPosition:position,hoshinoWorldVersion:1,hoshinoRivalCompleted:true,introComplete:true,starter:'Water',rivalPassed:true,cut:badges>=1,badges,face:'down',party:[{speciesId:'cr-001-starter-water-1',type:'Water',name:'Drizzlet',level:5,hp:30,maxHp:30}]})),{seed,position,badges,swim:['route-08-channel','route-20-crossing','route-38-basin','route-47-basin','route-48-basin','route-51-basin','route-58-western-swim','route-63-island-swim'].includes(name)});
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')).hoshinoPosition),position,name+' title fixture');
    await page.locator('#continue').tap();
    await page.locator('#game.show').waitFor();
    await page.waitForTimeout(1100);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')).hoshinoPosition),position,name+' actual route position');
    const colors=await page.locator('#world').evaluate(c=>{const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const set=new Set();for(let i=0;i<p.length;i+=400)set.add(p.slice(i,i+3).join(','));return set.size;});
    assert.ok(colors>3,name+' blank canvas');
    await page.screenshot({path:output+'/portrait-hoshino-'+(sanctuary.some(q=>q[0]===name)?'sanctuary-':summit.some(q=>q[0]===name)?'summit-':basin.some(q=>q[0]===name)?'basin-':alpine.some(q=>q[0]===name)?'alpine-':volcanic.some(q=>q[0]===name)?'volcanic-':mountain.some(q=>q[0]===name)?'mountain-':eastern.some(q=>q[0]===name)?'eastern-':southern.some(q=>q[0]===name)?'southern-':'opening-')+name+'.png'});
    console.log('Hoshino route portrait',name,position,colors);
   }
  }
  // Long press reveals arrows and sliding must not open the Index.
  const watch=page.locator('#index2');
  await watch.waitFor();
  const before=await watch.boundingBox();
  await page.mouse.move(before.x+before.width/2,before.y+before.height/2);
  await page.mouse.down();await page.waitForTimeout(550);
  assert.ok(await watch.evaluate(el=>el.classList.contains('watchDragging')));
  for(const direction of ['up','down','left','right'])await watch.locator('.watchDragArrow.'+direction).waitFor({state:'visible'});
  await page.mouse.move(before.x+before.width/2-45,before.y+before.height/2+35,{steps:6});
  await page.mouse.up();
  assert.equal(await page.locator('#shade.show').count(),0);
  const after=await watch.boundingBox();
  assert.ok(after.x<before.x-20&&after.y>before.y+10,'Watch did not move');
  const position=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')).watchHUDPosition);
  assert.ok(position.x<1&&position.y>0,'Watch position was not saved');
  // A touch captured by the world must remain captured even when it crosses a watch child.
  const client=await context.newCDPSession(page);
  const wx=after.x+after.width/2,wy=after.y+after.height/2;
  await page.locator('#world').evaluate(el=>el.addEventListener('pointerdown',e=>{el.dataset.qaPointer=String(e.pointerId)},{once:true}));
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(after.x-12),y:Math.round(wy)}]});
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.round(wx),y:Math.round(wy)}]});
  assert.ok(await page.locator('#world').evaluate(el=>el.hasPointerCapture(Number(el.dataset.qaPointer))),'Crossing the watch canceled movement');
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await client.detach();
  // The movement class can clear before the fade-in and before the next animation
  // frame updates the disabled state. Wait for the actual interactive HUD.
  await page.waitForFunction(()=>{
   const b=document.querySelector('#index2'),r=b.getBoundingClientRect(),style=getComputedStyle(b);
   return !b.disabled&&!b.classList.contains('watchMoving')&&Number(style.opacity)>.99&&style.pointerEvents!=='none'&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('#index2')===b;
  });
  // Record actual input events before the real touch, without invoking game handlers.
  const trace=await page.evaluateHandle(()=>{const events=[];for(const type of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','click'])document.addEventListener(type,e=>{const b=document.querySelector('#index2');events.push({type,target:e.target.id||e.target.tagName,pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,disabled:b.disabled,moving:b.classList.contains('watchMoving'),shade:document.querySelector('#shade').classList.contains('show')});if(events.length>40)events.shift()},{capture:true});return events});
  await watch.tap();
  try{await page.locator('#shade.show').waitFor({timeout:5000})}catch(error){
   console.error(label+' watch activation trace',JSON.stringify(await trace.jsonValue()));
   console.error(label+' watch activation state',await page.evaluate(()=>({dialog:document.querySelector('#dialogText')?.textContent,watch:document.querySelector('#index2')?.outerHTML,shade:document.querySelector('#shade')?.className})));
   await page.screenshot({path:output+'/'+label+'-watch-activation-failed.png'});
   throw error;
  }finally{await trace.dispose()}
  await page.locator('.indexDeviceHeader').waitFor();
  // The opening touch must not click through to a newly rendered control.
  await page.waitForTimeout(800);
  assert.ok(await page.locator('#shade.show').isVisible(),label+' Index closed after opening touch');
  assert.deepEqual(await page.locator('[data-index-section]').evaluateAll(nodes=>nodes.map(n=>n.dataset.indexSection)),['map','clock','tools']);
  assert.equal(await page.locator('[data-index-section="map"]').getAttribute('aria-pressed'),'true');
  await page.locator('#regionAtlasCanvas').waitFor();
  assert.equal(await page.locator('[data-index-slot]').count(),0);
  await page.screenshot({path:output+'/'+label+'-index-default-map.png'});
  await page.locator('[data-index-section="clock"]').tap();
  assert.equal(await page.locator('[data-index-slot]').count(),12);
  assert.equal(await page.locator('[data-watch-tab]').count(),4);
  assert.ok(await page.locator('#indexScene').evaluate(el=>getComputedStyle(el).display!=='none'));
  await page.screenshot({path:output+'/'+label+'-index.png'});
  await page.locator('[data-index-section="tools"]').tap();
  await page.locator('[data-index-tool="designs"]').tap();
  await page.locator('[data-index-style="classic"]').waitFor();
  for(const key of ['player','encyclopedia','settings','clock']){
   await page.locator('[data-watch-tab="'+key+'"]').tap();
   assert.equal(await page.locator('.watchTabs .selected').count(),1);
  }
  await page.locator('#watchClose').tap();
  await page.locator('#shade.show').waitFor({state:'hidden'});
  // Reproduce the post-victory overlay bug with a real browser layout.
  await page.evaluate(()=>{
   open('Wild Encounter','<div class="combatTop">Battle</div><div class="combatMessage">Victory!</div>');
   close();
  });
  assert.equal(await page.locator('#shade').evaluate(el=>getComputedStyle(el).display),'none');
  assert.equal(await page.locator('#modalBody').innerHTML(),'');
  assert.ok(await page.locator('#world').isVisible());
  // The CSS guard must also hide stale battle markup even without cleanup.
  await page.evaluate(()=>{document.querySelector('#modalBody').innerHTML='<div class="combatTop">Victory!</div>'});
  assert.equal(await page.locator('#shade').evaluate(el=>getComputedStyle(el).display),'none');
  await page.evaluate(()=>{document.querySelector('#modalBody').innerHTML=''});
  await context.close();
 }
 assert.deepEqual(errors,[],'Browser errors or failed assets');
 assert.ok(hoshinoSeed,'Missing new-adventure seed');
 await hoshinoMobilePerformance(browser,url,expected,hoshinoSeed,output);
}finally{await browser.close()}
