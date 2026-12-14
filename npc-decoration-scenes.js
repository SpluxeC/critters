/* Phase 11.28.9: existing source-art work/rest anchors, no new obstacles. */
(function(root){
'use strict';
const rules={
 "Garden resident": [
  "flower-planter",
  "stone-flower-planter",
  "flower-cluster",
  "wildflower-grass",
  "vegetable-bed"
 ],
 "Evening walker": [
  "wood-bench",
  "flower-cluster",
  "flower-planter"
 ],
 "Market vendor": [
  "market-stall",
  "stacked-crates",
  "produce-basket"
 ],
 "Garden volunteer": [
  "flower-planter",
  "stone-flower-planter",
  "flower-cluster",
  "fern-cluster",
  "vegetable-bed"
 ],
 "Canal gardener": [
  "flower-planter",
  "stone-flower-planter",
  "flower-cluster"
 ],
 "Dock worker": [
  "rope-coil",
  "mooring-post",
  "anchor",
  "handcart",
  "rowboat"
 ],
 "Lantern keeper": [
  "stone-lantern"
 ],
 "Garden walker": [
  "flower-cluster",
  "fern-cluster",
  "flower-planter",
  "wood-bench",
  "vegetable-bed"
 ],
 "Kite maker": [
  "wind-vane",
  "windmill"
 ],
 "Training green visitor": [
  "training-equipment",
  "wood-bench",
  "civic-banner"
 ],
 "Quarry foreman": [
  "ore-cart",
  "mineral-outcrop",
  "stone-blocks",
  "stonecutting-bench"
 ],
 "Terrace caretaker": [
  "stone-flower-planter",
  "flower-planter",
  "flower-cluster"
 ],
 "Retired carver": [
  "stonecutting-bench",
  "stone-blocks"
 ],
 "Shelter caretaker": [
  "snow-woodpile",
  "snow-bench"
 ],
 "Market visitor": [
  "snow-bench",
  "snow-woodpile",
  "wood-bench"
 ],
 "Rice grower": [
  "vegetable-bed",
  "hay-bales",
  "grain-sacks",
  "produce-basket"
 ],
 "Cooperative visitor": [
  "produce-basket",
  "grain-sacks",
  "hay-bales"
 ],
 "Boatwright": [
  "rope-coil",
  "mooring-post",
  "rowboat",
  "anchor"
 ],
 "Kiln artisan": [
  "brick-kiln",
  "pottery-display",
  "woodpile"
 ],
 "Training visitor": [
  "training-equipment",
  "wood-bench",
  "civic-banner"
 ],
 "Lodge visitor": [
  "wood-bench",
  "bicycle-rack"
 ],
 "Lake watcher": [
  "wood-bench"
 ],
 "Supply runner": [
  "water-barrel",
  "woodpile",
  "produce-basket"
 ]
},extra={"Evening walker":{"before":"I am stopping here for a moment on my evening walk. The gardens are lovely when the light starts to fade."},"Garden walker":{"before":"I am taking a quiet moment by the garden before continuing my walk."},"Market visitor":{"before":"I am taking a short break before heading back through the market."},"Lodge visitor":{"before":"I am taking a short rest before continuing to the summit."}},artByName={"flower planter":"flower-planter","canal planter":"flower-planter","stone planter":"stone-flower-planter","village notice board":"noticeboard","trail notice board":"noticeboard","ridge notice board":"noticeboard","memorial notice board":"noticeboard","championship notice board":"noticeboard","harbor notice board":"noticeboard","basin warning board":"neutral-signboard","market supply basket":"produce-basket","dock supply basket":"produce-basket","shelter supply basket":"produce-basket","trail supply basket":"produce-basket","rice harvest basket":"produce-basket","visitor supply basket":"produce-basket","memorial lantern":"stone-lantern","training green bench":"wood-bench","lakeside lookout bench":"wood-bench","courtyard bench":"wood-bench","mooring post":"mooring-post","carving work table":"stonecutting-bench","kiln display":"brick-kiln","glass sculpture display":"glass-sculpture"};
const cards=[[0,-1,"N"],[1,0,"E"],[0,1,"S"],[-1,0,"W"]],key=(x,y)=>x+","+y,dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function art(o){return o?.ambientScene===true&&o.type==="furniture"?artByName[String(o.name).toLowerCase()]||null:null}
function exception(a,x,y){return a.type==="resident"&&!a.quest&&!a.requirement&&a.routine==="stationary"&&!a.patrol?.length&&a.sceneDecoration?.x===x&&a.sceneDecoration?.y===y&&dist(a,{x,y})===1&&cards.some(([dx,dy,f])=>a.facing===f&&a.x+dx===x&&a.y+dy===y)}
function apply(bp,surface,benchmark,settlement){
 const report=[];
 for(const [map,m] of Object.entries(bp.details)){
  if(!m.approvedLayout||map!==benchmark.VILLAGE&&!settlement.plans[map])continue;
  const plan=()=>map===benchmark.VILLAGE?benchmark.villagePlan(m):settlement.plan(map,m);
  const actors=m.npcs||[],objects=m.interactive||[],gates=m.gates||[],lots=m.places||[];
  const tile=(x,y)=>m.terrain[y*m.w+x],inside=(x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h;
  const override=(x,y)=>!!surface?.localOverride(map,x,y);
  const lot=(x,y)=>lots.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
  const special=(x,y)=>{const k=key(x,y);return !!(m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]);};
  const protectedNear=(x,y)=>[...gates,...objects.filter(o=>o.type==="door")].some(o=>dist({x,y},o)<=2)||cards.some(([dx,dy])=>override(x+dx,y+dy))||override(x,y);
  const pass=(x,y,ignore,block=null)=>inside(x,y)&&!special(x,y)&&!override(x,y)&&!lot(x,y)&&['grass','yard','snow','sand','stone','plaza','wood','road','path'].includes(tile(x,y))&&!gates.some(o=>o.x===x&&o.y===y)&&!objects.some(o=>o.x===x&&o.y===y)&&!actors.some(a=>a!==ignore&&a.x===x&&a.y===y)&&!(block&&block.x===x&&block.y===y);
  function connected(start,a,block=null,radius=Infinity){
   const seen=new Set(),queue=[];if(!pass(start.x,start.y,a,block))return seen;
   seen.add(key(start.x,start.y));queue.push(start);
   for(let i=0;i<queue.length;i++)for(const [dx,dy] of cards){const x=queue[i].x+dx,y=queue[i].y+dy,k=key(x,y);if(Math.abs(x-start.x)>radius||Math.abs(y-start.y)>radius||seen.has(k)||!pass(x,y,a,block))continue;seen.add(k);queue.push({x,y});}
   return seen;
  }
  const adjacent=(p,a,block=null)=>cards.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})).filter(q=>pass(q.x,q.y,a,block));
  function safe(q,a,anchor,base){
   if(q.x<3||q.y<3||q.x>=m.w-3||q.y>=m.h-3||!['grass','yard','snow','sand','stone','plaza','wood'].includes(tile(q.x,q.y))||!pass(q.x,q.y,a)||protectedNear(q.x,q.y)||protectedNear(anchor.x,anchor.y)||special(anchor.x,anchor.y)||lot(anchor.x,anchor.y))return false;
   if(actors.some(n=>n!==a&&(n.patrol||[]).some(p=>dist(p,q)<=1||dist(p,anchor)<=1)))return false;
   if(!base.has(key(q.x,q.y)))return false;
   // Remove the proposed actor tile and ensure every previously connected
   // neighbor can still reach every other one by a short walk.
   const around=adjacent(q,a,q);if(around.length<2)return false;
   const local=connected(around[0],a,q,4);
   if(!around.every(p=>local.has(key(p.x,p.y))))return false;
   // Existing resident access is preserved; new spot must remain reachable
   // from at least one tile adjacent to the resident's former home.
   const old=adjacent(a,a,q);return old.some(p=>local.has(key(p.x,p.y)))||old.some(p=>connected(p,a,q).has(key(around[0].x,around[0].y)));
  }
  const taken=new Set(actors.map(n=>n.sceneDecoration).filter(Boolean).map(p=>key(p.x,p.y)));
  for(const a of actors){
   const preference=rules[a.name];if(!preference||a.type!=="resident"||a.quest||a.requirement||a.legendarySpeciesId||a.team||a.editorArt||a.sceneDecoration)continue;
   // Existing milestone-aware work scenes are retained; the ordinary walkers
   // only become stationary when a matching, safe work/rest spot exists.
   if(!a.ambientDialogue&&!extra[a.name])continue;
   const previous=objects.find(o=>o.id===a.ambientDialogue?.anchorId);
   // Prefer a real, appropriately mapped work prop already beside the NPC.
   const previousArt=previous&&(settlement.prop({...previous,sourceMap:map})||art(previous));
   if(previous&&!previous.ambientScene&&preference.includes(previousArt))continue;
   const before=plan(),base=connected(a,a);
   const candidates=[...before.values()].filter(p=>preference.includes(p.id)&&!p.style&&!taken.has(key(p.x,p.y))&&dist(a,p)<=16&&!protectedNear(p.x,p.y)&&!special(p.x,p.y)&&!lot(p.x,p.y));
   const ranked=candidates.flatMap(p=>cards.map(([dx,dy,face])=>({x:p.x-dx,y:p.y-dy,face,p}))).filter(q=>dist(a,q)<=16&&safe(q,a,q.p,base)).sort((v,w)=>dist(a,v)-dist(a,w)||preference.indexOf(v.p.id)-preference.indexOf(w.p.id)||v.y-w.y||v.x-w.x);
   for(const q of ranked){
    const old={x:a.x,y:a.y,facing:a.facing,routine:a.routine,patrol:a.patrol,ambientDialogue:a.ambientDialogue};
    a.x=q.x;a.y=q.y;a.facing=q.face;a.routine="stationary";a.patrol=[];
    a.sceneDecoration={id:q.p.id,x:q.p.x,y:q.p.y};
    const after=plan();
    if(!after.has(key(q.p.x,q.p.y))||[...before.keys()].some(k=>!after.has(k))){Object.assign(a,old);delete a.sceneDecoration;continue;}
    const d=old.ambientDialogue||extra[a.name];
    a.ambientDialogue={...d,anchorId:"decoration:"+map+":"+key(q.p.x,q.p.y)};
    // Original dialogue, quest, requirements, and milestone fields remain intact.
    taken.add(key(q.p.x,q.p.y));
    report.push({map,id:a.id,name:a.name,from:{x:old.x,y:old.y},to:{x:a.x,y:a.y},anchor:{...a.sceneDecoration},previous:previous?.id||null});
    break;
   }
  }
 }
 return report;
}
const api=Object.freeze({apply,art,exception});if(typeof module==='object'&&module.exports)module.exports=api;root.CRITTERS_NPC_DECOR_SCENES=api;
})(typeof globalThis!=='undefined'?globalThis:this);
