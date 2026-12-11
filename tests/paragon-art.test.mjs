import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sandbox={module:{exports:{}}};vm.runInNewContext(read('npc-styles-hd.js').toString(),sandbox);const api=sandbox.module.exports;
const game=read('game.js').toString();
const ids={"paragon-1":"veyra","paragon-2":"kael","paragon-3":"nyra","paragon-4":"soren"};
test('four approved Paragon atlases, unique poses, and stable encounter mappings',()=>{const start=game.indexOf('const GYM_LEADER_ART='),end=game.indexOf('function uploadedNpcName',start);const context=vm.createContext({});vm.runInContext(game.slice(start,end),context);const unique=new Set();for(const [id,type] of Object.entries(ids)){const art='npc-paragon-'+type;assert.equal(context.paragonArt(id),art);assert.equal(context.gymLeaderArt(id),null);const profile=api.namedProfile(art);assert.equal(profile.paragonStyle,type);const png=read('assets/npc-styles-hd/'+art+'.png');assert.equal(png.readUInt32BE(16),160);assert.equal(png.readUInt32BE(20),192);unique.add(png.toString('base64'));for(const d of api.directions){const poses=Array.from({length:5},(_,i)=>JSON.stringify(api.pixels(profile,d,i)));assert.equal(new Set(poses).size,5);}}assert.equal(unique.size,4);assert.equal(context.paragonArt('leader'),null);assert.ok(game.includes('paragonArt(p.id)||gymLeaderArt(p.id)||p.editorArt'));assert.ok(game.includes('if(paragonArt(id))return paragonArt(id)'));});
