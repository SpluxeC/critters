import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({});vm.runInContext(readFileSync(new URL('../hoshino-environment-art.js',import.meta.url),'utf8'),c);
const art=c.CRITTERS_ENVIRONMENT_ART;
test('wind frames are bounded, deterministic and stationary in reduced motion',()=>{for(let x=-12;x<12;x++)for(let y=-12;y<12;y++)for(let n=0;n<8;n++){const t=n*180;assert(Math.abs(art.windFrame(x,y,t))<=1);assert.equal(art.windFrame(x,y,t,true),0);assert.equal(art.windFrame(x,y,t),art.windFrame(x,y,t+1440));}});
test('ambient accents are sparse, bounded, and disabled in reduced motion',()=>{for(const kind of ['rice','snow','volcanic','grass','swamp','yard','water','bridge','path']){let count=0;for(let y=-20;y<20;y++)for(let x=-20;x<20;x++)for(let n=0;n<8;n++){const marks=art.ambientMarks(kind,x,y,n*180,false,true);count+=marks.length;assert.equal(art.ambientMarks(kind,x,y,n*180,true,true).length,0);for(const [u,v,w,h] of marks)assert(u>=0&&v>=0&&u+w<=32&&v+h<=32);}assert(count<3200);if(['water','bridge','path'].includes(kind))assert.equal(count,0);else assert(count>0);}});
test('decorative sway stays within original cell',()=>{for(let x=-20;x<20;x++)for(let y=-20;y<20;y++)for(const kind of ['yard','swamp']){const p=art.detailPlan(x,y,kind,'orchard');for(const sway of [-1,0,1])for(const [u,v,w,h] of art.detailMarks(p,sway))assert(u>=0&&v>=0&&u+w<=32&&v+h<=32);}});
