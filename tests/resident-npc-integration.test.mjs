import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const game=read('game.js').toString(),ctx=vm.createContext({});
vm.runInContext(game.slice(game.indexOf('const GYM_LEADER_ART='),game.indexOf('function npcSheetMetrics')),ctx);
const bp=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const api=createRequire(import.meta.url)('../npc-styles-hd.js');
const all=[...bp.region.npcs.map(p=>({p,map:'region'})),...Object.entries(bp.details).flatMap(([map,m])=>[...(m.npcs||[]).map(p=>({p,map})),...(m.places||[]).flatMap(b=>(b.interior?.npcs||[]).map(p=>({p,map:'interior:'+b.id})))])];
test('72 authored general residents cover all 12 published HD designs; every resident has art',()=>{
 const residents=all.filter(({p})=>p.type==='resident');
 assert.equal(residents.length,104);
 const selected=residents.filter(({p,map})=>ctx.uploadedNpcName(p,map)?.startsWith('npc-resident-'));
 assert.equal(selected.length,72);
 const styles=new Set();
 for(const {p,map} of selected){
  const before=JSON.stringify(p),art=ctx.uploadedNpcName(p,map);
  assert.ok(api.namedProfile(art));assert.ok(read('assets/npc-styles-hd/'+art+'.png').length>0);
  styles.add(art);
  assert.equal(ctx.uploadedNpcName({...p,kind:'resident',x:p.x+1,y:p.y+1},map),art);
  assert.equal(JSON.stringify(p),before);
 }
 assert.equal(styles.size,12);
 for(const {p,map} of residents)assert.ok(ctx.uploadedNpcName(p,map),p.id);
 assert.equal(ctx.uploadedNpcName({id:'hoshino-16d0418eac425d70bc9c',type:'resident'},'start'),'npc-mother');
});
test('prior occupational, trainer, rival and story art retains priority',()=>{
 for(const {p,map} of all){
  const actual=ctx.uploadedNpcName(p,map);
  if(p.type!=='resident')assert.ok(!actual?.startsWith('npc-resident-'),p.id);
  const role=ctx.occupationalArt(p)||ctx.trainerClassArt(p);
  if(p.type==='resident'&&role)assert.equal(actual,role,p.id);
 }
 assert.equal(ctx.uploadedNpcName({id:'paragon-1'},'region'),'npc-paragon-veyra');
 assert.equal(ctx.uploadedNpcName({quest:'eclipse-marsh-contact'},'region'),'npc-veil-operative-female');
 assert.equal(ctx.uploadedNpcName({id:'leader',kind:'leader'},'gym'),'npc-gym-leader-grass');
 assert.equal(ctx.residentArt({type:'resident',editorArt:'custom'},'region'),null);
 assert.equal(ctx.residentArt({type:'resident',quest:'story'},'region'),null);
 assert.equal(ctx.residentArt({kind:'routetrainer'},'region'),null);
 const p={kind:'',homeX:5,homeY:7,x:5,y:7};
 assert.match(ctx.residentArt(p,'town'),/^npc-resident-/);
 assert.equal(ctx.residentArt({...p,x:6,y:8},'town'),ctx.residentArt(p,'town'));
});
test('resident art is a pure lookup and coexists with object-anchored scenes',()=>{
 const scenes=createRequire(import.meta.url)('../npc-scenes.js');
 const copy=JSON.parse(JSON.stringify(bp));
 const report=scenes.apply(copy);
 const after=[...Object.values(copy.details).flatMap(m=>[...(m.npcs||[]),...(m.places||[]).flatMap(b=>b.interior?.npcs||[])])];
 let anchored=0;
 for(const {p,map} of all){
  const before=ctx.uploadedNpcName(p,map);
  if(!before?.startsWith('npc-resident-'))continue;
  const q=after.find(n=>n.id===p.id);assert.ok(q);
  assert.equal(ctx.uploadedNpcName(q,map),before);
  assert.equal(q.dialogue,p.dialogue);
  if(report.some(r=>r.id===q.id&&r.placed)){assert.ok(q.ambientDialogue?.anchorId);anchored++;}
 }
 assert.ok(anchored>0);
});
