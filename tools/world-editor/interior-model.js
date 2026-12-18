(function(root){
'use strict';
const clone=o=>JSON.parse(JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),MATERIALS=['floor','wood','stone','wall','counter','plaza','yard','grass','path','cavefloor','cavewall'],FURNITURE=['Bed','Desk','Sofa','Dining table','Bookshelf','Wardrobe','Kitchen counter','Cabinet','Potted plant','Basket','Waiting bench','Lantern','Round table','Research terminal','Laboratory table','Microscope','Specimen tank','Incubator','Computer','Research cabinet','Medical bed','Healing machine','Reception counter','Shop counter','Display shelf','Storage crate','Training equipment','Gym platform','Control panel','Server rack','Workshop bench','Tool rack','Museum display','Display case','Bookshelf','Security console'];
const blocked=new Set(['wall','counter','cavewall','forest','rock','water']);
const inside=(r,x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<r.w&&y<r.h;
const protectedAt=(r,x,y)=>r.protectedTiles.some(p=>p.x===x&&p.y===y);
const at=(r,x,y)=>r.objects.find(o=>o.data.x===x&&o.data.y===y);
const collisionAt=(r,x,y)=>r.collision?.[x+','+y]??(blocked.has(r.terrain[y*r.w+x])||r.objects.some(o=>o.kind==='furniture'&&o.data.x===x&&o.data.y===y)?'block':'open');
const free=(r,x,y)=>inside(r,x,y)&&!protectedAt(r,x,y)&&!at(r,x,y)&&collisionAt(r,x,y)!=='block';
function behavior(o,op,valid){
 if(!o||!['N','E','S','W'].includes(op.facing)||!['stationary','loop'].includes(op.routine)||!Array.isArray(op.patrol)||op.patrol.length>256||op.routine==='stationary'&&op.patrol.length||op.routine==='loop'&&!op.patrol.length||op.patrol.some(p=>!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||!valid(p.x,p.y)))throw Error('Choose a facing direction and valid movement waypoints');
 o.facing=op.facing;o.routine=op.routine;o.patrol=clone(op.patrol);
}
const removable=o=>o?.kind==='furniture'&&!['requirement','quest','item','reward','rewards','storyFlag','flag','script','event','trigger','shop','service','interactionFlag','dialogueFlag','gymAction','destination'].some(k=>!!o.data[k])&&!/starter|terminal|research|storage|altar|tablet|mechanism|customization/i.test(o.data.name||'');
function resizeOffset(w,h,op){const anchor=op.anchor||'top-left';if(!['top-left','top-right','bottom-left','bottom-right'].includes(anchor))throw Error('Invalid room resize anchor');return {dx:anchor.endsWith('right')?op.w-w:0,dy:anchor.startsWith('bottom')?op.h-h:0};}
function apply(base,ops){
 const r=clone(base);
 for(const op of ops){
  if(op.type==='resize'){
   if(!Number.isInteger(op.w)||!Number.isInteger(op.h)||op.w<4||op.h<4||op.w>140||op.h>140||op.w*op.h>18000||!['floor','wood','stone'].includes(op.fill))throw Error('Room size must be 4–140 tiles per side (up to 18,000 tiles)');
   const {dx,dy}=resizeOffset(r.w,r.h,op),keep=(x,y)=>x+dx>=0&&y+dy>=0&&x+dx<op.w&&y+dy<op.h;
   if(r.protectedTiles.some(p=>!keep(p.x,p.y))||r.objects.some(o=>!keep(o.data.x,o.data.y)||(o.data.patrol||[]).some(p=>!keep(p.x,p.y)))||Object.keys(r.collision||{}).some(k=>!keep(...k.split(',').map(Number))))throw Error('Move objects and waypoints inside the new room; doors and protected tiles cannot be cropped');
   const next=Array(op.w*op.h).fill(op.fill),shift=p=>({...p,x:p.x+dx,y:p.y+dy});
   for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++)if(keep(x,y))next[(y+dy)*op.w+x+dx]=r.terrain[y*r.w+x];
   if(dx||dy){
    r.protectedTiles=r.protectedTiles.map(shift);
    r.objects=r.objects.map(o=>({...o,data:{...shift(o.data),...(Array.isArray(o.data.patrol)?{patrol:o.data.patrol.map(shift)}:{})}}));
    if(r.collision)r.collision=Object.fromEntries(Object.entries(r.collision).map(([k,v])=>{const [x,y]=k.split(',').map(Number);return [(x+dx)+','+(y+dy),v]}));
   }
   r.w=op.w;r.h=op.h;r.terrain=next;
  }else if(op.type==='collision'){
   if(!inside(r,op.x,op.y)||protectedAt(r,op.x,op.y)||!['open','block','native'].includes(op.mode))throw Error('Choose an unprotected collision tile');
   const k=op.x+','+op.y;if(op.mode==='native'){if(r.collision)delete r.collision[k];}else(r.collision??={})[k]=op.mode;
   if(r.collision&&!Object.keys(r.collision).length)delete r.collision;
  }else if(op.type==='behavior'){
   const o=r.objects.find(o=>o.key===op.key&&o.kind==='npc');
   behavior(o?.data,op,(x,y)=>inside(r,x,y)&&!protectedAt(r,x,y)&&collisionAt(r,x,y)!=='block');
  }else if(op.type==='terrain'){
   if(!inside(r,op.x,op.y)||!MATERIALS.includes(op.material))throw Error('Choose an unoccupied, unprotected interior tile');
   r.terrain[op.y*r.w+op.x]=op.material;
  }else if(op.type==='move'){
   const o=r.objects.find(o=>o.key===op.key);if(!o||o.data.type==='door'||protectedAt(r,o.data.x,o.data.y)||!free(r,op.x,op.y))throw Error('Choose a free destination; doors and protected fixtures cannot move');
   const dx=op.x-o.data.x,dy=op.y-o.data.y;o.data.x=op.x;o.data.y=op.y;if(Array.isArray(o.data.patrol))o.data.patrol=o.data.patrol.map(p=>({...p,x:p.x+dx,y:p.y+dy}));
  }else if(op.type==='delete'){
   const o=r.objects.find(o=>o.key===op.key);if(!removable(o)||protectedAt(r,o.data.x,o.data.y))throw Error('Only independent furniture can be deleted; NPCs and story fixtures are retained');
   r.objects=r.objects.filter(o=>o.key!==op.key);
  }else if(op.type==='place'){
   if(!FURNITURE.includes(op.name)||!/^new:[a-z0-9-]+$/.test(op.key)||r.objects.some(o=>o.key===op.key)||!inside(r,op.x,op.y))throw Error('Choose an interior tile and supported furniture');
   r.objects.push({key:op.key,kind:'furniture',data:{id:'interior-editor:'+base.id+':'+op.key,type:'furniture',name:op.name,x:op.x,y:op.y,repeatable:true}});
  }else throw Error('Unsupported interior edit');
 }
 return r;
}
function create(base,ops=[]){let history=clone(ops),redo=[];apply(base,history);return {room:()=>apply(base,history),ops:()=>clone(history),edit(op){apply(base,[...history,op]);history.push(clone(op));redo=[]},undo(){if(history.length)redo.push(history.pop())},redo(){if(redo.length)history.push(redo.pop())},canUndo:()=>!!history.length,canRedo:()=>!!redo.length};}
const api={create,apply,MATERIALS,FURNITURE,free,at,same,removable,collisionAt,behavior,resizeOffset};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersInterior=api;
})(typeof window==='undefined'?globalThis:window);
