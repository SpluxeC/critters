'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{validateElevationPlan,compileNavigation,chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs'),T=require('./construction.js'),fs=require('node:fs'),path=require('node:path');
const record=(x,y,id)=>({x,y,...T.spec(id)}),map={w:12,h:12,elevation:{},places:[]},nav={valid:()=>true,endpoints:()=>[]};
function check(a,m=map,n=nav){return validateElevationPlan(m,new Map(a.map(q=>[q.x+','+q.y,q])),T,n,'v')}
const raised=record(5,5,'build:raised:1'),stair=record(5,6,'build:stairs:N:1'),ledge=record(6,5,'build:ledge:E:1');
test('raised ground, uphill stairs and downhill ledge have explicit levels',()=>check([raised,stair,ledge]));
test('platform without return staircase is rejected',()=>assert.throws(()=>check([raised,ledge]),/staircase/));
test('missing upper surface and wrong direction reject',()=>{assert.throws(()=>check([stair]));assert.throws(()=>check([raised,record(5,6,'build:stairs:S:1')]))});
test('protected landing rejects traversal',()=>assert.throws(()=>check([raised,stair,ledge],{...map,restrictions:{'7,5':'land'}})));
test('native navigation patch parses and rejects repeated or drifted input',()=>{const s=fs.readFileSync(path.resolve(__dirname,'../../hoshino-navigation.js'),'utf8'),r=compileNavigation(s);assert.notEqual(r.sourceSha256,r.candidateSha256);assert.match(r.candidate,/editorConstruction/);assert.throws(()=>compileNavigation(r.candidate));assert.throws(()=>compileNavigation('bad'))});

test('chart graph rejects splitting or joining prior components and new directed edges',()=>{
 const graph=(labels,edges)=>({labels:new Map(labels),edges:new Map(edges)});
 const baseline=graph([[0,1],[1,1],[2,2]],[[0,[1]],[1,[0]],[2,[]]]);
 assert.equal(compareChartConnectivity(baseline,baseline),true);
 assert.throws(()=>compareChartConnectivity(baseline,graph([[0,1],[1,2],[2,3]],[[0,[]],[1,[]],[2,[]]])),/disconnects/);
 assert.throws(()=>compareChartConnectivity(baseline,graph([[0,1],[1,1],[2,1]],[[0,[1]],[1,[0,2]],[2,[1]]])),/merges/);
 assert.throws(()=>compareChartConnectivity(baseline,graph([[0,1],[1,1],[2,2]],[[0,[1]],[1,[0,2]],[2,[]]])),/directed/);
});
test('chart graph finds strong components in a walkable grid',()=>{
 const m={w:3,h:2,elevation:{}},nav={valid:()=>true,localElevationStep:()=>true};
 const r=chartConnectivity(m,'v',nav,{},T);assert.equal(r.labels.size,6);assert.equal(new Set(r.labels.values()).size,1);
});

test('candidate native session uses uphill stairs and a downhill two-tile hop',()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../../hoshino-navigation.js'),'utf8'),vm=require('node:vm'),window={};
 vm.runInNewContext(compileNavigation(source).candidate,{window});
 const terrainSource=fs.readFileSync(path.resolve(__dirname,'../../hoshino-terrain.js'),'utf8'),start=terrainSource.indexOf(' function elevationStep'),end=terrainSource.indexOf(' // Coarse elevation',start);
 assert.ok(start>=0&&end>start);
 const elevationStep=new Function('DIR','authoredRouteEdges','edgeKey',terrainSource.slice(start,end)+';return elevationStep')({N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},new Set(),()=>null);
 const m={w:12,h:12,terrain:Array(144).fill('grass'),places:[],interactive:[],npcs:[],gates:[],restrictions:{},elevation:{'5,5':{kind:'high',level:1},'5,6':{kind:'stairs',level:1,direction:'N'}},editorConstruction:{'5,5':raised,'5,6':stair,'6,5':ledge}};
 const blueprint={region:{places:[]},details:{v:m}},terrain={caves:()=>[],elevationStep,meets:()=>true},settlements={portals:()=>[]};
 const run=(x,y,dx,dy,expected)=>{const n=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'v',x,y});assert.equal(n.step(dx,dy,{}),!!expected);const p=n.position();assert.deepEqual([p.x,p.y],expected||[x,y])};
 run(5,7,0,-1,[5,6]);run(5,6,0,-1,[5,5]);run(5,5,0,1,[5,6]);run(5,6,0,1,[5,7]);run(5,5,1,0,[7,5]);run(7,5,-1,0,null);run(6,4,0,1,null);run(4,6,1,0,null);
 const n=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'v',x:5,y:5});assert.equal(n.step(1,0,{},p=>p.x===7&&p.y===5),false);
});
