import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-navigation.js';
import '../hoshino-population.js';
import '../hoshino-atlas.js';
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true};
function fixture(){
 const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(blueprint),settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain),home=blueprint.region.places.find(p=>p.type==='start'),nav=globalThis.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:home.id,x:8,y:6});
 globalThis.CRITTERS_HOSHINO_POPULATION.create(blueprint,nav,terrain);
 return {nav,terrain,atlas:globalThis.CRITTERS_HOSHINO_ATLAS.create(blueprint,terrain,nav,settlements)};
}
test('11.14 atlas projects authored coordinates, preserves fog and discovery across serialization',()=>{
 const {atlas,nav}=fixture(),s={};atlas.record(s);
 const home=blueprint.region.places.find(p=>p.type==='start');
 assert.deepEqual(atlas.bounds(),{w:200,h:200});assert.deepEqual(atlas.point(s),{x:100*(home.x+.5)/200,y:100*(home.y+.5)/200});
 assert.ok(atlas.seenPlaces(s).some(p=>p.id===home.id));assert.ok(Object.keys(s.hoshinoAtlas.cells).length<40);
 const p={map:'region',x:24*25+12,y:90*25+12};atlas.record(s,p);
 assert.ok(atlas.seenRoutes(s).some(r=>r.name==='Route 1'));
 assert.deepEqual(atlas.seenRoutes(JSON.parse(JSON.stringify(s))),atlas.seenRoutes(s));
});
test('11.14 every authored Center requires a visit, respects tutorial and badge gates, and has a safe return-door arrival',()=>{
 const {atlas,nav}=fixture(),s={},centers=nav.buildingLinks().filter(l=>l.buildingType==='center');assert.equal(centers.length,10);
 for(const l of centers){
  assert.equal(atlas.travelTarget(s,l.a.map,cap),null);
  assert.ok(nav.restore(l.b,cap));assert.ok(atlas.unlockCenter(s));
  assert.equal(atlas.travelTarget(s,l.a.map,cap),null,'already inside');
  const origin=blueprint.region.places.find(p=>p.type==='start');assert.ok(nav.restore({map:origin.id,x:8,y:6},cap));
  const target=atlas.travelTarget(s,l.a.map,cap);assert.ok(target,l.name+' '+l.a.map);assert.equal(target.map,l.b.map);assert.ok(nav.valid(target,cap));
  assert.equal(atlas.travelTarget(s,l.a.map,{...cap,rivalBattleCompleted:false}),null);
  const zone=blueprint.region.progressionZones[blueprint.region.places.find(p=>p.id===l.a.map).x+','+blueprint.region.places.find(p=>p.id===l.a.map).y];
  if(zone)assert.equal(atlas.travelTarget(s,l.a.map,{...cap,badges:zone-1}),null);
 }
 assert.equal(Object.keys(s.hoshinoAtlas.centers).length,10);
 assert.deepEqual(JSON.parse(JSON.stringify(s)).hoshinoAtlas.centers,s.hoshinoAtlas.centers);
});
test('11.14 purchased home uses authored interior; legacy Center IDs cannot unlock Hoshino',()=>{
 const {atlas,nav}=fixture(),id=blueprint.region.places.find(p=>p.name==='Route 57 homestead').id,s={discoveredCenters:{town:true}};
 assert.equal(atlas.travelTarget(s,id,cap),null);assert.equal(atlas.travelTarget(s,'town',cap),null);
 s.homestead={owned:true};atlas.record(s);assert.equal(atlas.travelTarget(s,id,{...cap,homesteadOwned:false}),null);
 const target=atlas.travelTarget(s,id,cap);assert.ok(target);assert.ok(nav.valid(target,cap));
});
test('11.14 production Index and save paths use native atlas',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8'),index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/if\(hoshinoActive\(\)\)return indexHoshinoRegionMap\(\)/);
 assert.match(game,/hoshinoRuntime\.atlas\.unlockCenter\(s\)/);
 assert.match(game,/if\(hoshinoActive\(\)\)return fastTravelHoshino\(id\)/);
 assert.match(index,/hoshino-atlas\.js\?v=11\.14/);
});

