(function(root){
'use strict';
const clone=o=>JSON.parse(JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),MATERIALS=['floor','wood','stone','wall','counter','plaza','yard','grass','path','cavefloor','cavewall'],FURNITURE=['Bed','Desk','Sofa','Dining table','Bookshelf','Wardrobe','Kitchen counter','Cabinet','Potted plant','Basket','Waiting bench','Lantern','Round table'];
const blocked=new Set(['wall','counter','cavewall','forest','rock','water']);
const inside=(r,x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<r.w&&y<r.h;
const protectedAt=(r,x,y)=>r.protectedTiles.some(p=>p.x===x&&p.y===y);
const at=(r,x,y)=>r.objects.find(o=>o.data.x===x&&o.data.y===y);
const free=(r,x,y)=>inside(r,x,y)&&!protectedAt(r,x,y)&&!at(r,x,y)&&!blocked.has(r.terrain[y*r.w+x]);
const removable=o=>o?.kind==='furniture'&&!['requirement','quest','item','reward','rewards','storyFlag','flag','script','event','trigger','shop','service','interactionFlag','dialogueFlag','gymAction','destination'].some(k=>!!o.data[k])&&!/starter|terminal|research|storage|altar|tablet|mechanism|customization/i.test(o.data.name||'');
function apply(base,ops){
 const r=clone(base);
 for(const op of ops){
  if(op.type==='terrain'){
   if(!inside(r,op.x,op.y)||protectedAt(r,op.x,op.y)||at(r,op.x,op.y)||!MATERIALS.includes(op.material))throw Error('Choose an unoccupied, unprotected interior tile');
   r.terrain[op.y*r.w+op.x]=op.material;
  }else if(op.type==='move'){
   const o=r.objects.find(o=>o.key===op.key);if(!o||o.data.type==='door'||protectedAt(r,o.data.x,o.data.y)||!free(r,op.x,op.y))throw Error('Choose a free destination; doors and protected fixtures cannot move');
   const dx=op.x-o.data.x,dy=op.y-o.data.y;o.data.x=op.x;o.data.y=op.y;if(Array.isArray(o.data.patrol))o.data.patrol=o.data.patrol.map(p=>({...p,x:p.x+dx,y:p.y+dy}));
  }else if(op.type==='delete'){
   const o=r.objects.find(o=>o.key===op.key);if(!removable(o)||protectedAt(r,o.data.x,o.data.y))throw Error('Only independent furniture can be deleted; NPCs and story fixtures are retained');
   r.objects=r.objects.filter(o=>o.key!==op.key);
  }else if(op.type==='place'){
   if(!FURNITURE.includes(op.name)||!/^new:[a-z0-9-]+$/.test(op.key)||r.objects.some(o=>o.key===op.key)||!free(r,op.x,op.y))throw Error('Choose a free tile and supported furniture');
   r.objects.push({key:op.key,kind:'furniture',data:{id:'interior-editor:'+base.id+':'+op.key,type:'furniture',name:op.name,x:op.x,y:op.y,repeatable:true}});
  }else throw Error('Unsupported interior edit');
 }
 return r;
}
function create(base,ops=[]){let history=clone(ops),redo=[];apply(base,history);return {room:()=>apply(base,history),ops:()=>clone(history),edit(op){apply(base,[...history,op]);history.push(clone(op));redo=[]},undo(){if(history.length)redo.push(history.pop())},redo(){if(redo.length)history.push(redo.pop())},canUndo:()=>!!history.length,canRedo:()=>!!redo.length};}
const api={create,apply,MATERIALS,FURNITURE,free,at,same,removable};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersInterior=api;
})(typeof window==='undefined'?globalThis:window);
