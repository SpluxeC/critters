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
 vm.runInContext(game.slice(start,end)+'\nglobalThis.api={HOSHINO_GROUND_ART,hoshinoGroundAsset,hoshinoVisualKind,drawHoshinoGround,drawHoshinoLight};',c);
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
