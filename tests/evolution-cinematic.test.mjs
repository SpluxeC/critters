import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const js=readFileSync(new URL('../evolution-cinematic.js',import.meta.url),'utf8');
const sandbox={};vm.runInNewContext(js,sandbox);
const {frameAt,isActive,play}=sandbox.CRITTERS_EVOLUTION_CINEMATIC;
test('cinematic has ordered phases and reveals the new species only after energy release',()=>{
 const times=[0,1300,3100,5700,6800,8400];assert.deepEqual(times.map(t=>frameAt(t).phase),['arrival','gather','transform','release','reveal','complete']);
 assert.equal(frameAt(0).mix,0);assert.equal(frameAt(5700).mix,1);assert.equal(frameAt(6799).revealed,false);assert.equal(frameAt(6800).revealed,true);assert.equal(frameAt(8399).done,false);assert.equal(frameAt(8400).done,true);
 for(let t=0;t<=8400;t+=10){const f=frameAt(t);for(const n of [f.mix,f.energy,f.white])assert.ok(n>=0&&n<=1);}
});
test('reduced-motion presentation avoids silhouette effects and completes in one second',()=>{
 assert.equal(frameAt(499,true).revealed,false);assert.equal(frameAt(500,true).revealed,true);assert.equal(frameAt(1000,true).done,true);assert.equal(frameAt(800,true).white,0);assert.equal(frameAt(800,true).scale,1);
 assert.equal(isActive(),false);assert.equal(play({},()=>{}),false);
});
test('production script includes persistent source identity and cinematic routing for field and battle evolution',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.indexOf('evolution-cinematic.js')<html.indexOf('game.js?v='));
 assert.match(game,/fromId:from\.speciesId/);assert.match(game,/s\.evolutionNews\.slice\(-20\);save\(\)/);
 assert.match(game,/function close\(\)\{\s*if\(battle\)return;\s*if\(startEvolutionCinematics\(close\)\)return;/);
 assert.match(game,/if\(!startEvolutionCinematics\(finishVictory\)\)finishVictory\(\)/);
 assert.match(game,/evolutionNews\.shift\(\);save\(\);/);
});
