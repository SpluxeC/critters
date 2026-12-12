import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {inflateSync} from 'node:zlib';import {createRequire} from 'node:module';
const art=createRequire(import.meta.url)('../scripts/tall-grass-art.cjs');
test('published transparent grass atlases match all 216 authored frames pixel for pixel',()=>{
 for(const biome of Object.keys(art.palettes)){
  const b=readFileSync(new URL('../assets/tall-grass-hd/'+biome+'.png',import.meta.url));assert.equal(b.readUInt32BE(16),384);assert.equal(b.readUInt32BE(20),192);assert.equal(b[25],3);
  let pal,alpha,parts=[];for(let i=8;i<b.length;){const n=b.readUInt32BE(i),tag=b.toString('ascii',i+4,i+8),d=b.subarray(i+8,i+8+n);if(tag==='PLTE')pal=d;if(tag==='tRNS')alpha=d;if(tag==='IDAT')parts.push(d);i+=n+12;}
  const raw=inflateSync(Buffer.concat(parts)),grid=art.atlas(biome);assert.equal(raw.length,192*385);
  for(let y=0;y<192;y++){assert.equal(raw[y*385],0);for(let x=0;x<384;x++){const n=raw[y*385+x+1],c=(alpha[n]??255)===0?null:'#'+pal.subarray(n*3,n*3+3).toString('hex').toUpperCase();assert.equal(c,grid[y][x]);}}
  for(let v=0;v<3;v++)for(const fg of [false,true]){const f=Array.from({length:12},(_,i)=>art.tile(v,fg,i,biome));assert.equal(new Set(f.map(x=>JSON.stringify(x))).size,12);for(const q of f){assert.ok(q.some(r=>r.some(Boolean)));assert.ok(q.some(r=>r.some(c=>!c)));}}
 }
});