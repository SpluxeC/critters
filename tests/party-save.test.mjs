import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const start=game.indexOf('function commitCenterPartyChange('),end=game.indexOf('function manageParty()',start);
assert.ok(start>=0&&end>start);
function fixture(success){
 const a={speciesId:'a',movePP:{m:2},heldItem:'Mend Pellet',hp:7},b={speciesId:'b',hp:11};
 const s={party:[a],storage:[b]};let writes=0,saved;
 const c=vm.createContext({s,battle:null,save:()=>{writes++;if(success)saved=JSON.parse(JSON.stringify(s));return success}});
 vm.runInContext(game.slice(start,end),c);
 return {a,b,s,c,writes:()=>writes,saved:()=>saved};
}
test('party swap persists the complete records with a single save',()=>{
 const f=fixture(true);
 assert.equal(f.c.commitCenterPartyChange(()=>{[f.s.party[0],f.s.storage[0]]=[f.s.storage[0],f.s.party[0]]}),true);
 assert.equal(f.writes(),1);
 assert.equal(f.s.party[0],f.b);
 assert.deepEqual(f.saved().storage[0],f.a);
});
test('failed save restores roster and storage ordering without losing metadata',()=>{
 const f=fixture(false);
 assert.equal(f.c.commitCenterPartyChange(()=>{f.s.storage.push(f.s.party.splice(0,1)[0])}),false);
 assert.deepEqual(Array.from(f.s.party),[f.a]);
 assert.deepEqual(Array.from(f.s.storage),[f.b]);
 assert.equal(f.writes(),1);
});
test('party changes cannot run during battle',()=>{
 const f=fixture(true);f.c.battle={};
 assert.equal(f.c.commitCenterPartyChange(()=>assert.fail('unexpected change')),false);
 assert.equal(f.writes(),0);
});
