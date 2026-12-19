/* Permanent native interior batches. Shared snapshot and replay for editor and game. */
(function(root){
'use strict';
const M=typeof module==='object'&&module.exports?require('./tools/world-editor/interior-model.js'):root.CrittersInterior;
const clone=o=>JSON.parse(JSON.stringify(o)),same=M.same,DIR=[[0,-1],[1,0],[0,1],[-1,0]],key=(x,y)=>x+','+y;
const MAX=250000,ID=/^interior-[a-z0-9-]{1,64}$/,SHA=/^[a-f0-9]{64}$/;
function descriptors(manifest){
 const list=manifest.interiorBatches??[];
 if(!Array.isArray(list)||list.length>1000)throw Error('Invalid interior manifest');
 const seen=new Set();for(const d of list){if(!d||!ID.test(d.id)||seen.has(d.id)||d.path!=='data/world-edits/interiors/'+d.id+'.json'||!SHA.test(d.sha256)||!Number.isSafeInteger(d.bytes)||d.bytes<1||d.bytes>64*1024*1024)throw Error('Invalid interior batch descriptor');seen.add(d.id);}
 return list;
}
function rooms(nav){return clone([...new Map(nav.buildingLinks().filter(l=>['building','facility'].includes(l.kind)&&!l.rear&&nav.mapDetail(l.b.map)).map(l=>[l.b.map,{id:l.b.map,name:l.name,exterior:l.a}])).values()].sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id)));}
function snapshot(nav,id){
 const info=rooms(nav).find(r=>r.id===id),m=info&&nav.mapDetail(id);if(!m)return null;
 const objects=[...(m.interactive||[]).map((o,i)=>({key:'prop:'+i,kind:o.type==='furniture'?'furniture':'prop',data:clone(o)})),...(m.npcs||[]).map((o,i)=>({key:'npc:'+i,kind:'npc',data:clone(o)}))];
 const protectedTiles=[...nav.endpoints(id).map(o=>({x:o.x,y:o.y})),...(m.gates||[]).map(o=>({x:o.x,y:o.y})),...Object.keys(m.restrictions||{}).concat(Object.keys(m.elevation||{})).map(k=>{const [x,y]=k.split(',').map(Number);return {x,y}})];
 return clone({...info,w:m.w,h:m.h,terrain:m.terrain,objects,protectedTiles,...(Object.keys(m.editorCollision||{}).length?{collision:m.editorCollision}:{})});
}
function content(r){return {w:r.w,h:r.h,terrain:r.terrain,interactive:r.objects.filter(o=>o.kind!=='npc').map(o=>o.data),npcs:r.objects.filter(o=>o.kind==='npc').map(o=>o.data),collision:r.collision||{}};}
function validateBatch(b,id){
 if(!b||b.format!=='critters-interior-batch'||b.version!==1||b.id!==id||!ID.test(id)||!SHA.test(b.draftSha256)||!Array.isArray(b.rooms)||!b.rooms.length)throw Error('Invalid compiled interior batch');
 let count=0;const seen=new Set();for(const r of b.rooms){
  if(typeof r.id!=='string'||seen.has(r.id)||r.before?.id!==r.id||!Array.isArray(r.operations)||!r.operations.length||!r.before||!Number.isInteger(r.before.w)||!Number.isInteger(r.before.h)||r.before.w<1||r.before.h<1||r.before.w*r.before.h>20000||r.before.terrain?.length!==r.before.w*r.before.h||!Array.isArray(r.before.objects)||!Array.isArray(r.before.protectedTiles))throw Error('Invalid interior room record');
  seen.add(r.id);count+=r.operations.length;if(count>MAX)throw Error('Interior operation limit exceeded');
  if(!same(M.apply(r.before,r.operations),r.after))throw Error('Interior after-state differs from operation replay');
 }
 return b;
}
// Compare access using the actual game navigation, not a permissive tile list.
// Preserve every connected pair of entry/interaction approaches that existed
// before the edit. A newly placed object must also have a reachable approach.
function graph(nav,r,cap,ignore){
 const map=r.id,valid=(x,y)=>nav.valid({map,x,y},cap,ignore),nodes=new Map();let label=0;
 for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
  const k=key(x,y);if(nodes.has(k)||!valid(x,y))continue;label++;nodes.set(k,label);const q=[[x,y]];
  for(let i=0;i<q.length;i++){const [a,b]=q[i];for(const [dx,dy] of DIR){const nx=a+dx,ny=b+dy,k=key(nx,ny);if(!nodes.has(k)&&valid(nx,ny)&&nav.localElevationStep(map,a,b,nx,ny)&&nav.localElevationStep(map,nx,ny,a,b)){nodes.set(k,label);q.push([nx,ny]);}}}
 }
 const anchors=new Map(),near=(x,y)=>new Set([[0,0],...DIR].map(([dx,dy])=>nodes.get(key(x+dx,y+dy))).filter(Boolean));
 for(const e of nav.endpoints(map)){anchors.set('door:'+e.id,near(e.x,e.y));}
 for(const o of r.objects){if(o.data.type==='door'||o.data.type==='hidden')continue;anchors.set('object:'+(o.data.id||o.key),near(o.data.x,o.data.y));}
 return {nodes,anchors};
}
const intersects=(a,b)=>[...a].some(x=>b.has(x));
const caps=[{badges:0,storyFlags:{},puzzles:{},defeated:{}},{badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}}];
function applyBatches(batches,createNav,{homeId=null,playtest=false}={}){
 const reports=[],changed=new Set();
 for(const batch of batches){
  validateBatch(batch,batch.id);let nav=createNav();const prepared=[];
  for(const r of batch.rooms){
   const before=snapshot(nav,r.id);if(!before||!same(before,r.before)&&!(playtest&&same(content(before),content(r.before))&&same(before.protectedTiles,r.before.protectedTiles)))throw Error('Stale native interior baseline: '+r.id);
   const after=M.apply(before,r.operations),m=nav.mapDetail(r.id);
   let dx=0,dy=0,w=before.w,h=before.h;for(const op of r.operations)if(op.type==='resize'){const a=M.resizeOffset(w,h,op);dx+=a.dx;dy+=a.dy;w=op.w;h=op.h;}
   const shift=p=>({...p,x:p.x+dx,y:p.y+dy}),shifted=dx||dy,links=nav.endpoints(r.id),shiftKeys=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>{const [x,y]=k.split(',').map(Number);return [(x+dx)+','+(y+dy),v]}));
   if(shifted&&(homeId===r.id||links.some(e=>e.rear||!['building','facility'].includes(e.kind))||(m.places||[]).length||m.hinodeSpatial))throw Error('This room has fixed special links or spawn; use top-left resize anchor');
   const fields=['restrictions','elevation','encounters','encounterConfig','editorWorldMaterials','editorWorldBlocks','editorWorldForests','editorWorldConstruction','editorWorldRuleBlocks'];
   const translated=shifted?Object.fromEntries(fields.filter(k=>m[k]!==undefined).map(k=>[k,shiftKeys(m[k])])):{};
   if(shifted&&m.gates)translated.gates=m.gates.map(shift);
   // The spawn coordinate is fixed, not its decorative floor material. Allow
   // repainting it, but never crop or obstruct it (including owner playtests).
   if(homeId===r.id&&(after.w<=8||after.h<=6||!['floor','wood','stone'].includes(after.terrain[6*after.w+8])||M.collisionAt(after,8,6)==='block'||M.at(after,8,6)))throw Error('Starting home spawn must remain a clear walkable tile');
   if(after.w!==before.w||after.h!==before.h||shifted){
    if(nav.surface?.project({map:r.id,x:0,y:0}))throw Error('Projected outdoor chart cannot be resized as an interior');
    const keep=(x,y)=>x>=0&&y>=0&&x<after.w&&y<after.h;
    if((m.places||[]).some(b=>!keep(b.x,b.y)||!keep(b.x+b.w-1,b.y+b.h-1))||fields.some(field=>Object.keys(translated[field]||m[field]||{}).some(k=>!keep(...k.split(',').map(Number)))))throw Error('Resize would crop authored room content');
   }
   const moved=new Set(r.operations.filter(o=>['move','behavior'].includes(o.type)).map(o=>o.key));
   for(const o of after.objects.filter(o=>moved.has(o.key)&&o.kind==='npc'))for(const p of o.data.patrol||[])if(!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x>=after.w||p.y>=after.h)throw Error('NPC patrol leaves room: '+o.data.id);
   prepared.push({r,before,after,m,graphs:caps.map(c=>graph(nav,before,c)),links:shifted?links.map(shift):links,translated,original:{w:m.w,h:m.h,terrain:m.terrain,interactive:m.interactive,npcs:m.npcs,editorCollision:m.editorCollision,...Object.fromEntries(Object.keys(translated).map(k=>[k,m[k]]))}});
  }
  try{
   for(const p of prepared){const c=content(p.after);p.m.w=c.w;p.m.h=c.h;p.m.terrain=clone(c.terrain);p.m.interactive=clone(c.interactive);p.m.npcs=clone(c.npcs);p.m.editorCollision=clone(c.collision);Object.assign(p.m,clone(p.translated));}
   nav=createNav();
   for(const p of prepared){
    const actual=snapshot(nav,p.r.id);if(!actual||!same(content(actual),content(p.after))||!same(nav.endpoints(p.r.id),p.links))throw Error('Native interior replay or door identity mismatch: '+p.r.id);
    if(p.r.id===homeId&&caps.some(cap=>!nav.valid({map:homeId,x:8,y:6},cap)))throw Error('Starting home spawn blocked');
    if(!playtest){for(const [i,cap] of caps.entries()){
     const old=p.graphs[i],now=graph(nav,actual,cap),doors=[...now.anchors].filter(([k])=>k.startsWith('door:')).map(([,v])=>v);
     const retained=[...old.anchors].filter(([k])=>now.anchors.has(k));
     for(const [k,a] of retained){const b=now.anchors.get(k);if(a.size&&!b.size)throw Error('Interior anchor lost its approach: '+k);for(const [j,c] of retained)if(intersects(a,c)&&!intersects(b,now.anchors.get(j)))throw Error('Interior access disconnected: '+k+' / '+j);}
     for(const [k,a] of now.anchors)if(!old.anchors.has(k)&&(!a.size||doors.length&&!doors.some(d=>intersects(a,d))))throw Error('New interior object is unreachable: '+k);
    }
    // Patrols must still occupy native walkable cells, ignoring their owner.
    const moved=new Set(p.r.operations.filter(o=>['move','behavior'].includes(o.type)).map(o=>o.key));
    for(const o of p.after.objects.filter(o=>moved.has(o.key)&&o.kind==='npc'))for(const q of [o.data,...(o.data.patrol||[])])if(!nav.valid({map:p.r.id,x:q.x,y:q.y},caps[1],o.data.id))throw Error('NPC position or patrol blocked: '+o.data.id);
    for(const o of p.after.objects.filter(o=>moved.has(o.key)&&o.kind==='npc'&&o.data.patrol?.length)){
     const g=graph(nav,actual,caps[1],o.data.id),points=[o.data,...o.data.patrol],label=g.nodes.get(key(points[0].x,points[0].y));if(!label||points.some(q=>g.nodes.get(key(q.x,q.y))!==label))throw Error('NPC patrol is disconnected: '+o.data.id);
    }
    }
    changed.add(p.r.id);
   }
  }catch(e){for(const p of prepared)Object.assign(p.m,p.original);throw e;}
  reports.push({id:batch.id,rooms:prepared.length,operations:prepared.reduce((n,p)=>n+p.r.operations.length,0)});
 }
 return {batches:reports,changedRooms:[...changed]};
}
function recover(nav,p,cap){
 if(!p||!nav.mapDetail(p.map))return null;
 const m=nav.mapDetail(p.map),q=[],seen=new Set(),add=(x,y)=>{const k=key(x,y);if(!seen.has(k)&&nav.valid({map:p.map,x,y},cap)){seen.add(k);q.push({map:p.map,x,y});}};
 for(const e of nav.endpoints(p.map))for(const [dx,dy] of [[0,0],...DIR])add(e.x+dx,e.y+dy);
 for(let i=0;i<q.length;i++){const v=q[i];for(const [dx,dy] of DIR){const x=v.x+dx,y=v.y+dy;if(x>=0&&y>=0&&x<m.w&&y<m.h&&nav.localElevationStep(p.map,v.x,v.y,x,y)&&nav.localElevationStep(p.map,x,y,v.x,v.y))add(x,y);}}
 return q.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)-Math.abs(b.x-p.x)-Math.abs(b.y-p.y)||a.y-b.y||a.x-b.x)[0]||null;
}
const api={descriptors,rooms,snapshot,content,validateBatch,applyBatches,recover};if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_INTERIOR_EDITS=api;
})(typeof window==='undefined'?globalThis:window);
