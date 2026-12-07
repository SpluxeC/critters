import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const rows=read('visual-direction/phase-11.20-terrain-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b){
 assert.deepEqual([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 let chunks=new Map(),pos=8;
 while(pos<b.length){let n=b.readUInt32BE(pos),tag=b.toString('ascii',pos+4,pos+8);assert.ok(pos+12+n<=b.length);const data=b.subarray(pos+8,pos+8+n);let c=0xffffffff;for(const x of b.subarray(pos+4,pos+8+n)){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}assert.equal((c^0xffffffff)>>>0,b.readUInt32BE(pos+8+n));chunks.set(tag,data);pos+=12+n;}
 const h=chunks.get('IHDR');assert.equal(h.readUInt32BE(0),32);assert.equal(h.readUInt32BE(4),32);assert.equal(h[8],8);assert.equal(h[9],3);
 const raw=inflateSync(chunks.get('IDAT'));assert.equal(raw.length,32*33);const colors=chunks.get('PLTE').length/3;
 for(let y=0;y<32;y++){assert.equal(raw[y*33],0);for(let x=1;x<=32;x++)assert.ok(raw[y*33+x]<colors);}
 return {raw,colors,alpha:chunks.get('tRNS')};
}
test('reviewed native pixel PNGs decode, retain tracked blob hashes, and use limited palettes',()=>{
 assert.equal(rows.length,55);assert.equal(new Set(rows.map(r=>r[0])).size,55);
 for(const [path,sha] of rows){const b=read(path),actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');assert.equal(actual,sha,path);const d=decode(b);assert.ok(d.colors<=8,path);const transparent=/tall-grass|outdoor-grass-[123]-00[23]/.test(path);assert.equal(!!d.alpha,transparent,path);if(transparent){assert.equal(d.alpha[0],0);assert.ok(d.raw.includes(0));}}
});
test('directional elevation sources use fixed native geometry rather than rotating a placeholder',()=>{
 for(const kind of ['stairs','cliff','ledge'])for(const dir of ['north','east','south','west']){
  const svg=read('assets/editor-terrain/'+kind+'-'+dir+'.svg').toString();assert.match(svg,/viewBox="0 0 32 32"/);assert.match(svg,/shape-rendering="crispEdges"/);assert.doesNotMatch(svg,/rotate\(/);assert.ok(svg.includes('<title>'+kind+' '+dir+'</title>'));
 }
});
test('legacy NPC atlas retains 28 columns, four directions and native pixel art',()=>{
 const svg=read('assets/npc-characters.svg').toString();assert.match(svg,/viewBox="0 0 896 128"/);
 const cells=[...svg.matchAll(/translate\((\d+) (\d+)\)/g)].map(m=>m.slice(1).join(','));assert.equal(cells.length,112);assert.equal(new Set(cells).size,112);
 for(let r=0;r<4;r++)for(let i=0;i<28;i++)assert.ok(cells.includes(i*32+','+r*32));
});
test('water animation has seven distinct same-palette frames with no opaque grass backing',()=>{
 const d=Array.from({length:7},(_,i)=>decode(read('assets/water-0'+(i+1)+'.png')));
 assert.equal(new Set(d.map(x=>x.raw.toString('hex'))).size,7);assert.ok(d.every(x=>x.colors===4&&!x.alpha));
});
