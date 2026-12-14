import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../game.js',import.meta.url),'utf8');
test('projected ground and water effects share the same visual material resolver',()=>{
 const a=source.indexOf('function hoshinoProjectedVisualTile('),b=source.indexOf('function hoshinoOutdoorTile(',a);
 const c=vm.createContext({window:{CRITTERS_TOWN_ART:{groundMaterial:()=>null}},hoshinoSettlementRestrictionKind:(d,t)=>d.kind||t});
 vm.runInContext(source.slice(a,b),c);
 const r={nav:{mapDetail:()=>({kind:'water'})}};
 assert.equal(c.hoshinoProjectedVisualTile(r,{tile:'grass',position:{map:'town',x:0,y:0}}),'water');
 assert.equal(c.hoshinoProjectedVisualTile(r,{tile:'grass',position:{map:'region',x:0,y:0}}),'grass');
 assert.equal(c.hoshinoProjectedVisualTile(r,null),null);
 assert.match(source,/const tile=sample\?hoshinoProjectedVisualTile\(r,sample\):hoshinoOutdoorTile/);
 assert.match(source,/hoshinoVisualKind\(hoshinoProjectedVisualTile\(hoshinoRuntime,sample\)\)==='water'/);
});
test('regional polish protects furniture, entrance buffers and occupied lots',()=>{
 assert.match(source,/new Set\(\[\.\.\.props,\.\.\.view\.furniture\]/);
 assert.match(source,/if\(entranceBuffer\.has\(x\+','\+y\)\)continue/);
 assert.match(source,/!occupiedLots\.has\(x\+','\+y\)/);
});
test('unified interface and final renderer are loaded',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/assets\/hoshino-interface\.css\?v=11\.26\.11/);
 assert.match(html,/src="game\.js\?v=[^"]+"/);
});
