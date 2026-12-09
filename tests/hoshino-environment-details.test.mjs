import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({});vm.runInContext(readFileSync(new URL('../hoshino-environment-art.js',import.meta.url),'utf8'),c);
const art=c.CRITTERS_ENVIRONMENT_ART;
test('biome decorations are deterministic, sparse, and bounded',()=>{for(const kind of ['grass','yard','snow','swamp','rice','sand','beach','desert','rock','mountain','volcanic']){let count=0;for(let y=-30;y<30;y++)for(let x=-30;x<30;x++){const p=art.detailPlan(x,y,kind,'orchard');assert.equal(JSON.stringify(p),JSON.stringify(art.detailPlan(x,y,kind,'orchard')));if(!p)continue;count++;for(const [u,v,w,h] of art.detailMarks(p))assert(u>=0&&v>=0&&w>0&&h>0&&u+w<=32&&v+h<=32);}assert(count>0&&count<720);}});
test('protected cells and travel surfaces never receive new accents',()=>{for(let x=-50;x<50;x++)for(const key of ['inside','reserved','encounter','elevation','restricted','overlay'])assert.equal(art.detailPlan(x,0,'yard','orchard',{[key]:true}),null);for(const kind of ['path','road','bridge','water','floor','wall','plaza'])assert.equal(art.detailPlan(0,0,kind,null),null);});
