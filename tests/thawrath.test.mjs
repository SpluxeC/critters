import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const game=read('game.js').toString();
const roster=json('data/critters.json').species;
const id='cr-148-sootsprite';
test('all approved December battle sprite pairs are registered and preserve the stable slots',()=>{
 assert.deepEqual(roster,json('data/critters-rebalanced.json').species);
 assert.equal(roster[147].speciesId,id);
 assert.equal(roster[147].name,'Thawrath');
 assert.deepEqual(roster[147].types,['Ice']);
 assert.equal(roster[147].legacySpeciesId,'cr-048-sootsprite');
 for(const art of [roster[147].art,roster[147].art.battleForms.Fire,...[173,205,212].map(i=>roster[i].art)]){
  for(const p of [art.spritePath,art.rearSpritePath]){
   const b=read(p);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20),b[25]],[96,96,6]);
  }
 }
 const catalog=json('data/moves.json').moves;
 for(const [move,type] of [['thawrath-reignite','Fire'],['thawrath-flash-freeze','Ice']]){
  const m=catalog.find(m=>m.id===move);
  assert.deepEqual([m.type,m.category,m.target,m.power],[type,'status','self',0]);
  assert.deepEqual(m.exclusiveSpeciesIds,[id]);
  assert.ok(roster[147].levelUp.some(e=>e.level===1&&e.moveId===move));
 }
});
test('changes take effect only at the next turn boundary and never in saved species metadata',()=>{
 const p={speciesId:id,type:'Ice',types:['Ice'],name:'Thawrath',hp:30};
 const q={speciesId:id,type:'Ice',types:['Ice'],name:'Enemy Thawrath',hp:30};
 const battle={turn:1},log=[];
 const art={...roster[147].art};
 const code=game.slice(game.indexOf('function queueThawrathForm('),game.indexOf('function resolveTeamTurn(')-6);
 const types=game.slice(game.indexOf('function defendTypes('),game.indexOf('function typeMatchup('));
 const a=vm.runInNewContext(code+'\n'+types+'\n({queueThawrathForm,applyThawrathForms,defendTypes})',{battle,s:{party:[p]},activeAllies:()=>[0],activeEnemies:()=>[0],isKnownType:t=>['Fire','Ice'].includes(t)});
 battle.enemies=[q];
 a.queueThawrathForm(p,'Fire',log);
 a.applyThawrathForms(log);
 assert.equal(a.defendTypes(p).join(),'Ice');
 assert.match(log[0],/rest/i);
 battle.turn++;a.applyThawrathForms(log);
 assert.equal(a.defendTypes(p).join(),'Fire');
 assert.equal(a.defendTypes(q).join(),'Ice');
 assert.deepEqual(p.types,['Ice']);
 a.queueThawrathForm(p,'Ice',log);
 assert.equal(a.defendTypes(p).join(),'Fire');
 battle.turn++;a.applyThawrathForms(log);
 assert.equal(a.defendTypes(p).join(),'Ice');
 a.queueThawrathForm(q,'Fire',log);q.hp=0;battle.turn++;a.applyThawrathForms(log);
 assert.equal(a.defendTypes(q).join(),'Ice');
});
test('battle rendering selects both actual angles for each form and Index stays Ice outside combat',()=>{
 const sp=roster[147],p={speciesId:id,name:sp.name};
 const battle={critterForms:new Map()};
 const art=game.slice(game.indexOf('function activeCritterBattleArt('),game.indexOf('function registeredLearnset('));
 const render=game.slice(game.indexOf('function battleFigureArtwork('),game.indexOf('function sceneFigure('));
 const a=vm.runInNewContext(art+'\n'+render+'\n({battleFigureArtwork,critterSpritePath})',{
  battle,speciesFor:()=>sp,escapeHtml:x=>String(x),STARTER_REAR_BATTLE_SPRITES:{}
 });
 assert.equal(a.critterSpritePath(p),sp.art.spritePath);
 assert.match(a.battleFigureArtwork(p,'ally'),/ice-rear\.png/);
 assert.match(a.battleFigureArtwork(p,'enemy'),/ice-front\.png/);
 battle.critterForms.set(p,'Fire');
 assert.match(a.battleFigureArtwork(p,'ally'),/fire-rear\.png/);
 assert.match(a.battleFigureArtwork(p,'enemy'),/fire-front\.png/);
 battle.critterForms.clear();
 assert.equal(a.critterSpritePath(p),sp.art.spritePath);
});
