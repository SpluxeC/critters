'use strict';
// Native regional construction uses sparse surface records, not coarse route rewrites.
function planRegionalConstruction(ops,topology,surface){
 const key=(x,y)=>x+','+y,records=new Map();
 for(const o of ops){const a=topology.spec(o.assetId);if(o.map!=='region'||o.terrain!=='grass'||!a||a.family==='ledge'&&a.level!==1||records.has(key(o.x,o.y)))throw Error('Unsupported regional construction (ledges are native low drops)');records.set(key(o.x,o.y),{...o,...a,blocking:a.blocking||a.family==='ledge'});}
 const read=(x,y)=>records.get(key(x,y)),level=(x,y)=>{const a=read(x,y);return a&&['raised','stairs'].includes(a.family)?a.level:0};
 for(const a of records.values()){
  const raw=surface.sample(a.x,a.y);if(raw?.tile?.editorGroundMaterial||raw?.tile?.editorConstruction)throw Error('Occupied regional construction layer');
  for(let i=0;i<4;i++){const [dx,dy]=topology.CARD[i],n=read(a.x+dx,a.y+dy),t=surface.sample(a.x+dx,a.y+dy)?.tile;if(topology.conflicts(a,n,i)||t?.elevationKind||t?.ledgeDirection||t?.naturalBorder==='cliff'||t?.editorConstruction)throw Error('Incompatible regional construction join')}
  a.mask=topology.maskAt(a.x,a.y,a,read);
  if(a.gate&&a.mask!==(a.axis==='horizontal'?10:5))throw Error('Regional gate requires both fence ends');
  if(a.family==='stairs'||a.family==='ledge'){
   const [dx,dy]=topology.CARD[['N','E','S','W'].indexOf(a.direction)],up=a.family==='stairs'?{x:a.x+dx,y:a.y+dy}:{x:a.x-dx,y:a.y-dy},down=a.family==='stairs'?{x:a.x-dx,y:a.y-dy}:{x:a.x+dx,y:a.y+dy},u=read(up.x,up.y),d=read(down.x,down.y);
   const safe=p=>{const t=surface.sample(p.x,p.y)?.tile;return t?.terrain==='grass'&&!t.overlay&&!t.naturalBorder&&!t.restriction&&!t.ledgeDirection&&!t.elevationKind&&!t.connectorIds?.length&&!t.encounter&&!t.encounterConfig&&!t.landGrass&&!t.editorGroundMaterial};
   if(!safe(up)||!safe(down))throw Error('Regional traversal requires clear approaches');
   if(a.family==='stairs'&&(u?.family!=='raised'||u.level!==a.level||d&&d.family!=='raised'||level(down.x,down.y)!==a.level-1))throw Error('Regional stairs require explicit upper and lower surfaces');
   if(a.family==='ledge'&&(u||d||[up,down].some(p=>{const t=surface.sample(p.x,p.y).tile;return t.cellX!==raw.tile.cellX||t.cellY!==raw.tile.cellY||t.level!==raw.tile.level})))throw Error('Native regional low drop must stay in one coarse cell with clear landings');
  }
 }
 const seen=new Set();
 for(const [k,a] of records){if(a.family!=='raised'||seen.has(k))continue;let stair=false;const q=[a];seen.add(k);
  for(let i=0;i<q.length;i++)for(const [dx,dy] of topology.CARD){const x=q[i].x+dx,y=q[i].y+dy,b=read(x,y);if(b?.family==='stairs'&&b.level===a.level){const d=topology.CARD[['N','E','S','W'].indexOf(b.direction)];if(b.x+d[0]===q[i].x&&b.y+d[1]===q[i].y)stair=true}if(b?.family==='raised'&&b.level===a.level&&!seen.has(key(x,y))){seen.add(key(x,y));q.push(b)}}
  if(!stair)throw Error('Regional raised platform needs a connected staircase');
 }
 return records;
}
function installRegionalConstruction(surface,records){
 const original={sample:surface.sample,regionalTile:surface.regionalTile,regionalPassable:surface.regionalPassable};
 const at=(x,y)=>records.get(x+','+y);
 const decorate=(t,a)=>{if(!t||!a)return t;const result={...t,editorConstruction:a};
  if(a.family==='pond')return {...result,naturalBorder:'pond',landGrass:false};
  if(a.family==='cliff')return {...result,elevationKind:'cliff',level:a.level,direction:a.direction,landGrass:false};
  if(a.family==='raised'||a.family==='stairs')return {...result,elevationKind:a.family==='raised'?'high':'stairs',level:a.level,direction:a.direction,authoredElevation:null,landGrass:false};
  if(a.family==='ledge')return {...result,ledgeDirection:a.direction,landGrass:false};
  return result;
 };
 surface.regionalTile=(x,y)=>decorate(original.regionalTile.call(surface,x,y),at(x,y));
 surface.regionalPassable=(x,y,cap)=>!at(x,y)?.blocking&&original.regionalPassable.call(surface,x,y,cap);
 surface.sample=(x,y)=>{const r=original.sample.call(surface,x,y);return r?.position.map==='region'&&at(x,y)?{...r,tile:decorate(r.tile,at(x,y))}:r};
 return ()=>Object.assign(surface,original);
}
async function applyRegionalConstruction(blueprint,terrain,settlements,surface,ops,createNav,topology,guard,plan,install,fences,loadCliff){
 const initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},caps=[initial,{...initial,badges:1,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true},{...initial,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true}],nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
 const records=plan(ops,topology,surface);
 // Treat all changed cells as unavailable for the detour certificate, even
 // passable elevated surfaces. This conservatively preserves an old dry route.
 guard(blueprint,terrain,surface,nav,ops.map(o=>({...o,boundary:true})),caps);
 const approachCells=[];
 for(const a of records.values())if(['stairs','ledge'].includes(a.family)){const [dx,dy]=topology.CARD[['N','E','S','W'].indexOf(a.direction)];for(const sign of [-1,1]){const x=a.x+sign*dx,y=a.y+sign*dy;if(!records.has(x+','+y))approachCells.push({x,y,boundary:false})}}
 if(approachCells.length)guard(blueprint,terrain,surface,nav,approachCells,caps);
 if([...records.values()].some(a=>a.family==='fence')&&!await fences.load())throw Error('Regional fence art unavailable');
 if([...records.values()].some(a=>['cliff','stairs','ledge'].includes(a.family))&&!await loadCliff())throw Error('Regional elevation art unavailable');
 const undo=install(surface,records);
 try{
  for(const a of records.values())for(const cap of caps){
   const p={map:'region',x:a.x,y:a.y};if(nav.valid(p,cap)===a.blocking)throw Error('Regional construction collision mismatch');
   if(!['stairs','ledge'].includes(a.family))continue;
   const [dx,dy]=topology.CARD[['N','E','S','W'].indexOf(a.direction)],up=a.family==='stairs'?{map:'region',x:a.x+dx,y:a.y+dy}:{map:'region',x:a.x-dx,y:a.y-dy},down=a.family==='stairs'?{map:'region',x:a.x-dx,y:a.y-dy}:{map:'region',x:a.x+dx,y:a.y+dy};
   const attempt=(from,dx,dy,to)=>{const session=createNav(blueprint,terrain,settlements,from,{surface});if(!session.valid(from,cap)||session.step(dx,dy,cap)!==!!to)throw Error('Regional native traversal mismatch');const q=session.position();if(q.map!=='region'||q.x!==(to||from).x||q.y!==(to||from).y)throw Error('Regional native landing mismatch')};
   if(a.family==='ledge'){attempt(up,dx,dy,down);attempt(down,-dx,-dy,null)}
   else{attempt(down,dx,dy,p);attempt(p,dx,dy,up);attempt(up,-dx,-dy,p);attempt(p,-dx,-dy,down)}
  }
  blueprint.editorRegionalConstruction=Object.fromEntries(records);
 }catch(e){undo();throw e}
}
module.exports={planRegionalConstruction,installRegionalConstruction,applyRegionalConstruction};
