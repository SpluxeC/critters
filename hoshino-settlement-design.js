/* 11.23.1: original settlement materials; never alter the immutable planner. */
(function(root){
'use strict';
const WALK=new Set(['grass','yard','road','path','plaza','sand','stone','wood','snow','rice','swamp']);
const PLANS={
 'Village':['orchard','path', [['yard',5,3,19,12,'grass'],['yard',5,22,18,31,'grass'],['yard',28,21,41,30,'grass'],['plaza',28,13,40,17,'grass path'],['path',17,16,27,18,'grass road'],['yard',2,22,5,28,'grass']]],
 'Town':['garden-market','road',[['stone',12,3,16,38,'road'],['plaza',17,15,40,25,'grass road yard'],['yard',2,5,12,27,'grass'],['yard',43,16,54,24,'grass'],['path',42,16,44,37,'grass road'],['stone',19,27,41,38,'road'],['yard',18,38,42,39,'grass'],['yard',34,4,40,11,'grass']]],
 'Reedbank Village':['woodland','path',[['yard',9,3,32,14,'grass'],['wood',16,16,26,22,'path plaza'],['grass',10,15,15,19,'plaza'],['yard',27,16,36,23,'grass'],['path',15,11,25,16,'grass road'],['yard',11,25,17,29,'grass']]],
 'Mizuhama City':['harbor','stone',[['wood',30,2,35,42,'grass stone'],['wood',39,2,45,42,'grass stone'],['plaza',12,14,30,22,'grass stone'],['plaza',46,10,65,22,'grass stone'],['sand',3,37,29,46,'grass'],['sand',58,37,72,46,'grass'],['wood',47,45,61,49,'stone plaza sand'],['yard',3,2,15,12,'grass']]],
 'Kirisawa Town':['wetland','wood',[['wood',14,12,20,35,'grass'],['wood',43,10,49,35,'grass'],['swamp',20,9,43,37,'grass'],['yard',15,35,33,44,'grass'],['plaza',4,21,15,27,'grass wood'],['path',18,37,45,42,'grass wood'],['swamp',2,17,6,25,'grass']]],
 'Ishimine City':['quarry','stone',[['sand',14,3,25,12,'grass'],['sand',41,4,53,12,'grass'],['plaza',22,25,48,33,'grass stone'],['stone',14,13,54,16,'grass'],['stone',17,24,20,40,'grass'],['sand',6,39,25,47,'grass'],['sand',46,39,64,48,'grass'],['yard',9,27,15,37,'grass']]],
 'Akebana City':['thermal','stone',[['plaza',14,8,52,13,'stone sand'],['plaza',48,21,66,29,'stone sand'],['path',14,15,21,37,'stone sand'],['stone',47,13,53,39,'sand'],['yard',19,43,45,50,'sand'],['yard',14,3,25,7,'sand']]],
 'Aonagi Town':['lakeside','path',[['wood',3,15,22,20,'grass path'],['wood',9,23,13,35,'grass path'],['yard',21,4,46,16,'grass'],['plaza',22,22,40,29,'grass path'],['yard',23,30,43,37,'grass'],['grass',23,25,25,29,'plaza'],['path',39,31,49,37,'grass']]],
 'Yukimine City':['alpine','stone',[['snow',1,1,72,54,'grass'],['plaza',21,25,54,29,'stone'],['yard',26,29,46,39,'plaza'],['stone',20,13,56,15,'snow'],['wood',20,40,54,45,'stone'],['yard',7,26,17,29,'snow'],['snow',28,30,31,38,'yard'],['snow',40,30,43,38,'yard']]],
 'Inaho Village':['rice-basin','path',[['rice',3,3,10,13,'grass yard'],['rice',34,3,41,13,'grass yard'],['rice',14,19,18,25,'grass'],['rice',31,24,40,30,'grass'],['wood',18,13,23,27,'path'],['plaza',22,17,32,22,'grass path'],['yard',3,25,12,30,'grass']]],
 'Kawanami Village':['canal','wood',[['wood',14,2,19,15,'grass'],['wood',9,12,19,18,'grass'],['sand',30,10,40,18,'grass'],['yard',4,18,15,27,'grass'],['plaza',23,20,31,26,'grass wood'],['path',13,20,22,28,'grass wood'],['wood',34,17,40,19,'grass']]],
 'Kazehara Village':['wind-garden','path',[['yard',10,12,51,15,'grass'],['plaza',20,12,41,16,'path grass'],['yard',18,28,43,35,'plaza grass'],['path',28,25,33,38,'yard grass'],['yard',8,36,21,40,'grass'],['yard',39,36,53,40,'grass'],['rice',22,40,27,43,'grass'],['rice',34,40,39,43,'grass']]],
 'Kagehara Town':['memorial','stone',[['plaza',12,20,50,24,'stone sand'],['stone',28,13,37,20,'sand'],['yard',23,27,41,34,'plaza sand'],['stone',30,25,34,39,'yard sand plaza'],['plaza',18,37,44,39,'stone sand']]],
 'Takamine City':['championship','stone',[['plaza',21,13,57,17,'stone'],['plaza',24,26,54,28,'stone'],['yard',29,30,35,38,'plaza'],['yard',43,30,49,38,'plaza'],['stone',37,29,40,39,'plaza'],['plaza',21,40,57,43,'stone'],['wood',20,18,23,24,'stone'],['wood',55,18,58,24,'stone']]]
};
function protectedTiles(m){
 const set=new Set(),mark=(x,y)=>set.add(x+','+y);
 for(const p of m.places||[])for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)mark(x,y);
 for(const o of [...(m.interactive||[]),...(m.npcs||[]),...(m.gates||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])]){
  mark(o.x,o.y);if(o.type==='door')for(let y=o.y-1;y<=o.y+1;y++)for(let x=o.x-1;x<=o.x+1;x++)mark(x,y);
 }
 return set;
}
function material(m,plan){
 const [theme,street,patches]=plan,before=m.terrain,after=before.slice(),reserved=protectedTiles(m);
 const allowed=(x,y)=>{const k=x+','+y;return x>0&&y>0&&x<m.w-1&&y<m.h-1&&WALK.has(before[y*m.w+x])&&!reserved.has(k)&&!m.restrictions?.[k]&&!m.encounters?.[k]&&!m.encounterConfig?.[k]&&!['stairs','cliff'].includes(m.elevation?.[k]?.kind);};
 for(let y=1;y<m.h-1;y++)for(let x=1;x<m.w-1;x++)if(allowed(x,y)&&before[y*m.w+x]==='road')after[y*m.w+x]=street;
 for(const [kind,x0,y0,x1,y1,from] of patches)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(allowed(x,y)&&from.split(' ').includes(after[y*m.w+x]))after[y*m.w+x]=kind;
 return after;
}
function apply(b){
 const result=[];
 for(const p of b.region.places){const plan=PLANS[p.name],m=b.details[p.id];if(!plan||!m||!['village','town','city'].includes(p.type))continue;
  const next=material(m,plan),changed=next.reduce((n,t,i)=>n+(t!==m.terrain[i]),0);
  m.terrain=next;m.settlementTheme=plan[0];result.push({id:p.id,name:p.name,theme:plan[0],changed});
 }return result;
}
// Phase 11.27.7: dress non-connector chart edges with real solid terrain.
 // Only the outermost row/column changes; approved streets and lots remain.
 function refineBoundaries(b,connections,surface=null){
  const results=[],byMap=new Map();
  for(const c of connections){if(!byMap.has(c.placeId))byMap.set(c.placeId,[]);byMap.get(c.placeId).push(c);}
  for(const p of b.region.places){
   const m=b.details[p.id],links=byMap.get(p.id);if(!m?.approvedLayout||!links?.length)continue;
   const reserved=protectedTiles(m),key=(x,y)=>x+','+y;
   for(const c of links)for(const q of c.inside)reserved.add(key(q.x,q.y));
   if(!surface)for(const c of links)for(const q of c.inside)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)reserved.add(key(q.x+dx,q.y+dy));
   // Street material is visual; NPCs, patrols, gates and signs do not own the ground beneath them.
   if(p.name==='Village')for(let i=0;i<m.terrain.length;i++)if(['road','stone','plaza'].includes(m.terrain[i]))m.terrain[i]='path';
   const rocky=['alpine','quarry','memorial','thermal','championship'].includes(m.settlementTheme),material=rocky?'rock':'forest';
   const before=m.terrain.slice(),changes=[];
   for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
    const depth=Math.min(x,y,m.w-1-x,m.h-1-y),override=surface?.localOverride(p.id,x,y);
    if(override){if(override.openBoundary)delete m.restrictions[key(x,y)];if(!override.pier)m.terrain[y*m.w+x]=override.kind;continue;}
    if(depth>(p.name==='Village'?2:0))continue;
    const k=key(x,y),i=y*m.w+x,t=before[i];
    if(p.name==='Village'&&depth>0&&!['grass','yard'].includes(t))continue;
    if(reserved.has(k)||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||['water','wall','cavewall','forest','rock','counter','bridge'].includes(t))continue;
    if(m.restrictions?.[k]==='water')continue;
    m.terrain[i]=material;changes.push(k);
   }
   m.settlementBoundaryCells=changes;
   results.push({id:p.id,name:p.name,material,changed:changes.length,connectors:links.length});
  }
  return results;
 }
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN={apply,material,protectedTiles,refineBoundaries,plans:()=>JSON.parse(JSON.stringify(PLANS))};
})(typeof window==='undefined'?globalThis:window);
