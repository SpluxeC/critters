import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const id='cr-153-feralune';
const expectedArt={
 status:'ready',
 spritePath:'assets/critters/feralune/feralune-front.png',
 rearSpritePath:'assets/critters/feralune/feralune-back.png'
};
test('Feralune loads the owner-approved Storm Blue front and angled rear sprite in both registries',()=>{
 const live=json('data/critters.json').species;
 const rebalanced=json('data/critters-rebalanced.json').species;
 assert.equal(live.length,213);
 assert.deepEqual(rebalanced.map(s=>s.speciesId),live.map(s=>s.speciesId));
 const feralune=live.find(s=>s.speciesId===id);
 assert.equal(feralune.legacySpeciesId,'cr-200-feralune');
 assert.deepEqual(feralune.types,['Beast','Shadow']);
 assert.deepEqual(feralune.art,expectedArt);
 assert.deepEqual(rebalanced.find(s=>s.speciesId===id).art,expectedArt);
 for(const [path,hash] of [
  [expectedArt.spritePath,'cbb328cd77b5bdb0b99b9455c90e2b41e5eaa19580d709c93335b1a858b22057'],
  [expectedArt.rearSpritePath,'ac88f8285c26751ba756bd8939d1643b950fecead25d2bba4d5b9fb489024967']
 ]){
  const png=read(path);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),96);
  assert.equal(png.readUInt32BE(20),96);
  assert.equal(png[25],6);
  assert.equal(createHash('sha256').update(png).digest('hex'),hash);
 }
});