test('atlas shows authored geography before exploration without unlocking destinations',()=>{
 const {atlas}=fixture(),state={};
 let image;
 const context={createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};},putImageData(value){image=value;}};
 const canvas={getContext:()=>context};
 atlas.draw(canvas,state);
 assert.equal(canvas.width,600);assert.equal(canvas.height,600);
 assert.equal(image.data.length,600*600*4);
 const hidden=image.data.slice();
 assert.ok(hidden.every((v,i)=>i%4!==3||v===255),'Atlas is fully opaque');
 atlas.draw(canvas,state);
 assert.deepEqual(image.data,hidden,'Repeated drawing is deterministic');
 const seen={hoshinoAtlas:{cells:Object.fromEntries(Array.from({length:40000},(_,i)=>[i,true]))}};
 atlas.draw(canvas,seen);
 assert.ok(image.data.some((v,i)=>i%4!==3&&v!==hidden[i]),'Discovery lifts subdued shading');
 assert.equal(atlas.markers(seen).length,0,'Revealing terrain does not reveal location pins');
 const revealed=image.data.slice();
 atlas.draw(canvas,state);
 assert.deepEqual(image.data,hidden,'Cached art must not retain another save’s discovery');
 // Unlike the previous 3x3 cell fills, neighboring pixels within a tile vary.
 let varied=false;
 for(let y=0;y<600&&!varied;y+=3)for(let x=0;x<597;x+=3){
  const i=(y*600+x)*4;
  if(revealed[i]!==revealed[i+4]||revealed[i+1]!==revealed[i+5]){varied=true;break;}
 }
 assert.ok(varied,'Terrain must no longer be flat square tiles');
 assert.equal(atlas.overviewPlaces().length,40);
 assert.equal(atlas.seenPlaces(state).length,0);
 for(const p of atlas.overviewPlaces())assert.equal(atlas.destination(state,p.id),null);
});

test('approved settlement names preserve planner keys and saved map IDs',()=>{
 const {atlas,nav}=fixture(),state={};
 for(const [legacy,name] of [['Village','Hinode Village'],['Town','Komorebi Town']]){
  const p=blueprint.region.places.find(q=>q.name===legacy);
  assert.ok(p);
  const portal=nav.links().find(l=>l.kind==='settlement'&&l.detailId===p.id);
  assert.ok(portal);
  const saved={map:p.id,...portal.local};
  assert.ok(nav.restore(saved,cap));
  assert.deepEqual(nav.position(),saved);
  assert.equal(nav.mapName(),name);
  atlas.record(state);
  assert.equal(atlas.place(p.id).name,name);
  assert.equal(atlas.overviewPlaces().find(q=>q.id===p.id).name,name);
  assert.equal(atlas.seenPlaces(state).find(q=>q.id===p.id).name,name);
  assert.equal(p.name,legacy);
  assert.equal(state.hoshinoAtlas.places[p.id],true);
 }
});

