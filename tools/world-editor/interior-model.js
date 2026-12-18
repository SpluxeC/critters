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
// Keep exported operations flat for the native compiler; undo groups are session-local.
function create(base,ops=[]){
 let history=clone(ops),groups=history.map(()=>1),redo=[],room=apply(base,history);
 function editMany(operations,{extend=false}={}){
  if(!operations.length)return;
  if(history.length+operations.length>250000)throw Error('Interior draft operation limit reached');
  const next=apply(room,operations);
  history.push(...clone(operations));room=next;
  if(extend&&groups.length)groups[groups.length-1]+=operations.length;else groups.push(operations.length);
  redo=[];
 }
 return {room:()=>clone(room),ops:()=>clone(history),edit:op=>editMany([op]),editMany,
  undo(){if(groups.length){redo.push(history.splice(-groups.pop()));room=apply(base,history)}},
  redo(){if(redo.length){const batch=redo[redo.length-1],next=apply(room,batch);redo.pop();history.push(...batch);groups.push(batch.length);room=next}},
  canUndo:()=>!!groups.length,canRedo:()=>!!redo.length};
}
function brushTiles(r,p,size){
 size=Math.max(1,Math.min(32,Math.trunc(Number(size)||1)));
 const start=Math.floor((size-1)/2),out=[];
 for(let y=p.y-start;y<p.y-start+size;y++)for(let x=p.x-start;x<p.x-start+size;x++)if(inside(r,x,y))out.push({x,y});
 return out;
}
function copyLayout(r){
 return {version:1,w:r.w,h:r.h,terrain:clone(r.terrain),
  protectedTiles:clone(r.protectedTiles),
  furniture:r.objects.filter(o=>removable(o)&&FURNITURE.includes(o.data.name)&&!protectedAt(r,o.data.x,o.data.y)).map(o=>({name:o.data.name,x:o.data.x,y:o.data.y})),
  collision:clone(r.collision||{})};
}
function validateLayout(t){
 if(t?.version!==1||!Number.isInteger(t.w)||!Number.isInteger(t.h)||t.w<1||t.h<1||t.w>140||t.h>140||t.w*t.h>18000||
 !Array.isArray(t.terrain)||t.terrain.length!==t.w*t.h||!t.terrain.every(v=>typeof v==='string')||
 !Array.isArray(t.protectedTiles)||t.protectedTiles.some(p=>!p||!inside(t,p.x,p.y))||
 !Array.isArray(t.furniture)||t.furniture.length>250000||t.furniture.some(p=>!p||!inside(t,p.x,p.y)||!FURNITURE.includes(p.name))||
 !t.collision||typeof t.collision!=='object'||Array.isArray(t.collision)||Object.entries(t.collision).some(([k,v])=>{const a=k.split(',').map(Number);return a.length!==2||!inside(t,...a)||k!==a.join(',')||!['open','block'].includes(v)}))throw Error('Invalid interior layout template');
 return t;
}
function pasteLayout(r,template,origin,nextKey){
 const t=validateLayout(template),ops=[],safe=new Set(),skip=new Set(),sourceProtected=new Set(t.protectedTiles.map(p=>p.x+','+p.y));
 for(let y=0;y<t.h;y++)for(let x=0;x<t.w;x++){
  const sx=x+','+y,dx=x+origin.x,dy=y+origin.y,k=dx+','+dy;
  if(sourceProtected.has(sx)||!inside(r,dx,dy)||protectedAt(r,dx,dy)||r.objects.some(o=>o.data.x===dx&&o.data.y===dy&&!removable(o))){skip.add(sx);continue}
  const material=t.terrain[y*t.w+x];if(!MATERIALS.includes(material)){skip.add(sx);continue}
  safe.add(sx);
  if(r.terrain[dy*r.w+dx]!==material)ops.push({type:'terrain',x:dx,y:dy,material});
  const mode=t.collision[sx]||'native';if((r.collision?.[k]||'native')!==mode)ops.push({type:'collision',x:dx,y:dy,mode});
  for(const o of r.objects)if(o.data.x===dx&&o.data.y===dy&&removable(o))ops.push({type:'delete',key:o.key});
 }
 for(const f of t.furniture)if(safe.has(f.x+','+f.y))ops.push({type:'place',key:nextKey(),name:f.name,x:f.x+origin.x,y:f.y+origin.y});
 return {ops,skipped:skip.size};
}
const api={create,apply,MATERIALS,FURNITURE,free,at,same,removable,collisionAt,behavior,resizeOffset,brushTiles,copyLayout,validateLayout,pasteLayout,protectedAt};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersInterior=api;
})(typeof window==='undefined'?globalThis:window);
