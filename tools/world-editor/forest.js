/* Deterministic weighted woodland brush; boundary coverage is independent of canopy density. */
(function(root){
'use strict';
const CARD=[[0,-1],[1,0],[0,1],[-1,0]],key=(x,y)=>x+','+y;
function hash(x,y,seed,salt=0){let h=Math.imul(x+seed,374761393)^Math.imul(y+salt,668265263);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0}
function random(x,y,seed,salt){return hash(x,y,seed,salt)/4294967296}
function normalize(options,assets){
 const seed=Number(options.seed),density=Number(options.density),mode=options.mode;
 if(!Number.isSafeInteger(seed)||seed<0||seed>2147483647||!Number.isFinite(density)||density<0||density>100||!['decorative','boundary'].includes(mode))throw Error('Invalid forest brush settings');
 const pool=options.weights.filter(v=>Number(v.weight)>0).map(v=>{const a=assets.get(v.id),weight=Number(v.weight);if(!a?.forest||!Number.isFinite(weight)||weight>100)throw Error('Invalid woodland asset weight');return {id:v.id,weight,tree:a.forestKind==='tree',solid:!!a.forestSolid}});
 if(!pool.length)throw Error('Select at least one woodland asset');
 if(mode==='boundary'&&!pool.some(a=>a.solid&&!a.tree))throw Error('Boundary mode requires solid understory for every non-tree cell');
 return {seed,density,mode,pool};
}
function choose(p,options,edge=false){
 const {seed,density,mode,pool}=options,coverage=mode==='boundary'?1:density/100*(edge?.82:1);
 if(random(p.x,p.y,seed,17)>=coverage)return null;
 let candidates=pool;
 if(mode==='boundary'){const tree=random(p.x,p.y,seed,31)<density/100*(edge?.72:1);candidates=pool.filter(a=>a.solid&&(tree?a.tree:!a.tree));if(!candidates.length)candidates=pool.filter(a=>a.solid&&!a.tree)}
 const total=candidates.reduce((n,a)=>n+a.weight,0);let r=random(p.x,p.y,seed,53)*total;
 for(const a of candidates){r-=a.weight;if(r<0)return a.id}return candidates.at(-1)?.id||null;
}
function edgeAt(p,keys){return CARD.some(([dx,dy])=>!keys.has(key(p.x+dx,p.y+dy)))}
function connected(cells){if(!cells.length)return false;const remaining=new Set(cells.map(p=>key(p.x,p.y))),queue=[cells[0]];remaining.delete(key(cells[0].x,cells[0].y));for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of CARD){const q={x:p.x+dx,y:p.y+dy};if(remaining.delete(key(q.x,q.y)))queue.push(q)}}return remaining.size===0}
const api={CARD,key,hash,random,normalize,choose,edgeAt,connected};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersForest=api;
})(typeof globalThis!=='undefined'?globalThis:this);
