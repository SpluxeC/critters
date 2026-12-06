import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=read('game.js'),assets=new Set(JSON.parse(read('data/map-editor-assets.js').match(/\[[\s\S]*?\];/)[0].slice(0,-1)));
function harness(){
 const calls=[],ctx={fillRect:(...a)=>calls.push(['fill',...a]),drawImage:(...a)=>calls.push(['image',...a]),save(){},restore(){}};
 const c=vm.createContext({ctx,S:32,uploadedArt:path=>({path}),worldPhase:()=> 'Night',skyDarkness:()=>.52});
 const start=game.indexOf('const HOSHINO_GROUND_ART='),end=game.indexOf('function drawHoshino(){',start);
 assert.ok(start>=0&&end>start);
 vm.runInContext(game.slice(start,end)+'\nglobalThis.api={HOSHINO_GROUND_ART,HOSHINO_GYM_STYLES,hoshinoElevationAsset,hoshinoFurnitureAsset,hoshinoGroundAsset,hoshinoVisualKind,drawHoshinoGround,drawHoshinoLight};',c);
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
 assert.deepEqual(calls.filter(c=>c[0]==='fill'),[['fill',0,0,32.5,32.5],['fill',0,0,2,32]]);
});
test('11.17 lighting is render-only and depth ordering is wired into Hoshino',()=>{
 const {api,calls}=harness();
 api.drawHoshinoLight(false,100,200);assert.deepEqual(calls,[['fill',0,0,100,200]]);
 const body=game.slice(game.indexOf('function drawHoshino(){'),game.indexOf('\nfunction draw(){',game.indexOf('function drawHoshino(){')));
 assert.match(body,/depth\.sort\(/);assert.match(body,/drawHoshinoLight\(/);assert.match(body,/drawHoshinoGround\(/);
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
