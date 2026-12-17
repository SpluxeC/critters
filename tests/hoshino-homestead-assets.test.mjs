import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),H=require('../hoshino-homestead-construction.js');
test('all 95 homestead PNGs are present and uniquely registered',()=>{assert.equal(H.assets.length,95);assert.equal(new Set(H.assets.map(a=>a.id)).size,95);assert.equal(new Set(H.assets.map(a=>a.art)).size,95);for(const a of H.assets){const buf=fs.readFileSync(new URL('../'+a.art,import.meta.url));assert.equal(buf.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(H.asset(a.id),a);}});
test('farm art covers all six growth stages for each berry and plant type',()=>{for(const b of H.berries)for(const k of ['tree','shrub'])for(const g of H.growth)assert.ok(H.asset('homestead-farm-'+b+'-'+k+'-'+g)?.placeable);assert.equal(H.assets.filter(a=>a.placeable).length,89);assert.equal(H.assets.filter(a=>!a.placeable).length,6);});
test('construction stages remain badge dependent and ownership compatible',()=>{for(let i=0;i<=4;i++){assert.equal(H.stage({badges:i}),i);assert.equal(H.sprite(i),H.asset('homestead-farmhouse-stage-'+i).art);}assert.equal(H.stage({badges:0,homestead:{owned:true}}),4);assert.equal(H.stage({badges:8}),4);});
