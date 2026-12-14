// Phase 11.28.10: exact-checkout decoration capture and rendering smoke QA.
// Advanced fixture saves are not a playthrough. No production QA API is installed.
import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1','Use exact checkout');
const out='decoration-qa-evidence';await mkdir(out,{recursive:true});
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const hook="\nwindow.decorationQA={\n ready:()=>hoshinoActive()&&speciesDataReady&&moveDataReady&&!worldTransitionBusy,\n scenes:()=>{\n  const {nav,blueprint}=hoshinoRuntime,cap=hoshinoCapabilities(),b=window.CRITTERS_DECOR_BENCHMARK,d=window.CRITTERS_SETTLEMENT_DECOR,scenes=[];\n  for(const p of blueprint.region.places.filter(p=>nav.mapDetail(p.id)?.approvedLayout)){\n   const m=nav.mapDetail(p.id),plan=p.id===b.VILLAGE?b.villagePlan(m):d.plan(p.id,m);\n   const items=[...plan.values()].sort((a,z)=>Number(!!a.style||a.id.includes('fence'))-Number(!!z.style||z.id.includes('fence')));\n   let selected=null;\n   for(const a of items){\n    if(a.layer==='depth'&&nav.valid({map:p.id,x:a.x,y:a.y},cap))continue;\n    if(a.layer==='ground'&&!nav.valid({map:p.id,x:a.x,y:a.y},cap))continue;\n    for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1],[0,2],[2,0],[-2,0],[0,-2]]){\n     const position={map:p.id,x:a.x+dx,y:a.y+dy};\n     if(nav.valid(position,cap)&&!nav.endpoints(p.id).some(e=>e.x===position.x&&e.y===position.y)){\n      selected={name:p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),position,anchor:a.id,kind:'settlement'};break;\n     }\n    }\n    if(selected)break;\n   }\n   scenes.push(selected||{name:p.name,kind:'settlement',error:'No legal decoration fixture'});\n  }\n  if(scenes.length!==14)throw Error('Expected 14 settlements, got '+scenes.length);\n  // Locate a legal camera anchor adjacent to actual authored decoration candidates.\n  // The old Route 13 and 43 center fixtures drew no decoration on either device.\n  const r=hoshinoRuntime,w=window.CRITTERS_ROUTE_DECOR,bi=window.CRITTERS_BIOME_DECOR;\n  const cut=r.terrain.meets('Vegetation cutter learned',cap),card=HOSHINO_CARDINALS;\n  function findRouteAnchor(cx,cy,routeId){\n   const sample=(x,y)=>r.surface.sample(x,y),tile=(x,y)=>sample(x,y)?.tile;\n   const offsets=[];for(let radius=0;radius<=75;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))===radius)offsets.push([dx,dy]);}\n   for(const [dx,dy] of offsets){\n    const x=cx+dx,y=cy+dy,a=sample(x,y),t=a?.tile,q=a?.position;\n    if(q?.map!=='region'||!t?.routeIds?.includes(routeId)||t.overlay||t.ledgeDirection||hoshinoTallGrassTile(t,null,x,y))continue;\n    const ns=card.map(([u,v])=>tile(x+u,y+v)),path=ns.some(n=>['path','road'].includes(hoshinoVisualKind(n))),forest=ns.some(n=>n?.naturalBorder==='forest');\n    const valid=nav.valid(q,cap);\n    const id=valid?(w.ground(q,t,blueprint,path,forest,cut)||bi.ground(q,t,blueprint,w,ns,cut)):bi.blocked(q,t,blueprint,w,ns,cut)||w.understory(q,t,blueprint,ns.some(n=>n?.naturalBorder!=='forest'),cut);\n    if(!id)continue;\n    if(!valid&&t.naturalBorder==='forest'&&!window.CRITTERS_ENVIRONMENT_ART.forestPlan(x,y,ns.map(n=>n?.naturalBorder==='forest'),t.settlementBoundaryTheme,t.terrain).understory)continue;\n    if(valid)return {position:q,anchor:id,anchorPosition:q};\n    for(const [u,v] of [[0,1],[1,0],[-1,0],[0,-1],[0,2],[2,0],[-2,0],[0,-2]]){\n     const n=sample(x+u,y+v);if(n?.position?.map==='region'&&n.tile?.routeIds?.includes(routeId)&&nav.valid(n.position,cap))return {position:n.position,anchor:id,anchorPosition:q};\n    }\n   }\n   return null;\n  }\n  for(const [name,x,y,routeId] of [['route-01',612,2287,null],['route-13-woodland',1637,3787,'4d6ad88f-ca95-4ce6-ba54-c619ebf40578'],['route-23-wetland',3937,3187,null],['route-43-alpine',4287,1587,'ba804eec-29dd-406c-8503-6309a2e128f7']]){\n   const position={map:'region',x,y},fixture=routeId?findRouteAnchor(x,y,routeId):nav.valid(position,cap)?{position}:null;\n   scenes.push({name,kind:'route',...(fixture||{position,error:'No legal decoration route fixture'})});\n  }\n  // Read the actual residential collision records, not superseded forest-fence candidates.\n  // One camera per active settlement/style, preferring a real corner.\n  for(const p of blueprint.region.places.filter(p=>nav.mapDetail(p.id)?.approvedLayout)){\n   const m=nav.mapDetail(p.id),fences=Object.values(m.residentialYards?.fences||{});\n   for(const style of ['brown','white']){\n    const candidates=fences.filter(f=>f.style===style).sort((a,z)=>Number([3,6,9,12].includes(z.mask))-Number([3,6,9,12].includes(a.mask))||a.y-z.y||a.x-z.x);\n    if(!candidates.length)continue;\n    let selected=null;\n    for(const a of candidates){\n     if(!a.mask||nav.valid({map:p.id,x:a.x,y:a.y},cap))throw Error('Unblocked residential fence '+p.name);\n     for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1],[0,2],[2,0],[-2,0],[0,-2]]){\n      const position={map:p.id,x:a.x+dx,y:a.y+dy};\n      if(nav.valid(position,cap)&&!nav.endpoints(p.id).some(e=>e.x===position.x&&e.y===position.y)){\n       selected={name:p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-fence-'+style,kind:'fence',position,anchor:style+'-fence',style,mask:a.mask,anchorPosition:{map:p.id,x:a.x,y:a.y}};break;\n      }\n     }\n     if(selected)break;\n    }\n    scenes.push(selected||{name:p.name+'-fence-'+style,kind:'fence',error:'No legal residential fence fixture'});\n   }\n  }\n  // Dedicated Hinode captures use actual per-property landscape records.\n  const hm=nav.mapDetail(b.VILLAGE),hp=Object.values(hm.hinodeLandscape?.placements||{}),owners=[...new Set(hp.map(a=>a.owner))];\n  if(owners.length!==6)throw Error('Hinode landscape missing six zones');\n  for(const [i,owner] of owners.entries()){\n   const items=hp.filter(a=>a.owner===owner),a=items.find(a=>a.layer==='depth')||items[0];let position=null;\n   for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1],[0,2],[2,0],[-2,0],[0,-2]]){const q={map:b.VILLAGE,x:a.x+dx,y:a.y+dy};if(nav.valid(q,cap)&&!nav.endpoints(b.VILLAGE).some(e=>e.x===q.x&&e.y===q.y)){position=q;break;}}\n   scenes.push({name:'hinode-landscape-'+(i+1),kind:'hinode-landscape',position,anchor:a.id,anchorKey:a.x+','+a.y,owner,...(!position?{error:'No Hinode camera anchor'}:{})});\n  }\n  if(!scenes.some(s=>s.kind==='fence'&&s.style==='brown')||!scenes.some(s=>s.kind==='fence'&&s.style==='white')||!scenes.some(s=>s.kind==='fence'&&[3,6,9,12].includes(s.mask)))throw Error('Missing live brown/white/corner fence coverage');\n  return scenes;\n },\n restore:p=>{\n  const r=hoshinoRuntime;\n  if(!r.nav.restore(p,hoshinoCapabilities()))return false;\n  r.approach=null;r.motion=hoshinoMotionReset(hoshinoMotionPoint(r,p),performance.now());r.groundLayer=null;\n  s.hoshinoPosition=r.nav.position();return save();\n },\n sample:async()=>{\n  const times=[],costs=[],original=drawHoshino;\n  window.decorationDraws.reset();\n  drawHoshino=function(...args){const start=performance.now();try{return original.apply(this,args)}finally{times.push(start);costs.push(performance.now()-start)}};\n  const start=performance.now();\n  try{await new Promise(resolve=>setTimeout(resolve,2000))}finally{drawHoshino=original}\n  const duration=performance.now()-start,gaps=times.slice(1).map((t,i)=>t-times[i]);\n  const p95=a=>{const sorted=[...a].sort((x,y)=>x-y);return sorted.length?sorted[Math.ceil(sorted.length*.95)-1]:null;};\n  return {draws:times.length,drawsPerSecond:times.length*1000/duration,p95DrawMs:p95(costs),p95GapMs:p95(gaps),maxGapMs:gaps.length?Math.max(...gaps):null,...window.decorationDraws.stats(),position:hoshinoRuntime.nav.position(),reduced:reducedWorldMotion()};\n }\n};\n";
const instrumented=source.replaceAll('benchmark.draw(ctx,landscape.id,','window.decorationDraws.landscape(landscape,benchmark.draw,ctx,landscape.id,').replace(/\}\)\(\);\s*$/,()=>hook+'})();');
assert.notEqual(instrumented,source,'Runtime closure not found');
const profiles=[['iphone-portrait',devices['iPhone 13']],['pixel-landscape',{...devices['Pixel 5'],viewport:{width:851,height:393},screen:{width:851,height:393},isLandscape:true}]];
const browser=await chromium.launch({headless:true}),results=[],failures=[];
try{
 for(const [label,profile] of profiles){
  const context=await browser.newContext(profile),page=await context.newPage(),errors=[];
  try{
   await page.addInitScript(()=>{
    const frames=new WeakSet(),native=CanvasRenderingContext2D.prototype.drawImage;
    let atlas=0,fence=0,animated=0,brown=0,white=0,landscapes={};
    CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
     const src=im instanceof HTMLImageElement?im.src:'';
     const decoration=src.includes('/assets/hoshino-decoration/');
     if(decoration&&this.canvas.id!=='world')frames.add(this.canvas);
     if(this.canvas.id==='world'){
      if(decoration)atlas++;
      if(src.includes('/assets/hoshino-fences/')){fence++;if(src.includes('/brown.png'))brown++;if(src.includes('/white.png'))white++;}
      if(frames.has(im))animated++;
     }
     return native.call(this,im,...args);
    };
    window.decorationDraws={landscape:(a,draw,...args)=>{const ok=draw(...args);if(ok){const k=a.x+","+a.y;landscapes[k]=(landscapes[k]||0)+1;}return ok;},reset:()=>{atlas=fence=animated=brown=white=0;landscapes={};},stats:()=>({atlas,fence,animated,brown,white,landscapes})};
   });
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/Critters world frame failed|Hoshino navigation initialization failed/.test(m.text()))errors.push(m.text());});
   page.on('response',r=>{if(r.status()>=400&&/\/assets\/hoshino-(decoration|fences)\//.test(r.url()))errors.push('HTTP '+r.status()+' '+r.url());});
   await page.route(/\/game\.js(?:\?|$)/,r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#new').tap();await page.locator('#playerName').fill('Decoration QA');await page.locator('#begin').tap();
   await page.waitForFunction(()=>window.decorationQA?.ready(),null,{timeout:30000});
   const fresh=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));assert.ok(fresh);
   const advanced={...fresh,badges:8,cut:true,starter:'Water',introComplete:true,hoshinoRivalCompleted:true,rivalPassed:true,inventory:{...fresh.inventory,Saddle:1},party:[{speciesId:'cr-001-starter-water-1',type:'Water',name:'Drizzlet',level:5,hp:30,maxHp:30}],homestead:{...fresh.homestead,owned:true}};
   await page.reload({waitUntil:'domcontentloaded'});
   await page.evaluate(v=>localStorage.setItem('critters-v1',JSON.stringify(v)),advanced);
   await page.locator('#continue').tap();await page.waitForFunction(()=>window.decorationQA?.ready(),null,{timeout:30000});
   await page.locator('#worldDialogueTap').waitFor({state:'hidden',timeout:15000});
   const scenes=await page.evaluate(()=>window.decorationQA.scenes());
   for(const scene of [...scenes,{...scenes[0],name:scenes[0].name+'-reduced',reduced:true}]){
    const shot=label+'-'+scene.name+'.png';
    try{
     assert.ok(!scene.error,scene.error);
     await page.emulateMedia({reducedMotion:scene.reduced?'reduce':'no-preference'});
     assert.equal(await page.evaluate(p=>window.decorationQA.restore(p),scene.position),true,'restore');
     await page.waitForTimeout(900);
     const stats=await page.evaluate(()=>window.decorationQA.sample());
     results.push({device:label,...scene,...stats,screenshot:shot});
     await page.screenshot({path:out+'/'+shot});
     console.log('Decoration QA',JSON.stringify(results.at(-1)));
     assert.deepEqual(stats.position,scene.position,'fixture drift');
     assert.ok(stats.drawsPerSecond>=20,'below 20 draws/s');
     assert.ok(stats.p95DrawMs!==null&&stats.p95DrawMs<=50,'p95 draw >50 ms');
     assert.ok(stats.p95GapMs!==null&&stats.p95GapMs<=100&&stats.maxGapMs<=500,'frame pacing exceeded');
     const canvas=await page.locator('#world').evaluate(c=>{const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const colors=new Set();for(let i=0;i<p.length;i+=400)colors.add(p.slice(i,i+3).join(','));return colors.size;});
     assert.ok(canvas>3,'blank canvas');
     if(scene.kind==='settlement'||scene.kind==='route')assert.ok(stats.atlas+stats.fence+stats.animated>0,'no actual decoration art drawn');
     if(scene.kind==='hinode-landscape')assert.ok(stats.landscapes[scene.anchorKey]>0,'specific Hinode atlas placement not drawn');
     if(scene.kind==='fence'){assert.ok(stats.fence>0,'no connected fence artwork drawn');assert.ok(stats[scene.style]>0,'expected fence style not drawn');}
     if(scene.reduced){assert.equal(stats.reduced,true);assert.equal(stats.animated,0,'animated atlas used with reduced motion');}
    }catch(error){failures.push(label+' '+scene.name+': '+error.message);await page.screenshot({path:out+'/'+label+'-'+scene.name+'-failed.png'}).catch(()=>{});}
   }
   if(!results.some(r=>r.device===label&&r.animated>0))failures.push(label+': no actual animated decoration draws observed');
   failures.push(...errors.map(e=>label+': '+e));
  }catch(error){failures.push(label+': '+error.message);await page.screenshot({path:out+'/'+label+'-startup-failed.png'}).catch(()=>{});}
  finally{await context.close();}
 }
}finally{
 await browser.close();
 await writeFile(out+'/report.json',JSON.stringify({environment:'Headless Chromium mobile emulation; not a physical device',budgets:{minDrawsPerSecond:20,maxP95DrawMs:50,maxP95GapMs:100,maxGapMs:500},results,failures},null,2)+'\n');
}
assert.deepEqual(failures,[]);
for(const [label] of profiles){const rows=results.filter(r=>r.device===label);assert.equal(rows.filter(r=>r.kind==='settlement').length,15,'14 settlements and reduced-motion revisit');assert.equal(rows.filter(r=>r.kind==='route').length,4,'four route fixtures');assert.equal(rows.filter(r=>r.kind==='hinode-landscape').length,6,'six Hinode landscaping fixtures');for(const style of ['brown','white'])assert.ok(rows.some(r=>r.kind==='fence'&&r.style===style&&r[style]>0),'actual '+style+' fence coverage');assert.ok(rows.some(r=>r.kind==='fence'&&[3,6,9,12].includes(r.mask)),'corner fixture');}
