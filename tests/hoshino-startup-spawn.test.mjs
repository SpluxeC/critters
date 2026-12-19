import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import model from '../tools/world-editor/interior-model.js';

const read = path => JSON.parse(readFileSync(new URL('../'+path, import.meta.url), 'utf8'));

test('the live interior playtest preserves the starting-home spawn terrain', () => {
 const world = read('data/hoshino-world-design-09.critters.json');
 const draft = read('hoshino-interior-draft%20(2).json');
 const home = draft.rooms.find(room => room.id === world.region.places.find(place => place.type === 'start').id);
 assert.ok(home,'starting home is covered by the live draft');
 const after = model.apply(home.before,home.operations);
 assert.deepEqual(after,home.after,'the exported snapshot must match operation replay');
 assert.equal(after.terrain[6*after.w+8],home.before.terrain[6*home.before.w+8],
  'Starting home spawn terrain is protected');
});
