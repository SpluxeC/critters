import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),g=read('game.js'),html=read('index.html');
test('pending terrain atlas keeps visible flat ground without expensive legacy generation',()=>{
 const code=g.slice(g.indexOf('function drawHoshinoGround('),g.indexOf('// Rasterize at native',g.indexOf('function drawHoshinoGround(')));
 let generated=0,filled=0;const target={fillRect(){filled++}},texture={slot:()=>true,ATLAS:'atlas',draw:()=>false};
 const fn=new Function('window','uploadedArt','failedUploadedArt','HOSHINO_GYM_STYLES','hoshinoGroundSurface','hoshinoMaterialPalette','S','drawHoshinoPathVerge','ctx',code+';return drawHoshinoGround')({CRITTERS_TERRAIN_ART:texture},()=>null,new Set(),{},()=>{generated++;return null},()=>['#123456'],32,()=>{},target);
 assert.equal(fn({tile:()=>null},'grass',0,0,0,0,{},'',target),true);assert.equal(generated,0);assert.equal(filled,1);
});
test('all encounter grass biomes preload; floor beacon renders before actors and errors invalidate cached ground',()=>{
 for(const k of ['green','cold','dry'])assert(html.includes('href="assets/tall-grass-hd/'+k+'.png?v=11.27.23"'));
 assert.match(g,/if\(biome==='green'\)return false;[\s\S]*?green\.src='assets\/tall-grass-hd\/green\.png/);
 const loop=g.slice(g.indexOf('for(const o of props){',g.indexOf('function drawHoshino(){')),g.indexOf('const actors=view.actors.map',g.indexOf('function drawHoshino(){')));
 assert.match(loop,/if\(o\.type==='beacon'\)\{[\s\S]*?continue;\s*\}\s*depth\.push/);
 assert.match(g,/hoshinoRuntime\)hoshinoRuntime\.groundLayer=null/);
});
