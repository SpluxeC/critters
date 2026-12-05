import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {HoshinoWorld} from './world.mjs';
import {raster,PIXELS} from './terrain.mjs';
const bytes=readFileSync(new URL('./hoshino-world-v1.json',import.meta.url)),pack=JSON.parse(bytes),before=JSON.stringify(pack),world=new HoshinoWorld(pack);
function checkSplit(id,x,y,w,h){const full=raster(world,id,x,y,w,h);for(let dy=0;dy<h;dy+=7)for(let dx=0;dx<w;dx+=11){const p=raster(world,id,x+dx,y+dy,Math.min(11,w-dx),Math.min(7,h-dy));for(let row=0;row<p.height;row++){const i=((dy*PIXELS+row)*full.width+dx*PIXELS)*4;assert.deepEqual(p.data.subarray(row*p.width*4,(row+1)*p.width*4),full.data.subarray(i,i+p.width*4))}}assert.equal(full.data.length,w*h*PIXELS*PIXELS*4);return full}
let checked=0;for(const id of Object.keys(pack.maps)){const d=world.dimensions(id);if(id==='region'){for(const p of world.anchors(id).places){const x=Math.max(0,Math.min(d.w-32,p.world.x-16)),y=Math.max(0,Math.min(d.h-32,p.world.y-16));checkSplit(id,x,y,32,32);checked++}checkSplit(id,0,0,32,32);checkSplit(id,4968,4968,32,32);checked+=2}else{checkSplit(id,0,0,Math.min(d.w,32),Math.min(d.h,32));checked++}}
// Synthetic shoreline fixture: compare dry pixels with and without adjacent water.
function fixture(palette,terrain){return {palette,dimensions:()=>({w:3,h:1}),chunk:()=>({x:0,y:0,w:3,h:1,terrain:new Uint16Array(terrain)})}}
const shore=raster(fixture(['grass','water'],[0,1,1]),'x',0,0,3,1),dry=raster(fixture(['grass','water'],[0,0,0]),'x',0,0,3,1);for(let y=0;y<PIXELS;y++)assert.deepEqual(shore.data.subarray(y*shore.width*4,(y*shore.width+PIXELS)*4),dry.data.subarray(y*dry.width*4,(y*dry.width+PIXELS)*4));
const ocean=raster(fixture(['grass','water'],[1,1,1]),'x',0,0,3,1);assert.notDeepEqual(shore.data.subarray(PIXELS*4,PIXELS*8),ocean.data.subarray(PIXELS*4,PIXELS*8));assert.throws(()=>raster(world,'region',4999,4999,2,2));assert.equal(JSON.stringify(pack),before);assert.ok(world.stats().tiles.size<=48);assert.ok(world.stats().source.size<=24);
console.log(JSON.stringify({maps:137,splitRasterChecks:checked,shorelineDryPixelsUnchanged:true,sourceUnchanged:true,sha256:createHash('sha256').update(bytes).digest('hex'),cache:world.stats()},null,2));
