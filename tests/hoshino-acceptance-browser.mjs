import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1');
const out='hoshino-acceptance';
await mkdir(out,{recursive:true});
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const blueprint=JSON.parse(await readFile(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const home=blueprint.region.places.find(p=>p.type==='start');
const village=blueprint.region.places.find(p=>p.name==='Village');
// Read-only test bridge: route planning and observations. All opening gameplay
// is performed via the actual controls; no state setters or battle shortcuts.
const hook=`
window.hoshinoAcceptance={
 ready:()=>hoshinoActive()&&speciesDataReady&&moveDataReady&&!worldTransitionBusy,
 state:()=>({pos:hoshinoRuntime.nav.position(),face:s.face,starter:s.starter,rival:s.hoshinoRivalCompleted,modal:!!modal,battle:!!battle,blocking:narratorBlocking(),busy:worldTransitionBusy,name:hoshinoRuntime.nav.mapName()}),
 links:()=>({buildings:hoshinoRuntime.nav.buildingLinks(),portals:hoshinoRuntime.nav.links()}),
 actor:name=>{const a=hoshinoRuntime.population.actors().find(a=>a.name===name);return a&&{x:a.x,y:a.y}},
 path:target=>{
  const {nav}=hoshinoRuntime,cap=hoshinoCapabilities(),p=nav.position(),q=[{x:p.x,y:p.y,path:[]}],seen=new Set([p.x+','+p.y]);
  if(p.map==='region')return null;
  for(let i=0;i<q.length;i++){
   const n=q[i];if(n.x===target.x&&n.y===target.y)return n.path;
   for(const [dx,dy,key] of [[0,-1,'ArrowUp'],[1,0,'ArrowRight'],[0,1,'ArrowDown'],[-1,0,'ArrowLeft']]){
    const x=n.x+dx,y=n.y+dy,k=x+','+y;
    if(seen.has(k)||!nav.valid({map:p.map,x,y},cap)||!nav.localElevationStep(p.map,n.x,n.y,x,y))continue;
    seen.add(k);q.push({x,y,path:[...n.path,{x,y,key}]});
   }
  }return null;
 },
 moveChoice:()=>{if(!battle)return null;const p=s.party[battle.allySlots[battle.acting]];return p.moves.map(id=>({id,m:validMove(id)})).filter(q=>q.m?.power>0&&q.m.target==='enemy'&&p.movePP[q.id]>0).sort((a,b)=>b.m.power-a.m.power)[0]?.id||null},
 geometry:()=>{
  const {nav,terrain,atlas}=hoshinoRuntime;
  return {regional:Array.from({length:terrain.width*terrain.height},(_,i)=>terrain.cell(i%terrain.width,Math.floor(i/terrain.width)).terrain),maps:Object.entries(hoshinoRuntime.blueprint.details).flatMap(([id,m])=>[id,...m.places.filter(p=>p.interior).map(p=>'interior:'+p.id)]).map(id=>{const m=nav.mapDetail(id);return {id,w:m.w,h:m.h,terrain:m.terrain,footprints:nav.footprints(id)}}),bounds:atlas.bounds()};
 },
 atlasImage:()=>{const {atlas,blueprint}=hoshinoRuntime,canvas=document.createElement('canvas'),cells={};for(let i=0;i<blueprint.region.w*blueprint.region.h;i++)cells[i]=true;atlas.draw(canvas,{hoshinoAtlas:{cells}});return canvas.toDataURL()},
 viewport:()=>({w:C.width,h:C.height,tile:S,position:hoshinoRuntime.nav.position()})
};
`;
const instrumented=source.replace(/\}\)\(\);\s*$/,()=>hook+'})();');
assert.notEqual(source,instrumented);
const browser=await chromium.launch({headless:true});
const report=[];
const directions={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
const colors={grass:'#78a568',forest:'#375d43',water:'#438db5',beach:'#d7c18c',mountain:'#827d75',rock:'#777b75',volcanic:'#79564a',desert:'#c8a76e',snow:'#e1eaf0',rice:'#8ba76a',swamp:'#617c69',path:'#bdab83',bridge:'#a88b61',wall:'#555b59',cavewall:'#474b50',floor:'#89857a',stone:'#96978c',wood:'#ae875f',road:'#c7b69a',yard:'#85a96b',plaza:'#c4c4af',sand:'#d7c18c',cavefloor:'#827e70',counter:'#795d43',door:'#b69565'};
function sourceMap(id){if(blueprint.details[id])return blueprint.details[id];for(const m of Object.values(blueprint.details))for(const p of m.places)if('interior:'+p.id===id)return p.interior;return null;}
try{
 for(const [device,profile] of [['iphone13',devices['iPhone 13']],['pixel5',devices['Pixel 5']]]){
  const context=await browser.newContext(profile),page=await context.newPage(),errors=[],row={device,steps:[],screenshots:[]};report.push(row);
  try{
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/Critters world frame failed|Hoshino navigation initialization failed/.test(m.text()))errors.push(m.text());});
   page.on('response',r=>{if(r.status()>=400&&/\.(png|svg|js|json)(\?|$)/.test(r.url()))errors.push('HTTP '+r.status()+' '+r.url());});
   await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#new').tap();await page.locator('#playerName').fill('Hoshino QA');await page.locator('#begin').tap();
   await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
   const state=()=>page.evaluate(()=>window.hoshinoAcceptance.state());
   const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));
   const waitReady=()=>page.waitForFunction(()=>{const s=window.hoshinoAcceptance.state();return !s.busy&&!s.blocking},null,{timeout:30000});
   const dialogue=async()=>{for(let i=0;i<20;i++){const s=await state();if(!s.blocking)return;await page.locator('#worldDialogueTap').tap();await page.waitForTimeout(180);}throw Error('Dialogue did not finish');};
   const walk=async target=>{
    for(let attempt=0;attempt<5;attempt++){
     const path=await page.evaluate(t=>window.hoshinoAcceptance.path(t),target);
     assert.ok(path,'No walkable path to '+JSON.stringify(target));
     let reroute=false;
     for(const step of path){
      await page.keyboard.down(step.key);
      try{await page.waitForFunction(t=>{const p=window.hoshinoAcceptance.state().pos;return p.x===t.x&&p.y===t.y},step,{timeout:900});}
      catch{reroute=true;break;}finally{await page.keyboard.up(step.key);}
      await page.waitForTimeout(20);
     }
     const p=(await state()).pos;
     if(p.x===target.x&&p.y===target.y)return;
     if(!reroute)break;
    }
    assert.fail('Could not walk to '+JSON.stringify(target));
   };
   const use=()=>page.keyboard.press('KeyE');
   const face=async key=>{await page.keyboard.down(key);try{await page.waitForFunction(d=>window.hoshinoAcceptance.state().face===d,directions[key],{timeout:1500});}finally{await page.keyboard.up(key);}};
   const transition=async(from,to)=>{
    await walk(from);await use();await page.waitForFunction(t=>window.hoshinoAcceptance.state().pos.map===t.map,to,{timeout:8000});
    assert.deepEqual((await state()).pos,to);
   };
   const shot=async name=>{
    await page.waitForTimeout(700);
    const vp=await page.evaluate(()=>window.hoshinoAcceptance.viewport()),map=sourceMap(vp.position.map);
    const filename=out+'/'+device+'-'+name;
    await page.screenshot({path:filename+'-game.png'});
    if(map){
     // Source-only reference, centered on the identical native tile/viewport.
     // This is a geometric reference raster, not a screenshot of the planner UI.
     const ref=await context.newPage();
     try{
      await ref.setContent('<body style="margin:0;background:#263d3c"><canvas id="ref"></canvas></body>');
      await ref.evaluate(({map,vp,colors})=>{
       const c=document.querySelector('canvas');c.width=vp.w;c.height=vp.h;c.style.width='100vw';c.style.height='auto';const g=c.getContext('2d'),S=vp.tile,zoom=Math.max(.85,Math.min(2.25,Math.min(vp.w/600,vp.h/440))),w=vp.w/zoom,h=vp.h/zoom,ox=vp.position.x*S+S/2-w/2,oy=vp.position.y*S+S/2-h/2;
       g.fillStyle='#263d3c';g.fillRect(0,0,c.width,c.height);g.scale(zoom,zoom);
       for(let y=Math.max(0,Math.floor(oy/S));y<Math.min(map.h,Math.ceil((oy+h)/S));y++)for(let x=Math.max(0,Math.floor(ox/S));x<Math.min(map.w,Math.ceil((ox+w)/S));x++){g.fillStyle=colors[map.terrain[y*map.w+x]]||'#87977b';g.fillRect(x*S-ox,y*S-oy,S,S);}
       g.strokeStyle='#fff';g.lineWidth=1.5;for(const p of map.places)g.strokeRect(p.x*S-ox,p.y*S-oy,p.w*S,p.h*S);
       for(const o of map.interactive.filter(o=>o.type==='door')){g.fillStyle='#f4ce72';g.fillRect(o.x*S-ox+8,o.y*S-oy+8,S-16,S-16);}
       g.fillStyle='#fff';g.beginPath();g.arc(vp.position.x*S-ox+S/2,vp.position.y*S-oy+S/2,5,0,Math.PI*2);g.fill();
      },{map,vp,colors});
      await ref.locator('#ref').screenshot({path:filename+'-source.png'});
     }finally{await ref.close();}
    }
    row.screenshots.push({name,position:vp.position,sourceReference:!!map});
   };
   assert.deepEqual((await state()).pos,{map:home.id,x:8,y:6});
   await dialogue();await waitReady();row.steps.push('fresh authored home');
   await shot('home');
   const g=await page.evaluate(()=>window.hoshinoAcceptance.geometry());
   assert.deepEqual(g.regional,blueprint.region.terrain);
   assert.deepEqual(g.bounds,{w:200,h:200});assert.equal(g.maps.length,136);
   for(const m of g.maps){const expected=sourceMap(m.id);assert.ok(expected,m.id);assert.equal(m.w,expected.w);assert.equal(m.h,expected.h);assert.deepEqual(m.terrain,expected.terrain,m.id);assert.deepEqual(m.footprints.map(({solid,...p})=>p),expected.places.map(({id,type,name,x,y,w,h})=>({id,type,name,x,y,w,h})),m.id);}
   row.steps.push('40000 regional cells and 136 local maps exact terrain/footprints');
   const data=await page.evaluate(()=>window.hoshinoAcceptance.atlasImage());
   await writeFile(out+'/'+device+'-atlas-full-discovery-fixture.png',Buffer.from(data.split(',')[1],'base64'));
   const links=await page.evaluate(()=>window.hoshinoAcceptance.links());
   const homeLink=links.buildings.find(l=>l.b.map===home.id),lab=links.buildings.find(l=>l.a.map===village.id&&l.name==='Research laboratory'),portal=links.portals.find(l=>l.detailId===village.id&&l.local.y===33);
   assert.ok(homeLink&&lab&&portal);
   await transition(homeLink.b,homeLink.a);await shot('village');row.steps.push('home exit');
   await walk(portal.local);await use();assert.equal((await state()).pos.map,village.id,'Route 1 must be locked before starter');
   await dialogue();row.steps.push('pre-starter gate blocked');
   await transition(lab.a,lab.b);await shot('laboratory');
   const researcher=await page.evaluate(()=>window.hoshinoAcceptance.actor('Researcher'));
   await walk({x:researcher.x,y:researcher.y+2});await face('ArrowUp');await use();await dialogue();
   await page.locator('[data-starter="Water"]').tap();await dialogue();assert.equal((await stored()).starter,'Water');
   row.steps.push('starter selected through researcher UI');
   await transition(lab.b,lab.a);
   await walk(portal.local);await use();assert.equal((await state()).pos.map,village.id,'Route 1 must be locked until rival');await dialogue();
   row.steps.push('post-starter gate blocked');
   const rival=await page.evaluate(()=>window.hoshinoAcceptance.actor('Rival'));
   await walk({x:rival.x,y:rival.y+1});await face('ArrowUp');await use();await dialogue();
   await page.locator('#menuBattle').waitFor({timeout:30000});
   for(let turn=0;turn<35&&(await state()).battle;turn++){
    const root=page.locator('#menuBattle');
    const release=page.locator('#releaseChargedMove');
    if(await release.isVisible()){await release.tap();continue;}
    if(!await root.isVisible()){await page.waitForTimeout(500);turn--;continue;}
    await root.tap();
    const id=await page.evaluate(()=>window.hoshinoAcceptance.moveChoice());
    const attack=id?page.locator('[data-use-move="'+id+'"][data-move-target="0"]').first():page.locator('[data-use-move]:enabled').first();
    await attack.tap();
    await page.waitForTimeout(500);
    if(!(await state()).battle)break;
    await page.waitForFunction(()=>!window.hoshinoAcceptance.state().battle||!!document.querySelector('#menuBattle')||!!document.querySelector('#releaseChargedMove'),null,{timeout:30000});
   }
   await page.waitForFunction(()=>!window.hoshinoAcceptance.state().battle&&!window.hoshinoAcceptance.state().busy,null,{timeout:60000});
   await dialogue();assert.equal((await stored()).hoshinoRivalCompleted,true);row.steps.push('actual tutorial rival battle completed');
   await transition({map:village.id,...portal.local},{map:'region',...portal.regional});await shot('route1');
   row.steps.push('Route 1 unlocked');
   const before=await stored();await page.reload({waitUntil:'domcontentloaded'});await page.locator('#continue').tap();await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
   assert.deepEqual((await stored()).hoshinoPosition,before.hoshinoPosition);row.steps.push('native Continue');
   // Explicit migrated-save fixture, not a fresh-playthrough achievement.
   const legacy={...before,area:'village',x:17,y:16,money:1234};delete legacy.hoshinoWorldVersion;delete legacy.hoshinoPosition;delete legacy.hoshinoRivalCompleted;
   await page.evaluate(v=>localStorage.setItem('critters-v1',JSON.stringify(v)),legacy);await page.reload({waitUntil:'domcontentloaded'});await page.locator('#continue').tap();await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
   const migrated=await stored();assert.equal(migrated.hoshinoWorldVersion,1);assert.equal(migrated.money,1234);assert.equal(migrated.starter,legacy.starter);assert.ok(await page.evaluate(()=>localStorage.getItem('critters-v1-before-hoshino-migration')));
   row.steps.push('legacy migration via Continue');await shot('migrated-village');
   assert.deepEqual(errors,[]);row.status='pass';
  }catch(e){row.status='fail';row.error=e.stack||e.message;await page.screenshot({path:out+'/'+device+'-failure.png'}).catch(()=>{});console.error(device,row.error);}
  finally{row.errors=errors;await context.close();}
 }
}finally{await browser.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');}
assert.ok(report.every(r=>r.status==='pass'),'One or more mobile acceptance profiles failed');
