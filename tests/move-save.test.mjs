import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const game=read('game.js'),species=JSON.parse(read('data/critters.json')).species;
const catalog=JSON.parse(read('data/moves.json'));
const weather=new Function(game.slice(game.indexOf('const EMERALD_WEATHER_MOVES='),game.indexOf('function abilityFor(p)'))+'return EMERALD_WEATHER_MOVES')();
const all=[...catalog.moves,...weather];
const baseline=read('docs/phase-17.1-move-audit.md').split('\n').filter(x=>x.startsWith('| ')&&!x.startsWith('| Stable')).map(x=>x.split('|')[1].trim());
function buildMoveHarness(game,all,species){
 const start=game.indexOf('const moveRegistry='),end=game.indexOf('async function loadCritterMoveData()',start);
 if(start<0||end<=start)throw Error('Missing move source');
 return new Function('all','species','isEgg','normalizeMajorStatus',game.slice(start,end)+
 '\nfor(const m of all)registerClassifiedMove(m);for(const sp of species)speciesRegistry.set(sp.speciesId,sp);moveDataReady=speciesDataReady=true;return {normalizeMoves,refillMovePP,savedMoveId,savedMovePP,validMove,gainLevelMoves,opponentLoadouts,setReady:(m,s)=>{moveDataReady=m;speciesDataReady=s}};')(all,species,p=>!!p?.isEgg,()=>{});
}
function runChecks(assert,game,all,species,baseline){
 const api=buildMoveHarness(game,all,species),ids=new Set(all.map(m=>m.id));
 assert.equal(ids.size,all.length,'unique move IDs');
 assert.equal(new Set(all.map(m=>m.name.toLowerCase())).size,all.length,'unique current names');
 assert.equal(baseline.length,322,'audit baseline');
 for(const id of baseline)assert.ok(ids.has(id),'missing historic ID '+id);
 for(const sp of species)for(const row of sp.levelUp||[])assert.ok(ids.has(row.moveId),sp.speciesId+' unresolved '+row.moveId);
 const legacy={'Thunder Wave':'nerve-jolt','Confuse Ray':'confound','Quick Attack':'quick-nudge','Double Team':'sidestep','Fire Jab':'cinder-tap','Embercoil':'embercoil','Sandstorm':'dust-gale','Hail':'frostfall'};
 for(const [label,id] of Object.entries(legacy)){assert.equal(api.savedMoveId(label),id,label);assert.equal(api.savedMovePP({movePP:{[label]:0}}).get(id),0,label);}
 assert.equal(api.savedMoveId('made-up unknown move'),null);
 for(const [id,label] of [['nerve-jolt','Thunder Wave'],['cinder-tap','Fire Jab']]){
  const max=api.validMove(id).pp;
  assert.equal(api.savedMovePP({movePP:{[id]:0,[label]:max}}).get(id),0);
  assert.equal(api.savedMovePP({movePP:{[label]:max,[id]:0}}).get(id),0);
  assert.equal(api.savedMovePP({movePP:{[id]:max+90}}).get(id),max);
  assert.equal(api.savedMovePP({movePP:{[id]:-9}}).get(id),0);
  assert.equal(api.savedMovePP({movePP:{[id]:2.9}}).get(id),2);
 }
 const pending={speciesId:species[0].speciesId,type:species[0].types[0],level:5,moves:['Opening Flick'],movePP:{'Opening Flick':0}};
 const snapshot=JSON.stringify(pending);
 api.setReady(true,false);api.normalizeMoves(pending);assert.equal(JSON.stringify(pending),snapshot);
 api.setReady(false,true);api.normalizeMoves(pending);assert.equal(JSON.stringify(pending),snapshot);
 api.setReady(true,true);api.normalizeMoves(pending);assert.equal(pending.movePP['opening-flick'],0);
 const egg={isEgg:true,moves:['unknown'],movePP:{unknown:0}};const eggSnapshot=JSON.stringify(egg);api.normalizeMoves(egg);assert.equal(JSON.stringify(egg),eggSnapshot);
 let scenarios=0;
 for(const sp of species)for(const level of [1,5,10,20,35,50,70,100]){
   const p={speciesId:sp.speciesId,type:sp.types[0],level,moves:[],movePP:{}};
   api.normalizeMoves(p);
   assert.ok(p.moves.length>=1&&p.moves.length<=4,sp.speciesId);
   assert.equal(new Set(p.moves).size,p.moves.length);
   for(const id of p.moves){const m=api.validMove(id);assert.ok(m);assert.equal(p.movePP[id],m.pp);assert.ok(!m.exclusive||(m.exclusiveSpeciesIds.includes(sp.speciesId)&&level>=m.signatureMinLevel));}
   const legacySave=JSON.parse(JSON.stringify(p));legacySave.moves=p.moves.map(id=>api.validMove(id).name);legacySave.movePP=Object.fromEntries(p.moves.map(id=>[api.validMove(id).name,0]));
   api.normalizeMoves(legacySave);
   assert.equal(JSON.stringify(legacySave.moves),JSON.stringify(p.moves),sp.speciesId+' stable IDs');
   for(const id of p.moves)assert.equal(legacySave.movePP[id],0,sp.speciesId+' depleted PP '+id);
   const reloaded=JSON.parse(JSON.stringify(legacySave));api.normalizeMoves(reloaded);
   assert.equal(JSON.stringify(reloaded),JSON.stringify(legacySave),'idempotent reload');
   api.refillMovePP(reloaded);for(const id of p.moves)assert.equal(reloaded.movePP[id],api.validMove(id).pp);
   scenarios++;
 }
 const foe={type:'Electric',level:50,moves:['Thunder Wave','Opening Flick'],movePP:{'Thunder Wave':1,'Opening Flick':0}};
 api.opponentLoadouts.set(foe,['nerve-jolt','opening-flick']);api.normalizeMoves(foe);
 assert.equal(foe.movePP['nerve-jolt'],1);assert.equal(foe.movePP['opening-flick'],0);
 return scenarios;
}
test('Phase 17.9 permanent move IDs and PP survive save migration',()=>{assert.equal(catalog.moveCount,catalog.moves.length);assert.equal(runChecks(assert,game,all,species,baseline),species.length*8);});
