import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({window:{}});vm.runInContext(readFileSync(new URL('../hoshino-town-art.js',import.meta.url),'utf8'),c);
const art=c.window.CRITTERS_TOWN_ART;
test('all settlement roles retain their original art paths',()=>{for(const theme of Object.keys(art.themes))for(const type of ['home','shop','center','gym'])assert.match(art.facadeAsset(theme,{type}),/\.png$/);});
test('facade fits the authored lot with bottom anchor and preserved aspect',()=>{for(const [iw,ih] of [[64,96],[96,64],[128,128]])for(const [w,h] of [[96,128],[160,96],[128,128]]){const r=art.facadeRect({naturalWidth:iw,naturalHeight:ih},10,20,w,h);assert(r.x>=10&&r.x+r.w<=10+w&&r.y>=20);assert.equal(r.y+r.h,20+h);assert(Math.abs(r.w/iw-r.h/ih)<=1/Math.min(iw,ih));}});
test('off-center entrance uses safe fallback rather than floating door',()=>{const im={naturalWidth:32,naturalHeight:96};const calls=[];const ctx={save(){},restore(){},fillRect(){},drawImage(...a){calls.push(a);}};assert.equal(art.drawFacade(ctx,()=>im,'orchard',{type:'home'},0,0,128,96,{x:0,y:64}),false);assert.equal(calls.length,0);assert.equal(art.drawFacade(ctx,()=>im,'orchard',{type:'home'},0,0,128,96,{x:48,y:64}),true);assert.equal(calls.length,1);});
