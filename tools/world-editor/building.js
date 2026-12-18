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
const api={footprint,overlaps,detachedBuilding,reservationConflict,validNew,plan,blocked,materialize};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersBuilding=api;
})(typeof globalThis!=='undefined'?globalThis:this);
