/* Bounded draft validation. Compares native reachability to proposed reachability. */
(function(root){
'use strict';
const CARD=[[0,-1],[1,0],[0,1],[-1,0]],key=(x,y)=>x+','+y;
function issuesForLinks(links,validPoint){
 const ids=new Set(),ends=new Set(),issues=[];
 for(const l of links){
  if(!l.id||ids.has(l.id)){issues.push({severity:'error',code:'duplicate-link',message:'Duplicate or missing link identity: '+l.id});continue}ids.add(l.id);
  for(const p of [l.a,l.b]){
   if(!p||!validPoint(p)){issues.push({severity:'error',code:'invalid-endpoint',message:'Invalid endpoint for '+l.id,point:p});continue}
   const k=p.map+':'+key(p.x,p.y);if(ends.has(k))issues.push({severity:'warning',code:'shared-endpoint',message:'Multiple links share an endpoint',point:p});ends.add(k);
  }
  if(l.a&&l.b&&l.a.map===l.b.map&&l.a.x===l.b.x&&l.a.y===l.b.y)issues.push({severity:'error',code:'self-link',message:'Link returns to its own tile',point:l.a});
 }
 return issues;
}
function compareWindow({x,y,w,h,basePass,draftPass,canStep,anchors=[],limit=18000}){
 if(![x,y,w,h].every(Number.isInteger)||w<1||h<1||w*h>limit)throw Error('Validation window exceeds budget');
 const inside=(a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h;
 const idx=(a,b)=>(b-y)*w+a-x, point=i=>({x:x+i%w,y:y+Math.floor(i/w)});
 const base=new Uint8Array(w*h),draft=new Uint8Array(w*h);
 for(let i=0;i<base.length;i++){const p=point(i);base[i]=!!basePass(p.x,p.y);draft[i]=!!draftPass(p.x,p.y)}
 const components=(pass,mode)=>{const labels=new Int32Array(pass.length);let next=0;
  for(let i=0;i<pass.length;i++){if(!pass[i]||labels[i])continue;next++;labels[i]=next;const queue=[i];
   for(let j=0;j<queue.length;j++){const a=point(queue[j]);for(const [dx,dy] of CARD){const bx=a.x+dx,by=a.y+dy;if(!inside(bx,by))continue;const n=idx(bx,by);if(!pass[n]||labels[n])continue;if(!canStep(a.x,a.y,bx,by,mode)||!canStep(bx,by,a.x,a.y,mode))continue;labels[n]=next;queue.push(n)}}
  }return labels};
 const a=components(base,'base'),b=components(draft,'draft'),issues=[],groups=new Map();
 const landmarks=[...anchors.filter(p=>inside(p.x,p.y))];
 for(let i=0;i<base.length;i++){const p=point(i);if(p.x===x||p.y===y||p.x===x+w-1||p.y===y+h-1)landmarks.push({...p,name:'Window edge',edge:true});if(!base[i]&&draft[i])issues.push({severity:'error',code:'new-passable',message:'Draft opens a previously blocked tile; boundary/progression review required',point:p})}
 for(const p of landmarks){const i=idx(p.x,p.y);if(!base[i])continue;if(!draft[i]){if(!p.edge)issues.push({severity:'error',code:'blocked-anchor',message:'Draft blocks '+p.name,point:p});continue}const group=groups.get(a[i])||new Map();if(!group.has(b[i])||!p.edge)group.set(b[i],p);groups.set(a[i],group)}
 for(const group of groups.values())if(group.size>1){const points=[...group.values()],p=points.find(v=>!v.edge)||points[0];issues.push({severity:'warning',code:'local-disconnection',message:'Previously connected routes or entrances separate inside this validation window; verify alternate routes',point:p})}
 return {issues:issues.slice(0,200),checked:w*h,baselineComponents:new Set(a).size-1,draftComponents:new Set(b).size-1};
}
function windows(cells,width,height,size=32,margin=8){const regions=new Map();for(const p of cells){const k=key(Math.floor(p.x/size),Math.floor(p.y/size));if(regions.has(k))continue;const x=Math.max(0,Math.floor(p.x/size)*size-margin),y=Math.max(0,Math.floor(p.y/size)*size-margin);regions.set(k,{x,y,w:Math.min(width-x,size+2*margin),h:Math.min(height-y,size+2*margin)})}return [...regions.values()]}
const api={CARD,issuesForLinks,compareWindow,windows};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersValidation=api;
})(typeof globalThis!=='undefined'?globalThis:this);
