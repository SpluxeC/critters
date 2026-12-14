'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{validateElevationPlan,compileNavigation}=require('./traversal-compiler.cjs'),T=require('./construction.js'),fs=require('node:fs'),path=require('node:path');
const record=(x,y,id)=>({x,y,...T.spec(id)}),map={w:12,h:12,elevation:{},places:[]},nav={valid:()=>true,endpoints:()=>[]};
function check(a,m=map,n=nav){return validateElevationPlan(m,new Map(a.map(q=>[q.x+','+q.y,q])),T,n,'v')}
const raised=record(5,5,'build:raised:1'),stair=record(5,6,'build:stairs:N:1'),ledge=record(6,5,'build:ledge:E:1');
test('raised ground, uphill stairs and downhill ledge have explicit levels',()=>check([raised,stair,ledge]));
test('platform without return staircase is rejected',()=>assert.throws(()=>check([raised,ledge]),/staircase/));
test('missing upper surface and wrong direction reject',()=>{assert.throws(()=>check([stair]));assert.throws(()=>check([raised,record(5,6,'build:stairs:S:1')]))});
test('protected landing rejects traversal',()=>assert.throws(()=>check([raised,stair,ledge],{...map,restrictions:{'7,5':'land'}})));
test('native navigation patch parses and rejects repeated or drifted input',()=>{const s=fs.readFileSync(path.resolve(__dirname,'../../hoshino-navigation.js'),'utf8'),r=compileNavigation(s);assert.notEqual(r.sourceSha256,r.candidateSha256);assert.match(r.candidate,/editorConstruction/);assert.throws(()=>compileNavigation(r.candidate));assert.throws(()=>compileNavigation('bad'))});
