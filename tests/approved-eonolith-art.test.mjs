import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const id='cr-101-eonolith';
const expectedArt={
 status:'ready',
 spritePath:'assets/critters/eonolith/eonolith-reef-crown-front.png',
 rearSpritePath:'assets/critters/eonolith/eonolith-reef-crown-back.png'
};
test('Eonolith loads the owner-approved Reef Crown front and true rear sprite in both registries',()=>{
 const live=json('data/critters.json').species;
 const rebalanced=json('data/critters-rebalanced.json').species;
 assert.equal(live.length,211);
 assert.deepEqual(rebalanced.map(s=>s.speciesId),live.map(s=>s.speciesId));
 const eonolith=live.find(s=>s.speciesId===id);
 assert.equal(eonolith.legacySpeciesId,'cr-199-eonolith');
 assert.deepEqual(eonolith.types,['Primordial','Rock']);
 assert.deepEqual(eonolith.art,expectedArt);
 assert.deepEqual(rebalanced.find(s=>s.speciesId===id).art,expectedArt);
 for(const [path,hash] of [
  [expectedArt.spritePath,'5e629861ff1e072af543c017e85e28d2290c268fa2826d3f3a8be64d52009a1c'],
  [expectedArt.rearSpritePath,'c463be33d88e17e74a82127416a6f98efa20007d954d54617440b3da198f461a']
 ]){
  const png=read(path);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),96);
  assert.equal(png.readUInt32BE(20),96);
  assert.equal(png[25],6);
  assert.equal(createHash('sha256').update(png).digest('hex'),hash);
 }
});
