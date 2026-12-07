import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {centerEquipmentPng,centerEquipmentSources} from '../visual-direction/generators/center-equipment.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-center-equipment-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
const prior=new Set(['center-wall','facility-floor'].flatMap(s=>read('visual-direction/phase-11.20-'+s+'-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0])));
test('61 remaining Critter Center sources complete the 85-path reviewed inventory',()=>{
 const all=read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]).filter(p=>p.startsWith('assets2/critter-center/'));
 const inventory=all.filter(p=>!prior.has(p));
 assert.equal(all.length,85);assert.equal(ledger.length,61);assert.deepEqual(ledger.map(l=>l[0]).sort(),inventory.sort());assert.equal(new Set(ledger.map(l=>l[1])).size,61);
 assert.deepEqual(ledger.map(([p,,k,id,ow,oh,w,h])=>[p,k,+id,+ow,+oh,+w,+h]),centerEquipmentSources);
 for(const [p,sha,k,id,ow,oh,w,h] of ledger){const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(centerEquipmentPng(k,+id,+w,+h),'base64'),p);}
});
test('Center equipment PNGs have valid dimensions, indexed pixels and transparent outer edges',()=>{
 for(const [p,,k,id,ow,oh,w,h] of ledger){const b=read(p);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),+w);assert.equal(b.readUInt32BE(20),+h);assert.deepEqual([b[24],b[25]],[8,3]);const data=[];let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 assert.equal(pal.length,78);assert.deepEqual([...alpha],[0]);const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(+w+1)*+h);const rows=Array.from({length:+h},(_,y)=>{assert.equal(raw[y*(+w+1)],0);return raw.subarray(y*(+w+1)+1,(y+1)*(+w+1));});
 assert.ok(rows[0].every(v=>v===0)&&rows.at(-1).every(v=>v===0),p);assert.ok(rows.every(r=>r[0]===0&&r.at(-1)===0&&r.every(v=>v<26)),p);assert.ok(rows.some(r=>r.some(v=>v!==0)),p);
 }
});
