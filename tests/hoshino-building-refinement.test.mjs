import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({window:{}});vm.runInContext(readFileSync(new URL('../hoshino-town-art.js',import.meta.url),'utf8'),c);
const art=c.window.CRITTERS_TOWN_ART;
test('all settlement roles retain their original art paths',()=>{for(const theme of Object.keys(art.themes))for(const type of ['home','shop','center','gym'])assert.match(art.facadeAsset(theme,{type}),/\.png$/);});
test('facade fits the authored lot with bottom anchor and preserved aspect',()=>{for(const [iw,ih] of [[64,96],[96,64],[128,128]])for(const [w,h] of [[96,128],[160,96],[128,128]]){const r=art.facadeRect({naturalWidth:iw,naturalHeight:ih},10,20,w,h);assert(r.x>=10&&r.x+r.w<=10+w&&r.y>=20);assert.equal(r.y+r.h,20+h);assert(Math.abs(r.w/iw-r.h/ih)<=1/Math.min(iw,ih));}});
test('off-center doors retain uploaded artwork and collision bounds',()=>{const im={naturalWidth:140,naturalHeight:100};for(const x of [0,32,48,80,96]){const calls=[],ctx={save(){},restore(){},fillRect(){},drawImage(...a){calls.push(a);}},door={x,y:64,frame:0};assert.equal(art.drawFacade(ctx,()=>im,'orchard',{type:'home'},0,0,128,96,door),true);assert(calls.length>0);assert(calls.every(c=>c[0]===im));assert(Math.abs(door.artRect.x+door.artRect.w/2-(x+16))<=1);for(const c of calls){const [dx,dy,w,h]=c.length===9?c.slice(5):c.slice(1);assert(dx>=0&&dy===0&&dx+w<=128&&h===96);}}});
test('missing uploaded asset alone triggers fallback',()=>{assert.equal(art.drawFacade({},()=>null,'orchard',{type:'home'},0,0,128,96,{x:32,y:64}),false);});

test('animated door occupies measured sprite socket, not fixed map tile',()=>{const im={naturalWidth:140,naturalHeight:100},sheet={naturalWidth:60,naturalHeight:26},calls=[],ctx={save(){},restore(){},fillRect(){},drawImage(...a){calls.push(a);}};const door={x:48,y:96,frame:2};assert(art.drawFacade(ctx,()=>im,'orchard',{type:'home'},0,0,128,96,door));assert(door.artRect);assert(art.drawDoor(ctx,()=>sheet,'orchard',door));assert.deepEqual(calls.at(-1).slice(1),[30,0,15,26,door.artRect.x,door.artRect.y,door.artRect.w,door.artRect.h]);});
