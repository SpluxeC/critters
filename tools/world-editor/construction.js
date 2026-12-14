/* Cardinal construction topology. Shared by the local editor UI and model tests. */
(function(root){
'use strict';
const CARD=[[0,-1],[1,0],[0,1],[-1,0]],DIRS=['N','E','S','W'],key=(x,y)=>x+','+y;
function spec(id){
 if(id==='build:pond')return {family:'pond',axis:null,blocking:true};
 let m=/^build:fence:(brown|white)(?::gate:(horizontal|vertical):(open|closed))?$/.exec(id||'');
 if(m)return {family:'fence',style:m[1],gate:m[2]?m[2]+'-'+m[3]:null,axis:m[2]||null,blocking:m[3]!=='open'};
 m=/^build:raised:([1-3])$/.exec(id||'');
 if(m)return {family:'raised',level:Number(m[1]),axis:null,blocking:false};
 m=/^build:(cliff|ledge|stairs):(N|E|S|W):([1-3])$/.exec(id||'');
 if(m)return {family:m[1],direction:m[2],level:Number(m[3]),axis:m[1]==='cliff'?null:('NS'.includes(m[2])?'horizontal':'vertical'),blocking:m[1]==='cliff',directional:m[1]==='ledge'};
 return null;
}
function compatible(a,b,i){
 if(!a||!b||a.family!==b.family)return false;
 const axis=i%2?'horizontal':'vertical';
 if(a.axis&&a.axis!==axis||b.axis&&b.axis!==axis)return false;
 if(a.family==='fence')return a.style===b.style;
 return a.level===b.level&&(a.family==='cliff'||a.direction===b.direction);
}
function maskAt(x,y,a,read){return CARD.reduce((m,[dx,dy],i)=>m|(compatible(a,read(x+dx,y+dy),i)?1<<i:0),0)}
function line(a,b,axis=null){
 if(![a.x,a.y,b.x,b.y].every(Number.isInteger))throw Error('Construction needs integer coordinates');
 if(axis==='horizontal')b={x:b.x,y:a.y};if(axis==='vertical')b={x:a.x,y:b.y};
 if(Math.abs(b.x-a.x)+Math.abs(b.y-a.y)>9999)throw Error('Line exceeds 10,000 cells');
 const out=[{...a}];let x=a.x,y=a.y;const xFirst=Math.abs(b.x-x)>=Math.abs(b.y-y);
 const walkX=()=>{while(x!==b.x){x+=Math.sign(b.x-x);out.push({x,y})}};
 const walkY=()=>{while(y!==b.y){y+=Math.sign(b.y-y);out.push({x,y})}};
 if(xFirst){walkX();walkY()}else{walkY();walkX()}return out;
}
function rectangle(a,b){const x1=Math.min(a.x,b.x),x2=Math.max(a.x,b.x),y1=Math.min(a.y,b.y),y2=Math.max(a.y,b.y);if(2*(x2-x1+y2-y1)>9999)throw Error('Rectangle exceeds 10,000 cells');const out=[];for(let x=x1;x<=x2;x++){out.push({x,y:y1},{x,y:y2})}for(let y=y1+1;y<y2;y++){out.push({x:x1,y},{x:x2,y})}return [...new Map(out.map(p=>[key(p.x,p.y),p])).values()]}
function joinArray(mask){return CARD.map((_,i)=>!!(mask&1<<i))}
function conflicts(a,b,i){if(!a||!b||a.family!==b.family)return false;if(a.family==='fence')return a.style!==b.style||!compatible(a,b,i);if(a.family==='cliff'||a.family==='raised')return a.level!==b.level;return !compatible(a,b,i)&&((i%2?'horizontal':'vertical')===a.axis||(i%2?'horizontal':'vertical')===b.axis)}
const api={CARD,DIRS,spec,compatible,maskAt,line,rectangle,joinArray,conflicts};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersConstruction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
