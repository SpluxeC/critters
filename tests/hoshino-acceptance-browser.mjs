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
 diagnostic:target=>{
  const r=hoshinoRuntime,p=r.nav.position(),cap=hoshinoCapabilities();
  return {position:p,target,cap:{starter:cap.starterReceived,rival:cap.rivalBattleCompleted,intro:cap.introComplete},screen,modal:!!modal,battle:!!battle,blocking:narratorBlocking(),busy:worldTransitionBusy,door:!!doorTransition,trainer:!!trainerApproach,approach:!!r.approach,focus:document.activeElement?.tagName,focusId:document.activeElement?.id,hidden:document.hidden,held:{...held},frameError:lastWorldFrameError,neighbors:[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>{const q={map:p.map,x:p.x+dx,y:p.y+dy};return {q,tile:r.nav.tile(q.x,q.y),valid:r.nav.valid(q,cap)};})};
 },

 actor:name=>{const a=hoshinoRuntime.population.actors().find(a=>a.name===name);return a&&{x:a.x,y:a.y}},
 seam:id=>{
  const {nav,layout,surface}=hoshinoRuntime,cap=hoshinoCapabilities();
  const c=layout.connections().find(c=>c.id===id);
  if(!c)return null;
  const q=c.inside[c.inside.length-1],from={map:c.placeId,x:q.x,y:q.y},arrival={map:'region',...c.exterior};
  if(!nav.valid(from,cap)||!nav.valid(arrival,cap)||!surface.crossing(from,arrival,cap))return null;
  const key=c.outward.dx===1?'ArrowRight':c.outward.dx===-1?'ArrowLeft':c.outward.dy===1?'ArrowDown':'ArrowUp';
  return {from,arrival,key};
 },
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
  const {nav,terrain,atlas,blueprint}=hoshinoRuntime,r=blueprint.region;
  return {regional:Array.from({length:r.w*r.h},(_,i)=>terrain.cell(i%r.w,Math.floor(i/r.w)).terrain),maps:Object.entries(hoshinoRuntime.blueprint.details).flatMap(([id,m])=>[id,...m.places.filter(p=>p.interior).map(p=>'interior:'+p.id)]).map(id=>{const m=nav.mapDetail(id);return {id,w:m.w,h:m.h,terrain:m.terrain,footprints:nav.footprints(id)}}),bounds:atlas.bounds()};
 },
 atlasImage:()=>{const {atlas,blueprint}=hoshinoRuntime,canvas=document.createElement('canvas'),cells={};for(let i=0;i<blueprint.region.w*blueprint.region.h;i++)cells[i]=true;atlas.draw(canvas,{hoshinoAtlas:{cells}});return canvas.toDataURL()},
 viewport:()=>({w:C.width,h:C.height,tile:S,position:hoshinoRuntime.nav.position()}),
 projectedReference:()=>{
  const {nav,surface}=hoshinoRuntime,p=nav.position(),world=surface.project(p);
  if(!world)return null;
  const zoom=Math.max(.85,Math.min(2.25,Math.min(C.width/600,C.height/440))),w=C.width/zoom,h=C.height/zoom;
  const ox=Math.round((world.x*S+S/2-w/2)*zoom)/zoom,oy=Math.round((world.y*S+S/2-h/2)*zoom)/zoom,cells=[];
  for(let y=Math.floor(oy/S);y<Math.ceil((oy+h)/S);y++)for(let x=Math.floor(ox/S);x<Math.ceil((ox+w)/S);x++){
   const sample=surface.sample(x,y);if(!sample?.tile)continue;
   const q=sample.position,t=sample.tile,e=typeof t==='object'?t:nav.mapDetail(q.map)?.elevation?.[q.x+','+q.y];
   cells.push({x,y,map:q.map,kind:hoshinoVisualKind(t),elevation:hoshinoElevationKind(e),direction:e?.direction||null,pier:!!surface.localOverride(q.map,q.x,q.y)?.pier});
  }
  return {world,zoom,ox,oy,cells};
 },
 terrainFixtures:()=>{
  const {nav,layout,surface,blueprint}=hoshinoRuntime,cap=hoshinoCapabilities(),fixtures=[],seen=new Set();
  const add=(name,target,position)=>{
   if(!position||!nav.valid(position,cap))return false;
   fixtures.push({name,target,position});return true;
  };
  for(const c of layout.connections()){
   const q=c.inside.at(-1),position={map:c.placeId,x:q.x,y:q.y},world=surface.project(position),direction=c.outward.dx===1?'east':c.outward.dx===-1?'west':c.outward.dy===1?'south':'north';
   if(!seen.has(direction)&&add('seam-'+direction,{world,neighbor:c.exterior,connector:c.id},position))seen.add(direction);
   for(const q of c.inside){
    if(!surface.localOverride(c.placeId,q.x,q.y)?.pier)continue;
    const p={map:c.placeId,x:q.x,y:q.y},w=surface.project(p);
    const near=[p,...c.inside.map(a=>({map:c.placeId,x:a.x,y:a.y})).filter(a=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)<=3)];
    add('pier-'+c.id+'-'+q.x+'-'+q.y,{world:w,connector:c.id},near.find(a=>nav.valid(a,cap)));
   }
  }
  for(const [map,m] of Object.entries(blueprint.details))for(const [k,e] of Object.entries(m.elevation||{})){
   if(!['stairs','cliff'].includes(e.kind))continue;
   const label=e.kind+'-'+(e.kind==='stairs'?e.direction:'edge');if(seen.has(label))continue;
   const [x,y]=k.split(',').map(Number),world=surface.project({map,x,y});if(!world)continue;
   const positions=[[0,0],[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dy])=>({map,x:x+dx,y:y+dy})).filter(p=>p.x>=0&&p.y>=0&&p.x<m.w&&p.y<m.h);
   if(add(label,{world,elevation:e.kind,direction:e.direction},positions.find(p=>nav.valid(p,cap))))seen.add(label);
  }
  return fixtures;
 }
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
   const walk=async(target,arrival=null)=>{
    let stalls=0;
    const reached=p=>arrival&&p.map===arrival.map&&p.x===arrival.x&&p.y===arrival.y||(!target.map||p.map===target.map)&&p.x===target.x&&p.y===target.y;
    for(let attempt=0;attempt<240;attempt++){
     const before=(await state()).pos;if(reached(before))return;
     const path=await page.evaluate(t=>window.hoshinoAcceptance.path(t),target);
     if(!path?.length)break;
     const step=path[0];
     await page.keyboard.down(step.key);
     try{
      // Accept any actual movement, then replan from the observed tile. Slow
      // mobile frames can advance twice before the test releases a held key.
      await page.waitForFunction(p=>{const q=window.hoshinoAcceptance.state().pos;return q.map!==p.map||q.x!==p.x||q.y!==p.y},before,{timeout:1500,polling:20});
     }catch{}finally{await page.keyboard.up(step.key);}
     const after=(await state()).pos;if(reached(after))return;
     if(after.map!==before.map)break;
     if(after.x===before.x&&after.y===before.y){if(++stalls>=5)break;}else stalls=0;
    }
    const details=await page.evaluate(t=>window.hoshinoAcceptance.diagnostic(t),target);
    console.error('Native walk diagnostic',JSON.stringify(details));
    assert.fail('Could not walk to '+JSON.stringify(target)+'; state '+JSON.stringify(details));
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
    const projected=await page.evaluate(()=>window.hoshinoAcceptance.projectedReference());
    if(projected){
     // Geometry-only projected reference: includes both charts at outdoor seams.
     // It is not independent art validation, nor a screenshot of the planner.
     const png=await page.evaluate(({projected,vp,colors})=>{
      const c=document.createElement('canvas');c.width=vp.w;c.height=vp.h;const g=c.getContext('2d'),{zoom,ox,oy,world,cells}=projected,S=vp.tile;
      g.fillStyle='#263d3c';g.fillRect(0,0,c.width,c.height);g.scale(zoom,zoom);
      for(const q of cells){
       const x=q.x*S-ox,y=q.y*S-oy;
       g.fillStyle=colors[q.kind]||'#87977b';g.fillRect(x,y,S,S);
       if(q.elevation==='cliff'||q.elevation==='stairs'||q.pier){
        g.strokeStyle=q.pier?'#f3da80':q.elevation==='stairs'?'#fff':'#493b32';g.lineWidth=2;g.strokeRect(x+2,y+2,S-4,S-4);
       }
      }
      g.fillStyle='#fff';g.beginPath();g.arc(world.x*S-ox+S/2,world.y*S-oy+S/2,5,0,Math.PI*2);g.fill();
      return c.toDataURL();
     },{projected,vp,colors});
     await writeFile(filename+'-source.png',Buffer.from(png.split(',')[1],'base64'));
    }else if(map){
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
    row.screenshots.push({name,position:vp.position,sourceReference:!!(projected||map),referenceKind:projected?'projected-runtime-geometry':map?'authored-local-geometry':null,world:projected?.world||null,visibleMaps:projected?[...new Set(projected.cells.map(c=>c.map))]:[vp.position.map]});
    return projected;
   };
   assert.deepEqual((await state()).pos,{map:home.id,x:8,y:6});
   await dialogue();await waitReady();row.steps.push('fresh authored home');
   await shot('home');
   await page.locator('#index2').tap();await page.locator('[data-index-section="map"]').tap();
   const atlasBoard=page.locator('#regionMapBoard'),atlasScroll=page.locator('#regionMapScroll');
   assert.equal(await page.locator('#atlasScale').innerText(),'Overview');
   const overview=await atlasScroll.evaluate(el=>({w:el.clientWidth,h:el.clientHeight,sw:el.scrollWidth,sh:el.scrollHeight}));
   assert.ok(overview.sw<=overview.w+2&&overview.sh<=overview.h+2,'Full Hoshino overview must fit');
   const canvas=await page.locator('#regionAtlasCanvas').evaluate(c=>({w:c.width,h:c.height}));
   assert.deepEqual(canvas,{w:600,h:600});
   await page.screenshot({path:out+'/'+device+'-index-atlas-overview.png'});
   await page.locator('#atlasZoomIn').tap();await page.locator('#atlasZoomIn').tap();
   const scroll=await atlasScroll.evaluate(el=>{el.scrollTop=100;el.scrollLeft=100;return {x:el.scrollLeft,y:el.scrollTop}});
   assert.ok(scroll.x>0&&scroll.y>0,'Zoomed atlas pans horizontally and vertically');
   await page.locator('#atlasLocate').tap();await page.locator('#atlasOverview').tap();
   assert.equal(await page.locator('#atlasScale').innerText(),'Overview');
   await page.locator('#watchClose').tap();await waitReady();row.steps.push('Index atlas overview, zoom and two-axis scrolling');
   const g=await page.evaluate(()=>window.hoshinoAcceptance.geometry());
   assert.deepEqual(g.regional,blueprint.region.terrain);
   assert.deepEqual(g.bounds,{w:200,h:200});assert.equal(g.maps.length,136);
   for(const m of g.maps){const expected=sourceMap(m.id);assert.ok(expected,m.id);assert.equal(m.w,expected.w);assert.equal(m.h,expected.h);assert.deepEqual(m.terrain,expected.terrain,m.id);assert.deepEqual(m.footprints.map(({solid,...p})=>p),expected.places.map(({id,type,name,x,y,w,h})=>({id,type,name,x,y,w,h})),m.id);}
   row.steps.push('40000 regional cells and 136 local maps exact terrain/footprints');
   const data=await page.evaluate(()=>window.hoshinoAcceptance.atlasImage());
   await writeFile(out+'/'+device+'-atlas-full-discovery-fixture.png',Buffer.from(data.split(',')[1],'base64'));
   const reference=await page.evaluate(async({r,actual})=>{
    const palette={water:'#548ea9',beach:'#dac698',mountain:'#827d75',grass:'#78a568',volcanic:'#79564a',desert:'#c8a76e',forest:'#477958',rock:'#777b75',snow:'#e1eaf0',rice:'#a0b879',swamp:'#617c69',path:'#e9d0a2',bridge:'#b58d59'};
    const c=document.createElement('canvas');c.width=r.w*3;c.height=r.h*3;const g=c.getContext('2d');
    const paint=(x,y,k)=>{g.fillStyle=palette[k];g.fillRect(x*3,y*3,3,3)};
    r.terrain.forEach((t,i)=>paint(i%r.w,Math.floor(i/r.w),t));
    // Independently rasterize authored line segments; bridge art wins over paths.
    for(const type of ['path','bridge'])for(const route of r.routes.filter(q=>q.type===type)){
     let previous=route.points[0];paint(previous.x,previous.y,type);
     for(const point of route.points.slice(1)){
      let x=previous.x,y=previous.y,dx=Math.abs(point.x-x),dy=Math.abs(point.y-y),sx=x<point.x?1:-1,sy=y<point.y?1:-1,err=dx-dy;
      while(x!==point.x||y!==point.y){const e=2*err;if(e>=-dy){err-=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}paint(x,y,type);}
      previous=point;
     }
    }
    const im=new Image();im.src=actual;await im.decode();
    const other=document.createElement('canvas');other.width=c.width;other.height=c.height;const o=other.getContext('2d');o.drawImage(im,0,0);
    const a=g.getImageData(0,0,c.width,c.height).data,b=o.getImageData(0,0,c.width,c.height).data;
    let mismatch=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])mismatch++;
    return {png:c.toDataURL(),mismatch};
   },{r:{w:blueprint.region.w,h:blueprint.region.h,terrain:blueprint.region.terrain,routes:blueprint.region.routes},actual:data});
   await writeFile(out+'/'+device+'-atlas-source-reference.png',Buffer.from(reference.png.split(',')[1],'base64'));
   assert.equal(reference.mismatch,0,'Source-derived regional atlas raster mismatch');row.steps.push('regional source and game atlas pixel comparison');
   const links=await page.evaluate(()=>window.hoshinoAcceptance.links());
   const homeLink=links.buildings.find(l=>l.b.map===home.id),lab=links.buildings.find(l=>l.a.map===village.id&&l.name==='Research laboratory'),portal=links.portals.find(l=>l.detailId===village.id&&l.local.y===33);
   assert.ok(homeLink&&lab&&portal);
   await transition(homeLink.b,homeLink.a);await shot('village');row.steps.push('home exit');
   const gateApproach={x:23,y:30};
   const assertTutorialGate=async()=>{
    await walk(gateApproach);
    await page.keyboard.down('ArrowDown');await page.waitForTimeout(400);await page.keyboard.up('ArrowDown');
    assert.deepEqual((await state()).pos,{map:village.id,...gateApproach},'Authored tutorial gate must block walking');
   };
   await assertTutorialGate();
   await dialogue();row.steps.push('pre-starter gate blocked');
   await transition(lab.a,lab.b);await shot('laboratory');
   const researcher=await page.evaluate(()=>window.hoshinoAcceptance.actor('Researcher'));
   await walk({x:researcher.x,y:researcher.y+2});await face('ArrowUp');await use();await dialogue();
   await page.locator('[data-starter="Water"]').tap();await dialogue();assert.equal((await stored()).starter,'Water');
   row.steps.push('starter selected through researcher UI');
   await transition(lab.b,lab.a);
   await assertTutorialGate();await dialogue();
   row.steps.push('post-starter gate blocked');
   const rival=await page.evaluate(()=>window.hoshinoAcceptance.actor('Rival'));
   await walk({x:rival.x,y:rival.y+1});await face('ArrowUp');await use();await dialogue();
   await page.locator('#menuBattle').waitFor({timeout:30000});
   for(let turn=0,attempt=0;turn<35&&attempt<160&&(await state()).battle;turn++,attempt++){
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
   // Defeat is a supported tutorial outcome, with an explicit recovery screen.
   // A completed battle does not imply the modal was already dismissed.
   const recovery=page.locator('#battleDone, #blackoutDone');
   if(await recovery.isVisible()){await recovery.tap();row.steps.push('native tutorial recovery acknowledged');}
   await dialogue();
   await page.waitForFunction(()=>{const s=window.hoshinoAcceptance.state();return !s.modal&&!s.battle&&!s.blocking&&!s.busy},null,{timeout:10000});
   assert.equal((await stored()).hoshinoRivalCompleted,true);row.steps.push('actual tutorial rival battle completed');
   const seam=await page.evaluate(id=>window.hoshinoAcceptance.seam(id),portal.id);
   assert.ok(seam,'Authored continuous Route 1 seam must be passable after tutorial');
   await walk(seam.from);
   assert.deepEqual((await state()).pos,seam.from,'Reach the real outdoor chart edge');
   await page.keyboard.down(seam.key);
   try{await page.waitForFunction(p=>{const q=window.hoshinoAcceptance.state().pos;return q.map===p.map&&q.x===p.x&&q.y===p.y},seam.arrival,{timeout:2000});}
   finally{await page.keyboard.up(seam.key);}
   assert.deepEqual((await state()).pos,seam.arrival,'Walk directly into Route 1 without interaction');await shot('route1');
   row.steps.push('Route 1 unlocked');
   const before=await stored();await page.reload({waitUntil:'domcontentloaded'});await page.locator('#continue').tap();await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
   assert.deepEqual((await stored()).hoshinoPosition,before.hoshinoPosition);row.steps.push('native Continue');
   // Explicit migrated-save fixture, not a fresh-playthrough achievement.
   const legacy={...before,area:'village',x:17,y:16,money:1234};delete legacy.hoshinoWorldVersion;delete legacy.hoshinoPosition;delete legacy.hoshinoRivalCompleted;
   // Leave the live world first: pagehide/visibilitychange intentionally save
   // current gameplay and would otherwise overwrite a synthetic fixture.
   await page.reload({waitUntil:'domcontentloaded'});
   await page.evaluate(v=>localStorage.setItem('critters-v1',JSON.stringify(v)),legacy);
   assert.equal((await stored()).money,1234,'Legacy fixture installed on title screen');
   await page.locator('#continue').tap();await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
   const migrated=await stored();assert.equal(migrated.hoshinoWorldVersion,1);assert.equal(migrated.money,1234);assert.equal(migrated.starter,legacy.starter);assert.ok(await page.evaluate(()=>localStorage.getItem('critters-v1-before-hoshino-migration')));
   row.steps.push('legacy migration via Continue');await shot('migrated-village');
   // Late-game scene fixtures only: normal Continue and screenshot capture,
   // not earned badges, solved puzzles, or completed battles.
   const late={...migrated,badges:8,introComplete:true,hoshinoRivalCompleted:true,cut:true};
   const places=blueprint.region.places.filter(p=>p.type==='gym'||['Mizuhama City','Yukimine City','The Paragon','Forgotten Ruins / Hidden Forest','Veil Directorate survey facility'].includes(p.name));
   const cave=blueprint.region.places.find(p=>p.type==='cave'&&blueprint.details[p.id]);if(cave)places.push(cave);
   for(const p of places){
    const map=blueprint.details[p.id];if(!map)continue;
    const door=map.interactive.find(o=>o.type==='door');assert.ok(door,p.name);
    const pos={map:p.id,x:door.x,y:door.y};
    await page.reload({waitUntil:'domcontentloaded'});
    await page.evaluate(v=>localStorage.setItem('critters-v1',JSON.stringify(v)),{...late,hoshinoPosition:pos});
    assert.deepEqual((await stored()).hoshinoPosition,pos,'Late fixture installed on title screen');
    await page.locator('#continue').tap();await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
    assert.deepEqual((await state()).pos,pos,'Fixture restore '+p.name);
    await shot('fixture-'+p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+p.id.slice(0,6));
   }
   row.steps.push('late-game visual fixtures (not gameplay completion)');
   // Additional targeted terrain fixtures through ordinary save restoration.
   // These are screenshot locations, never claims of earned progress or traversal.
   const fixtures=await page.evaluate(()=>window.hoshinoAcceptance.terrainFixtures());
   assert.ok(fixtures.some(f=>f.name.startsWith('seam-')),'No reachable seam fixture');
   row.terrainFixtures=[];
   for(const f of fixtures){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.evaluate(v=>localStorage.setItem('critters-v1',JSON.stringify(v)),{...late,hoshinoPosition:f.position});
    await page.locator('#continue').tap();await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
    assert.deepEqual((await state()).pos,f.position,'Terrain fixture restore '+f.name);
    const view=await shot('terrain-'+f.name.replace(/[^a-z0-9-]+/gi,'-'));
    const target=view?.cells.find(c=>c.x===f.target.world.x&&c.y===f.target.world.y);
    assert.ok(target,'Terrain target must be visible: '+f.name);
    if(f.name.startsWith('seam-')){const n=view.cells.find(c=>c.x===f.target.neighbor.x&&c.y===f.target.neighbor.y);assert.ok(n&&n.map==='region'&&target.map!=='region','Both sides of seam must be visible');}
    if(f.name.startsWith('pier-'))assert.ok(target.pier&&target.kind==='bridge','Pier target must render as bridge');
    if(f.target.elevation)assert.equal(target.elevation,f.target.elevation);
    row.terrainFixtures.push({...f,renderedKind:target.kind});
   }
   row.steps.push('projected terrain fixture screenshots (not visual approval)');
   assert.deepEqual(errors,[]);row.status='pass';
  }catch(e){row.status='fail';row.error=e.stack||e.message;await page.screenshot({path:out+'/'+device+'-failure.png'}).catch(()=>{});console.error(device,row.error);}
  finally{row.errors=errors;await context.close();}
 }
}finally{await browser.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');}
assert.ok(report.every(r=>r.status==='pass'),'One or more mobile acceptance profiles failed');
