import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {createCards, newState, readState, vote, skip, undo, queueFor, summary, exportReview, mergeReview, exportCsv, swipeDecision, STORAGE_KEY, contentRevision, voteStatus, currentVote} from '../map-asset-review-model.mjs';
const root=new URL('../',import.meta.url), read=path=>readFileSync(new URL(path,root),'utf8');
const env={window:{}};vm.runInNewContext(read('data/map-editor-assets.js'),env);
const paths=env.window.CRITTERS_EDITOR_ASSETS, animations=env.window.CRITTERS_EDITOR_ANIMATIONS;
const cards=createCards(paths,animations);
const fixture=createCards(['assets/tree.svg','assets/fence.png','assets/dirt.png','assets2/interactive-animated/water-1.png','assets2/interactive-animated/water-2.png'],[{id:'water',frames:['assets2/interactive-animated/water-1.png','assets2/interactive-animated/water-2.png'],ms:200}]);
for(const [i,c] of fixture.entries())c.revision=String(i+1).repeat(64);
const fixed='2026-12-07T01:00:00.000Z';
test('map review covers every registered non-character map art path exactly once',()=>{
 const actual=cards.flatMap(c=>c.paths);
 const expected=[...new Set([...paths,...animations.flatMap(a=>a.frames)])].filter(p=>!p.startsWith('assets/npc-')).sort();
 assert.deepEqual([...actual].sort(),expected);
 assert.ok(cards.length>1000);
 assert.equal(actual.length,new Set(actual).size);
 assert.equal(cards.length,new Set(cards.map(c=>c.id)).size);
 for(const p of actual){assert.ok(existsSync(new URL(p,root)),p+' is missing');assert.doesNotMatch(p,/assets\/critters\/|battle-scenes|npc-|asset-archive|(?:male|female)\.png/);}
});
test('multi-frame environment groups remain one decision and retain original frame ordering',()=>{
 for(const anim of animations.filter(a=>a.frames.length>1)){
  const card=cards.find(c=>c.id==='animation:'+anim.id);
  assert.ok(card,anim.id);assert.deepEqual(card.paths,Array.from(anim.frames));assert.equal(card.category,'Animated scenery');
 }
});
test('invalid or non-environment paths do not enter the review deck',()=>{
 const bad=createCards(['assets/critters/test.png','assets/male.png','assets/npc-characters.svg','assets/battle-scenes/gym.svg','asset-archive/old.png','../../etc/test.png','assets/foo/../../secret.png','assets/region-map.svg','assets/trees/tree.svg']);
 assert.deepEqual(bad.flatMap(c=>c.paths),['assets/trees/tree.svg']);
});
test('Kyle and Cody have isolated review records and counts; reload retains both',()=>{
 const state=newState(),id=fixture[0].id;
 vote(state,'Kyle',fixture.find(c=>c.id===id),'keep',fixed);
 vote(state,'Cody',fixture.find(c=>c.id===id),'reject',fixed);
 assert.equal(summary(fixture,state,'Kyle').keep,1);
 assert.equal(summary(fixture,state,'Cody').reject,1);
 assert.equal(summary(fixture,state,'Kyle').disagree,1);
 assert.equal(queueFor(fixture,state,'Kyle','All','disagree')[0].id,id);
 assert.equal(queueFor(fixture,state,'Kyle').some(c=>c.id===id),false);
 assert.deepEqual(readState(JSON.parse(JSON.stringify(state)),fixture),state);
 assert.notEqual(STORAGE_KEY,'critters-map-editor-v1');
});
test('skip defers, undo restores votes, and reviewed cards can be reconsidered',()=>{
 const state=newState(),id=fixture[0].id;
 skip(state,'Kyle',id);assert.equal(queueFor(fixture,state,'Kyle').at(-1).id,id);
 assert.equal(summary(fixture,state,'Kyle').pending,fixture.length);
 vote(state,'Kyle',fixture.find(c=>c.id===id),'reject',fixed);
 assert.equal(queueFor(fixture,state,'Kyle','All','reject')[0].id,id);
 assert.equal(state.skipped.Kyle.length,0);
 assert.equal(undo(state,'Kyle'),id);
 assert.equal(state.votes.Kyle[id],undefined);
 assert.equal(queueFor(fixture,state,'Kyle').at(-1).id,id);
 assert.equal(undo(state,'Kyle'),id);
 assert.equal(queueFor(fixture,state,'Kyle')[0].id,id);
 vote(state,'Kyle',fixture.find(c=>c.id===id),'reject',fixed);vote(state,'Kyle',fixture.find(c=>c.id===id),'keep','2026-12-07T02:00:00.000Z');undo(state,'Kyle');
 assert.equal(state.votes.Kyle[id].decision,'reject');
});
test('taking a review export to a second browser preserves both people and merges newest vote by same person',()=>{
 const a=newState(),b=newState(),id=fixture[0].id,id2=fixture[1].id;
 vote(a,'Kyle',fixture.find(c=>c.id===id),'keep',fixed);vote(b,'Cody',fixture.find(c=>c.id===id),'reject',fixed);vote(b,'Cody',fixture.find(c=>c.id===id2),'keep',fixed);
 let r=mergeReview(a,exportReview(fixture,b,fixed),fixture);
 assert.equal(r.added,2);assert.equal(summary(fixture,a,'Kyle').disagree,1);
 vote(b,'Kyle',fixture.find(c=>c.id===id),'reject','2026-12-07T02:00:00.000Z');
 r=mergeReview(a,exportReview(fixture,b,fixed),fixture);assert.equal(r.updated,1);
 assert.equal(a.votes.Kyle[id].decision,'reject');assert.equal(summary(fixture,a,'Kyle').agree,1);
 // Import should not permit an old local undo to silently erase imported decisions.
 assert.equal(undo(a,'Kyle'),null);
 const tie=newState();vote(tie,'Kyle',fixture.find(c=>c.id===id),'keep','2026-12-07T02:00:00.000Z');
 r=mergeReview(a,exportReview(fixture,tie,fixed),fixture);
 assert.equal(r.conflict,1);assert.equal(a.votes.Kyle[id].decision,'reject');
 assert.throws(()=>mergeReview(a,{},fixture),/Not a supported/);
 assert.equal(mergeReview(a,{format:'critters-map-asset-review',version:1,votes:{Kyle:{'unavailable':{decision:'keep',updatedAt:fixed}}}},fixture).unknown,1);
});
test('CSV contains one line per image including every path in animated set and separate expert votes',()=>{
 const state=newState(); const anim=fixture.find(c=>c.id==='animation:water');
 vote(state,'Kyle',anim,'keep',fixed);vote(state,'Cody',anim,'reject',fixed);
 const csv=exportCsv(fixture,state), lines=csv.trim().split('\r\n');
 assert.equal(lines.length,6);
 assert.equal(lines.filter(row=>row.includes('animation:water')&&row.includes('"keep"')&&row.includes('"reject"')&&row.includes('"disagree"')).length,2);
 assert.ok(exportReview(fixture,state,fixed).assets.every(c=>c.paths.length>0));
});
test('swipe only commits a deliberately horizontal move, rejects left and keeps right',()=>{
 assert.equal(swipeDecision(120,15,360),'keep');
 assert.equal(swipeDecision(-120,15,360),'reject');
 assert.equal(swipeDecision(35,4,360),null);
 assert.equal(swipeDecision(140,150,360),null);
 assert.equal(swipeDecision(0,500,360),null);
});
test('standalone HTML loads existing asset manifest without referencing gameplay state',()=>{
 const html=read('map-asset-review.html'), ui=read('map-asset-review-ui.mjs');
 assert.match(html,/data\/map-editor-assets\.js/);assert.match(html,/map-asset-review-ui\.mjs/);
 assert.doesNotMatch(html,/src="(?:game|map-editor)\.js"/);
 for(const id of ['keep','reject','undo','skip','reviewer','exportJson','exportCsv','importJson','filter'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(ui,/pointerup/);assert.match(ui,/localStorage/);
});

test('ordered content hashes distinguish changed or reordered frames even at identical paths',async()=>{
 const hash=(bytes)=>contentRevision(bytes,buf=>webcrypto.subtle.digest('SHA-256',buf));
 const a=Uint8Array.of(1,2),b=Uint8Array.of(3,4);
 const v=await hash([a,b]);assert.match(v,/^[a-f0-9]{64}$/);
 assert.equal(v,await hash([a,b]));assert.notEqual(v,await hash([b,a]));assert.notEqual(v,await hash([a,Uint8Array.of(3,5)]));
});
test('legacy state and exports stay historical, new revisions re-enter deck, and comparable votes require same revision',()=>{
 const c=fixture[0],id=c.id,current={...c,revision:'a'.repeat(64)};
 const state=readState({version:1,votes:{Kyle:{[id]:{decision:'reject',updatedAt:fixed}}}},fixture);
 assert.equal(voteStatus(state,'Kyle',c).kind,'legacy');assert.equal(summary(fixture,state,'Kyle').keep,0);
 vote(state,'Kyle',c,'keep',fixed);vote(state,'Cody',current,'reject',fixed);
 assert.equal(voteStatus(state,'Kyle',current).kind,'changed');assert.equal(summary([current],state,'Kyle').disagree,0);
 assert.equal(queueFor([current],state,'Kyle','All','changed').length,1);
 vote(state,'Kyle',current,'reject','2026-12-07T02:00:00.000Z');
 assert.equal(summary([current],state,'Kyle').agree,1);
 assert.equal(state.archived.Kyle[id].length,2);
 const reload=readState(JSON.parse(JSON.stringify(state)),[current]);assert.equal(reload.archived.Kyle[id].length,2);
 undo(reload,'Kyle');assert.equal(voteStatus(reload,'Kyle',current).kind,'changed');assert.equal(currentVote(reload,'Kyle',c).decision,'keep');
 const target=newState();mergeReview(target,exportReview([current],state,fixed),[current]);
 assert.equal(summary([current],target,'Kyle').agree,1);assert.equal(target.archived.Kyle[id].length,2);
 mergeReview(target,{format:'critters-map-asset-review',version:1,votes:{Kyle:{[id]:{decision:'keep',updatedAt:'2026-12-07T04:00:00.000Z'}}}},[current]);
 assert.equal(summary([current],target,'Kyle').agree,1);assert.equal(target.archived.Kyle[id].find(v=>!v.revision).decision,'keep');
});
