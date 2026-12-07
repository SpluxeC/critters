import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {centerWallPng,centerWallSources} from '../visual-direction/generators/center-walls.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-center-wall-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),data=[];
 assert.equal(h,64);assert.deepEqual([b[24],b[25]],[8,3]);let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 assert.equal(pal.length,54);assert.deepEqual([...alpha],[0]);
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(w+1)*h);
 return Array.from({length:h},(_,y)=>{assert.equal(raw[y*(w+1)],0);return raw.subarray(y*(w+1)+1,(y+1)*(w+1));});
}
test('all sixteen Center architectural sources are distinct and reproducible',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]).filter(p=>/^assets2\/critter-center\/[^/]*(wall|window|entrance|pillar|column)[^/]*\.png$/.test(p));
 assert.equal(ledger.length,16);assert.deepEqual(ledger.map(l=>l[0]).sort(),inventory.sort());assert.equal(new Set(ledger.map(l=>l[1])).size,16);
 assert.deepEqual(ledger.map(([p,,k,id,ow,oh,w,h])=>[p,k,+id,+ow,+oh,+w,+h]),centerWallSources);
 for(const [p,sha,k,id,ow,oh,w,h] of ledger){const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(centerWallPng(k,+id,+w,+h),'base64'),p);const rows=decode(b);assert.equal(rows[0].length,+w);assert.ok(Math.abs(+w/+h-+ow/+oh)<0.04,p);}
});
test('wall modules align red trim and decorative overlays stay transparent',()=>{
 for(const [p,,k,id,ow,oh,w] of ledger){
  const rows=decode(read(p));
  if(['panel','column','corner'].includes(k)){for(const [y,c] of [[0,7],[2,5],[6,6],[46,3],[48,7],[50,5],[55,6],[62,8]])assert.ok(rows[y].every(v=>v===c),p+' band '+y);assert.ok(rows.every(r=>r.every(v=>v!==0)),p);}
  if(['window','banner'].includes(k)){assert.ok(rows[0].every(v=>v===0));assert.ok(rows[63].every(v=>v===0));assert.ok(rows.some(r=>r.some(v=>v!==0)));}
  if(k==='entrance'){for(let y=17;y<64;y++)assert.equal(rows[y][Math.floor(+w/2)],0,p);assert.ok(rows[0].every(v=>v!==0));}
 }
});
