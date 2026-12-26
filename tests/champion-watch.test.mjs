import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';

const code=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const part=(begin,end)=>code.slice(code.indexOf(begin),code.indexOf(end,code.indexOf(begin)));
const ids=['grass','tide','reed','summit','ember','glacier','gale','relic'];
function run(body){
 const context={Object,Set,Array,Math,Number,String,
  escapeHtml:x=>String(x).replaceAll('<','&lt;'),watchWeatherSVG:()=>'<svg/>',isEgg:p=>!!p?.isEgg,
  indexMenuIcon:()=>'<svg/>',indexModuleIcon:()=>'<svg/>',critterSpriteTag:()=>'<img class="live-portrait">'};
 return vm.runInNewContext(part('const GYM_CHALLENGES=','function gymChallenge(')
  +part('function gymEarned(','function gymRequirements(')
  +part('const INDEX_WATCH_DESIGNS=','function watchClockLabel(')
  +part('const WATCH_GEM_ART=','function watchDesignCards(')
  +part('function indexChampionFace(','function indexMain(')
  +part('const PARAGON_MEMBERS=','function registerParagon(')+body,context);
}
const stateCode=`const ready={gymProgress:{earned:Object.fromEntries(GYM_CHALLENGES.map(g=>[g.id,true]))},
 badges:8,party:[{name:'Test <Critter>',hp:2,maxHp:4}],installed:['Power Coil',null,'Guard Plate'],trainerProgress:{indexStyle:'champion',watchDesigns:['industrial']},paragonProgress:{registered:true,cleared:PARAGON_MEMBERS.map(m=>m.id),championDefeated:true}};`;
test('all eight approved jewels have distinct in-game art; unearned slots stay empty',()=>{
 const output=JSON.parse(run(stateCode+`JSON.stringify([0,7,8].map(n=>watchBadgeRingHTML({...ready,badges:n,gymProgress:{earned:Object.fromEntries(GYM_CHALLENGES.slice(0,n).map(g=>[g.id,true]))}})))`));
 for(const [i,n] of [0,7,8].entries()){
  assert.equal((output[i].match(/data-earned="true"/g)||[]).length,n);
  assert.equal((output[i].match(/data-watch-badge=/g)||[]).length,8);
 }
 for(const id of ids){
  assert.match(output[2],new RegExp('/'+id+'\\.webp'));
  assert.ok(existsSync(new URL('../assets/watch-badges/'+id+'.webp',import.meta.url)));
 }
});
test('the Champion design is unlocked by the actual Championship, not all badges or a forged legacy finish',()=>{
 const states=JSON.parse(run(stateCode+`JSON.stringify([
 watchDesignOwned('champion',ready), watchDesignOwned('champion',{...ready,paragonProgress:{...ready.paragonProgress,championDefeated:false}}),
 watchDesignOwned('champion',{...ready,paragonProgress:{...ready.paragonProgress,cleared:[]}}),
 watchDesignOwned('champion',{...ready,badges:7,gymProgress:{earned:{}}}),
 watchDesignOwned('industrial',ready),activeWatchDesign(ready)
 ])`));
 assert.deepEqual(states,[true,false,false,false,true,'champion']);
});
test('Champion screen renders actual current party, HP, and installed effects',()=>{
 const html=run(stateCode+'indexChampionFace(ready)');
 assert.match(html,/Test &lt;Critter>/);
 assert.match(html,/2\/4 HP/);
 assert.match(html,/live-portrait/);
 assert.match(html,/Power Coil/);
 assert.match(html,/Guard Plate/);
 assert.doesNotMatch(html,/Weakening Field/);
});
