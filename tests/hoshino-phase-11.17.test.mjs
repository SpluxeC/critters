import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=read('game.js'),assets=new Set(JSON.parse(read('data/map-editor-assets.js').match(/\[[\s\S]*?\];/)[0].slice(0,-1)));
const actorRoot={};vm.runInNewContext(read('actor-visuals.js'),actorRoot);const actorVisuals=actorRoot.CRITTERS_ACTOR_VISUALS;
const artRoot={};vm.runInNewContext(read('hoshino-environment-art.js'),artRoot);const environmentArt=artRoot.CRITTERS_ENVIRONMENT_ART;
function harness(){
 const calls=[],ctx={fillRect:(...a)=>calls.push(['fill',...a]),drawImage:(...a)=>calls.push(['image',...a]),save(){},restore(){},createLinearGradient(){return {addColorStop(){}}}};
 const document={createElement(){return {getContext(){return {fillRect(){}}}}}};
 const c=vm.createContext({ctx,document,window:{CRITTERS_ENVIRONMENT_ART:environmentArt},S:32,uploadedArt:path=>({path}),worldPhase:()=> 'Night',skyDarkness:()=>.52});
 const start=game.indexOf('const HOSHINO_GROUND_ART='),end=game.indexOf('function drawHoshino(){',start);
 assert.ok(start>=0&&end>start);
 vm.runInContext(game.slice(start,end)+'\nglobalThis.api={HOSHINO_GROUND_ART,HOSHINO_GYM_STYLES,hoshinoElevationAsset,hoshinoFurnitureAsset,hoshinoGroundAsset,hoshinoVisualKind,drawHoshinoGround,drawHoshinoLight,hoshinoGroundSurface,hoshinoSurfaceKey,hoshinoSurfaceOffset,drawHoshinoSurface,hoshinoGroundEdges};',c);
 return {api:c.api,calls};
}
test('11.17 ground art references existing manifest paths and selection is stable',()=>{
 const {api}=harness();
 for(const [kind,names] of Object.entries(api.HOSHINO_GROUND_ART)){
  for(const n of names)assert.ok(assets.has('assets/'+n+'.png'),n);
  assert.equal(api.hoshinoGroundAsset(kind,13,7),api.hoshinoGroundAsset(kind,13,7));
 }
 assert.equal(api.hoshinoGroundAsset('unsupported',0,0),null);
 assert.equal(api.hoshinoVisualKind({terrain:'water',overlay:'bridge'}),'bridge');
});
test('11.17 shoreline accent stays on water and skips authored bridge or road',()=>{
 const {api,calls}=harness();
 const nav={tile:(x,y)=>x===1?'bridge':x===-1?'grass':y===1?'road':'water'};
 api.drawHoshinoGround(nav,'water',0,0,0,0,{water:'#438db5'});
 assert.equal(calls.filter(c=>c[0]==='image').length,1);
 const fills=calls.filter(c=>c[0]==='fill');assert.deepEqual(fills[0],['fill',0,0,32,32]);assert.ok(fills.length>1);
 for(const [,x,y,w,h] of fills.slice(1))assert.ok(x>=0&&x+w<=4&&y>=0&&y+h<=32);
});
test('11.17 lighting is render-only and depth ordering is wired into Hoshino',()=>{
 const {api,calls}=harness();
 api.drawHoshinoLight(false,100,200);assert.deepEqual(calls,[['fill',0,0,100,200]]);
 const body=game.slice(game.indexOf('function drawHoshino(){'),game.indexOf('\nfunction draw(){',game.indexOf('function drawHoshino(){')));
 assert.match(body,/depth\.sort\(/);assert.match(body,/drawHoshinoLight\(/);assert.match(body,/drawHoshinoGroundLayer\(/);
});

test('11.17 every authored terrain and all eight Gym styles reference existing artwork',()=>{
 const {api}=harness(),b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
 const maps=Object.values(b.details).flatMap(m=>[m,...m.places.filter(p=>p.interior).map(p=>p.interior)]);
 const kinds=new Set([...b.region.terrain,...maps.flatMap(m=>m.terrain),'path','bridge']);
 for(const kind of kinds)assert.ok(assets.has(api.hoshinoGroundAsset(kind,0,0)),kind);
 const gyms=b.region.places.filter(p=>p.type==='gym');
 assert.equal(gyms.length,8);
 for(const g of gyms){
  const style=api.HOSHINO_GYM_STYLES[g.name];assert.ok(style,g.name);
  assert.ok(assets.has('assets2/grass-gym/'+style[3]+'.png'),g.name);
 }
 for(const kind of ['stairs','cliff'])for(const direction of ['N','E','S','W']){
  assert.ok(assets.has(api.hoshinoElevationAsset({kind,direction})));
  assert.equal(api.hoshinoElevationAsset({kind,direction}),api.hoshinoElevationAsset({elevationKind:kind,direction}));
 }
 for(const m of maps)for(const p of m.interactive.filter(o=>['furniture','other'].includes(o.type))){
  const art=api.hoshinoFurnitureAsset(p.name,m.kind==='interior');
  if(art)assert.ok(assets.has(art),p.name);
 }
 assert.equal(api.hoshinoFurnitureAsset('Wind vane',false),null);
});

test('seamless materials share a cached surface and world-aligned texture offsets',()=>{
 const {api,calls}=harness();
 assert.equal(api.hoshinoGroundSurface('grass'),api.hoshinoGroundSurface('yard'));
 assert.equal(api.hoshinoGroundSurface('road'),api.hoshinoGroundSurface('stone'));
 assert.equal(api.hoshinoSurfaceOffset(-32),208);
 const surface=api.hoshinoGroundSurface('road');
 api.drawHoshinoSurface(surface,7,0,0,0);
 assert.deepEqual(calls.map(c=>c.slice(2)),[[224,0,16,32,0,0,16,32],[0,0,16,32,16,0,16,32]]);
});
test('no internal material borders at grass/yard or road/stone joins',()=>{
 const {api}=harness();
 assert.deepEqual(Array.from(api.hoshinoGroundEdges({tile:()=> 'yard'},'grass',0,0)),[false,false,false,false]);
 assert.deepEqual(Array.from(api.hoshinoGroundEdges({tile:()=> 'stone'},'road',0,0)),[false,false,false,false]);
 assert.deepEqual(Array.from(api.hoshinoGroundEdges({tile:(x,y)=>x===1?'grass':'road'},'road',0,0)),[false,true,false,false]);
});
test('Hoshino interpolates accepted moves and snaps only when navigation changes maps or teleports',()=>{
 const start=game.indexOf('function hoshinoMotionSample('),end=game.indexOf('function hoshinoMove(',start);
 assert.ok(start>=0&&end>start);
 const c=vm.createContext({actorVisuals});
 vm.runInContext(game.slice(start,end)+'\nglobalThis.motion={hoshinoMotionSample,hoshinoMotionStart,hoshinoMotionReset,hoshinoVisualPosition};',c);
 const a=c.motion,p={map:'region',x:12,y:15},q={map:'region',x:13,y:15},r={map:'region',x:14,y:15};
 let m=a.hoshinoMotionStart(null,p,q,0,135);
 assert.equal(a.hoshinoMotionSample(m,0).x,12);
 assert.equal(a.hoshinoMotionSample(m,67.5).x,12.5);
 assert.equal(a.hoshinoMotionSample(m,135).x,13);
 assert.equal(a.hoshinoMotionSample(m,135).moving,false);
 m=a.hoshinoMotionStart(m,q,r,135,135);
 assert.equal(a.hoshinoMotionSample(m,202.5).x,13.5);
 assert.equal(a.hoshinoMotionSample(m,270).distance,2);
 assert.equal(a.hoshinoMotionSample(m,270).moving,false);
 const runtime={motion:m},next={map:'interior:test',x:4,y:8};
 assert.equal(a.hoshinoVisualPosition(runtime,next,280).x,4);
 assert.equal(a.hoshinoVisualPosition(runtime,next,280).moving,false);
});

test('outdoor renderer samples both charts and interpolates across the seam without a transition',()=>{
 const c=vm.createContext({S:32,actorVisuals});
 const load=(start,end)=>{const a=game.indexOf(start),b=game.indexOf(end,a);assert.ok(a>=0&&b>a);vm.runInContext(game.slice(a,b),c);};
 load('function hoshinoOutdoorTile(','function drawHoshinoGroundLayer(');
 load('function hoshinoMotionSample(','function hoshinoMove(');
 const p={map:'village',x:23,y:33},q={map:'region',x:612,y:2254};
 const project=p=>p.map==='village'?{x:p.x+589,y:p.y+2220}:p.map==='region'?{x:p.x,y:p.y}:null;
 const surface={project,visible:()=>[{id:'village'}],sample:(x,y)=>y===2253?{position:p,tile:'road'}:y===2254?{position:q,tile:{terrain:'grass',overlay:'path'}}:{position:{map:'region',x,y},tile:'grass'}};
 const nav={endpoints:map=>map==='village'?[{kind:'settlement',x:23,y:33},{kind:'building',x:8,y:9}]:[],mapDetail:map=>map==='village'?{places:[{type:'home',x:8,y:7}],interactive:[]}:null,tile:()=>null};
 const population={actors:map=>map==='village'?[{id:'local',x:22,y:31}]:[{id:'regional',x:610,y:2256}],props:()=>[]};
 const r={surface,nav,population};
 assert.equal(c.hoshinoOutdoorTile(r,{map:'outdoor'},612,2253),'road');
 assert.equal(c.hoshinoOutdoorTile(r,{map:'outdoor'},612,2254).overlay,'path');
 const view=c.hoshinoRenderView(r,p,611*32,2252*32,5*32,5*32);
 assert.equal(view.outdoor,true);assert.equal(view.endpoints.length,1);assert.equal(view.endpoints[0].kind,'building');
 assert.equal(view.places[0].x,597);assert.equal(view.actors.find(a=>a.id==='local').y,2251);
 assert.equal(view.actors.find(a=>a.id==='regional').y,2256);
 r.motion=c.hoshinoMotionStart(null,c.hoshinoMotionPoint(r,p),c.hoshinoMotionPoint(r,q),0,100);
 assert.equal(c.hoshinoVisualPosition(r,q,50).y,2253.5);
 assert.equal(c.hoshinoVisualPosition(r,q,100).y,2254);
 const move=game.slice(game.indexOf('function hoshinoMove('),game.indexOf('function hoshinoInteraction('));
 assert.match(move,/nav\.step\(/);assert.doesNotMatch(move,/nav\.transition|hoshinoOutdoorCross|outdoorBlend/);
 const interaction=game.slice(game.indexOf('function hoshinoInteraction('),game.indexOf('function openHoshinoCenter('));
 assert.match(interaction,/l\.kind!=='settlement'/);
});
test('six animated building families have all four existing facade frames',()=>{
 const start=game.indexOf('function hoshinoDoorBase('),end=game.indexOf('function hoshinoDoorArt(',start);
 const c=vm.createContext({});vm.runInContext(game.slice(start,end),c);
 const examples=[{type:'home',name:'Player home'},{type:'home',name:'Neighbor cottage'},{type:'lab'},{type:'center'},{type:'shop'},{type:'gym',name:'Grass Gym'}];
 for(const b of examples){
  const base=c.hoshinoDoorBase(b);assert.ok(base);
  for(const frame of ['closed','ajar','half-open','open'])assert.ok(assets.has('assets2/interactive-animated/building-doors/'+base+'-'+frame+'.png'),base+' '+frame);
 }
 assert.equal(c.hoshinoDoorBase({type:'gym',name:'Water Gym'}),null);
});

test('encounter grass uses bounded dedicated sprite frames and decorative tufts remain small',()=>{
 const start=game.indexOf('function hoshinoGrassSpriteFrame('),end=game.indexOf('function hoshinoEncounterZone(',start);
 assert.ok(start>=0&&end>start);
 const calls=[],fills=[],ctx={save(){},restore(){},drawImage:(...a)=>calls.push(a),fillRect:(...a)=>fills.push(a)};
 class Image{complete=true;naturalWidth=384;naturalHeight=192;}
 const c=vm.createContext({ctx,Image,naturalSeed:(x,y)=>(Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0});
 vm.runInContext(game.slice(start,end),c);
 for(const front of [false,true])for(let x=-4;x<12;x++)for(let y=-4;y<12;y++){
  calls.length=0;assert.ok(c.drawHoshinoTallGrass(x,y,0,0,front));assert.equal(calls.length,1);
  const [,sx,sy,w,h,dx,dy,dw,dh]=calls[0];assert.ok(sx>=0&&sy>=0&&sx+w<=384&&sy+h<=192);assert.deepEqual([dx,dy,dw,dh],[0,0,32,32]);assert.equal(sy>=96,front);
 }
 c.drawHoshinoGroundTuft(0,0,5,true);assert.ok(fills.length>0);assert.ok(fills.every(([x,y,w,h])=>x>=0&&y>=10&&x+w<=32&&y+h<=32&&w<=4));
 const body=game.slice(game.indexOf('function drawHoshino(){'),game.indexOf('\nfunction draw(){',game.indexOf('function drawHoshino(){')));
 assert.match(body,/drawHoshinoGroundTuft\(/);assert.doesNotMatch(body,/outdoor-grass-1-001/);
});
test('review corrections use seamless repeating wall and cavewall surfaces',()=>{
 const {api,calls}=harness();
 for(const kind of ['wall','cavewall']){
  const material=api.hoshinoGroundSurface(kind);
  assert.ok(material);assert.equal(material,api.hoshinoGroundSurface(kind));
  calls.length=0;
  api.drawHoshinoGround({tile:()=>kind},kind,7,7,0,0,{});
  const images=calls.filter(c=>c[0]==='image');
  assert.equal(images.length,4);assert.ok(images.every(c=>c[1]===material));
 }
});

test('native facade frames stay on their authored doorway and animate all eight gyms',()=>{
 const start=game.indexOf('function hoshinoPixelBox('),end=game.indexOf('function drawHoshinoElevation(',start);
 assert.ok(start>=0&&end>start);
 const calls=[],ctx={fillRect:(...v)=>calls.push([ctx.fillStyle,...v])};
 const c=vm.createContext({ctx,hoshinoDoorBase:b=>b.type==='home'?'family-home':null,HOSHINO_GYM_STYLES:{},doorTransition:null,hoshinoRuntime:{},performance:{now:()=>100}});
 vm.runInContext(game.slice(start,end),c);
 for(const name of ['Grass','Water','Venom','Rock','Fire','Ice','Flying','Ghost'])assert.equal(c.hoshinoFacadeDoorBase({type:'gym',name:name+' Gym'}),'hoshino-gym');
 assert.equal(c.hoshinoFacadeDoorBase({type:'public'}),'hoshino-public');
 c.doorTransition={hoshinoMap:'town',x:4,y:7,start:100};
 assert.equal(c.hoshinoFacadeDoorFrame('town',4,7,100),0);
 assert.equal(c.hoshinoFacadeDoorFrame('town',4,7,280),2);
 assert.equal(c.hoshinoFacadeDoorFrame('town',4,7,370),3);
 assert.equal(c.hoshinoFacadeDoorFrame('other',4,7,370),0);
 c.doorTransition=null;c.hoshinoRuntime.closingDoor={map:'town',x:4,y:7,start:500};
 assert.equal(c.hoshinoFacadeDoorFrame('town',4,7,500),3);
 assert.equal(c.hoshinoFacadeDoorFrame('town',4,7,770),0);
 const house={type:'home',name:'Cottage'},door={x:96,y:128,frame:0};
 c.drawHoshinoFacade(house,0,0,224,160,door);
 const closed=calls.slice();calls.length=0;c.drawHoshinoFacade(house,0,0,224,160,{...door,frame:3});
 assert.ok(closed.some(v=>v[0]==='#b68e62'));assert.ok(!calls.some(v=>v[0]==='#b68e62'));
 // Phase 11.24.8: taller 48px artwork retains the same authored floor threshold.
 assert.ok(calls.some(v=>v[0]==='#2c3030'&&v[1]===99&&v[2]===door.y-18&&v[3]===26&&v[4]===48));
 for(const v of calls)assert.ok(v.slice(1).every(Number.isInteger));
});
test('reviewed prop art has original native-pixel silhouettes for authored furniture',()=>{
 const start=game.indexOf('function hoshinoPixelBox('),end=game.indexOf('function drawHoshinoElevation(',start);
 const calls=[],ctx={fillRect:(...a)=>calls.push(a)};
 const c=vm.createContext({ctx});vm.runInContext(game.slice(start,end),c);
 const b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
 const maps=Object.values(b.details).flatMap(m=>[m,...m.places.filter(p=>p.interior).map(p=>p.interior)]);
 const names=new Set(maps.flatMap(m=>m.interactive.filter(o=>['furniture','other'].includes(o.type)).map(o=>o.name)));
 for(const name of names){
  calls.length=0;assert.ok(c.drawHoshinoProp(name,0,0),name);
  assert.ok(calls.length>0,name);
  // Phase 11.24.8 enlarges only these furniture silhouettes upward. Verify
  // their exact new bounds and unchanged ground-foot anchor at y=31, not just
  // an expanded arbitrary tolerance. All other props must still fit one tile.
  const kind=c.hoshinoPropKind(name),tallBounds={bed:[2,-13,30,31],shelf:[5,-15,27,31],cabinet:[5,-15,27,31]}[kind];
  if(tallBounds){
   const [left,top,right,bottom]=tallBounds;
   for(const [x,y,w,h] of calls)assert.ok(x>=left&&y>=top&&x+w<=right&&y+h<=bottom,name);
   assert.deepEqual([Math.min(...calls.map(v=>v[0])),Math.min(...calls.map(v=>v[1])),Math.max(...calls.map(v=>v[0]+v[2])),Math.max(...calls.map(v=>v[1]+v[3]))],tallBounds,name+' retains intended footprint and ground anchor');
  }else for(const [x,y,w,h] of calls)assert.ok(x>=0&&y>=0&&x+w<=32&&y+h<=32,name);
 }
});
test('all original pixel battle scenes are shared with the Index',()=>{
 const css=read('assets/hoshino-pixel-scenes.css'),html=read('index.html');
 assert.match(html,/assets\/hoshino-pixel-scenes\.css\?v=11\.20/);
 const images=[...css.matchAll(/data:image\/svg\+xml,([^"]+)/g)].map(m=>decodeURIComponent(m[1]));
 assert.equal(images.length,18);assert.equal(new Set(images).size,18);
 for(const svg of images){assert.match(svg,/viewBox="0 0 240 128"/);assert.match(svg,/shape-rendering="crispEdges"/);assert.doesNotMatch(svg,/<image|<script|https?:\/\/(?!www\.w3\.org)/);}
 assert.match(css,/\.indexScene\.combatArena\.scene-image\.scene-rice/);
 assert.match(css,/\.combatArena\.terrain-water/);
 assert.match(css,/\.phase-night/);
});

test('collectible chest lid animates while base and saved open state remain fixed',()=>{
 const start=game.indexOf('function hoshinoPixelBox('),end=game.indexOf('function drawHoshinoElevation(',start);
 const calls=[],ctx={fillRect:(...a)=>calls.push([ctx.fillStyle,...a])};
 const c=vm.createContext({ctx,s:{discoveries:{}},hoshinoRuntime:{},performance:{now:()=>100}});
 vm.runInContext(game.slice(start,end),c);
 const o={id:'chest'};
 assert.equal(c.hoshinoChestFrame(o,100),0);
 c.s.discoveries.chest=true;c.hoshinoRuntime.openingChest={id:'chest',start:100};
 assert.equal(c.hoshinoChestFrame(o,100),0);assert.equal(c.hoshinoChestFrame(o,190),1);
 assert.equal(c.hoshinoChestFrame(o,280),2);assert.equal(c.hoshinoChestFrame(o,370),3);
 const frames=[];
 for(let f=0;f<4;f++){calls.length=0;c.drawHoshinoChest(0,0,f);frames.push(calls.slice());}
 for(const f of frames)assert.deepEqual(f.slice(0,5),frames[0].slice(0,5));
 c.hoshinoRuntime.openingChest=null;assert.equal(c.hoshinoChestFrame(o,100),3);
});
