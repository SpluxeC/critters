import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sandbox={module:{exports:{}}};vm.runInNewContext(read('npc-styles-hd.js').toString(),sandbox);const api=sandbox.module.exports;
const game=read('game.js').toString();
const ids={"leader":"grass","water-leader":"water","marsh-leader":"venom","canyon-leader":"rock","volcanic-leader":"fire","snow-leader":"ice","highland-leader":"flying","ancient-leader":"ghost"};
test('eight distinct new Gym leader atlases and runtime IDs',()=>{const start=game.indexOf('const GYM_LEADER_ART='),end=game.indexOf('function uploadedNpcName',start);const context=vm.createContext({});vm.runInContext(game.slice(start,end),context);const unique=new Set();for(const [id,type] of Object.entries(ids)){const art='npc-gym-leader-'+type;assert.equal(context.gymLeaderArt(id),art);const profile=api.namedProfile(art);assert.equal(profile.leaderStyle,type);const png=read('assets/npc-styles-hd/'+art+'.png');assert.equal(png.readUInt32BE(16),160);assert.equal(png.readUInt32BE(20),192);unique.add(png.toString('base64'));for(const d of api.directions){const poses=Array.from({length:5},(_,i)=>JSON.stringify(api.pixels(profile,d,i)));assert.ok(new Set(poses).size>=3);}}assert.equal(unique.size,8);assert.equal(context.gymLeaderArt('paragon-1'),null);assert.ok(game.includes('gymLeaderArt(p.id)||p.editorArt'));assert.ok(game.includes('if(gymLeaderArt(id))return gymLeaderArt(id)'));});
