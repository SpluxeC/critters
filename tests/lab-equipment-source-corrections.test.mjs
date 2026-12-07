import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {equipmentPng,equipmentSources} from '../visual-direction/generators/lab-equipment.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-lab-equipment-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
test('all 64 remaining non-creature laboratory equipment sources are reproducible and distinct',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]).filter(p=>/^assets2\/laboratory\/lab-(alarm-beacon|clipboard|equipment-case|equipment-crate|fire-extinguisher|flask|hazard-container|lab-barrel|lab-stool|laboratory-light|noticeboard|reference-books|research-console|sample-cylinder|sample-fridge|sample-jar|sample-table|server-rack|sink|test-tube-rack|test-tube-rack-small|wooden-crate)-\d+\.png$/.test(p)&&!/sample-cylinder-05[01]/.test(p));
 assert.equal(ledger.length,64);assert.deepEqual(ledger.map(l=>l[0]).sort(),inventory.sort());assert.equal(new Set(ledger.map(l=>l[1])).size,64);
 assert.deepEqual(ledger.map(([p,,k,id,ow,oh,w,h])=>[p,k,+id,+ow,+oh,+w,+h]),equipmentSources);
 for(const [p,sha,k,id,ow,oh,w,h] of ledger){const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(equipmentPng(k,+id,+w,+h),'base64'),p);}
});
test('equipment PNGs have valid indexed pixels, native-scale bounds and transparent outer edges',()=>{
 for(const [p,,,,,,w,h] of ledger){const b=read(p);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),+w);assert.equal(b.readUInt32BE(20),+h);assert.deepEqual([b[24],b[25]],[8,3]);const data=[];let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 assert.equal(pal.length,72);assert.deepEqual([...alpha],[0]);const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(+w+1)*+h);const rows=Array.from({length:+h},(_,y)=>{assert.equal(raw[y*(+w+1)],0);return raw.subarray(y*(+w+1)+1,(y+1)*(+w+1));});
 assert.ok(rows[0].every(v=>v===0)&&rows.at(-1).every(v=>v===0),p);assert.ok(rows.every(r=>r[0]===0&&r.at(-1)===0&&r.every(v=>v<24)),p);assert.ok(rows.some(r=>r.some(v=>v!==0)),p);
 }
});
