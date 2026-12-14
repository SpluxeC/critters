'use strict';
// Candidate-only local movement adapter; native regional behavior is untouched.
const crypto=require('node:crypto');
const MARK='/* CRITTERS_EDITOR_LOCAL_TRAVERSAL */',hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function compileNavigation(source){
 if(typeof source!=='string'||source.includes(MARK))throw Error('Navigation source already modified');
 const edits=[
 ["if(['wall','cavewall','forest','rock','counter'].includes(t)","if(m.editorConstruction?.[k]?.family==='ledge')return false;\n  if(['wall','cavewall','forest','rock','counter'].includes(t)"],
 ["return terrain.elevationStep(e[x+','+y],e[nx+','+ny],nx-x,ny-y);","const a=m.editorConstruction?.[x+','+y],b=m.editorConstruction?.[nx+','+ny],dx=nx-x,dy=ny-y;\n  if(a?.family==='ledge'||b?.family==='ledge')return false;\n  for(const [q,r] of [[a,b],[b,a]])if(q?.family==='stairs'){const vertical='NS'.includes(q.direction),lateral=vertical?dx!==0:dy!==0;if(lateral&&!(r?.family==='stairs'&&r.direction===q.direction&&r.level===q.level))return false;}\n  return terrain.elevationStep(e[x+','+y],e[nx+','+ny],dx,dy);"],
 ["  if(pos.map==='region'&&regionalTile(next.x,next.y)?.ledgeDirection){",`  if(pos.map!=='region'){
   const m=localMap(pos.map),ledge=m?.editorConstruction?.[next.x+','+next.y];
   if(ledge?.family==='ledge'){
    const direction=({N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]})[ledge.direction];
    const landing={map:pos.map,x:next.x+dx,y:next.y+dy},level=q=>m.elevation?.[q.x+','+q.y]?.level||0;
    if(!direction||direction[0]!==dx||direction[1]!==dy||!valid(pos,cap)||!valid(landing,cap)||level(pos)!==ledge.level||level(landing)!==ledge.level-1)return false;
    if(surface){const w=surface.project(landing);if(!w||surface.locate(w.x,w.y)?.map!==pos.map)return false;}
    if([pos,next,landing].some(q=>m.hinodeSpatial?.privateCells?.[q.x+','+q.y]||endpoints(q.map).some(e=>e.x===q.x&&e.y===q.y))||[next,landing].some(q=>blocked(q)||occupiedByActor(q.map,q.x,q.y)))return false;
    pos=landing;return true;
   }
  }
  if(pos.map==='region'&&regionalTile(next.x,next.y)?.ledgeDirection){`]
 ];
 let candidate=source;for(const [a,b] of edits){if(candidate.split(a).length!==2)throw Error('Native navigation anchor changed: '+a.slice(0,60));candidate=candidate.replace(a,()=>b)}
 candidate=MARK+'\n'+candidate;new(require('node:vm').Script)(candidate);
 return {candidate,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
// Validated before any native map writes. Each platform must have a stair,
// every stair has actual upper/lower surfaces, and every ledge has a true drop.
function validateElevationPlan(m,records,topology,nav,map){
 const key=(x,y)=>x+','+y,read=(x,y)=>records.get(key(x,y)),level=(x,y)=>{const a=read(x,y);return a?.family==='raised'||a?.family==='stairs'?a.level:m.elevation?.[key(x,y)]?.level||0};
 const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 const approach=(x,y)=>{const a=read(x,y),k=key(x,y);return x>=2&&y>=2&&x<m.w-2&&y<m.h-2&&(!a||a.family==='raised')&&nav.valid({map,x,y},cap)&&!m.hinodeSpatial?.privateCells?.[k]&&!m.restrictions?.[k]&&!m.elevation?.[k]&&!m.encounters?.[k]&&!m.encounterConfig?.[k]&&!m.hinodeLandscape?.placements?.[k]&&!nav.endpoints(map).some(e=>Math.abs(e.x-x)+Math.abs(e.y-y)<=1)&&!(m.places||[]).some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)};
 for(const a of records.values()){
  if(!['stairs','ledge'].includes(a.family))continue;
  const [dx,dy]=topology.CARD[['N','E','S','W'].indexOf(a.direction)],up=a.family==='stairs'?{x:a.x+dx,y:a.y+dy}:{x:a.x-dx,y:a.y-dy},down=a.family==='stairs'?{x:a.x-dx,y:a.y-dy}:{x:a.x+dx,y:a.y+dy};
  if(!approach(up.x,up.y)||!approach(down.x,down.y)||read(up.x,up.y)?.family!=='raised'||level(up.x,up.y)!==a.level||level(down.x,down.y)!==a.level-1)throw Error('Traversal requires explicit upper ground and safe lower landing at '+a.x+','+a.y);
 }
 const visited=new Set();
 for(const [k,a] of records){
  if(a.family!=='raised'||visited.has(k))continue;
  let stair=false;const queue=[a];visited.add(k);
  for(let i=0;i<queue.length;i++){const q=queue[i];for(const [dx,dy] of topology.CARD){const x=q.x+dx,y=q.y+dy,n=read(x,y);if(n?.family==='stairs'&&n.level===q.level){const d=topology.CARD[['N','E','S','W'].indexOf(n.direction)];if(n.x+d[0]===q.x&&n.y+d[1]===q.y)stair=true}if(n?.family==='raised'&&n.level===q.level&&!visited.has(key(x,y))){visited.add(key(x,y));queue.push(n)}}}
  if(!stair)throw Error('Raised ground requires a connected staircase at level '+a.level);
 }
}
module.exports={compileNavigation,validateElevationPlan,MARK};
