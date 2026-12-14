import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const sandbox={window:{}};
runInNewContext(readFileSync(new URL('../hoshino-town-art.js',import.meta.url),'utf8'),sandbox);
const art=sandbox.window.CRITTERS_TOWN_ART;
const atlas=readFileSync(new URL('../assets/hoshino-town-art/v2/exterior-doors.svg',import.meta.url),'utf8');
const themes=Object.keys(art.themes),roles=['home','shop','center','lab','gym','civic','rear'];
test('every settlement and building role has four unique in-bounds frames',()=>{
 const seen=new Set();
 for(const theme of themes)for(const role of roles)for(let frame=0;frame<4;frame++){
  const f=art.doorAtlasFrame(theme,role,frame);
  assert.ok(f.x>=0&&f.y>=0&&f.x+f.w<=840&&f.y+f.h<=728);
  assert.equal(f.w,30);assert.equal(f.h,52);
  const key=f.x+','+f.y;assert.ok(!seen.has(key));seen.add(key);
  assert.ok(atlas.includes('id="'+theme+'-'+role+'-'+frame+'"'));
 }
 assert.equal(seen.size,392);
});
test('roles map residential, shop, medical, lab, gym, civic and rear doors',()=>{
 for(const type of ['home','shop','center','lab','gym'])assert.equal(art.doorRole({type},{}),type);
 assert.equal(art.doorRole({type:'public',name:'Research laboratory'},{}),'lab');
 assert.equal(art.doorRole({type:'public',name:'Town hall'},{}),'civic');
 assert.equal(art.doorRole({type:'shop'},{rear:true}),'rear');
});
test('new sprite preserves destination geometry and uses no opaque rectangle',()=>{
 const calls=[],im={naturalWidth:840,naturalHeight:728};
 const ctx={save(){},restore(){},drawImage(...args){calls.push(args)},fillRect(){throw Error('unexpected flat backing')}};
 assert.ok(art.drawDoor(ctx,()=>im,'harbor',{x:5,y:6,frame:2,artRect:{x:12,y:9,w:18,h:31}},{type:'home'}));
 assert.equal(JSON.stringify(calls[0].slice(1)),JSON.stringify([60,104,30,52,12,9,18,31]));
});
test('closed and open frames remain at the authored threshold',()=>{
 const calls=[],im={naturalWidth:840,naturalHeight:728};
 const ctx={save(){},restore(){},drawImage(...args){calls.push(args)}};
 for(let frame=0;frame<4;frame++)art.drawDoor(ctx,()=>im,'orchard',{x:64,y:96,frame},{type:'center'});
 for(const c of calls)assert.equal(JSON.stringify(c.slice(5)),JSON.stringify([65,75,30,52]));
 assert.equal(calls[3][1]-calls[0][1],90);
});
test('loading fallback retains animated door without changing destination',()=>{
 const calls=[],old={naturalWidth:60,naturalHeight:26};
 const ctx={save(){},restore(){},drawImage(...args){calls.push(args)}};
 assert.ok(art.drawDoor(ctx,p=>p.endsWith('doors.png')?old:null,'alpine',{x:0,y:0,frame:3},{type:'gym'}));
 assert.equal(JSON.stringify(calls[0].slice(1)),JSON.stringify([45,0,15,26,1,-21,30,52]));
});