test('atlas markers require discovery and exclude water and bridges',()=>{
 const {atlas}=fixture(),state={};
 const initial=atlas.markers(state),routes=blueprint.region.routes,places=blueprint.region.places;
 assert.deepEqual(initial,[]);
 assert.equal(atlas.seenPlaces(state).length,0);
 assert.equal(atlas.seenRoutes(state).length,0);
 const home=places.find(p=>p.type==='start');
 const path=routes.find(p=>p.type==='path');
 const water=routes.find(p=>p.type==='water'),bridge=routes.find(p=>p.type==='bridge');
 assert.ok(home&&path&&water&&bridge);
 atlas.record(state);
 const hinode=places.find(p=>p.name==='Village');assert.ok(hinode);
 assert.deepEqual(atlas.markers(state).map(p=>p.id),[hinode.id]);
 state.hoshinoAtlas.routes={[path.id]:true,[water.id]:true,[bridge.id]:true};
 assert.deepEqual(atlas.markers(state).map(p=>p.id),[hinode.id,path.id]);
 assert.deepEqual(atlas.markers(JSON.parse(JSON.stringify(state))),atlas.markers(state));
 assert.equal(atlas.seenRoutes(state).length,3,'Water and bridge discovery is still recorded');
 state.hoshinoAtlas.places=Object.fromEntries(places.map(p=>[p.id,true]));
 state.hoshinoAtlas.routes=Object.fromEntries(routes.map(p=>[p.id,true]));
 const all=atlas.markers(state);
 assert.equal(all.length,[...places,...routes].filter(p=>!['start','water','bridge'].includes(p.type)).length);
 assert.ok(all.every(p=>!['start','water','bridge'].includes(p.markerKind)));
 assert.equal(new Set(all.map(p=>p.id)).size,all.length);
 for(const p of all){
  assert.ok(p.discovered);assert.ok(p.x>=0&&p.x<200&&p.y>=0&&p.y<200);
  if(p.type==='route'){
   const q=routes.find(q=>q.id===p.id);
   assert.equal(p.routeType,q.type);
   const onLine=q.points.some((a,i)=>{
    if(!i)return false;const b=q.points[i-1],dx=a.x-b.x,dy=a.y-b.y;
    return Math.abs((p.x-b.x)*dy-(p.y-b.y)*dx)<1e-6&&p.x>=Math.min(a.x,b.x)-1e-6&&p.x<=Math.max(a.x,b.x)+1e-6&&p.y>=Math.min(a.y,b.y)-1e-6&&p.y<=Math.max(a.y,b.y)+1e-6;
   });
   assert.ok(onLine,q.name);assert.equal(atlas.destination(state,p.id),null);
  }
 }
});
test('Hinode fast travel uses a discovered village and safe outdoor arrival, not starting home',()=>{
 const {atlas,nav}=fixture(),state={},home=blueprint.region.places.find(p=>p.type==='start'),village=blueprint.region.places.find(p=>p.name==='Village');
 assert.equal(atlas.destination(state,village.id),null);
 atlas.record(state);
 assert.ok(atlas.destination(state,village.id));
 assert.ok(!atlas.markers(state).some(p=>p.id===home.id));
 assert.equal(atlas.travelTarget(state,village.id,{...cap,rivalBattleCompleted:false}),null);
 const target=atlas.travelTarget(state,village.id,cap);
 assert.ok(target);assert.equal(target.map,village.id);assert.ok(nav.valid(target,cap));
 assert.ok(!nav.endpoints(village.id).some(p=>p.x===target.x&&p.y===target.y));
 assert.equal(atlas.destination(state,home.id),null);
 assert.ok(nav.restore(target,cap));assert.equal(atlas.travelTarget(state,village.id,cap),null);
});
test('map renders the expanded marker collection without a discovered-location list',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8'),index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/markers\.map\(pin\)/);
 assert.match(game,/atlas\.markers\(s\)\.some/);
 assert.doesNotMatch(game,/Discovered locations<\/div>/);
 assert.doesNotMatch(game,/atlasLocate|atlasScale|atlasControls|regionMapLegend|atlasHint/);
 assert.match(index,/data-marker-detail="routes"/);
 assert.match(game,/hoshinoMapCompass/);
 assert.match(game,/hoshinoMapKey/);
 assert.match(game,/Regional atlas · Pinch to zoom · Drag to pan/);
 assert.match(index,/hoshino-atlas\.js\?v=11\.14-reference-relief/);

 assert.doesNotMatch(game,/regionMapTravel|regionMapCancel/);
 assert.match(game,/atlasSelectionMarkup/);
 assert.match(game,/mapTravelSelection=null;renderIndex\(\)/);
});

test('Hoshino map key distinguishes the three route styles, current position and fast-travel unlock',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const [kind,label] of [['Settlement','Discovered location'],['Player','Your position'],['Travel','Fast travel unlocked'],['Land','Land route'],['Water','Water route'],['Tunnel','Cave tunnel']]){
  assert.match(game,new RegExp('class="mapKey'+kind+'"[^>]*>[^<]*</i>'+label));
  assert.ok(index.includes('.mapKey'+kind));
 }
 assert.ok(index.includes('border-top:2px solid #f4e0a4'));
 assert.ok(index.includes('border-top:2px dashed #abe0eb'));
 assert.ok(index.includes('border-top:2px dashed #eedcaa'));
 assert.ok(index.includes('game.js?v=11.27.8-atlas-key'));
});
