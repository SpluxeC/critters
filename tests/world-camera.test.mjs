import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const c=createRequire(import.meta.url)('../world-camera.js');
test('portrait horizontal scale matches 15 Emerald tiles; wide screens preserve at least ten vertical tiles',()=>{
 for(const [w,h] of [[320,568],[390,844],[393,852],[412,915],[768,1024],[480,320],[844,390],[1920,1080]]){
  const v=c.viewport(w,h);assert(v.vw/32>=15-1e-9);assert(v.vh/32>=10-1e-9);
  if(w/h<=1.5)assert(Math.abs(v.vw/32-15)<1e-9);
  if(w/h>=1.5)assert(Math.abs(v.vh/32-10)<1e-9);
 }
});
test('interpolated player stays centered to nearest canvas pixel, including fractional seam positions',()=>{
 for(const [x,y] of [[0,0],[8.25,6.75],[600.99,501.02],[-1.2,3.4]]){
 const q=c.centered(390,844,x,y);assert(Math.abs((x*32+16-q.ox)*q.zoom-195)<=.50000001);assert(Math.abs((y*32+16-q.oy)*q.zoom-422)<=.50000001);
 }
});
test('touch mapping uses exact camera transform with CSS scaling, projected coordinates and adjacent tiles',()=>{
 for(const [x,y] of [[8,6],[1203,795]])for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
 const q=c.centered(390,844,x-.25,y+.15),rect={left:17,top:9,width:195,height:422};
 const px=((x+dx)*32+16-q.ox)*q.zoom*rect.width/q.width+rect.left;
 const py=((y+dy)*32+16-q.oy)*q.zoom*rect.height/q.height+rect.top;
 assert.deepEqual(c.tileAt(q,rect,px,py),{x:x+dx,y:y+dy});
 assert.equal(c.tileAt(q,rect,0,0),null);
 }
});
test('production renderer and touch input share camera module; editor zoom stays independent',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert(html.indexOf('src="world-camera.js?')<html.indexOf('src="game.js?'));
 assert.match(game,/worldCamera\.centered\(C\.width,C\.height,v\.x,v\.y\)/);
 assert.match(game,/worldCamera\.tileAt\(camera,rect,clientX,clientY\)/);
 assert.match(game,/camera\.z\/S/);assert(!game.includes('C.width/600'));
});
