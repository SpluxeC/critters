import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const root={};vm.runInNewContext(read('hoshino-natural-art.js').toString(),{window:root});const a=root.CRITTERS_NATURAL_ART;
const sizes=new Map();
for(const id of [...Object.keys(a.SPRITES),'rice','cave-crystal']){
 const p=a.source(id),png=read(p.path);sizes.set(p.path,{naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)});
}
const load=p=>sizes.get(p);
function harness(){let depth=0;const calls=[];const g={save(){depth++;},restore(){depth--;},drawImage(im,u,v,sw,sh,x,y,w,h){assert(u>=0&&v>=0&&u+sw<=im.naturalWidth&&v+sh<=im.naturalHeight);assert(x>=0&&y>=0&&x+w<=32&&y+h<=32);calls.push([x,y,w,h]);}};return {g,calls,balanced:()=>assert.equal(depth,0)};}
test('existing sprite references and transparent rice derivative are valid',()=>{const png=read(a.RICE);assert.equal(png.readUInt32BE(16),32);assert.equal(png.readUInt32BE(20),32);assert(png.includes(Buffer.from('tRNS')));for(const id of [...Object.keys(a.SPRITES),'rice','cave-crystal']){const h=harness();assert(a.draw(h.g,load,id,0,0));h.balanced();}});
test('all low accents, forest clearance and pond edges stay inside tile',()=>{for(let seed=0;seed<64;seed++){const h=harness();for(const kind of ['grass','yard','rice','swamp'])for(const f of [true,false])assert(a.tuft(h.g,load,0,0,seed,f,kind));for(const biome of ['grass','snow','swamp'])for(const shrub of [true,false])assert(a.understory(h.g,load,0,0,{seed,shrub},biome));for(let side=0;side<4;side++)assert(a.pond(h.g,load,0,0,side,seed));for(const type of ['flower','leaf','reed','shell','snow','mineral','emberstone','pebble'])for(const sway of [-1,0,1])assert(a.detail(h.g,load,0,0,{type,u:5+seed%17,v:12+seed%13},sway));h.balanced();}});
test('mineral and cave placement respects blocked walls, exposed floors and deterministic seed',()=>{for(let seed=0;seed<130;seed++){assert.equal(a.caveAccent('cavewall',true,true,seed,['cavefloor']),seed%13===0);for(const flags of [[false,true],[true,false]])assert(!a.caveAccent('cavewall',...flags,seed,['cavefloor']));assert(!a.caveAccent('cavewall',true,true,seed,['cavewall']));assert(!a.caveAccent('cavefloor',true,true,seed,['cavefloor']));}assert.equal(a.rockId('cavewall',0,true),'cave-crystal');assert.equal(a.rockId('snow',0),'snow-boulder');});
test('resource sprite and missing-art fallback',()=>{const h=harness();assert(a.resource(h.g,load,0,0,{item:'Bloom Berry'}));assert(a.resource(h.g,load,0,0,{item:'Blue Crystal'}));assert(!a.resource(h.g,()=>null,0,0,{item:'Bloom Berry'}));assert.equal(h.calls.length,2);h.balanced();});
test('production guards and script order remain intact',()=>{const g=read('game.js').toString(),e=read('hoshino-environment-art.js').toString(),h=read('index.html').toString();assert(h.indexOf('src="hoshino-natural-art.js?')<h.indexOf('src="game.js?'));assert.match(g,/o\.item&&!s\.discoveries\?\.\[o\.id\]/);assert.match(g,/inside&&kind==='cavewall'&&naturalArt\?\.caveAccent/);assert.match(g,/!nav\.valid\(q,cap\),h,HOSHINO_CARDINALS/);assert.match(e,/CRITTERS_NATURAL_ART\?\.understory/);assert.match(e,/CRITTERS_NATURAL_ART\?\.detail/);});
