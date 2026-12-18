/* Detached building footprint contract shared by editor and staged compiler. */
(function(root){'use strict';
function footprint(x,y,w,h,margin=0){
 if(![x,y,w,h,margin].every(Number.isInteger)||w<1||h<1||w>20||h>20||margin<0||margin>3)throw Error('Invalid building footprint');
 const cells=[];for(let yy=y-margin;yy<y+h+margin;yy++)for(let xx=x-margin;xx<x+w+margin;xx++)cells.push({x:xx,y:yy});return cells;
}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function detachedBuilding(m,b,link,allLinks){
 return !!(m?.approvedLayout&&b?.interior&&['home','shop','center','public'].includes(b.type)&&!['Player home','Personal Home'].includes(b.name)&&b.w>=2&&b.h>=2&&b.w<=20&&b.h<=20&&m.facadeCollision?.[b.id]&&link?.kind==='building'&&!link.rear&&!link.requirement&&link.b.map==='interior:'+b.id&&link.a.y===b.y+b.h-1&&link.a.x>=b.x&&link.a.x<b.x+b.w&&!allLinks.some(l=>l.id!==link.id&&(l.b.map===link.b.map||l.a.map===link.a.map&&l.a.x>=b.x&&l.a.x<b.x+b.w&&l.a.y>=b.y&&l.a.y<=b.y+b.h))&&!(m.residentialYards?.lots||[]).some(l=>l.name===b.name||l.id===b.id)&&!m.hinodeSpatial);
}
function reservationConflict(cells,lookup){
 const claimed=new Map(),edits=new Map(cells.map(c=>[c.x+','+c.y,c]));
 for(const c of cells){const e=c.gameplay?.entity;if(e?.kind!=='building')continue;
  const area=lookup(c,e);if(!area?.length)throw Error('Building footprint is unavailable');
  for(const p of area){const k=p.x+','+p.y,other=edits.get(k);if(claimed.has(k)||other&&other!==c)throw Error('Building footprint overlaps another draft edit');claimed.set(k,e.id)}
 }
 return claimed;
}
// New buildings have a stable anchor and a deterministic room/door pair.
const ROLES={home:'home',shop:'shop',center:'center',landmark:'public',civic:'public'};
function validNew(p,x,y){return !!p&&Object.keys(p).sort().join(',')==='action,assetId,h,id,name,w,x,y'&&p.action==='building-add'&&p.id==='building-draft:'+x+','+y&&p.x===x&&p.y===y&&Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(p.w)&&p.w>=3&&p.w<=20&&Number.isInteger(p.h)&&p.h>=3&&p.h<=20&&typeof p.name==='string'&&p.name.trim()===p.name&&p.name.length>0&&p.name.length<=80&&typeof p.assetId==='string'&&/^town:[a-z-]+:(home|shop|center|landmark|civic)$/.test(p.assetId);}
function plan(p,map,x,y){
 if(!validNew(p,p.x,p.y)||typeof map!=='string'||map==='region'||!Number.isInteger(x)||!Number.isInteger(y))throw Error('Invalid new building');
 const [,theme,role]=p.assetId.split(':'),id='editor-new-'+map+'-'+x+'-'+y,doorX=x+Math.floor(p.w/2),doorY=y+p.h-1,w=Math.max(8,p.w*2),h=Math.max(8,p.h*2),exitX=Math.floor(w/2),exitY=h-1;
 const door={id:id+'-door',type:'door',name:'Door / '+p.name,x:doorX,y:doorY,destination:p.name+' interior',requirement:'',interaction:'Enter building.',notes:'',item:'',quantity:1,repeatable:true};
 const exit={...door,id:id+'-exit',name:'Exit / '+p.name,x:exitX,y:exitY,destination:'Exterior'};
 const terrain=Array.from({length:w*h},(_,i)=>{const a=i%w,b=Math.floor(i/w);return a===exitX&&b===exitY?'door':a===0||a===w-1||b===0||b===h-1?'wall':'floor'});
 const interior={kind:'interior',w,h,terrain,interactive:[exit],npcs:[],places:[],routes:[],gates:[],encounters:{},encounterConfig:{},elevation:{},restrictions:{}};
 const building={id,type:ROLES[role],name:p.name,x,y,w:p.w,h:p.h,editorFacadeTheme:theme,editorFacadeRole:role,interior};
 const open=Object.fromEntries(Array.from({length:p.w*Math.floor(p.h/3)},(_,i)=>[(x+i%p.w)+','+(y+Math.floor(i/p.w)),true]));
 return {building,door,exit,open,room:{id:'interior:'+id,name:p.name,exterior:{map,x:doorX,y:doorY},w,h,terrain,objects:[{key:'prop:0',kind:'prop',data:exit}],protectedTiles:[{x:exitX,y:exitY}]}};
}
function blocked(p,x,y){const dx=x-p.x,dy=y-p.y;return dx>=0&&dx<p.w&&dy>=Math.floor(p.h/3)&&dy<p.h&&!(dx===Math.floor(p.w/2)&&dy===p.h-1);}
function materialize(m,p,map,x,y){const v=plan(p,map,x,y);if(!m||x<1||y<1||x+p.w>=m.w||y+p.h>=m.h||m.places.some(b=>overlaps(b,v.building))||m.places.some(b=>b.id===v.building.id||b.name===p.name))throw Error('New building conflicts with map');for(const q of footprint(x,y,p.w,p.h,1)){const k=q.x+','+q.y;if(!['grass','yard','path','road','plaza','stone'].includes(m.terrain[q.y*m.w+q.x])||m.restrictions?.[k]||m.elevation?.[k]||m.editorWorldBlocks?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(o=>o.x===q.x&&o.y===q.y))throw Error('New building footprint or approach is protected');}m.places.push(v.building);m.interactive.push(v.door);(m.facadeCollision??={})[v.building.id]=v.open;return v;}
const dry=new Set(['grass','yard','path','road','plaza','stone']);
const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
const coordinates=c=>({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY});
function validateRecord(r){
 if(!r||Object.keys(r).sort().join(',')!=='ground,localX,localY,map,proposal,x,y'||typeof r.map!=='string'||!r.map||r.map==='region'||r.map.startsWith('interior:')||![r.x,r.y,r.localX,r.localY].every(v=>Number.isSafeInteger(v)&&v>=1)||!validNew(r.proposal,r.x,r.y)||['player home','personal home','starting home'].includes(r.proposal.name.toLowerCase())||!Array.isArray(r.ground)||r.ground.length!==(r.proposal.w+2)*(r.proposal.h+2)||r.ground.some(v=>!dry.has(v)))throw Error('Invalid permanent new building record');
 return r;
}
function reservedCells(r){return footprint(r.localX,r.localY,r.proposal.w,r.proposal.h,1).map(p=>({map:r.map,...p}));}
function record(c,ctx){
 const p=c.objectProposal||c.proposal,{surface,nav,blueprint,town,benchmark,settlementDecor,layers,visualKind,habitatRule}=ctx,m=blueprint.details[c.map],q=surface.locate(c.x,c.y);
 if(!validNew(p,c.x,c.y)||!m||q?.map!==c.map||q.x!==c.localX||q.y!==c.localY||c.localX<1||c.localY<1||c.localX+p.w>=m.w||c.localY+p.h>=m.h)throw Error('Building anchor is not a valid outdoor chart lot');
 const [,theme,role]=p.assetId.split(':');if(!town.asset(theme,role))throw Error('Unknown building facade');
 const v=plan(p,c.map,c.localX,c.localY),lot={x:c.localX-1,y:c.localY-1,w:p.w+2,h:p.h+2};
 if(m.places.some(b=>overlaps(b,lot)||b.id===v.building.id||b.name.toLowerCase()===p.name.toLowerCase()))throw Error('Building overlaps an existing lot or duplicate name');
 const ground=reservedCells({...coordinates(c),proposal:p}).map(({x,y})=>{
  const k=x+','+y,global=surface.project({map:c.map,x,y}),raw=global&&surface.sample(global.x,global.y),pos=raw?.position,t=raw?.tile,material=m.terrain[y*m.w+x];
  if(!pos||pos.map!==c.map||pos.x!==x||pos.y!==y||global.x!==c.x+x-c.localX||global.y!==c.y+y-c.localY||!dry.has(material)||visualKind(raw)!==material||!nav.valid(pos,cap)||surface.localOverride(c.map,x,y)||t?.overlay||t?.naturalBorder||t?.connectorIds?.length||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||habitatRule(t,m,x,y)||m.editorWorldBlocks?.[k]||m.editorWorldConstruction?.[k]||m.hinodeSpatial?.privateCells?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||nav.endpoints(c.map).some(e=>e.x===x&&e.y===y)||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(o=>o.x===x&&o.y===y))throw Error('Protected building footprint or approach '+c.map+':'+k);
  const published=layers?.sceneryAt?.(c.map,x,y);
  if(published?published.after:((benchmark?.scope(pos,t)==='village'&&(!m.hinodeLandscape||m.hinodeLandscape.legacyKeep?.[k]))?benchmark.localPlacement(m,x,y):settlementDecor?.placement(c.map,m,x,y)))throw Error('Building would overwrite scenery '+k);
  return material;
 });
 return validateRecord({...coordinates(c),proposal:{...p},ground});
}
function verifyBuilding(r,nav,caps=[cap]){
 const v=plan(r.proposal,r.map,r.localX,r.localY),b=nav.mapDetail(r.map)?.places.find(b=>b.id===v.building.id),l=nav.buildingLinks().find(l=>l.id===v.door.id),a={map:r.map,x:v.door.x,y:v.door.y},z={map:v.room.id,x:v.exit.x,y:v.exit.y},approach={...a,y:a.y+1},inside={...z,y:z.y-1},same=(p,q)=>p?.map===q.map&&p?.x===q.x&&p?.y===q.y;
 if(!b||b.name!==v.building.name||b.w!==v.building.w||b.h!==v.building.h||b.x!==v.building.x||b.y!==v.building.y||b.editorFacadeTheme!==v.building.editorFacadeTheme||b.editorFacadeRole!==v.building.editorFacadeRole||!l||l.exitId!==v.exit.id||l.requirement||!same(l.a,a)||!same(l.b,z))throw Error('New building identity or reciprocal link differs');
 for(const c of caps){
  for(const q of footprint(r.localX,r.localY,b.w,b.h)){const blocked=!(q.x===a.x&&q.y===a.y)&&!v.open[q.x+','+q.y];if(!!nav.valid({map:r.map,...q},c)===blocked)throw Error('New building collision differs');}
  if(!nav.restore(approach,c)||!nav.step(0,-1,c)||!same(nav.position(),a)||!nav.transition(l.id,c)||!same(nav.position(),z)||!nav.step(0,-1,c)||!same(nav.position(),inside)||!nav.step(0,1,c)||!nav.transition(l.exitId,c)||!same(nav.position(),a)||!nav.step(0,1,c)||!same(nav.position(),approach)||!nav.restore(inside,c))throw Error('New building traversal or save restore failed');
 }
 return {id:b.id,doorId:l.id,exitId:l.exitId,roomId:v.room.id};
}
async function applyPublished(records,ctx){
 if(!records.length)return [];
 const {blueprint,createNav,town}=ctx,seen=new Set(),prepared=[];
 const nav=createNav(),saved=nav.position();
 for(const r of records){validateRecord(r);const expected=record(r,{...ctx,nav});if(JSON.stringify(expected.ground)!==JSON.stringify(r.ground))throw Error('New building baseline changed');for(const q of reservedCells(r)){const k=q.map+':'+q.x+','+q.y;if(seen.has(k))throw Error('New building footprints overlap');seen.add(k);}const [,theme,role]=r.proposal.assetId.split(':');await ctx.loadFacade(town.asset(theme,role));prepared.push(r);}
 const backups=new Map();
 try{
  for(const r of prepared){const m=blueprint.details[r.map];if(!backups.has(m)){backups.set(m,{places:m.places.slice(),interactive:m.interactive.slice(),terrain:m.terrain.slice(),facadeCollision:m.facadeCollision,editorNewBuildings:m.editorNewBuildings});m.facadeCollision={...m.facadeCollision};m.editorNewBuildings={...m.editorNewBuildings};}const v=materialize(m,r.proposal,r.map,r.localX,r.localY);m.terrain[v.door.y*m.w+v.door.x]='door';m.editorNewBuildings[v.building.id]={...r,doorId:v.door.id,exitId:v.exit.id};}
  const after=createNav();return prepared.map(r=>verifyBuilding(r,after));
 }catch(e){for(const [m,v] of backups)Object.assign(m,v);throw e;}
}
const api={footprint,overlaps,detachedBuilding,reservationConflict,validNew,plan,blocked,materialize,validateRecord,reservedCells,record,verifyBuilding,applyPublished};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersBuilding=api;
})(typeof globalThis!=='undefined'?globalThis:this);
