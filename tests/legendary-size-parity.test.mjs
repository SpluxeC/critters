import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('all three legendary sprite pairs use the same visible 1v1 size without changing proportions',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const longest={drakoryn:90,feralune:86,eonolith:86};
 for(const [side,suffix,benchmark] of [['enemy','front',90*2.12],['ally','back',90*1.72]]){
  for(const [species,extent] of Object.entries(longest)){
   const suffixes={drakoryn:'-whitefire',feralune:'',eonolith:'-reef-crown'};
   const path='assets/critters/'+species+'/'+species+suffixes[species]+'-'+suffix+'.png';
   const selector='.combatArena:not(.arena-doubles) .combatFigure.'+side+' .combatSprite[src="'+path+'"]';
   const location=html.indexOf(selector);
   assert.ok(location>=0,path);
   const rule=html.slice(location,html.indexOf('}',location));
   const factor=Number(/\bscale:\s*([\d.]+)/.exec(rule)?.[1]);
   assert.ok(Math.abs(extent*factor-benchmark)<1, path+': '+factor);
  }
 }
});
