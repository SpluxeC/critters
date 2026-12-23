/* Cardinal construction topology. Shared by the local editor UI and model tests. */
(function(root){
'use strict';
const CARD=[[0,-1],[1,0],[0,1],[-1,0]],DIRS=['N','E','S','W'],key=(x,y)=>x+','+y;
function bridgeSpec(id){const m=/^build:bridge:(3|5):(ew|ns):([0-4]):(start|mid-a|mid-b|mid-c|end)$/.exec(id||'');if(!m||+m[3]>=+m[1])return null;const width=+m[1],lane=+m[3];return {family:'bridge',width,bridgeAxis:m[2],lane,part:m[4],axis:m[2]==='ew'?'horizontal':'vertical',blocking:lane===0||lane===width-1};}
function bridgeCells(a,b,width,axis='auto'){if(![a.x,a.y,b.x,b.y].every(Number.isInteger)||![3,5].includes(width))throw Error('Invalid bridge width or coordinates');if(axis==='auto')axis=Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?'ew':'ns';if(!['ew','ns'].includes(axis))throw Error('Invalid bridge axis');const ew=axis==='ew',first=Math.min(ew?a.x:a.y,ew?b.x:b.y),last=Math.max(ew?a.x:a.y,ew?b.x:b.y),center=ew?a.y:a.x,len=last-first+1;if(len<2||len>2000||len*width>10000)throw Error('Bridge needs 2–2000 strips (max 10,000 cells)');const cells=[];for(let i=0;i<len;i++)for(let lane=0;lane<width;lane++){const part=i===0?'start':i===len-1?'end':['mid-a','mid-b','mid-c'][(i-1)%3],cross=center-Math.floor(width/2)+lane;cells.push({x:ew?first+i:cross,y:ew?cross:first+i,assetId:'build:bridge:'+width+':'+axis+':'+lane+':'+part})}return cells;}
function bridgeGroup(x,y,read){const s=read(x,y);if(s?.family!=='bridge')return null;const ew=s.bridgeAxis==='ew',dx=ew?1:0,dy=ew?0:1,compatible=a=>a?.family==='bridge'&&a.width===s.width&&a.bridgeAxis===s.bridgeAxis&&a.lane===s.lane;let sx=x,sy=y,ex=x,ey=y,n=0;while(read(sx,sy)?.part!=='start'){if(++n>2000||!compatible(read(sx-dx,sy-dy)))throw Error('Incomplete bridge start');sx-=dx;sy-=dy}n=0;while(read(ex,ey)?.part!=='end'){if(++n>2000||!compatible(read(ex+dx,ey+dy)))throw Error('Incomplete bridge end');ex+=dx;ey+=dy}const offset=Math.floor(s.width/2)-s.lane,a={x:sx+dy*offset,y:sy+dx*offset},b={x:ex+dy*offset,y:ey+dx*offset},cells=bridgeCells(a,b,s.width,s.bridgeAxis);for(const p of cells){const t=read(p.x,p.y),w=bridgeSpec(p.assetId);if(!t||t.family!=='bridge'||t.width!==w.width||t.bridgeAxis!==w.bridgeAxis||t.lane!==w.lane||t.part!==w.part)throw Error('Incomplete or inconsistent bridge footprint')}return {a,b,width:s.width,axis:s.bridgeAxis,cells};}
function validateBridgeGroups(points,read){const seen=new Set();for(const p of points){const k=p.x+','+p.y;if(seen.has(k)||read(p.x,p.y)?.family!=='bridge')continue;const group=bridgeGroup(p.x,p.y,read);for(const q of group.cells)seen.add(q.x+','+q.y)}return seen.size;}
const WALL_DIRS=['n','e','s','w'],WALL_CORNERS=['ne','se','sw','nw'],WALL_CARD=[[0,-1],[1,0],[0,1],[-1,0]],WALL_DIAG=[[1,-1],[1,1],[-1,1],[-1,-1]];
function seawallSpec(id){const m=/^build:seawall:(straight|outer|inner|stairs|lip|cap):(n|e|s|w|ne|se|sw|nw)(?::(start|end))?$/.exec(id||'');if(!m)return null;const [,kind,side,end]=m,corner=['outer','inner'].includes(kind);if(corner?!WALL_CORNERS.includes(side)||end:!WALL_DIRS.includes(side)||(kind==='cap')!==!!end)return null;return {family:'seawall',wallKind:kind,waterSide:side,end:end||null,blocking:!['stairs','lip'].includes(kind)};}
function seawallPlan(neighbor,orientation='auto',mode='wall'){
 const wet=WALL_CARD.map(([dx,dy])=>neighbor(dx,dy)==='water'),indices=wet.flatMap((v,i)=>v?[i]:[]),diagonal=WALL_DIAG.map(([dx,dy])=>neighbor(dx,dy)==='water');
 if(!['wall','stairs','lip'].includes(mode))throw Error('Unknown seawall mode');
 if(orientation!=='auto'){const i=WALL_DIRS.indexOf(orientation);if(i<0||!wet[i]||indices.length!==1)throw Error('Choose the sole water-facing side or use Auto for a corner');return 'build:seawall:'+(mode==='wall'?'straight':mode)+':'+orientation;}
 if(indices.length===1)return 'build:seawall:'+(mode==='wall'?'straight':mode)+':'+WALL_DIRS[indices[0]];
 if(mode!=='wall')throw Error('Access and coping require a straight shoreline');
 if(indices.length===2){const i=WALL_CORNERS.findIndex((_,i)=>wet[i]&&wet[(i+1)%4]);if(i>=0)return 'build:seawall:outer:'+WALL_CORNERS[i];}
 if(indices.length===0&&diagonal.filter(Boolean).length===1)return 'build:seawall:inner:'+WALL_CORNERS[diagonal.indexOf(true)];
 throw Error('Seawall requires an unambiguous land-side shoreline');
}
function seawallMatches(s,neighbor){if(s?.family!=='seawall')return false;try{const mode=['stairs','lip'].includes(s.wallKind)?s.wallKind:'wall',plan=seawallSpec(seawallPlan(neighbor,'auto',mode));return plan.waterSide===s.waterSide&&(s.wallKind==='cap'?plan.wallKind==='straight':s.wallKind===plan.wallKind)}catch(e){return false}}
function seawallArt(s,neighbor){if(s?.wallKind!=='straight')return s;const i=WALL_DIRS.indexOf(s.waterSide),[dx,dy]=WALL_CARD[(i+1)%4],a=neighbor(-dx,-dy),b=neighbor(dx,dy),connected=v=>v?.family==='seawall'&&v.waterSide.includes(s.waterSide)||v?.family==='seawall'&&v.wallKind==='inner';if(connected(a)===connected(b))return s;return {...s,wallKind:'cap',end:connected(a)?'end':'start'};}
const WALL_LAND=['grass','yard','path','road','plaza','stone','sand','beach','snow','desert','concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers'];
function spec(id){
 const seawall=seawallSpec(id);if(seawall)return seawall;
 const bridge=bridgeSpec(id);if(bridge)return bridge;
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
 if(a.family==='bridge')return a.width===b.width&&a.bridgeAxis===b.bridgeAxis&&a.lane===b.lane;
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
function conflicts(a,b,i){if(!a||!b||a.family!==b.family)return false;if(a.family==='bridge'||a.family==='seawall')return false;if(a.family==='fence')return a.style!==b.style||!compatible(a,b,i);if(a.family==='cliff'||a.family==='raised')return a.level!==b.level;return !compatible(a,b,i)&&((i%2?'horizontal':'vertical')===a.axis||(i%2?'horizontal':'vertical')===b.axis)}
const api={CARD,DIRS,spec,seawallSpec,seawallPlan,seawallMatches,seawallArt,WALL_LAND,bridgeSpec,bridgeCells,bridgeGroup,validateBridgeGroups,compatible,maskAt,line,rectangle,joinArray,conflicts};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersConstruction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
