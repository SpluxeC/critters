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
const api={footprint,overlaps,detachedBuilding,reservationConflict};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersBuilding=api;
})(typeof globalThis!=='undefined'?globalThis:this);
