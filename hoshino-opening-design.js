/* 11.23.2 opening settlement composition: immutable regional geography, stable IDs. */
(function(root){
'use strict';
const WALK=new Set(['grass','yard','road','path','plaza','sand','stone','wood','snow','rice','swamp','door']);
const PLANS={
 Village:{moves:{'Garden cottage':[9,23],'Riverside cottage':[32,22]},styles:{'Player home':'orchard-home','Research laboratory':'research','Neighbor cottage':'cedar','Garden cottage':'sage','Riverside cottage':'river'},patches:[['grass',21,4,24,8],['yard',3,3,6,12],['yard',16,5,20,10],['yard',3,22,8,29],['yard',28,22,31,27],['path',17,27,20,29],['path',34,27,38,29],['path',27,12,29,15],['plaza',28,13,39,17],['yard',40,14,43,17],['grass',37,18,40,20],['path',27,18,36,19]]},
 Town:{moves:{'Market house':[5,5],'Orchard cottage':[4,19],'Townhouse':[44,5],'Gardener cottage':[44,24]},styles:{'Grass Gym':'garden-gym','Critter Center':'clinic','Critter Shop':'market-shop','Market house':'market-house','Orchard cottage':'orchard-home','Townhouse':'townhouse','Gardener cottage':'sage'},patches:[['yard',3,3,11,4],['yard',17,4,21,10],['yard',36,4,42,10],['path',7,11,11,13],['plaza',18,13,39,24],['yard',28,15,31,17],['yard',33,21,38,24],['stone',26,17,28,24],['path',44,12,50,14],['path',44,30,49,32],['yard',42,32,54,38],['stone',46,34,47,38],['yard',18,37,40,38],['grass',3,28,10,30]]},
 'Reedbank Village':{moves:{'Orchard cottage':[3,14],'Woodworker cottage':[24,9]},styles:{'Reed cottage':'reed','Woodworker cottage':'timber','Orchard cottage':'sage','Riverside cottage':'river','Trail supply shop':'trail-shop'},patches:[['yard',10,14,14,18],['yard',23,4,31,8],['path',6,19,16,20],['wood',18,11,23,18],['wood',11,16,14,18],['wood',24,14,28,15],['yard',26,16,32,17],['path',12,21,17,23],['yard',11,23,16,28],['wood',24,29,29,29],['yard',32,23,39,23]]}
};
const key=(x,y)=>x+','+y,inside=(p,x,y)=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h,solid=p=>!['gate','landmark'].includes(p.type);
const overlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
function apply(b){
 const results=[];
 for(const p of b.region.places){
  const plan=PLANS[p.name],m=b.details[p.id];if(!plan||!m)continue;
  const old=JSON.parse(JSON.stringify(m)),moving=new Set(Object.keys(plan.moves)),fixed=m.places.filter(q=>!moving.has(q.name)),moved=[];
  const reserved=new Set([...m.gates,...m.npcs,...m.npcs.flatMap(q=>q.patrol||[]),...m.interactive].map(q=>key(q.x,q.y)));
  const safe=(x,y)=>x>0&&y>0&&x<m.w-1&&y<m.h-1&&!m.restrictions[key(x,y)]&&!m.elevation[key(x,y)]&&!m.encounters[key(x,y)]&&!m.encounterConfig[key(x,y)]&&WALK.has(m.terrain[y*m.w+x]);
  for(const q of m.places){
   const pos=plan.moves[q.name];if(!pos)continue;
   const prev={...q},door=m.interactive.find(o=>o.type==='door'&&o.destination.startsWith(q.name)&&inside({...q,h:q.h+1},o.x,o.y));
   if(!door)throw Error('Missing cottage door '+q.name);
   const next={...q,x:pos[0],y:pos[1]},d={x:door.x+next.x-q.x,y:door.y+next.y-q.y},others=[...fixed,...moved.map(q=>q.next)];
   if(others.some(q=>overlap(q,next)))throw Error('Overlapping lot '+q.name);
   const allowed=(x,y)=>safe(x,y)&&(!reserved.has(key(x,y))||x===door.x&&y===door.y);
   for(let y=next.y;y<next.y+next.h;y++)for(let x=next.x;x<next.x+next.w;x++)if(!allowed(x,y))throw Error('Protected lot '+q.name+' '+key(x,y));
   if(!allowed(d.x,d.y)||others.some(q=>inside(q,d.x,d.y)))throw Error('Protected door '+q.name);
   const oldDoor={x:door.x,y:door.y};
   reserved.delete(key(door.x,door.y));reserved.add(key(d.x,d.y));
   q.x=next.x;q.y=next.y;door.x=d.x;door.y=d.y;moved.push({name:q.name,id:q.id,doorId:door.id,prev,next,oldDoor,door:d});
  }
  for(const q of m.places)if(plan.styles[q.name])q.facadeStyle=plan.styles[q.name];
  const canPaint=(x,y)=>safe(x,y)&&!reserved.has(key(x,y))&&!m.places.some(q=>inside(q,x,y));
  for(const [kind,x0,y0,x1,y1] of plan.patches)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(canPaint(x,y))m.terrain[y*m.w+x]=kind;
  for(const move of moved)for(let y=move.door.y;y<=move.door.y+2;y++)for(let x=move.door.x-1;x<=move.door.x+1;x++)if(canPaint(x,y))m.terrain[y*m.w+x]=p.name==='Town'?'stone':'path';
  const recovery=[];
  for(const move of moved)for(let y=move.next.y;y<move.next.y+move.next.h;y++)for(let x=move.next.x;x<move.next.x+move.next.w;x++){
   const k=key(x,y),oldDoor=old.interactive.some(q=>q.type==='door'&&q.x===x&&q.y===y),oldSolid=old.places.some(q=>solid(q)&&inside(q,x,y));
   if((!oldSolid||oldDoor)&&safe(x,y)&&!old.gates.some(q=>q.x===x&&q.y===y)&&!(x===move.door.x&&y===move.door.y))recovery.push(k);
  }
  m.openingRecovery=[...new Set(recovery)];
  results.push({id:p.id,name:p.name,moves:moved.map(({name,id,doorId,prev,next,oldDoor,door})=>({name,id,doorId,from:[prev.x,prev.y],to:[next.x,next.y],oldDoor,door})),styles:Object.keys(plan.styles).length,recovery:m.openingRecovery.length,paint:m.terrain.reduce((n,t,i)=>n+(t!==old.terrain[i]),0)});
 }
 return results;
}
function recover(nav,candidate,cap){
 if(!candidate||!Number.isInteger(candidate.x)||!Number.isInteger(candidate.y))return null;
 const m=nav.mapDetail(candidate.map),allowed=new Set(m?.openingRecovery||[]);
 if(!allowed.has(key(candidate.x,candidate.y)))return null;
 const queue=[candidate],seen=new Set([key(candidate.x,candidate.y)]),valid=p=>nav.valid(p,cap)&&!nav.endpoints(p.map).some(e=>e.x===p.x&&e.y===p.y);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(valid(p))return p;
  for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]){
   const q={map:p.map,x:p.x+dx,y:p.y+dy},k=key(q.x,q.y);
   if(seen.has(k)||q.x<1||q.y<1||q.x>=m.w-1||q.y>=m.h-1||m.gates.some(g=>g.x===q.x&&g.y===q.y)||m.restrictions[k]||m.elevation[k])continue;
   if(allowed.has(k)||valid(q)){seen.add(k);queue.push(q);}
  }
 }
 return null;
}
root.CRITTERS_HOSHINO_OPENING_DESIGN={apply,recover};
})(typeof window==='undefined'?globalThis:window);
