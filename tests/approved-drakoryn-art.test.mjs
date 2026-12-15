import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const id='cr-209-drakoryn';
const expectedArt={
 status:'ready',
 spritePath:'assets/critters/drakoryn/drakoryn-whitefire-front.png',
 rearSpritePath:'assets/critters/drakoryn/drakoryn-whitefire-back.png'
};
test('Drakoryn loads the owner-approved Whitefire front and true rear sprite in both registries',()=>{
 const live=json('data/critters.json').species;
 const rebalanced=json('data/critters-rebalanced.json').species;
 assert.equal(live.length,211);
 assert.deepEqual(rebalanced.map(s=>s.speciesId),live.map(s=>s.speciesId));
 const drakoryn=live.find(s=>s.speciesId===id);
 assert.equal(drakoryn.legacySpeciesId,'cr-198-drakoryn');
 assert.deepEqual(drakoryn.types,['Dragon','Fire']);
 assert.deepEqual(drakoryn.art,expectedArt);
 assert.deepEqual(rebalanced.find(s=>s.speciesId===id).art,expectedArt);
 for(const [path,hash] of [
  [expectedArt.spritePath,'f41d9b06ab1033bd9100527fb47615eec1c8a794fb279d76d0e7996b099582ac'],
  [expectedArt.rearSpritePath,'b50ea1eb6dacbd8baed529e8ed78233717ab416aabbcab590542f4fd0cc0b653']
 ]){
  const png=read(path);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),96);
  assert.equal(png.readUInt32BE(20),96);
  assert.equal(png[25],6);
  assert.equal(createHash('sha256').update(png).digest('hex'),hash);
 }
});
