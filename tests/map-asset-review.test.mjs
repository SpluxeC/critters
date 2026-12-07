import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {createCards,sourceLocation,newState,readState,vote,skip,undo,queueFor,summary,exportReview,mergeReview,exportCsv,STORAGE_KEY,contentRevision,optionRevision,voteStatus,currentVote,optionConsensus} from '../map-asset-review-model.mjs';
const root=new URL('../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8');
const env={window:{}};vm.runInNewContext(read('data/map-editor-assets.js'),env);
const paths=env.window.CRITTERS_EDITOR_ASSETS,animations=env.window.CRITTERS_EDITOR_ANIMATIONS,cards=createCards(paths,animations);
const fixture=createCards(['assets/tree.svg','assets/fence.png','assets/dirt.png','assets2/interactive-animated/water-1.png','assets2/interactive-animated/water-2.png'],[{id:'water',frames:['assets2/interactive-animated/water-1.png','assets2/interactive-animated/water-2.png'],ms:200}]);
for(const [i,c] of fixture.entries()){
 c.sourceRevision=String(i+1).repeat(64);c.variantVersion='design-studies-v1';c.revision=String(i+5).repeat(64);
}
const fixed='2026-12-07T01:00:00.000Z',later='2026-12-07T02:00:00.000Z';
test('map review covers all registered environment art uniquely, excludes non-map art',()=>{
 const actual=cards.flatMap(c=>c.paths),expected=[...new Set([...paths,...animations.flatMap(a=>a.frames)])].filter(p=>!p.startsWith('assets/npc-')).sort();
 assert.deepEqual([...actual].sort(),expected);assert.ok(cards.length>1000);
 assert.equal(actual.length,new Set(actual).size);assert.equal(cards.length,new Set(cards.map(c=>c.id)).size);
 for(const p of actual){assert.ok(existsSync(new URL(p,root)),p+' is missing');assert.doesNotMatch(p,/assets\/critters\/|battle-scenes|npc-|asset-archive|(?:male|female)\.png/);}
});
test('multi-frame groups keep original frame order, human-readable asset title and context',()=>{
 for(const anim of animations.filter(a=>a.frames.length>1)){
  const card=cards.find(c=>c.id==='animation:'+anim.id);
  assert.ok(card,anim.id);assert.deepEqual(card.paths,Array.from(anim.frames));assert.equal(card.category,'Animated scenery');
  assert.match(sourceLocation(card),/Animated scenery/);
 }
 const card=createCards(['assets/outdoor-scenery/outdoor-bamboo-3-059.png'])[0];
 assert.match(card.title,/bamboo.*set 3, tile 059/i);assert.match(sourceLocation(card),/outdoor scenery/);
});
test('invalid or non-environment paths do not enter review deck',()=>{
 const bad=createCards(['assets/critters/test.png','assets/male.png','assets/npc-characters.svg','assets/battle-scenes/gym.svg','asset-archive/old.png','../../etc/test.png','assets/foo/../../secret.png','assets/region-map.svg','assets/trees/tree.svg']);
 assert.deepEqual(bad.flatMap(c=>c.paths),['assets/trees/tree.svg']);
});
test('all 16 four-option combinations including zero are valid; malformed picks rejected',()=>{
 const c=fixture[0];
 for(let mask=0;mask<16;mask++){
  const state=newState(),picks=[0,1,2,3].filter(i=>(mask>>i)&1);
  assert.equal(vote(state,'Kyle',c,picks,fixed),true);
  assert.deepEqual(currentVote(state,'Kyle',c).selected,picks);
  const s=summary(fixture,state,'Kyle');
  assert.equal(s.selected,picks.length?1:0);assert.equal(s.none,picks.length?0:1);assert.equal(s.pending,fixture.length-1);
 }
 const state=newState();
 for(const picks of [[-1],[4],[0,0],['1'],null,'keep'])assert.equal(vote(state,'Kyle',c,picks,fixed),false);
 assert.equal(vote(state,'Kyle',{...c,revision:null},[],fixed),false);
 assert.equal(summary(fixture,state,'Kyle').pending,fixture.length);
});
test('Kyle and Cody ballots remain independent; per-option agreement compares both selected and unselected',()=>{
 const state=newState(),c=fixture[0];
 vote(state,'Kyle',c,[2,0],fixed);vote(state,'Cody',c,[1,0],fixed);
 assert.deepEqual(currentVote(state,'Kyle',c).selected,[0,2]);
 assert.deepEqual(optionConsensus(state,c),[
  {id:'A',kyle:true,cody:true,agreement:'agree'},{id:'B',kyle:false,cody:true,agreement:'disagree'},
  {id:'C',kyle:true,cody:false,agreement:'disagree'},{id:'D',kyle:false,cody:false,agreement:'agree'}]);
 assert.equal(summary(fixture,state,'Kyle').disagree,1);
 assert.equal(queueFor(fixture,state,'Kyle','All','disagree')[0].id,c.id);
 assert.equal(queueFor(fixture,state,'Kyle').some(x=>x.id===c.id),false);
 assert.deepEqual(readState(JSON.parse(JSON.stringify(state)),fixture),state);
 assert.notEqual(STORAGE_KEY,'critters-map-editor-v1');
});
test('skip defers; undo restores multi-select and no-choice ballots',()=>{
 const state=newState(),c=fixture[0];skip(state,'Kyle',c.id);
 assert.equal(queueFor(fixture,state,'Kyle').at(-1).id,c.id);
 vote(state,'Kyle',c,[1,3],fixed);
 assert.equal(queueFor(fixture,state,'Kyle','All','selected')[0].id,c.id);
 assert.equal(undo(state,'Kyle'),c.id);assert.equal(currentVote(state,'Kyle',c),null);
 assert.equal(queueFor(fixture,state,'Kyle').at(-1).id,c.id);assert.equal(undo(state,'Kyle'),c.id);
 vote(state,'Kyle',c,[],fixed);assert.equal(queueFor(fixture,state,'Kyle','All','none')[0].id,c.id);
 vote(state,'Kyle',c,[0,1,2,3],later);undo(state,'Kyle');assert.deepEqual(currentVote(state,'Kyle',c).selected,[]);
});
test('merge independent reviewers, newest same-revision record, timestamp conflict, and undo history safety',()=>{
 const a=newState(),b=newState(),c=fixture[0],other=fixture[1];
 vote(a,'Kyle',c,[1],fixed);vote(b,'Cody',c,[],fixed);vote(b,'Cody',other,[2],fixed);
 let r=mergeReview(a,exportReview(fixture,b,fixed),fixture);assert.equal(r.added,2);assert.equal(summary(fixture,a,'Kyle').disagree,1);
 vote(b,'Kyle',c,[],later);r=mergeReview(a,exportReview(fixture,b,fixed),fixture);assert.equal(r.updated,1);
 assert.deepEqual(currentVote(a,'Kyle',c).selected,[]);assert.equal(summary(fixture,a,'Kyle').agree,1);assert.equal(undo(a,'Kyle'),null);
 const tie=newState();vote(tie,'Kyle',c,[2],later);r=mergeReview(a,exportReview(fixture,tie,fixed),fixture);
 assert.equal(r.conflict,1);assert.deepEqual(currentVote(a,'Kyle',c).selected,[]);
 assert.throws(()=>mergeReview(a,{},fixture),/Not a supported/);
 assert.equal(mergeReview(a,{format:'critters-map-asset-review',version:1,votes:{Kyle:{unavailable:{decision:'keep',updatedAt:fixed}}}},fixture).unknown,1);
});
test('ordered source frame bytes and exact variant scheme determine revision',async()=>{
 const digest=buf=>webcrypto.subtle.digest('SHA-256',buf),hash=frames=>contentRevision(frames,digest);
 const a=Uint8Array.of(1,2),b=Uint8Array.of(3,4),first=await hash([a,b]);
 assert.match(first,/^[a-f0-9]{64}$/);assert.equal(first,await hash([a,b]));assert.notEqual(first,await hash([b,a]));
 const c=await optionRevision(first,'v1',digest);
 assert.match(c,/^[a-f0-9]{64}$/);assert.equal(c,await optionRevision(first,'v1',digest));
 assert.notEqual(c,await optionRevision(first,'v2',digest));assert.notEqual(c,await optionRevision(await hash([a]),'v1',digest));
 // Earlier-art animation revisions can include more than one immutable SHA.
 assert.match(await optionRevision(first,'v1|'+('a'.repeat(40)+'|').repeat(4),digest),/^[a-f0-9]{64}$/);
});
test('binary votes stay history, changed options re-enter deck, legacy import cannot override current',()=>{
 const c=fixture[0],id=c.id,current={...c,revision:'f'.repeat(64),variantVersion:'design-studies-v2'};
 const state=readState({version:2,votes:{Kyle:{[id]:{decision:'reject',updatedAt:fixed,revision:c.sourceRevision}}}},fixture);
 assert.equal(voteStatus(state,'Kyle',c).kind,'legacy');assert.equal(summary(fixture,state,'Kyle').selected,0);
 vote(state,'Kyle',c,[2],fixed);vote(state,'Cody',current,[2],fixed);
 assert.equal(voteStatus(state,'Kyle',current).kind,'changed');assert.equal(summary([current],state,'Kyle').agree,0);
 assert.equal(queueFor([current],state,'Kyle','All','changed').length,1);
 vote(state,'Kyle',current,[2],later);assert.equal(summary([current],state,'Kyle').agree,1);
 assert.equal(state.archived.Kyle[id].length,2);
 const reload=readState(JSON.parse(JSON.stringify(state)),[current]);assert.equal(reload.archived.Kyle[id].length,2);
 undo(reload,'Kyle');assert.equal(voteStatus(reload,'Kyle',current).kind,'changed');assert.deepEqual(currentVote(reload,'Kyle',c).selected,[2]);
 const target=newState();mergeReview(target,exportReview([current],state,fixed),[current]);assert.equal(summary([current],target,'Kyle').agree,1);
 mergeReview(target,{format:'critters-map-asset-review',version:1,votes:{Kyle:{[id]:{decision:'keep',updatedAt:later}}}},[current]);
 assert.equal(summary([current],target,'Kyle').agree,1);assert.equal(target.archived.Kyle[id].find(v=>!v.revision).decision,'keep');
});
test('JSON and CSV preserve four exact choice statuses, revisions and each animation path',()=>{
 const state=newState(),anim=fixture.find(c=>c.id==='animation:water');
 vote(state,'Kyle',anim,[0,2],fixed);vote(state,'Cody',anim,[],fixed);
 const payload=exportReview(fixture,state,fixed,{version:'design-studies-v1'});
 const a=payload.assets.find(c=>c.id===anim.id);assert.equal(payload.version,3);
 assert.deepEqual(a.decisions.Kyle.selected,[0,2]);assert.deepEqual(a.decisions.Cody.selected,[]);
 assert.equal(a.options[1].agreement,'agree');assert.equal(a.options[2].agreement,'disagree');assert.equal(a.sourceRevision,anim.sourceRevision);
 const csv=exportCsv(fixture,state),lines=csv.trim().split('\r\n');
 assert.equal(lines.length,6);assert.match(lines[0],/"kyle_A","cody_A","A_agreement"/);
 assert.equal(lines.filter(row=>row.includes('animation:water')&&row.includes('"A+C"')&&row.includes('"None"')&&row.includes('"disagree"')).length,2);
});
test('standalone page has separate four-option controls; never references gameplay state',()=>{
 const html=read('map-asset-review.html'),ui=read('map-asset-review-ui.mjs');
 assert.match(html,/data\/map-editor-assets\.js/);assert.match(html,/map-asset-review-ui\.mjs/);
 assert.doesNotMatch(html,/src="(?:game|map-editor)\.js"/);
 for(const id of ['save','clear','optionGrid','undo','skip','reviewer','exportJson','exportCsv','importJson','filter','location'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(ui,/aria-pressed/);assert.match(ui,/pointerup/);assert.match(ui,/localStorage/);assert.match(ui,/createVariantFrames/);
});
