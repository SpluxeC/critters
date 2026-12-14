import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const asset=readFileSync(new URL('../assets/hoshino-cave-art/v1/cave-entrances.webp',import.meta.url));
const start=game.indexOf('const HOSHINO_CAVE_ATLAS='),end=game.indexOf('function drawHoshinoCaveMouthFallback',start);
const code=game.slice(start,end);
const calls=[],ctx={save(){},restore(){},drawImage(...args){calls.push(args)}};
let fallback=0;
const api=new Function('uploadedArt','ctx','drawHoshinoCaveMouthFallback',code+';return {hoshinoCaveVariant,hoshinoCaveSpriteRect,drawHoshinoCaveMouth}')(p=>({naturalWidth:192,naturalHeight:128}),ctx,()=>fallback++);
test('atlas is a transparent 192x128 WebP with six distinct frames',()=>{
 assert.equal(asset.toString('ascii',0,4),'RIFF');assert.equal(asset.toString('ascii',8,12),'WEBP');assert.equal(asset.toString('ascii',12,16),'VP8X');
 assert.ok(asset[20]&16);assert.equal(asset.readUIntLE(24,3)+1,192);assert.equal(asset.readUIntLE(27,3)+1,128);
 const variants=['grass','forest','mountain','snow','volcanic','desert'];
 const frames=variants.map(k=>api.hoshinoCaveSpriteRect(k,0,0));
 assert.equal(new Set(frames.map(f=>f.sx+','+f.sy)).size,6);
 for(const f of frames){assert.equal(f.sw,64);assert.equal(f.sh,64);assert.ok(f.sx+64<=192&&f.sy+64<=128);}
});
test('all 13 authored cave entrances select the intended artwork',()=>{
 const expected={'27,98':'grass','32,100':'forest','29,64':'mountain','57,39':'mountain','40,25':'mountain','68,21':'volcanic','71,35':'volcanic','140,62':'grass','155,68':'snow','102,90':'grass','97,89':'grass','151,32':'grass','157,30':'grass'};
 const {region:r}=blueprint,places=r.places.filter(p=>p.type==='cave');assert.equal(places.length,13);
 for(const p of places)assert.equal(api.hoshinoCaveVariant({terrain:r.terrain[p.y*r.w+p.x],cellX:p.x,cellY:p.y},null),expected[p.x+','+p.y]);
 assert.equal(api.hoshinoCaveVariant({terrain:'desert'},null),'desert');
});
test('sprite remains centered on the existing threshold and drawn at native size',()=>{
 const f=api.hoshinoCaveSpriteRect('forest',100,200);assert.equal(f.x+f.w/2,116);assert.equal(f.y+f.h,232);
 assert.ok(api.drawHoshinoCaveMouth(100,200,{terrain:'forest'},null));assert.equal(fallback,0);
 assert.deepEqual(calls.at(-1).slice(1),[64,0,64,64,84,168,64,64]);
});
test('missing sprite uses the loading fallback without touching navigation',()=>{
 let called=0;const draw=new Function('uploadedArt','ctx','drawHoshinoCaveMouthFallback',code+';return drawHoshinoCaveMouth')(()=>null,ctx,()=>called++);
 assert.equal(draw(0,0,{terrain:'grass'},null),false);assert.equal(called,1);
});
