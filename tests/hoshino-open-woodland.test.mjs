import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
const art=createRequire(import.meta.url)('../hoshino-environment-art.js');
test('forest mass and exposed shoulders are thinned to alternating trees and visible shrubs',()=>{
 let trees=0,shrubs=0;
 for(let y=-20;y<20;y++)for(let x=-20;x<20;x++){const p=art.forestPlan(x,y,[true,true,true,true],'woodland','grass');trees+=p.tree;shrubs+=p.shrub;assert.notEqual(p.tree,p.shrub);if(p.shrub)assert.equal(p.understory,true);}
 assert.equal(trees,800);assert.equal(shrubs,800);
 for(const n of [[false,true,true,true],[true,false,true,true],[true,true,false,true],[true,true,true,false]]){
  let count=0;for(let x=0;x<100;x++)count+=art.forestPlan(x,0,n,'woodland','grass').tree;assert.equal(count,50);
 }
 assert.equal(art.forestPlan(1,0,[false,false,false,false],'orchard','grass').tree,true);
});
test('non-tree blockers have visible shrub art within their tile even during asset loading or in snow',()=>{
 for(const biome of ['grass','snow']){const calls=[],ctx={fillRect:(...a)=>calls.push(a)};const p=art.forestPlan(1,0,[true,true,true,true],null,biome);art.drawUnderstory(ctx,0,0,p,biome);assert.ok(calls.length>0);for(const [x,y,w,h] of calls)assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=32&&y+h<=32);}
});
test('both forest renderer paths keep the existing solid-cell navigation gate',()=>{
 const g=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 assert.ok(g.includes("if(t.naturalBorder==='forest'){"));assert.ok(g.includes("if(kind==='forest'&&!actorTiles.has(x+','+y)&&!nav.valid(q,cap))"));
 assert.ok(g.includes('art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,t.terrain,uploadedArt)'));
 assert.ok(g.includes('art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,biome,uploadedArt)'));
});
