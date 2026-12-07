import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {sceneryPng,scenerySources} from '../visual-direction/generators/general-scenery.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-general-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
test('64 general scenery assets retain original reviewed paths and reproducible distinct art',()=>{
 const inventory=new Set(read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]));
 const prior=new Set(['terrain-corrections','facade-corrections','prop-corrections','environment-corrections','scenery-corrections','outdoor-variants','interior-wall-corrections','general-terrain-corrections'].flatMap(n=>read('visual-direction/phase-11.20-'+n+'.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0])));
 assert.equal(ledger.length,64);assert.equal(new Set(ledger.map(l=>l[1])).size,64);assert.deepEqual(ledger.map(([p,,n,ow,oh,w,h])=>[p,n,+ow,+oh,+w,+h]),scenerySources);
 for(const [p,sha,n,ow,oh,w,h] of ledger){assert.ok(inventory.has(p)&&!prior.has(p),p);assert.equal(+w/+h,+ow/+oh,p);const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(sceneryPng(n,+w,+h),'base64'),p);}
});
test('all 64 scenery PNGs use bounded indexed artwork with transparent exterior edges',()=>{
 for(const [p,,n,ow,oh,w,h] of ledger){const b=read(p);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),+w);assert.equal(b.readUInt32BE(20),+h);assert.deepEqual([b[24],b[25]],[8,3]);const data=[];let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 assert.equal(pal.length,96);assert.deepEqual([...alpha],[0]);const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(+w+1)*+h);const rows=Array.from({length:+h},(_,y)=>{assert.equal(raw[y*(+w+1)],0);return raw.subarray(y*(+w+1)+1,(y+1)*(+w+1));});
 assert.ok(rows[0].every(v=>v===0)&&rows.at(-1).every(v=>v===0),p);assert.ok(rows.every(r=>r[0]===0&&r.at(-1)===0&&r.every(v=>v<32)),p);assert.ok(rows.some(r=>r.some(v=>v!==0)),p);
 }
});
