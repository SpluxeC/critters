import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),api=require('../player-styles.js');
const manifest=JSON.parse(readFileSync(new URL('../assets/player-styles/manifest.json',import.meta.url),'utf8'));
test('six catalog styles match production manifest and source assets',()=>{
 assert.deepEqual(api.CATALOG.map(s=>s.id),manifest.styles.map(s=>s.id));
 for(const s of api.CATALOG){const b=readFileSync(new URL('../assets/player-styles/'+s.id+'.png',import.meta.url));assert.equal(b.readUInt32BE(16),192);assert.equal(b.readUInt32BE(20),96);}
});
test('gender filters the three styles and remembers each choice independently',()=>{
 const m=api.model();assert.equal(m.style.id,'male-a');m.chooseStyle('male-c');
 assert.equal(m.chooseGender('female').id,'female-a');m.chooseStyle('female-b');
 assert.equal(m.chooseStyle('male-a').id,'female-b');assert.equal(m.chooseGender('male').id,'male-c');
 assert.equal(m.chooseGender('female').id,'female-b');m.reset();assert.equal(m.style.id,'male-a');
 assert.equal(m.chooseGender('female').id,'female-a');
});
test('legacy, mismatched and invalid saved styles resolve safely',()=>{
 for(const g of ['male','female']){assert.equal(api.stylesFor(g).length,3);assert.equal(api.resolve(g,undefined).id,g+'-a');assert.equal(api.resolve(g,'invalid').id,g+'-a');}
 assert.equal(api.resolve('female','male-c').id,'female-a');assert.equal(api.resolve('male','female-b').id,'male-a');
 assert.equal(api.resolve('female','female-c').id,'female-c');
});
test('production loads style catalog before the game and stores selected ID',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 assert(html.indexOf('src="player-styles.js?')<html.indexOf('src="game.js?'));
 assert.match(game,/gender:playerStyleSelection\.gender,playerStyle:playerStyleSelection\.style\.id/);
 assert.match(game,/s\.playerStyle=window\.CRITTERS_PLAYER_STYLES\.resolve\(s\.gender,s\.playerStyle\)\.id/);
 assert.match(game,/ctx\.drawImage\(selected,col\*16,row\*24/);
});
