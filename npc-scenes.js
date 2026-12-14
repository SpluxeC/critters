/* Hoshino everyday scenes: authored roles, environmental anchors and progress-aware dialogue.
 * No new quest, reward, interaction or progression gate is created. */
(function(root){
'use strict';
const D=[[0,-1,'N'],[1,0,'E'],[0,1,'S'],[-1,0,'W']],key=(x,y)=>x+','+y,dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const rows={
 'Garden resident':['flower planter','planter|garden|berry patch','I am checking the young plants. They need a little more time before they bloom.','The seedlings have taken well. I can finally leave them alone for a while.',1],
 'Village elder':['village notice board','trail sign|notice board','I am checking the trail notices while the researcher gets you ready. Come back after your first battle.','You have finished your first battle! Keep an eye on the trail notices as you travel.','intro'],
 'Market vendor':['market supply basket','basket|market notice','I am sorting the morning delivery. Come back after the Grass Gym; the market should be settled by then.','The morning delivery is all sorted. The greenhouse must have been quite a challenge!',1],
 'Garden volunteer':['flower planter','garden resource|planter|garden','I am checking the garden beds while the Gym is busy with challengers.','The garden beds are looking much better. I heard you earned your Grass Badge!',1],
 'Basket weaver':['reed weaving table','basket|weaving table','I am weaving a basket from reeds collected by the river. The rim is the fiddly part.'],
 'Woodland surveyor':['trail notice board','trail board|trail sign','I am updating our trail notes. Check back after you have earned your Water Badge.','The coastal trail notes are finished. The board is ready for the next group of travelers.',2],
 'Canal gardener':['canal planter','planter|garden','I am tending the plants along the canal. The salt wind dries them out.'],
 'Dock worker':['dock supply basket','supply basket|mooring post|pier safety sign','I am checking the dock supplies. I still have a few bundles to count. Come back after the Water Gym.','All the dock supplies are counted. You must have been busy at the Water Gym too.',2],
 'Market stroller':['harbor notice board','harbor notice board|directory','I am checking the harbor notices before I head to the promenade.'],
 'Boardwalk caretaker':['boardwalk repair table','trail board|boardwalk repair table','I am checking the boards for loose planks. Please give me a little room to work.'],
 'Reed basket maker':['reed weaving table','basket|weaving table','I am sorting reeds by length for the next basket. The dry ones are much easier to weave.'],
 'Water-level surveyor':['water-level display','survey board|water.level display','I am recording the water level. Come back after the Venom Gym and I should have another reading.','The new water-level reading is recorded. The wetland is looking healthy.',3],
 'Quarry foreman':['quarry ore display','ore cart display|mine notice','I am checking the quarry samples before the next crew heads out.'],
 'Terrace caretaker':['stone planter','stone planter|community garden','I am clearing grit out of the terrace planters. The wind brings it up from the quarry.'],
 'Stone market visitor':['quarry memorial display','quarry memorial|display','I am reading about the old quarry crews. They did remarkable work with very simple tools.'],
 'Retired carver':['carving work table','ore cart display|carving work table','I am studying the stone grain before I start carving. Rushing would spoil the whole piece.'],
 'Kiln artisan':['kiln display','kiln display|workshop supplies','I am checking the kiln before it cools. Come back after the Fire Gym and the firing should be finished.','The kiln has cooled and the firing went well. Congratulations on your Fire Badge!',5],
 'Market messenger':['market supply basket','market notice|basket','I am checking the delivery list. The next stop is the eastern market.'],
 'Basin caretaker':['basin warning board','basin warning|board','I am inspecting the warning markers. People must stay on the dry paths near the hot pools.'],
 'Glassworker':['glass sculpture display','glass sculpture|display','I am inspecting this glass piece for cracks. It takes a long time to cool evenly.'],
 'Snow patrol':['ridge notice board','ridge map|descent notice','I am checking the ridge notices. Come back after the Ice Gym; I should have finished the latest report.','The ridge report is finished. Your Ice Badge opens the descent toward the rice basin.',6],
 'Shelter caretaker':['shelter supply basket','sheltered bench|basket','I am checking supplies for travelers who need to get out of the wind.'],
 'Lake watcher':['lakeside lookout bench','lookout bench','I am watching the inlet. If I stay quiet, sometimes the Water Critters surface nearby.'],
 'Supply runner':['trail supply basket','basket|notice board','I am counting supplies before the next mountain hike. I always pack a little extra.'],
 'Rice grower':['rice harvest basket','harvest basket|irrigation notice','I am checking the harvest and the irrigation channels. There is still work to do before the next planting.'],
 'Cooperative visitor':['rice harvest basket','harvest basket','I am helping sort the harvest for the cooperative. Everyone gets a share.'],
 'Boatwright':['mooring post','mooring post','I am checking the mooring ropes. A loose knot can cause quite a mess when the water rises.'],
 'Kite maker':['kite work table','wind vane|kite work table','I am checking the wind before testing the next kite. Come back after the Flying Gym and I should be done.','The kite test went well. The wind has settled, and I hear you earned your Flying Badge!',7],
 'Training green visitor':['training green bench','training green bench','I am watching the training grounds. There is a lot to learn just by observing.'],
 'Lantern keeper':['memorial lantern','memorial lantern','I am cleaning the memorial lanterns before they are lit. I should be done after the Ghost Gym.','The memorial lanterns are ready for the evening. Congratulations on your Ghost Badge.',8],
 'Archive visitor':['memorial notice board','memorial court|directory','I am reading about the old memorial. I like to take my time with the history here.'],
 'Spectator':['championship notice board','city directory|summit notice|sanctuary preparation notice|courtyard bench','I am checking the championship notices. Come back after the championship and tell me how it went.','The championship has been decided! What an exciting day for Hoshino.','champion'],
 'Training visitor':['courtyard bench','courtyard bench','I am resting while I watch the other challengers prepare.'],
 'Lodge visitor':['visitor supply basket','basket|courtyard bench','I am sorting my luggage before heading to the summit.'],
 'Family member':['dining table','dining table','I am tidying the table. The researcher is expecting you at the laboratory.','I have finished tidying up. How did your first battle go?','intro'],
 'Mine surveyor':['cave survey notice board','cave survey marker','I am checking the old survey markings. This mine loops back to its single entrance.'],
 'Island cave surveyor':['cave survey notice board','survey marker|notice board','I am recording the markings in the tunnel. The upper exit opens near the sanctuary.']
};
const generic=['housework table','dining table|study desk|shelf|cabinet|table','I am tidying up a few things around the house. It is good to have visitors.'];
const allowed=new Set(['grass','yard','floor','wood','plaza','stone','road','path','snow','sand','cavefloor']);
const soft=new Set(['grass','yard','floor','wood','snow','sand','cavefloor']);
function apply(bp,surface=null){
 const report=[];
 const maps=Object.values(bp.details).flatMap(m=>[m,...(m.places||[]).filter(b=>b.interior).map(b=>b.interior)]);
 for(const m of maps){
  const actors=m.npcs||[],objects=m.interactive||[],gates=m.gates||[],places=m.places||[];
  const occupied=(x,y,ignore)=>actors.some(a=>a!==ignore&&a.x===x&&a.y===y)||objects.some(o=>o.x===x&&o.y===y);
  const protectedCell=(x,y)=>objects.some(o=>o.type==='door'&&dist({x,y},o)<=2)||gates.some(o=>dist({x,y},o)<=2)||
   actors.some(a=>a.patrol?.some(p=>p.x===x&&p.y===y));
  const tile=(x,y)=>m.terrain[y*m.w+x];
  const pass=(x,y,ignore)=>x>0&&y>0&&x<m.w-1&&y<m.h-1&&allowed.has(tile(x,y))&&!m.restrictions?.[key(x,y)]&&!m.elevation?.[key(x,y)]&&
   !places.some(b=>!['landmark'].includes(b.type)&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)&&!occupied(x,y,ignore);
  // Reject one-tile bottlenecks: the cardinal neighbors of a proposed
  // occupied tile must remain connected in its surrounding 5x5 area.
  function safe(x,y,ignore,extra=null){
   if(!pass(x,y,ignore)||protectedCell(x,y))return false;
   const can=(u,v)=>Math.abs(u-x)<=2&&Math.abs(v-y)<=2&&!(u===x&&v===y)&&!(extra&&u===extra.x&&v===extra.y)&&pass(u,v,ignore);
   const around=D.map(([dx,dy])=>({x:x+dx,y:y+dy})).filter(p=>can(p.x,p.y));
   if(around.length<2)return false;
   const seen=new Set([key(around[0].x,around[0].y)]),queue=[around[0]];
   for(let i=0;i<queue.length;i++)for(const [dx,dy] of D){const u=queue[i].x+dx,v=queue[i].y+dy,k=key(u,v);if(can(u,v)&&!seen.has(k)){seen.add(k);queue.push({x:u,y:v});}}
   return around.every(p=>seen.has(key(p.x,p.y)));
  }
  for(const a of actors){
   if(a.type!=='resident'||a.quest||a.requirement)continue;
   const row=rows[a.name]||(/^(house resident|neighbor resident|gardener resident|fisher resident|market resident|orchard resident|townhouse resident|harbor clerk)$/i.test(a.name)?generic:null);
   if(!row)continue;
   const original={x:a.x,y:a.y},pattern=new RegExp(row[1],'i');
   const anchors=objects.filter(o=>['furniture','sign','other','resource'].includes(o.type)&&pattern.test(o.name||'')&&dist(a,o)<=12).sort((u,v)=>dist(a,u)-dist(a,v));
   let selected=null;
   for(const o of anchors){
    const choices=D.map(([dx,dy,face])=>({x:o.x-dx,y:o.y-dy,face,anchor:o})).filter(q=>q.x===a.x&&q.y===a.y||safe(q.x,q.y,a)).sort((u,v)=>dist(a,u)-dist(a,v));
    if(choices.length){selected=choices[0];break;}
   }
   if(!selected){
    // Prefer the original actor tile, then search a small neighborhood
    // for a safe pair: a place to stand and an adjacent scenery object.
    // Neither member of the pair may sever a narrow walking corridor.
    const stands=[original];
    for(let radius=1;radius<=12;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
     if(Math.abs(dx)+Math.abs(dy)!==radius)continue;
     const x=a.x+dx,y=a.y+dy;if(safe(x,y,a))stands.push({x,y});
    }
    for(const stand of stands){
     const candidates=D.map(([dx,dy,face])=>({x:stand.x+dx,y:stand.y+dy,face})).filter(q=>soft.has(tile(q.x,q.y))&&safe(q.x,q.y,a,stand)&&safe(stand.x,stand.y,a,q));
     // Cave survey furnishings belong against a wall, not on the middle walking lane.
     if(tile(stand.x,stand.y)==='cavefloor')candidates.sort((u,v)=>Number(!D.some(([dx,dy])=>tile(u.x+dx,u.y+dy)==='cavewall'))-Number(!D.some(([dx,dy])=>tile(v.x+dx,v.y+dy)==='cavewall')));
     const q=candidates[0];if(!q)continue;
     const o={id:'ambient-scene:'+a.id,type:'furniture',name:row[0],x:q.x,y:q.y,ambientScene:true,requirement:'',interaction:''};
     objects.push(o);selected={x:stand.x,y:stand.y,face:q.face,anchor:o};break;
    }
   }
   // When no safe scene exists, leave coordinates and patrol untouched.
   // A resident with a named, bespoke activity still has contextual dialogue.
   if(!selected){if(row!==generic)a.ambientDialogue={before:row[2],after:row[3],milestone:row[4]};report.push({id:a.id,name:a.name,placed:false});continue;}
   a.x=selected.x;a.y=selected.y;a.facing=selected.face;a.routine='stationary';a.patrol=[];
   const name=String(selected.anchor.name||'').toLowerCase();
   const before=row===generic?(/shelf|cabinet/.test(name)?'I am putting a few things back where they belong. The house gets cluttered so quickly.':/desk/.test(name)?'I am sorting the papers on the desk. I have been putting this off all morning.':/table/.test(name)?'I am tidying the table before the next meal. Make yourself at home.':row[2]):row[2];
   a.ambientDialogue={before,after:row[3],milestone:row[4],anchorId:selected.anchor.id};
   report.push({id:a.id,name:a.name,placed:true,from:original,to:{x:a.x,y:a.y},anchor:{x:selected.anchor.x,y:selected.anchor.y,id:selected.anchor.id},added:!!selected.anchor.ambientScene});
  }
 }
 return report;
}
function dialogue(n,state,champion=false){
 const d=n?.ambientDialogue;if(!d)return null;
 const done=typeof d.milestone==='number'?Number(state?.badges||0)>=d.milestone:d.milestone==='intro'?!!state?.hoshinoRivalCompleted:d.milestone==='champion'?!!champion:false;
 return done&&d.after?d.after:d.before;
}
const api=Object.freeze({apply,dialogue});if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_NPC_SCENES=api;
})(typeof globalThis!=='undefined'?globalThis:this);
