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
 assert.match(game,/function close\(\)\{\s*if\(battle\)return;\s*if\(typeof window!=='undefined'&&window\.CRITTERS_EVOLUTION_CINEMATIC&&startEvolutionCinematics\(close\)\)return;/);
 assert.match(game,/if\(typeof window==='undefined'\|\|!window\.CRITTERS_EVOLUTION_CINEMATIC\|\|!startEvolutionCinematics\(finishVictory\)\)finishVictory\(\)/);
 assert.match(game,/evolutionNews\.shift\(\);save\(\);/);
});

test('actual game routing plays queued evolutions in order, saves acknowledgement and resumes once',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 const records=[{from:'Drizzlet',to:'Riptalon',fromId:'one',toId:'two',level:16},{from:'Riptalon',to:'Tidalisk',fromId:'two',toId:'three',level:32}];
 const speciesRegistry=new Map([['one',{name:'Drizzlet',art:'one.png',types:['Water']}],['two',{name:'Riptalon',art:'two.png',types:['Water']}],['three',{name:'Tidalisk',art:'three.png',types:['Water']}]]);
 let active=false,callback,finished=0,saves=0;const played=[];
 const state={evolutionNews:records.slice()};
 const c=vm.createContext({s:state,battle:null,screen:'game',modal:false,speciesRegistry,critterSpritePath:sp=>sp.art,finishWatchGesture:()=>{},releaseMovement:()=>{},suspendWorldNotice:()=>{},save:()=>saves++,console,window:{CRITTERS_EVOLUTION_CINEMATIC:{isActive:()=>active,play:(r,done)=>{played.push(r);callback=done;active=true;return true;}}}});
 vm.runInContext(game.slice(game.indexOf('function flushEvolutionNotices('),game.indexOf('function evolutionNotification(')),c);
 assert.equal(c.startEvolutionCinematics(()=>finished++),true);
 assert.equal(played[0].fromSprite,'one.png');assert.equal(played[0].toSprite,'two.png');assert.equal(state.evolutionNews.length,2);
 assert.equal(c.startEvolutionCinematics(()=>finished++),true);assert.equal(played.length,1);
 active=false;callback();assert.equal(played.length,2);assert.equal(state.evolutionNews.length,1);
 active=false;callback();assert.equal(state.evolutionNews.length,0);assert.equal(saves,2);assert.equal(finished,1);
});
test('fourth attack clears the command dock while original surrounding move positions remain',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/--battle-command-height:calc\(2 \* var\(--battle-command-row\) \+ var\(--battle-command-gap\)\)/);
 assert.match(html,/--battle-move-clearance:calc\(var\(--battle-narrator-height\) \+ var\(--battle-safe-bottom\) \+ var\(--battle-command-height\) \+ 10px\)/);
 const fix=html.slice(html.indexOf('/* Phase 11.21 — retain the original'),html.lastIndexOf('</style>'));
 assert.match(fix,/\.combatArena \.battleMovesAround \.battleMove:nth-child\(4\)\{\s*top:auto!important;bottom:max\(23%,var\(--battle-move-clearance\)\)!important/);
 assert.match(fix,/right:9%!important;top:auto!important;\s*bottom:max\(calc\(31% \+ 10px\),var\(--battle-move-clearance\)\)!important/);
 assert.doesNotMatch(fix,/\.battleMovesAround\s*\{/);
 assert.doesNotMatch(fix,/\.battleMove:nth-child\((?!4\))/);
 for(const [slot,top] of [[1,36],[2,69],[3,70]]) assert.match(html,new RegExp('nth-child\\(4n\\+'+slot+'\\)\\{[^}]*top:'+top+'%!important'));
});
