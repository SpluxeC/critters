'use strict';
const api=require('../hoshino-fences.js');
const count=(function verify(api){
 const check=(v,m)=>{if(!v)throw Error(m)};
 let cases=0;
 check(Object.keys(api.MASKS).length===15&&api.GATES.length===4,'19-piece catalog');
 for(let m=0;m<16;m++){
  const p=api.commands(m);
  check(p.length===1+[1,2,4,8].filter(b=>m&b).length,'single post / arm count');
  check(p.filter(c=>c[0]===0&&c[1]===0).length===1,'duplicate post');
  const b=p.slice(0,-1);
  for(const [bit,fn] of [[1,c=>c[5]===0],[2,c=>c[4]+c[6]===32],[4,c=>c[5]+c[7]===32],[8,c=>c[4]===0]])check(b.some(fn)===!!(m&bit),'edge mismatch '+m+' '+bit);
  cases++;
 }
 for(const gate of api.GATES){check(api.commands(0,gate).length===3,'gate commands');cases++}
 for(const p of [...Array.from({length:16},(_,i)=>api.commands(i)),...api.GATES.map(g=>api.commands(0,g))])for(const [sx,sy,sw,sh,dx,dy,dw,dh] of p)check(sx>=0&&sy>=0&&sx+sw<=48&&sy+sh<=36&&dx>=0&&dy>=0&&dx+dw<=32&&dy+dh<=32&&sw>0&&sh>0&&dw>0&&dh>0,'bounds');
 const cells=new Set();for(let y=0;y<6;y++)for(let x=0;x<8;x++)if(x===0||x===7||y===0||y===5||x===3&&y<4||y===3&&x>=3)cells.add(x+','+y);
 const has=(x,y)=>cells.has(x+','+y);
 for(const c of cells){const [x,y]=c.split(',').map(Number),m=api.maskAt(x,y,has);for(const [bit,dx,dy,op] of [[1,0,-1,4],[2,1,0,8],[4,0,1,1],[8,-1,0,2]])if(m&bit)check(api.maskAt(x+dx,y+dy,has)&op,'nonreciprocal connection');cases++}
 check(api.styleForCosmetic('style-32')==='white'&&api.styleForCosmetic('style-33')==='brown','cosmetic selection');
 check(api.styleForArea('village')==='white'&&api.styleForArea('route1')==='brown','area selection');
 return cases;
})(api);
if(api.draw({},0,0,32,"brown",1))throw Error("unloaded artwork must not draw");
console.log("Fence geometry cases passed:",count);
