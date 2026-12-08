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

/* Creator-approved 11.23.3 tile-aligned plans. Protected geography wins. */
const APPROVED={
 "Village": [
  "C",
  "Two Hamlets",
  "path",
  [
   [
    [
     23,
     32
    ],
    [
     23,
     25
    ],
    [
     30,
     25
    ],
    [
     30,
     16
    ],
    [
     20,
     16
    ],
    [
     20,
     8
    ]
   ],
   [
    [
     1,
     19
    ],
    [
     16,
     19
    ],
    [
     20,
     16
    ]
   ]
  ],
  [
   [
    "yard",
    4,
    4,
    16,
    17
   ],
   [
    "yard",
    28,
    21,
    42,
    29
   ]
  ],
  {
   "Garden cottage": [
    28,
    23
   ],
   "Riverside cottage": [
    37,
    21
   ]
  }
 ],
 "Town": [
  "A",
  "Market Cross",
  "stone",
  [
   [
    [
     14,
     1
    ],
    [
     14,
     40
    ]
   ],
   [
    [
     14,
     20
    ],
    [
     52,
     20
    ]
   ],
   [
    [
     28,
     12
    ],
    [
     28,
     36
    ]
   ]
  ],
  [
   [
    "plaza",
    17,
    15,
    40,
    24
   ],
   [
    "yard",
    39,
    4,
    53,
    13
   ]
  ],
  {
   "Market house": [
    5,
    13
   ],
   "Townhouse": [
    46,
    5
   ]
  }
 ],
 "Yukimine City": [
  "A",
  "Sheltered Court",
  "stone",
  [
   [
    [
     21,
     54
    ],
    [
     21,
     29
    ],
    [
     37,
     29
    ],
    [
     37,
     13
    ]
   ],
   [
    [
     21,
     29
    ],
    [
     58,
     29
    ],
    [
     72,
     28
    ]
   ],
   [
    [
     21,
     38
    ],
    [
     53,
     38
    ],
    [
     53,
     29
    ]
   ]
  ],
  [
   [
    "plaza",
    22,
    25,
    53,
    38
   ],
   [
    "wood",
    22,
    38,
    53,
    40
   ]
  ],
  {
   "Snowberry cottage": [
    17,
    41
   ],
   "Weaver home": [
    42,
    43
   ]
  }
 ],
 "Kazehara Village": [
  "C",
  "Observatory Circuit",
  "path",
  [
   [
    [
     30,
     44
    ],
    [
     30,
     36
    ],
    [
     20,
     36
    ],
    [
     20,
     15
    ],
    [
     43,
     15
    ],
    [
     43,
     36
    ],
    [
     30,
     36
    ]
   ],
   [
    [
     1,
     24
    ],
    [
     20,
     24
    ]
   ],
   [
    [
     31,
     15
    ],
    [
     31,
     11
    ]
   ]
  ],
  [
   [
    "yard",
    23,
    20,
    39,
    33
   ],
   [
    "plaza",
    24,
    17,
    38,
    19
   ]
  ],
  {
   "Wind observatory": [
    27,
    23
   ]
  }
 ],
 "Mizuhama City": [
  "C",
  "Canal Neighborhoods",
  "stone",
  [
   [
    [
     1,
     24
    ],
    [
     16,
     24
    ],
    [
     16,
     16
    ],
    [
     33,
     16
    ]
   ],
   [
    [
     16,
     24
    ],
    [
     28,
     24
    ],
    [
     28,
     36
    ],
    [
     34,
     36
    ]
   ],
   [
    [
     42,
     16
    ],
    [
     60,
     16
    ],
    [
     60,
     24
    ],
    [
     74,
     24
    ]
   ],
   [
    [
     42,
     36
    ],
    [
     54,
     36
    ],
    [
     54,
     48
    ],
    [
     60,
     48
    ]
   ]
  ],
  [
   [
    "wood",
    30,
    4,
    35,
    44
   ],
   [
    "wood",
    40,
    4,
    44,
    44
   ],
   [
    "plaza",
    47,
    22,
    62,
    26
   ]
  ],
  {
   "Market residence": [
    15,
    32
   ],
   "Ferry worker house": [
    64,
    35
   ]
  }
 ],
 "Reedbank Village": [
  "A",
  "Woodland Lane",
  "path",
  [
   [
    [
     20,
     1
    ],
    [
     20,
     30
    ]
   ],
   [
    [
     11,
     12
    ],
    [
     30,
     12
    ]
   ],
   [
    [
     11,
     21
    ],
    [
     31,
     21
    ]
   ]
  ],
  [
   [
    "yard",
    10,
    3,
    17,
    14
   ],
   [
    "yard",
    23,
    3,
    32,
    15
   ]
  ],
  {
   "Orchard cottage": [
    10,
    15
   ],
   "Woodworker cottage": [
    24,
    4
   ]
  }
 ],
 "Kirisawa Town": [
  "B",
  "Raised Boardwalk",
  "wood",
  [
   [
    [
     1,
     29
    ],
    [
     15,
     29
    ],
    [
     15,
     8
    ],
    [
     47,
     8
    ],
    [
     47,
     1
    ]
   ],
   [
    [
     15,
     29
    ],
    [
     46,
     29
    ],
    [
     46,
     8
    ]
   ],
   [
    [
     15,
     36
    ],
    [
     46,
     36
    ],
    [
     46,
     29
    ]
   ]
  ],
  [
   [
    "wood",
    13,
    9,
    17,
    36
   ],
   [
    "wood",
    44,
    9,
    48,
    36
   ],
   [
    "wood",
    16,
    34,
    44,
    37
   ]
  ],
  {
   "Raised garden house": [
    49,
    27
   ]
  }
 ],
 "Aonagi Town": [
  "C",
  "Garden Byways",
  "path",
  [
   [
    [
     1,
     20
    ],
    [
     12,
     20
    ],
    [
     12,
     16
    ],
    [
     26,
     16
    ],
    [
     26,
     23
    ],
    [
     40,
     23
    ],
    [
     40,
     17
    ],
    [
     54,
     17
    ],
    [
     54,
     20
    ]
   ],
   [
    [
     26,
     23
    ],
    [
     26,
     36
    ],
    [
     45,
     36
    ],
    [
     45,
     23
    ]
   ]
  ],
  [
   [
    "yard",
    15,
    17,
    23,
    23
   ],
   [
    "yard",
    29,
    24,
    42,
    29
   ],
   [
    "yard",
    43,
    5,
    49,
    13
   ]
  ],
  {
   "Ranger home": [
    44,
    29
   ]
  }
 ],
 "Kagehara Town": [
  "B",
  "Old Quarter",
  "stone",
  [
   [
    [
     12,
     46
    ],
    [
     12,
     35
    ],
    [
     26,
     35
    ],
    [
     26,
     25
    ],
    [
     36,
     25
    ],
    [
     36,
     15
    ],
    [
     33,
     15
    ]
   ],
   [
    [
     26,
     25
    ],
    [
     49,
     25
    ],
    [
     49,
     24
    ],
    [
     62,
     24
    ]
   ],
   [
    [
     19,
     21
    ],
    [
     19,
     27
    ],
    [
     26,
     27
    ]
   ]
  ],
  [
   [
    "plaza",
    25,
    23,
    37,
    30
   ],
   [
    "yard",
    28,
    31,
    34,
    35
   ],
   [
    "plaza",
    39,
    36,
    50,
    39
   ]
  ],
  {
   "Courtyard home": [
    18,
    39
   ]
  }
 ],
 "Takamine City": [
  "B",
  "Training Courts",
  "stone",
  [
   [
    [
     1,
     27
    ],
    [
     76,
     27
    ]
   ],
   [
    [
     25,
     27
    ],
    [
     25,
     16
    ],
    [
     53,
     16
    ],
    [
     53,
     27
    ]
   ],
   [
    [
     25,
     27
    ],
    [
     25,
     43
    ],
    [
     53,
     43
    ],
    [
     53,
     27
    ]
   ]
  ],
  [
   [
    "plaza",
    26,
    29,
    36,
    40
   ],
   [
    "plaza",
    42,
    29,
    52,
    40
   ],
   [
    "stone",
    37,
    29,
    41,
    42
   ]
  ],
  {}
 ],
 "Ishimine City": [
  "C",
  "Switchback City",
  "stone",
  [
   [
    [
     18,
     50
    ],
    [
     18,
     41
    ],
    [
     45,
     41
    ],
    [
     45,
     29
    ],
    [
     20,
     29
    ],
    [
     20,
     15
    ],
    [
     48,
     15
    ],
    [
     48,
     1
    ]
   ],
   [
    [
     1,
     32
    ],
    [
     20,
     32
    ],
    [
     20,
     29
    ]
   ],
   [
    [
     33,
     15
    ],
    [
     33,
     12
    ]
   ]
  ],
  [
   [
    "plaza",
    22,
    26,
    40,
    29
   ],
   [
    "sand",
    45,
    33,
    63,
    41
   ]
  ],
  {
   "Ridge cottage": [
    20,
    37
   ],
   "Carver residence": [
    41,
    34
   ]
  }
 ],
 "Akebana City": [
  "B",
  "Kiln Quarter",
  "stone",
  [
   [
    [
     16,
     50
    ],
    [
     16,
     32
    ],
    [
     20,
     32
    ],
    [
     20,
     14
    ],
    [
     51,
     14
    ],
    [
     51,
     24
    ],
    [
     68,
     24
    ]
   ],
   [
    [
     16,
     32
    ],
    [
     20,
     40
    ],
    [
     49,
     40
    ],
    [
     49,
     24
    ],
    [
     51,
     24
    ]
   ]
  ],
  [
   [
    "plaza",
    14,
    24,
    22,
    39
   ],
   [
    "plaza",
    22,
    39,
    50,
    43
   ],
   [
    "yard",
    53,
    20,
    63,
    28
   ]
  ],
  {
   "Kiln family house": [
    15,
    35
   ],
   "Glassworker home": [
    42,
    44
   ]
  }
 ],
 "Inaho Village": [
  "A",
  "Rice Lane",
  "path",
  [
   [
    [
     20,
     1
    ],
    [
     20,
     12
    ],
    [
     23,
     12
    ],
    [
     23,
     24
    ],
    [
     34,
     24
    ],
    [
     34,
     15
    ],
    [
     42,
     15
    ]
   ]
  ],
  [
   [
    "rice",
    3,
    3,
    10,
    13
   ],
   [
    "rice",
    3,
    25,
    13,
    30
   ],
   [
    "rice",
    31,
    3,
    41,
    13
   ],
   [
    "rice",
    13,
    19,
    18,
    25
   ],
   [
    "rice",
    34,
    25,
    41,
    29
   ]
  ],
  {
   "Mill cottage": [
    9,
    5
   ]
  }
 ],
 "Kawanami Village": [
  "C",
  "Canal Walk",
  "wood",
  [
   [
    [
     18,
     1
    ],
    [
     18,
     12
    ],
    [
     14,
     12
    ],
    [
     14,
     19
    ],
    [
     23,
     19
    ],
    [
     23,
     27
    ],
    [
     35,
     27
    ],
    [
     35,
     18
    ],
    [
     40,
     18
    ]
   ],
   [
    [
     23,
     19
    ],
    [
     29,
     19
    ],
    [
     29,
     13
    ]
   ]
  ],
  [
   [
    "wood",
    13,
    12,
    18,
    19
   ],
   [
    "wood",
    22,
    18,
    29,
    21
   ],
   [
    "wood",
    32,
    26,
    39,
    28
   ]
  ],
  {
   "Boatwright cottage": [
    5,
    19
   ],
   "Canal family home": [
    25,
    13
   ]
  }
 ]
};
function applyApproved(b){
 apply(b);
 const results=[];
 for(const p of b.region.places){
  const plan=APPROVED[p.name],m=b.details[p.id];if(!plan||!m)continue;
  const [option,title,street,lines,patches,targets]=plan,old=JSON.parse(JSON.stringify(m));
  const blocked=new Set([...m.gates,...m.npcs,...m.npcs.flatMap(q=>q.patrol||[]),...m.interactive].map(q=>key(q.x,q.y)));
  const safe=(x,y)=>x>2&&y>2&&x<m.w-3&&y<m.h-3&&WALK.has(m.terrain[y*m.w+x])&&!m.restrictions[key(x,y)]&&!m.elevation[key(x,y)]&&!m.encounters[key(x,y)]&&!m.encounterConfig[key(x,y)];
  const moves=[],recovery=new Set(m.openingRecovery||[]);
  for(const q of m.places){
   const target=targets[q.name];if(!target)continue;
   const door=m.interactive.find(o=>o.type==='door'&&inside({...q,h:q.h+1},o.x,o.y)&&o.destination?.toLowerCase().startsWith(q.name.toLowerCase()));
   if(!door)continue;
   const candidates=[];
   for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++)candidates.push([target[0]+dx,target[1]+dy,Math.abs(dx)+Math.abs(dy)]);
   candidates.sort((a,b)=>a[2]-b[2]||a[1]-b[1]||a[0]-b[0]);
   for(const [x,y] of candidates){
    if(Math.abs(x-q.x)+Math.abs(y-q.y)<2)continue;
    const next={...q,x,y},d={x:door.x+x-q.x,y:door.y+y-q.y},others=m.places.filter(o=>o!==q);
    if(others.some(o=>overlap(o,next)||inside(o,d.x,d.y)))continue;
    const legal=(x,y)=>safe(x,y)&&(!blocked.has(key(x,y))||x===door.x&&y===door.y);
    let good=legal(d.x,d.y)&&legal(d.x,d.y+1)&&!others.some(o=>inside(o,d.x,d.y+1));
    for(let j=y;j<y+q.h&&good;j++)for(let i=x;i<x+q.w;i++)if(!legal(i,j)){good=false;break;}
    if(!good)continue;
    for(let j=y;j<y+q.h;j++)for(let i=x;i<x+q.w;i++)if(!inside(q,i,j)||i===door.x&&j===door.y)recovery.add(key(i,j));
    const from=[q.x,q.y];blocked.delete(key(door.x,door.y));q.x=x;q.y=y;door.x=d.x;door.y=d.y;blocked.add(key(d.x,d.y));moves.push({name:q.name,from,to:[x,y],doorId:door.id});break;
   }
  }
  const canPaint=(x,y)=>safe(x,y)&&!blocked.has(key(x,y))&&!m.places.some(q=>inside(q,x,y));
  const put=(kind,x,y)=>{if(canPaint(x,y))m.terrain[y*m.w+x]=kind;};
  const rect=(kind,x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)put(kind,x,y);};
  const base=p.name==='Yukimine City'?'snow':['Kagehara Town','Akebana City'].includes(p.name)?'sand':p.name==='Takamine City'?'stone':'grass';
  for(let y=3;y<m.h-3;y++)for(let x=3;x<m.w-3;x++)if(['road','path','plaza','stone','wood'].includes(m.terrain[y*m.w+x]))put(base,x,y);
  for(const [kind,x0,y0,x1,y1] of patches)rect(kind,x0,y0,x1,y1);
  for(const line of lines)for(let i=1;i<line.length;i++){let [x,y]=line[i-1];const [tx,ty]=line[i];while(x!==tx||y!==ty){rect(street,x-1,y-1,x+1,y+1);if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);}rect(street,x-1,y-1,x+1,y+1);}
  for(const q of m.places.filter(solid)){
   const d=m.interactive.find(o=>o.type==='door'&&inside({...q,h:q.h+1},o.x,o.y)&&o.destination?.toLowerCase().startsWith(q.name.toLowerCase()));if(!d)continue;
   const start={x:d.x,y:d.y},queue=[start],seen=new Set([key(d.x,d.y)]),prev=new Map();let end=null;
   for(let j=0;j<queue.length;j++){const z=queue[j];if(j&&m.terrain[z.y*m.w+z.x]===street){end=z;break;}for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]){const x=z.x+dx,y=z.y+dy,n=key(x,y);if(seen.has(n)||!canPaint(x,y))continue;seen.add(n);prev.set(n,z);queue.push({x,y});}}
   for(let z=end;z&&key(z.x,z.y)!==key(start.x,start.y);z=prev.get(key(z.x,z.y)))put(street,z.x,z.y);
  }
  // 11.23.5: restore the Training Courts avenue and local pedestrian links.
  // The rock fill predates the approved layout; only these internal rock tiles
  // may change. Keep edge portals, restrictions, gates and all actor/prop IDs.
  if(p.name==='Takamine City'){
   const lanes=[[1,26,7,28],[70,26,76,28],[14,36,18,37],[58,36,63,37],[37,29,41,29],[37,41,41,41],[36,46,38,51],[28,51,43,51]];
   const reserved=[...m.gates,...m.npcs,...m.npcs.flatMap(q=>q.patrol||[]),...m.interactive.filter(q=>q.type!=='sign')];
   for(const [x0,y0,x1,y1] of lanes)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const k=key(x,y),i=y*m.w+x;
    if(m.terrain[i]!=='rock')continue;
    if(x<1||y<1||x>=m.w-1||y>=m.h-1||m.restrictions[k]||m.elevation[k]||m.encounters[k]||m.encounterConfig[k]||reserved.some(q=>q.x===x&&q.y===y)||m.places.some(q=>inside(q,x,y)))continue;
    m.terrain[i]='stone';
   }
  }
  m.openingRecovery=[...recovery];m.approvedLayout={option,title};
  results.push({id:p.id,name:p.name,option,title,moves,paint:m.terrain.reduce((n,t,i)=>n+(t!==old.terrain[i]),0),recovery:recovery.size});
 }return results;
}

root.CRITTERS_HOSHINO_OPENING_DESIGN={apply,applyApproved,recover};
})(typeof window==='undefined'?globalThis:window);
