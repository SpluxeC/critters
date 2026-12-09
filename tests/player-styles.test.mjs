import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),api=require('../player-styles.js');
const manifest=JSON.parse(readFileSync(new URL('../assets/player-styles-hd/manifest.json',import.meta.url),'utf8'));
test('six catalog styles match production manifest and source assets',()=>{
 assert.deepEqual(api.CATALOG.map(s=>s.id),manifest.styles.map(s=>s.id));
 for(const s of api.CATALOG){const b=readFileSync(new URL('../assets/player-styles-hd/'+s.id+'.png',import.meta.url));assert.equal(b.readUInt32BE(16),384);assert.equal(b.readUInt32BE(20),192);}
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
 assert.match(game,/window\.CRITTERS_PLAYER_STYLES\.normalizeAppearance\(s\)/);
 assert.match(game,/ctx\.drawImage\(selected,q\.sx,q\.sy,q\.sw,q\.sh/);
});

test('all 48 frame addresses match the atlas manifest',()=>{
 for(const [r,d] of manifest.directions.entries())for(const [animation,columns] of Object.entries(manifest.animations))for(const [phase,c] of columns.entries()){
 const q=api.frameRect(d,animation,phase);assert.equal(q.row,r);assert.equal(q.col,c);assert.equal(q.sx,c*32);assert.equal(q.sy,r*48);assert.equal(q.anchorX,16);assert.equal(q.anchorY,animation==='water'?42:44);
 }
 assert.equal(api.frameRect('invalid','invalid',NaN).col,0);
});
test('distance gait uses all four walk and run frames, stops on idle, and honors water and hop',()=>{
 for(const mode of ['walk','run'])for(let phase=0;phase<4;phase++)assert.deepEqual(api.animationFor({moving:true,mode,phase}),{animation:mode,phase});
 assert.equal(api.animationFor({moving:false}).animation,'idle');
 assert.equal(api.animationFor({moving:true,hop:true}).animation,'idle');
 assert.equal(api.animationFor({interacting:true}).animation,'interact');
 assert.equal(api.animationFor({interacting:true,moving:true}).animation,'run');
 assert.deepEqual(api.animationFor({water:true,now:200}),{animation:'water',phase:1});
 assert.deepEqual(api.animationFor({water:true,now:200,reduced:true}),{animation:'water',phase:0});
});
test('all six style IDs survive JSON save round trips and legacy migration',()=>{
 for(const style of api.CATALOG){
 const saved={gender:style.gender,playerStyle:style.id,name:'QA',inventory:{Potion:4}};
 const restored=api.normalizeAppearance(JSON.parse(JSON.stringify(saved)));assert.deepEqual(restored,saved);
 }
 const legacy={gender:'female',money:250};assert.deepEqual(api.normalizeAppearance(legacy),{gender:'female',money:250,playerStyle:'female-a'});
 assert.equal(api.normalizeAppearance({gender:'male',playerStyle:'female-c'}).playerStyle,'male-a');
});
