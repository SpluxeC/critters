import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const sandbox={window:{}};
runInNewContext(readFileSync(new URL('../hoshino-town-art.js',import.meta.url),'utf8'),sandbox);
const art=sandbox.window.CRITTERS_TOWN_ART;
const synthetic=(w,h,paint)=>{
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)data[(y*w+x)*4+3]=paint(x,y);
 return data;
};
test('opaque lower walls determine the shadow, not roof overhangs or translucent baked shadows',()=>{
 const data=synthetic(100,100,(x,y)=>y<70?255:y<98&&x>=15&&x<85?255:y>=98?90:0);
 const p=art.facadeShadowProfile(data,100,100);
 assert.equal(p.left,.15);assert.equal(p.right,.85);assert.equal(p.front,.98);
 const g=art.facadeShadowGeometry(10,20,160,128,p,null,null);
 assert.equal(g.left,34);assert.equal(g.right,146);assert.ok(g.front<148);
});
test('empty or faint image falls back to a compact footprint',()=>{
 const p=art.facadeShadowProfile(synthetic(50,50,()=>70),50,50);
 assert.equal(p,null);
 const g=art.facadeShadowGeometry(0,0,160,128,p,null,null);
 assert.ok(g.left>0&&g.right<160);assert.ok(g.cast<=15&&g.drop<=7);
 assert.equal(art.facadeShadowGeometry(0,0,0,32,p,null,null),null);
});
test('asymmetric door socket remapping matches the actual drawn wall strips',()=>{
 const p={left:.2,right:.8,front:1};
 const g=art.facadeShadowGeometry(0,0,100,100,p,{x:4},{x:40,w:20});
 assert.equal(g.left,2.5);assert.equal(g.right,67.5);
});
test('large civic buildings do not cast excessively long shadows',()=>{
 const g=art.facadeShadowGeometry(-50,-20,400,300,{left:.03,right:.97,front:1},null,null);
 assert.ok(g.cast<=15&&g.drop<=7&&g.front-g.back<=36&&g.spread<=5);
});
test('ground renderer draws two subdued polygons, not a full-width rectangular strip',()=>{
 const polygons=[];let path=[],fillStyle='';
 const ctx={save(){},restore(){},beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},closePath(){},set fillStyle(v){fillStyle=v},fill(){polygons.push({path,fillStyle})}};
 assert.ok(art.drawFacadeShadow(ctx,()=>null,'orchard',{type:'home'},0,0,160,128,null));
 assert.equal(polygons.length,2);
 for(const p of polygons){assert.ok(p.path.length>=6);assert.ok(p.path.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)));assert.ok(!p.fillStyle.includes(',1)'));}
});
