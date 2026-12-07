import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {terrainPng,terrainSources,terrainBases} from '../visual-direction/generators/general-terrain.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-general-terrain-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(b.readUInt32BE(16),32);assert.equal(b.readUInt32BE(20),32);assert.deepEqual([b[24],b[25]],[8,3]);const data=[];let pal;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;assert.notEqual(type,'tRNS');i+=12+n;}
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,1056);const rows=Array.from({length:32},(_,y)=>{assert.equal(raw[y*33],0);return [...raw.subarray(y*33+1,y*33+33)];});assert.ok(rows.every(r=>r.every(v=>v<pal.length/3)));return {pal,rows};
}
test('64 terrain sources are unique, reproducible and retain reviewed paths',()=>{
 const inventory=new Set(read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]));
 const prior=new Set(read('visual-direction/phase-11.20-terrain-corrections.csv').toString().split('\n').slice(1).map(l=>l.split(',')[0]));
 assert.equal(ledger.length,64);assert.equal(new Set(ledger.map(l=>l[1])).size,64);assert.deepEqual(ledger.map(([p,,n])=>[p,n]),terrainSources);
 for(const [p,sha,n] of ledger){assert.ok(inventory.has(p)&&!prior.has(p),p);const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(terrainPng(n),'base64'),p);decode(b);}
});
test('shared base materials exactly match the six corrected source textures',()=>{
 for(const [name,base] of Object.entries(terrainBases)){const d=decode(read('assets/'+name+'.png'));assert.deepEqual([...d.pal],base.palette,name);assert.equal(d.rows.flat().map(v=>v.toString(16)).join(''),base.indices,name);}
});
test('19 dirt and stone paths use common 12 pixel centered edge connections',()=>{
 const ranges={};let off=0;for(const [k,v] of Object.entries(terrainBases)){ranges[k]=[off,off+v.palette.length/3];off+=v.palette.length/3;}
 const edges={N:r=>r[0],S:r=>r[31],W:r=>r.map(x=>x[0]),E:r=>r.map(x=>x[31])};let count=0;
 for(const [p,,n] of ledger){if(!/^(dirt-|worn-dirt-|stone-path-)/.test(n))continue;count++;const {rows}=decode(read(p));const shape=n.replace(/^(worn-)?dirt-|^stone-path-/,'');const ports=shape==='horizontal'?'EW':shape.startsWith('junction')?'NESW':shape==='turn-01'?'ES':shape==='turn-02'?'NWE':shape.startsWith('turn-')?'SW':'';const [min,max]=ranges[n.startsWith('stone')?'stone-path-full':'dirt-path'];for(const [side,edge] of Object.entries(edges))assert.deepEqual(edge(rows).map(v=>v>=min&&v<max),Array.from({length:32},(_,i)=>ports.includes(side)&&i>=10&&i<=21),p+' '+side);}
 assert.equal(count,19);
});
