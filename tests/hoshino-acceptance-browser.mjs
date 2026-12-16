import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import '../hoshino-navigation.js';
import '../hoshino-atlas.js';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1');
const out='hoshino-acceptance';
await mkdir(out,{recursive:true});
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const blueprint=JSON.parse(await readFile(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const connectorSource=JSON.parse(await readFile(new URL('../data/hoshino-world-connectors.json',import.meta.url),'utf8'));
await import('../hoshino-settlement-design.js');
const expectedSettlements=JSON.parse(JSON.stringify(blueprint));
const settlementDesigns=globalThis.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(expectedSettlements);
assert.equal(settlementDesigns.length,14);
await import('../hoshino-opening-design.js');
const openingDesigns=globalThis.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(expectedSettlements);
assert.equal(openingDesigns.length,14);
const settlementIds=new Set(settlementDesigns.map(q=>q.id));
const home=blueprint.region.places.find(p=>p.type==='start');
const village=blueprint.region.places.find(p=>p.name==='Village');
// Expected relief atlas, rendered in Node from unmodified authored geography.
// Chromium renders the loaded runtime separately. The atlas unit suite checks
// fog, discovery, marker coordinates, route geometry and relief art.
const authoredAtlas=globalThis.CRITTERS_HOSHINO_ATLAS.create(blueprint,
 {cellSize:blueprint.tileScale,cell:(x,y)=>({terrain:blueprint.region.terrain[y*blueprint.region.w+x]})},
 {links:()=>[],buildingLinks:()=>[]},{portals:()=>[]});
let authoredAtlasPixels;
const atlasCanvas={getContext:()=>({
 createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
 putImageData:image=>{authoredAtlasPixels=image.data.slice();}
})};
authoredAtlas.draw(atlasCanvas,{hoshinoAtlas:{cells:Object.fromEntries(blueprint.region.terrain.map((_,i)=>[i,true]))}});
assert.equal(authoredAtlasPixels.length,blueprint.region.w*blueprint.region.h*36);
const authoredAtlasBase64=Buffer.from(authoredAtlasPixels).toString('base64');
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

 recoveryFixture:id=>{
  const {nav,blueprint,terrain,settlements,surface,population}=hoshinoRuntime,cap=hoshinoCapabilities(),m=nav.mapDetail(id);
  // Separate navigator: inspecting recovery must not move the active player.
  // Yard/woodland migration precedes opening-layout recovery on overlapping cells.
  const scratch=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,nav.position(),{surface});
  scratch.setActorProvider(map=>population.actors(map));
  const fixtures=new Map();
  for(const k of m.openingRecovery||[]){
   const [x,y]=k.split(',').map(Number),p={map:id,x,y};
   if(nav.valid(p,cap))continue;
   let expected=null,kind='opening';
   if(window.CRITTERS_WORLD_EDITS?.recoverEntrance?.(scratch,p,cap)){expected=scratch.position();kind='entrance';}
   else if(scratch.recoverResidentialYard(p,cap)){expected=scratch.position();kind='yard';}
   else if(scratch.recoverHinodeSpatial?.(p,cap)){expected=scratch.position();kind='spatial';}
   else expected=window.CRITTERS_HOSHINO_OPENING_DESIGN.recover(scratch,p,cap);
   if(expected&&!fixtures.has(kind))fixtures.set(kind,{position:p,expected,kind});
  }
  return [...fixtures.values()];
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
 // Independently rebuild the expected approved geometry from the checked-in
 // source and connectors, not from the live player's runtime or its maps.
 referenceGeometry:async({source,connectors})=>{
  const {blueprint}=configureHoshinoRuntime(source),W=window.CRITTERS_WORLD_EDITS,town=window.CRITTERS_TOWN_ART,design=window.CRITTERS_HOSHINO_SETTLEMENT_DESIGN,decor=window.CRITTERS_DECOR_BENCHMARK,yards=window.CRITTERS_RESIDENTIAL_YARDS,composition=window.CRITTERS_SETTLEMENT_COMPOSITION;
  design.apply(blueprint);window.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(blueprint);alignHoshinoBuildingThresholds(blueprint);await town.prepareCollision(blueprint);
  const terrain=window.CRITTERS_HOSHINO_TERRAIN.create(blueprint),settlements=window.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain),layout=window.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,terrain,settlements),surface=window.CRITTERS_HOSHINO_WORLD_SURFACE.create(terrain,layout,connectors),create=()=>window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
  design.refineBoundaries(blueprint,layout.connections(),surface);window.CRITTERS_NPC_SCENES.apply(blueprint,surface);window.CRITTERS_NPC_DECOR_SCENES.apply(blueprint,surface,decor,window.CRITTERS_SETTLEMENT_DECOR);
  if(!await window.HoshinoFences.load())throw Error('Approved reference fence atlases unavailable');
  const before=create();yards.apply(blueprint,before,composition,{surface,connectors:layout.connections(),legacyCells:(map,m)=>[...(map==='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31'?decor.villagePlan(m):window.CRITTERS_SETTLEMENT_DECOR.plan(map,m)).keys()]});
  if(!await decor.loadArt(yards.landscapeIds()))throw Error('Approved reference landscape art unavailable');
  yards.landscape(blueprint,before,composition,{surface,connectors:layout.connections()},decor.ready);window.CRITTERS_HINODE_SPATIAL.apply(blueprint,create,surface,yards.caps);
  const layers=await W.load(),editNav=create();
  W.applyPhysical(layers,{surface,nav:editNav,blueprint,terrain,visualKind:raw=>hoshinoVisualKind(hoshinoProjectedVisualTile({nav:editNav,surface},raw)),habitatRule:hoshinoHabitatRule});
  await W.applyEntrances(layers,{blueprint,terrain,settlements,surface,layout,createNav:window.CRITTERS_HOSHINO_NAVIGATION.create,town});
  const nav=create(),published=new Set(layers.history.flatMap(b=>[...b.scenery,...(b.terrain||[]),...(b.encounters||[]),...(b.construction||[]),...(b.objects||[]),...(b.rules||[]),...(b.layered||[]),...(b.entrances||[])].map(r=>r.map)));
  return Object.fromEntries(Object.entries(blueprint.details).flatMap(([id,m])=>[id,...m.places.filter(p=>p.interior).map(p=>'interior:'+p.id)]).map(id=>{const m=nav.mapDetail(id);return [id,{w:m.w,h:m.h,terrain:m.terrain,footprints:nav.footprints(id),places:(m.places||[]).map(({id,type,name,x,y,w,h})=>({id,type,name,x,y,w,h})),interactive:(m.interactive||[]).map(({id,type,x,y})=>({id,type,x,y})),published:published.has(id)}]}));
 },
 atlasImage:()=>{const {atlas,blueprint}=hoshinoRuntime,canvas=document.createElement('canvas'),cells={};for(let i=0;i<blueprint.region.w*blueprint.region.h;i++)cells[i]=true;atlas.draw(canvas,{hoshinoAtlas:{cells}});return canvas.toDataURL()},
 viewport:()=>({w:C.width,h:C.height,tile:S,position:hoshinoRuntime.nav.position(),camera:worldCamera.viewport(C.width,C.height)}),
 projectedReference:()=>{
  const {nav,surface}=hoshinoRuntime,p=nav.position(),world=surface.project(p);
  if(!world)return null;
  const {zoom,vw:w,vh:h,ox,oy}=worldCamera.centered(C.width,C.height,world.x,world.y),cells=[];
  for(let y=Math.floor(oy/S);y<Math.ceil((oy+h)/S);y++)for(let x=Math.floor(ox/S);x<Math.ceil((ox+w)/S);x++){
   const sample=surface.sample(x,y);if(!sample?.tile)continue;
   const q=sample.position,t=sample.tile,e=typeof t==='object'?t:nav.mapDetail(q.map)?.elevation?.[q.x+','+q.y];
   cells.push({x,y,map:q.map,kind:hoshinoVisualKind(t),elevation:hoshinoElevationKind(e),direction:e?.direction||null,pier:!!surface.localOverride(q.map,q.x,q.y)?.pier});
  }
  return {world,zoom,ox,oy,cells};
 },
 routeFixtures:()=>{
  const {nav,terrain,layout,surface,blueprint}=hoshinoRuntime,cap=hoshinoCapabilities(),r=blueprint.region;
  const best=new Map(),caves=new Map(terrain.caves().map(c=>[c.id,c])),routes=new Map(r.routes.map(q=>[q.id,q]));
  for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
   const cell=terrain.cell(x,y);if(!cell.routeIds.length)continue;
   const chunk=terrain.chunk(x,y);
   const count=a=>Array.from(a).filter(Boolean).length;
   for(const id of cell.routeIds){
    const route=routes.get(id),score=count(chunk.borders)/100+count(chunk.landGrass)/70+count(chunk.ledges)/3+(cell.elevationKind==='stairs'?3:0)+(cell.routeIds.length===1?2:0);
    if(best.has(id)&&best.get(id).score>=score)continue;
    let position=null,world=null;
    for(const [dx,dy] of [[0,0],[0,4],[4,0],[0,-4],[-4,0],[5,5],[-5,-5],[-5,5],[5,-5],...Array.from({length:625},(_,i)=>[i%25-12,Math.floor(i/25)-12])]){
     const wx=x*25+12+dx,wy=y*25+12+dy,p=layout.locate(wx,wy);
     if(!p||!nav.valid(p,cap))continue;
     const q=surface.regionalTile(wx,wy);
     if(route.type==='water'&&(p.map!=='region'||q.terrain!=='water'||q.overlay))continue;
     if(route.type==='bridge'&&(p.map!=='region'||q.overlay!=='bridge'))continue;
     position=p;world={x:wx,y:wy};break;
    }
    if(position)best.set(id,{position,world,score});
   }
  }
  return r.routes.map(route=>{
   const cave=caves.get(route.id);
   if(cave){
    const links=nav.links().filter(q=>q.kind==='cave'&&q.routeId===route.id);
    const link=links.find(q=>nav.valid({map:q.detailId,...q.local},cap));
    if(!link)return {id:route.id,name:route.name,type:route.type,error:'No authorized cave fixture'};
    const m=nav.mapDetail(link.detailId),start={map:link.detailId,...link.local},queue=[start],seen=new Set([start.x+','+start.y]);let position=start,score=-1;
    for(let i=0;i<queue.length;i++){
     const p=queue[i];let walls=0,rocks=0;
     for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      const tile=m.terrain[(p.y+dy)*m.w+p.x+dx];walls+=tile==='cavewall';rocks+=tile==='rock';
     }
     const value=rocks*3+Math.min(walls,30)/10;
     if(m.terrain[p.y*m.w+p.x]==='cavefloor'&&value>score){score=value;position=p;}
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const q={map:p.map,x:p.x+dx,y:p.y+dy},key=q.x+','+q.y;
      if(seen.has(key)||!nav.valid(q,cap)||!nav.localElevationStep(p.map,p.x,p.y,q.x,q.y))continue;
      seen.add(key);queue.push(q);
     }
    }
    return {id:route.id,name:route.name,type:route.type,position,portals:links.map(q=>q.local)};
   }
   const chosen=best.get(route.id);
   return {id:route.id,name:route.name,type:route.type,...(chosen||{error:'No authorized route fixture'})};
  });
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
function assertTerrain(m,expected,reference){
 assert.ok(reference,m.id+' missing independently rebuilt approved reference');
 assert.deepEqual(m.terrain,reference.terrain,m.id+' approved native surface design');
 if(settlementIds.has(m.id)||reference.published)return;
 const caveEdits={
  '9fcb15a5-8bc7-4ad8-98db-bfdec6d89161':[[4,11],[8,13],[10,4],[21,4],[28,7],[28,13],[13,18],[13,21],[21,21]],
  '6fd3c61d-6659-4909-9f42-4fd8a9f1fd2a':[[14,7],[14,6],[15,7],[27,11],[28,11],[27,12],[11,18],[12,18],[13,4],[15,5],[28,4],[42,8],[16,16],[30,22]],
  'e8563eb6-01cf-491d-b53d-8d1b0ebc4d49':[[15,9],[16,9],[15,10],[29,10],[30,10],[30,9],[12,21],[13,21],[13,20],[3,3],[16,4],[41,8],[46,10],[16,17],[31,24],[44,28]],
  'd57232e4-24e8-4b92-9558-5d0166c148dc':[[16,10],[17,10],[17,9],[18,9],[22,14],[23,14],[23,15],[23,16],[15,22],[14,22],[14,21],[28,22],[29,22],[29,21],[4,3],[16,4],[35,7],[39,9],[15,19],[26,20],[42,27]],
  'b275abc7-4b95-4c59-9573-4707245ff48a':[[17,12],[18,12],[18,11],[19,11],[25,17],[26,17],[26,18],[26,19],[17,23],[16,23],[16,22],[31,24],[32,24],[32,25],[4,4],[17,5],[44,8],[49,10],[17,20],[30,21],[47,30]],
  'b0cb12dd-9c65-48f2-9cbe-726b4089efef':[[14,4],[15,4],[15,5],[15,6],[17,10],[16,10],[16,11],[21,12],[22,12],[22,11],[14,15],[13,15],[13,16],[25,20],[24,20],[24,21],[8,23],[9,23],[3,5],[16,3],[29,4],[12,10],[23,14],[12,21],[35,23]],
  '0fafa04f-0760-4d05-ab72-7b86e132c57a':[[12,8],[13,8],[13,9],[14,9],[20,13],[19,13],[19,12],[38,6],[39,6],[39,7],[45,10],[44,10],[44,9],[30,20],[31,20],[31,21],[40,23],[40,22],[11,23],[11,24],[12,24],[6,26],[7,26],[7,25],[15,5],[12,15],[20,7],[38,11],[45,4],[30,17],[41,24],[6,23],[17,27]]
 };
 const allowed=new Set((caveEdits[m.id]||[]).map(p=>p.join(',')));
 if(!allowed.size&&expected.kind!=='cave')return;
 const reserved=new Set([...(expected.interactive||[]),...(expected.npcs||[]),...(expected.gates||[]),...(expected.npcs||[]).flatMap(n=>n.patrol||[])].map(p=>p.x+','+p.y));
 assert.equal(m.terrain.length,expected.terrain.length,m.id);
 let changed=0;
 for(let i=0;i<m.terrain.length;i++){
  const before=expected.terrain[i],after=m.terrain[i];if(before===after)continue;
  const x=i%m.w,y=Math.floor(i/m.w),k=x+','+y;
  assert.ok(allowed.has(k)&&!reserved.has(k)&&!expected.encounters?.[k]&&!expected.encounterConfig?.[k]&&!expected.restrictions?.[k]&&!expected.elevation?.[k],m.id+' unauthorized terrain edit '+k);
  assert.ok(m.id==='9fcb15a5-8bc7-4ad8-98db-bfdec6d89161'?before==='cavefloor'&&after==='rock':before==='cavewall'&&['rock','cavefloor'].includes(after),m.id+' invalid cave material '+k);
  changed++;
 }
 if(allowed.size)assert.ok(changed>0,m.id+' missing cave redesign');
 return changed;
}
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
   const approvedReference=await page.evaluate(({source,connectors})=>window.hoshinoAcceptance.referenceGeometry({source,connectors}),{source:blueprint,connectors:connectorSource});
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
    assert(Math.abs(vp.camera.vw/vp.tile-15)<1e-6,'portrait camera shows fifteen horizontal tiles');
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
       const c=document.querySelector('canvas');c.width=vp.w;c.height=vp.h;c.style.width='100vw';c.style.height='auto';const g=c.getContext('2d'),S=vp.tile,zoom=vp.camera.zoom,w=vp.camera.vw,h=vp.camera.vh,ox=Math.round((vp.position.x*S+S/2-w/2)*zoom)/zoom,oy=Math.round((vp.position.y*S+S/2-h/2)*zoom)/zoom;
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
   // Full route evidence is independent of the native opening assertions.
   // These are advanced save fixtures, not claims of a completed playthrough.
   const fresh=await stored();
   const advanced={...fresh,badges:8,cut:true,starter:'Water',introComplete:true,hoshinoRivalCompleted:true,rivalPassed:true,inventory:{...fresh.inventory,Saddle:1},party:[{speciesId:'cr-001-starter-water-1',type:'Water',name:'Drizzlet',level:5,hp:30,maxHp:30}],homestead:{...fresh.homestead,owned:true}};
   const restoreFixture=async fixture=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await page.evaluate(v=>localStorage.setItem('critters-v1',JSON.stringify(v)),fixture);
    await page.locator('#continue').tap();
    await page.waitForFunction(()=>window.hoshinoAcceptance?.ready(),null,{timeout:30000});
   };
   row.settlementReview=[];row.seamReview=[];
   // Use actual runtime building links and seam coordinates, including layouts
   // with no relocated buildings. Capture failures individually.
   await restoreFixture(advanced);
   const buildingLinks=(await page.evaluate(()=>window.hoshinoAcceptance.links())).buildings;
   for(const settlement of openingDesigns){
    const entry={id:settlement.id,name:settlement.name,option:settlement.option,visualReview:'pending inspection'};
    row.settlementReview.push(entry);
    try{
     const links=buildingLinks.filter(l=>l.a.map===settlement.id);
     const link=links.find(l=>['gym','center','lab','public'].includes(l.buildingType))||links[0];
     assert.ok(link,settlement.name+' missing building');
     const position=link.a;
     await restoreFixture({...advanced,hoshinoPosition:position});
     assert.deepEqual((await state()).pos,position);
     const name='approved-'+settlement.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
     const view=await shot(name);
     const canvas=await page.locator('#world').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();for(let i=0;i<d.length;i+=400)colors.add(d.slice(i,i+3).join(','));return {w:c.width,h:c.height,colors:colors.size};});
     assert.ok(canvas.w>0&&canvas.h>0&&canvas.colors>3);assert.ok(view?.world);
     Object.assign(entry,{position,building:link.name,image:device+'-'+name+'-game.png',canvas,capture:'pass'});
    }catch(e){entry.capture='fail';entry.error=e.message;}
   }
   await writeFile(out+'/'+device+'-approved-settlements.json',JSON.stringify(row.settlementReview,null,2)+'\n');
   await restoreFixture(advanced);
   const seamIds=(await page.evaluate(()=>window.hoshinoAcceptance.links())).portals.filter(l=>l.kind==='settlement').map(l=>l.id);
   for(const id of seamIds){
    const entry={id,visualReview:'pending inspection'};row.seamReview.push(entry);
    try{
     const seam=await page.evaluate(id=>window.hoshinoAcceptance.seam(id),id);assert.ok(seam,'Missing authorized seam '+id);
     await restoreFixture({...advanced,hoshinoPosition:seam.from});
     assert.deepEqual((await state()).pos,seam.from);
     const before=await shot('approved-seam-'+id);
     await page.keyboard.down(seam.key);
     try{await page.waitForFunction(()=>window.hoshinoAcceptance.state().pos.map==='region',null,{timeout:3000,polling:20});}finally{await page.keyboard.up(seam.key);}
     const after=(await state()).pos;
     assert.equal(after.map,'region');assert.ok(Math.abs(after.x-seam.arrival.x)+Math.abs(after.y-seam.arrival.y)<=2,'Unexpected seam displacement');
     assert.ok(!(await state()).busy,'Outdoor seam must not start a transition');
     assert.ok(before?.world);
     Object.assign(entry,{from:seam.from,arrival:after,image:device+'-approved-seam-'+id+'-game.png',capture:'pass'});
    }catch(e){entry.capture='fail';entry.error=e.message;}
   }
   await writeFile(out+'/'+device+'-approved-seams.json',JSON.stringify(row.seamReview,null,2)+'\n');
   row.routeReview=[];
   try{
    await restoreFixture(advanced);
    row.openingSettlementReview=[];
    for(const settlement of openingDesigns.filter(q=>q.recovery>0)){
     const map=approvedReference[settlement.id];
     const targets=[...map.places.filter(p=>['lab','gym','shop'].includes(p.type)).slice(0,2),...map.places.filter(p=>settlement.moves.some(m=>m.id===p.id)).slice(0,2)];
     for(const building of targets){
      const door=map.interactive.find(o=>o.type==='door'&&o.x>=building.x&&o.x<building.x+building.w&&o.y>=building.y&&o.y<=building.y+building.h);
      assert.ok(door,building.name);
      const position={map:settlement.id,x:door.x,y:door.y};
      await restoreFixture({...advanced,hoshinoPosition:position});
      assert.deepEqual((await state()).pos,position,building.name+' exact restore');
      const name='settlement-'+settlement.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+building.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
      await shot(name);
      row.openingSettlementReview.push({settlement:settlement.name,building:building.name,position,image:device+'-'+name+'-game.png',capture:'pass',visualReview:'pending'});
     }
     const recoveryFixtures=await page.evaluate(id=>window.hoshinoAcceptance.recoveryFixture(id),settlement.id);
     assert.ok(recoveryFixtures.length,settlement.name+' missing genuinely obstructed recovery fixture');
     for(const fixture of recoveryFixtures){
      const oldPosition=fixture.position;
      await restoreFixture({...advanced,hoshinoPosition:oldPosition});
      const recovered=(await state()).pos;
      assert.deepEqual(recovered,fixture.expected,settlement.name+' '+fixture.kind+' recovery from '+JSON.stringify(oldPosition));
      assert.equal(recovered.map,settlement.id);assert.notDeepEqual(recovered,oldPosition);
      row.openingSettlementReview.push({settlement:settlement.name,kind:fixture.kind,oldPosition,recovered,recovery:'pass'});
     }
    }
    await writeFile(out+'/'+device+'-opening-settlements.json',JSON.stringify(row.openingSettlementReview,null,2)+'\n');
    await restoreFixture(advanced);
    const fixtures=await page.evaluate(()=>window.hoshinoAcceptance.routeFixtures());
    assert.equal(fixtures.length,66);
    assert.deepEqual(fixtures.map(f=>f.id),blueprint.region.routes.map(f=>f.id));
    for(const [index,f] of fixtures.entries()){
     const entry={...f,visualReview:'pending human inspection'};row.routeReview.push(entry);
     try{
      assert.ok(f.position,f.error||f.name);
      await restoreFixture({...advanced,hoshinoPosition:f.position});
      assert.deepEqual((await state()).pos,f.position,'Route fixture restore '+f.name);
      const name='review-'+String(index+1).padStart(2,'0')+'-'+f.name.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-');
      const view=await shot(name);
      const canvas=await page.locator('#world').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();for(let i=0;i<d.length;i+=400)colors.add(d.slice(i,i+3).join(','));return {w:c.width,h:c.height,colors:colors.size};});
      assert.ok(canvas.w>0&&canvas.h>0&&canvas.colors>3,'Blank route canvas '+f.name);
      if(f.world)assert.deepEqual(view?.world,f.world,'Route must project to authored cell');
      entry.capture='pass';entry.image=device+'-'+name+'-game.png';entry.canvas=canvas;
     }catch(e){entry.capture='fail';entry.error=e.message;console.error(device,f.name,e.message);}
    }
   }catch(e){row.routeReviewError=e.message;console.error(device,'route review',e.message);}
   finally{
    await writeFile(out+'/'+device+'-route-review.json',JSON.stringify(row.routeReview,null,2)+'\n');
    await restoreFixture(fresh);
    await dialogue();await waitReady();
   }
   await shot('home');
   await page.locator('#index2').tap();
   await page.locator('[data-index-section="map"][aria-pressed="true"]').waitFor();
   assert.deepEqual(await page.locator('[data-index-section]').evaluateAll(nodes=>nodes.map(n=>n.dataset.indexSection)),['map','clock','tools']);
   const atlasBoard=page.locator('#regionMapBoard'),atlasScroll=page.locator('#regionMapScroll');
   assert.equal(await page.locator('#atlasScale,#atlasLocate,.atlasControls,.regionMapLegend,.atlasHint').count(),0);
   assert.equal(await page.locator('#atlasOverview,#atlasZoomIn,#atlasZoomOut').count(),0);
   const overview=await atlasScroll.evaluate(el=>({w:el.clientWidth,h:el.clientHeight,sw:el.scrollWidth,sh:el.scrollHeight}));
   assert.ok(overview.sw<=overview.w+2&&overview.sh<=overview.h+2,'Full Hoshino overview must fit');
   const canvas=await page.locator('#regionAtlasCanvas').evaluate(c=>({w:c.width,h:c.height}));
   assert.deepEqual(canvas,{w:600,h:600});
   await page.screenshot({path:out+'/'+device+'-index-atlas-overview.png'});
   await atlasScroll.scrollIntoViewIfNeeded();
   const box=await atlasScroll.boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2;
   const cdp=await page.context().newCDPSession(page);
   const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
   const pinch=async(from,to)=>{
    await touch('touchStart',[[cx-from,cy,1],[cx+from,cy,2]]);
    for(let i=1;i<=8;i++){const d=from+(to-from)*i/8;await touch('touchMove',[[cx-d,cy,1],[cx+d,cy,2]]);}
    await touch('touchEnd',[]);
   };
   assert.equal(await page.locator('.regionMapLocationList').count(),0);
   assert.equal(await atlasBoard.locator('.regionMapPin.fogged,[data-atlas-kind="water"],[data-atlas-kind="bridge"]').count(),0);
   assert.ok(await atlasBoard.locator('.regionMapPin.discovered').count()>0);
   assert.equal(await atlasBoard.locator('[data-atlas-kind="start"]').count(),0);
   const hinodePin=atlasBoard.locator('[data-map-place="0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31"]');
   await hinodePin.tap();
   assert.equal(await atlasBoard.locator('#atlasSelection .atlasSelectionName').innerText(),'Hinode Village');
   assert.equal(await atlasBoard.locator('#atlasSelection #regionMapConfirm').innerText(),'Fast Travel');
   assert.equal(await page.locator('.regionMapTravel').count(),0);
   const blank=await atlasBoard.evaluate(el=>{const r=el.getBoundingClientRect();for(let y=8;y<r.height;y+=12)for(let x=8;x<r.width;x+=12){const n=document.elementFromPoint(r.left+x,r.top+y);if(n===el||n?.id==='regionAtlasCanvas')return {x:r.left+x,y:r.top+y};}return null;});
   assert.ok(blank,'Map has a tappable background');
   await page.touchscreen.tap(blank.x,blank.y);
   assert.equal(await atlasBoard.locator('#atlasSelection').count(),0);
   assert.equal(await atlasBoard.locator('.regionMapPin.picked').count(),0);
   const discoveredPins=await atlasBoard.locator('[data-map-place]').evaluateAll(nodes=>nodes.map(n=>n.dataset.mapPlace));
   assert.equal(await atlasBoard.getAttribute('data-marker-detail'),'overview');
   const fitWidth=await atlasBoard.evaluate(el=>el.offsetWidth);
   await pinch(18,Math.min(95,box.width*.38));
   await page.waitForFunction(w=>document.querySelector('#regionMapBoard').offsetWidth>w*2,fitWidth);
   await page.waitForFunction(()=>document.querySelector('#regionMapBoard').dataset.markerDetail==='routes');
   assert.deepEqual(await atlasBoard.locator('[data-map-place]').evaluateAll(nodes=>nodes.map(n=>n.dataset.mapPlace)),discoveredPins,'Zoom must not expose undiscovered pins');
   assert.equal(await atlasBoard.locator('#atlasSelection').count(),0,'Pinch must not select a destination');
   const beforePan=await atlasScroll.evaluate(el=>({x:el.scrollLeft,y:el.scrollTop}));
   await touch('touchStart',[[cx,cy,1]]);
   await touch('touchMove',[[cx-35,cy-40,1]]);
   await touch('touchEnd',[]);
   const afterPan=await atlasScroll.evaluate(el=>({x:el.scrollLeft,y:el.scrollTop}));
   assert.ok(afterPan.x>beforePan.x&&afterPan.y>beforePan.y,'One-finger drag pans both axes');
   assert.equal(await atlasBoard.locator('#atlasSelection').count(),0,'Pan must not select a destination');
   await atlasScroll.scrollIntoViewIfNeeded();
   await pinch(Math.min(95,box.width*.38),8);
   await page.waitForFunction(w=>document.querySelector('#regionMapBoard').offsetWidth<=w+2,fitWidth);
   await cdp.detach();
   assert.ok(await atlasBoard.evaluate(el=>el.offsetWidth)<=fitWidth+2,'Pinch inward restores full overview');
   const assertIndexFits=async()=>{
    const fit=await page.evaluate(()=>{
     const shell=document.querySelector('#shade .watchShell'),modal=shell.closest('.modal'),screen=shell.querySelector('.watchScreen'),stage=screen.querySelector('.indexPageStage'),active=stage?.querySelector('.indexContentPage:not([hidden])'),r=shell.getBoundingClientRect();
     return {shell:r.top>=-1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1,modal:modal.scrollHeight<=modal.clientHeight+2,screen:screen.scrollHeight<=screen.clientHeight+2,active:!active||active.scrollHeight<=stage.clientHeight+2};
    });
    assert.deepEqual(fit,{shell:true,modal:true,screen:true,active:true},'Index screen must fit without vertical scrolling');
   };
   await assertIndexFits();
   await page.locator('[data-index-section="clock"]').tap();
   assert.equal(await page.locator('.watchClock').count(),1);
   assert.equal(await page.locator('.indexPartyDetail').count(),0);
   await assertIndexFits();
   assert.equal(await page.locator('.watchPosition .watchTime').count(),0);
   const moduleColors=await page.locator('.watchPosition.isModule').evaluateAll(nodes=>nodes.map(el=>{
    const rgb=getComputedStyle(el).borderTopColor.match(/\d+/g).map(Number);
    return rgb[0]>rgb[1]+30&&rgb[0]>rgb[2]+30;
   }));
   assert.deepEqual(moduleColors,[true,true,true,true],'All module sockets must have red borders');
   const emptySlots=page.locator('.watchPosition.emptySlot');
   assert.ok(await emptySlots.count()>0);
   for(const slot of await emptySlots.all()){
    assert.ok(await slot.isDisabled());
    const rect=await slot.boundingBox();assert.ok(rect);
    await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
    assert.equal(await page.locator('.watchClock').count(),1);
    assert.equal(await page.locator('.indexPartyDetail').count(),0);
   }
   await assertIndexFits();
   await page.locator('[data-index-section="tools"]').tap();
   assert.deepEqual(await page.locator('[data-index-tool]').evaluateAll(nodes=>nodes.map(n=>n.dataset.indexTool)),['beam','modules','designs']);
   for(const category of ['beam','modules','designs']){
    await page.locator('[data-index-tool="'+category+'"]').tap();
    await assertIndexFits();
    if(category==='beam'){
     const text=await page.locator('.indexPageStage').textContent();
     for(const label of ['Capture Beam','Equipped hand item','Vegetation Cutter'])assert.ok(text.includes(label),label+' remains in combined tools tab');
    }
    if(category==='designs'){
     assert.equal(await page.locator('.indexWatchCard:visible').count(),5,'Every design must be on one visible page');
     assert.equal(await page.locator('.indexPageControls').isVisible(),false,'Designs require no pagination');
     await page.screenshot({path:out+'/'+device+'-compact-watch-designs.png'});
    }
    const next=page.locator('.indexPageControls button').last();
    for(let i=0;i<30&&await next.isVisible()&&await next.isEnabled();i++){await next.tap();await assertIndexFits();}
   }
   await page.locator('[data-watch-tab="player"]').tap();await assertIndexFits();
   await page.locator('[data-watch-tab="settings"]').tap();await assertIndexFits();
   await page.locator('[data-watch-tab="encyclopedia"]').tap();await assertIndexFits();
   assert.equal(await page.locator('.speciesIdentity').count(),0);
   const nextCatalog=page.locator('#critterNext');
   for(let i=0;i<8&&!await page.locator('.speciesTile:visible').count()&&await nextCatalog.isEnabled();i++)await nextCatalog.tap();
   const tile=page.locator('.speciesTile:visible').first();await tile.tap();
   assert.equal(await page.locator('.speciesGrid').count(),0);
   assert.equal(await page.locator('#critterSearch').count(),0);
   await assertIndexFits();await page.locator('#critterBack').tap();
   assert.ok(await page.locator('.speciesTile:visible').count()>0,'Catalog page is restored');
   await page.locator('#watchClose').tap();await waitReady();row.steps.push('Index atlas and fixed viewport, separate Critter details, paginated screens and categorized tools');
   const g=await page.evaluate(()=>window.hoshinoAcceptance.geometry());
   assert.deepEqual(g.regional,blueprint.region.terrain);
   assert.deepEqual(g.bounds,{w:200,h:200});assert.equal(g.maps.length,136);
   for(const m of g.maps){const expected=sourceMap(m.id);assert.ok(expected,m.id);assert.equal(m.w,expected.w);assert.equal(m.h,expected.h);assertTerrain(m,expected,approvedReference[m.id]);assert.deepEqual(m.footprints,approvedReference[m.id].footprints,m.id+' approved native footprints');}
   row.steps.push('40000 regional cells and 136 local maps audited against independently rebuilt approved geometry, immutable batch layers and allowed cave redesigns');
   const data=await page.evaluate(()=>window.hoshinoAcceptance.atlasImage());
   await writeFile(out+'/'+device+'-atlas-full-discovery-fixture.png',Buffer.from(data.split(',')[1],'base64'));
   const reference=await page.evaluate(async({width,height,expected,actual})=>{
    const c=document.createElement('canvas');c.width=width;c.height=height;const g=c.getContext('2d');
    const bytes=Uint8ClampedArray.from(atob(expected),v=>v.charCodeAt(0));
    g.putImageData(new ImageData(bytes,width,height),0,0);
    const im=new Image();im.src=actual;await im.decode();
    if(im.naturalWidth!==width||im.naturalHeight!==height)throw Error('Atlas raster dimensions changed');
    const other=document.createElement('canvas');other.width=width;other.height=height;const o=other.getContext('2d');o.drawImage(im,0,0);
    const b=o.getImageData(0,0,width,height).data;
    let mismatch=0;for(let i=0;i<bytes.length;i+=4)if(bytes[i]!==b[i]||bytes[i+1]!==b[i+1]||bytes[i+2]!==b[i+2]||bytes[i+3]!==b[i+3])mismatch++;
    return {png:c.toDataURL(),mismatch};
   },{width:atlasCanvas.width,height:atlasCanvas.height,expected:authoredAtlasBase64,actual:data});
   await writeFile(out+'/'+device+'-atlas-source-reference.png',Buffer.from(reference.png.split(',')[1],'base64'));
   assert.equal(reference.mismatch,0,'Authored relief atlas differs from runtime raster');row.steps.push('source-derived relief atlas and runtime atlas pixel comparison');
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
   await waitReady();await page.locator('#index2').tap();
   await page.locator('[data-index-section="clock"]').tap();
   const filledPartySlot=page.locator('.watchPosition.filled:not(.isModule)').first();
   assert.ok(await filledPartySlot.count());
   const spriteSpace=await filledPartySlot.evaluate(el=>{const icon=el.querySelector('.watchTinyIcon');return {width:icon.offsetWidth/el.clientWidth,height:icon.offsetHeight/el.clientHeight};});
   assert.ok(spriteSpace.width>=.96&&spriteSpace.height>=.96,'Party artwork fills the larger slot area');
   assert.equal(await filledPartySlot.getAttribute('data-critter-type'),'Water');
   const slotColor=await filledPartySlot.evaluate(el=>getComputedStyle(el).getPropertyValue('--critter-color').trim());
   assert.ok(slotColor);
   await assertIndexFits();
   await page.screenshot({path:out+'/'+device+'-type-colored-party-index.png'});
   await filledPartySlot.tap();
   const waterBadge=page.locator('.indexPartyDetail .critterTypeBadge[data-type="Water"]');
   assert.equal(await waterBadge.textContent(),'Water');
   assert.equal(await waterBadge.evaluate(el=>getComputedStyle(el).getPropertyValue('--critter-color').trim()),slotColor);
   await page.screenshot({path:out+'/'+device+'-type-colored-critter-details.png'});
   assert.equal(await page.locator('.watchClock').count(),0);
   assert.ok(await page.locator('.indexPartyDetail:visible').count()>0);
   const detailText=await page.locator('.indexPageStage').textContent();
   assert.doesNotMatch(detailText,/Individual Values|Training EVs|legacy genetics|\bIVs?\b|\bEVs?\b/i);
   assert.match(detailText,/Current stats/);
   await assertIndexFits();await page.locator('#indexPartyBack').tap();
   assert.equal(await page.locator('.watchClock').count(),1);
   await page.locator('#watchClose').tap();await waitReady();
   row.steps.push('Unnumbered larger party artwork and occupied-only slot selection');
   await transition(lab.b,lab.a);
   await assertTutorialGate();await dialogue();
   row.steps.push('post-starter gate blocked');
   const rival=await page.evaluate(()=>window.hoshinoAcceptance.actor('Rival'));
   await walk({x:rival.x,y:rival.y+1});await face('ArrowUp');await use();await dialogue();
   await page.locator('#menuBattle').waitFor({timeout:30000});
   const battleCards=page.locator('.combatCard');
   assert.ok(await battleCards.count()>=2);
   for(const card of await battleCards.all()){
    assert.ok(await card.locator('.combatCardHead + .critterTypeLabels .critterTypeBadge').count()>=1);
    assert.doesNotMatch(await card.locator('.combatCardHead strong').textContent(),/^(RK|WA|EL|GR|BE|FL|VE|FI|IC|GH|SH|PS|FG|DR|PR|NO|ST|GD) /);
   }
   await page.screenshot({path:out+'/'+device+'-type-colored-battle.png'});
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
   assert.deepEqual(errors,[]);assert.ok(row.settlementReview.length===14&&row.settlementReview.every(r=>r.capture==='pass'),'All 14 approved settlement captures must pass');assert.ok(row.seamReview.length===30&&row.seamReview.every(r=>r.capture==='pass'),'All 30 native seam crossings must pass');assert.ok(!row.routeReviewError&&row.routeReview.length===66&&row.routeReview.every(r=>r.capture==='pass'),'All 66 route evidence captures must pass');row.status='pass';
  }catch(e){row.status='fail';row.error=e.stack||e.message;await page.screenshot({path:out+'/'+device+'-failure.png'}).catch(()=>{});console.error(device,row.error);}
  finally{row.errors=errors;await context.close();}
 }
}finally{await browser.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');}
assert.ok(report.every(r=>r.status==='pass'),'One or more mobile acceptance profiles failed');
