/* Phase 11.25.3: native 32x48 human NPC art, presentation only. */
(function(root){
'use strict';
const W=32,H=48,ANCHOR=44,SCALE=1;
const palette=[
 ['#497a83','#83abb0'],['#a36249','#d69b73'],['#617d50','#9bac71'],['#78618f','#ae9abe'],['#a18a48','#dcc381'],['#526987','#8ba5bd']
];
const skin=[['#f0c49b','#c88c6d'],['#cc986c','#9d684d'],['#9f7052','#754b39']];
const hair=[['#39333e','#645569'],['#694a35','#967553'],['#444950','#858b92'],['#b18a52','#ddba7c']];
function hash(v){let h=2166136261;for(const c of String(v)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
function profile(n={},area=''){
 const kind=String(n.kind||n.type||''),name=String(n.name||''),id=String(n.id||n.editorRef||name||'resident'),key=(kind+' '+name+' '+id).toLowerCase();
 const seed=Number.isFinite(n.seed)?n.seed>>>0:hash(id+'|'+area);
 let role='resident';
 if(/mother|\bmom\b/.test(key))role='mother';
 else if(/researcher|professor|scientist/.test(key))role='researcher';
 else if(/labassistant|lab.assistant/.test(key))role='assistant';
 else if(/nurse|healer|\bcenter\b/.test(key))role='healer';
 else if(/shopkeeper|\bshop\b|merchant|vendor/.test(key))role='shop';
 else if(/rival/.test(key))role='rival';
 else if(/leader|paragon|champion/.test(key))role='leader';
 else if(/trainer/.test(key))role='trainer';
 else if(/farmer|rice.farm/.test(key))role='farmer';
 else if(/guard|officer|eclipse|directorate/.test(key))role='guard';
 else if(/fisher|sailor|harbor.worker/.test(key))role='harbor';
 const base={role,seed,shirt:palette[seed%palette.length],skin:skin[(seed>>>5)%skin.length],hair:hair[(seed>>>9)%hair.length],long:(seed>>>3)%3===0,hat:false,pack:false,apron:false,glasses:false};
 if(role==='mother')Object.assign(base,{shirt:['#ad665d','#e0a397'],long:true,apron:true});
 if(role==='researcher')Object.assign(base,{shirt:['#d9e2d8','#f5f3de'],hair:hair[2],long:false,glasses:true});
 if(role==='assistant')Object.assign(base,{shirt:['#a1bab9','#e1ebdf'],glasses:true});
 if(role==='healer')Object.assign(base,{shirt:['#d88e92','#f6ded0'],hat:true,long:true});
 if(role==='shop')Object.assign(base,{shirt:['#93704b','#d4bb87'],apron:true});
 if(role==='rival')Object.assign(base,{shirt:['#6d587e','#b39ec7'],pack:true,long:false});
 if(role==='leader')Object.assign(base,{shirt:palette[seed%palette.length],long:(seed>>>4)%2===0});
 if(role==='trainer')Object.assign(base,{hat:true,pack:true});
 if(role==='farmer')Object.assign(base,{shirt:['#687b46','#b6b777'],hat:true,apron:true});
 if(role==='guard')Object.assign(base,{shirt:['#4b5267','#8e96a9'],hat:true});
 if(role==='harbor')Object.assign(base,{shirt:['#537a94','#afc7d5'],hat:true});
 return base;
}

// Named sheets are keyed by the existing uploaded art IDs; generic actors retain seeded variety.
const named={
 'npc-mother':{kind:'mother',seed:11},'npc-center-nurse':{kind:'healer',seed:29},
 'npc-rice-farmer':{kind:'farmer',seed:56},'npc-rival':{kind:'rival',seed:73},
 'npc-gym-leader-grass':{kind:'leader',seed:91},'npc-gym-leader-water':{kind:'leader',seed:101},
 'npc-researcher':{kind:'researcher',seed:113},'npc-lab-assistant':{kind:'labassistant',seed:137}
};
function namedProfile(id){
 if(!named[id])return null;
 const p=profile(named[id]); 
 if(id==='npc-gym-leader-grass')Object.assign(p,{shirt:['#4d8054','#a9c98b'],hair:['#624a32','#a18456'],long:true});
 if(id==='npc-gym-leader-water')Object.assign(p,{shirt:['#426f9a','#9cc5d7'],hair:['#344c64','#6989a0'],long:false});
 return p;
}
const directions=['down','left','right','up'];
function pixels(p,d='down',phase=0){
 const a=Array.from({length:H},()=>Array(W).fill(null)),side=d==='left'||d==='right',back=d==='up',step=[0,1,0,-1,0][phase]||0,ink='#30303c',sk=p.skin[0],sd=p.skin[1],hc=p.hair[0],hl=p.hair[1],shirt=p.shirt[0],light=p.shirt[1],pants='#454e60',pl='#69768b',shoe='#5c493b',cream='#f0e2bf',pack='#825e40',packL='#c19a66';
 const put=(x,y,c)=>{if(x<0||x>=W||y<0||y>=H)throw Error('out of bounds '+x+','+y);a[y][x]=c;};
 const r=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,c)};
 const poly=(pts,c)=>{for(let y=Math.min(...pts.map(q=>q[1]));y<Math.max(...pts.map(q=>q[1]));y++)for(let x=0;x<W;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [u,v]=pts[i],[s,t]=pts[j];if((v>y+.5)!==(t>y+.5)&&x+.5<(s-u)*(y+.5-v)/(t-v)+u)inside=!inside;}if(inside)put(x,y,c);}};
 const leg=(x,raised)=>{const y=raised?33:35,f=raised?42:44;poly([[x,y],[x+7,y],[x+8,f-3],[x+9,f-2],[x+9,f],[x-1,f],[x-1,f-3]],ink);r(x+1,y+1,5,f-y-4,pants);r(x+1,y+1,1,3,pl);r(x,f-3,8,2,shoe);r(x+1,f-3,3,1,'#9e7d58');};
 if(side){leg(step>0?18:7,!!step);leg(step>0?6:15,false);}else{leg(7,step<0);leg(18,step>0);}
 if(p.pack&&side){poly([[21,23],[27,23],[30,26],[30,35],[27,38],[21,36]],ink);poly([[23,24],[27,24],[29,27],[29,34],[26,36],[23,35]],pack);r(24,25,4,2,packL);r(25,29,3,4,packL);r(26,33,2,1,cream);}
 poly([[10,22],[22,22],[26,26],[25,33],[23,37],[9,37],[7,33],[6,26]],ink);
 poly([[11,23],[21,23],[24,26],[24,32],[22,35],[10,35],[8,32],[8,26]],shirt);
 poly([[10,24],[14,23],[14,34],[10,34],[9,30]],light);
 if(!back&&!side){r(14,24,4,2,cream);r(15,26,1,7,ink);r(16,27,1,5,light);r(10,32,3,1,light);r(19,32,3,1,light);}
 if(p.apron&&!back){if(side){r(9,26,4,9,cream);r(9,34,4,1,packL);}else{poly([[12,24],[20,24],[22,35],[10,35]],cream);r(12,32,8,1,packL);r(14,29,4,3,'#d4c59f');}}
 if(p.pack&&back){poly([[9,23],[23,23],[25,26],[25,34],[22,37],[10,37],[7,34],[7,26]],ink);poly([[10,24],[22,24],[24,26],[24,33],[21,35],[11,35],[8,33],[8,26]],pack);poly([[10,24],[22,24],[24,27],[22,29],[10,29],[8,27]],packL);r(15,28,2,4,cream);r(11,34,10,1,packL);}
 if(p.pack&&!back&&!side){r(9,25,2,9,pack);r(21,25,2,9,pack);r(9,28,2,1,packL);r(21,28,2,1,packL);}
 if(['researcher','assistant'].includes(p.role)&&!back&&!side){r(12,25,3,6,cream);r(18,25,3,6,cream);r(19,30,3,2,'#67858b');r(16,28,1,7,'#7f9999');}
 if(p.role==='guard'&&!back){r(side?10:19,27,3,2,'#e4ba69');r(side?10:13,34,7,1,ink);}
 if(p.role==='leader'&&!back){r(side?9:10,34,side?8:12,2,cream);r(side?12:15,34,2,2,'#b78c54');}
 const arm=(x,y)=>{poly([[x,y],[x+5,y],[x+6,y+7],[x+4,y+10],[x+1,y+10],[x-1,y+7]],ink);r(x+1,y+1,3,5,shirt);r(x+1,y+1,1,4,light);r(x+1,y+7,3,2,sk);};
 if(side)arm(12+step*2,25+(step<0?1:0));else{arm(3,25+(step>0?1:0));arm(24,25+(step<0?1:0));}
 // Original single-pixel head contours and face clusters.
 const top=5,sh=(pts,c)=>poly(pts.map(([x,y])=>[x,y+top]),c);
 sh([[10,0],[22,0],[26,3],[28,8],[28,14],[24,18],[21,19],[11,19],[7,17],[4,13],[4,7],[7,3]],ink);
 sh([[10,1],[21,1],[25,4],[27,8],[26,14],[23,17],[10,17],[6,13],[5,8],[8,4]],hc);
 sh([[11,2],[20,2],[24,4],[20,5],[13,4],[8,7],[7,5]],hl);
 r(11,top+3,6,1,hl);
 if(!back){
 if(side){sh([[7,8],[15,8],[18,11],[17,15],[14,18],[9,17],[6,14],[4,12],[6,10]],sd);sh([[7,8],[14,8],[16,11],[15,15],[12,17],[8,16],[5,12],[7,11]],sk);r(8,top+10,2,4,ink);r(6,top+14,3,1,sd);r(16,top+12,2,3,sd);r(16,top+12,1,2,sk);}
 else{sh([[8,8],[12,7],[15,8],[20,7],[24,9],[25,13],[22,17],[19,19],[13,19],[9,17],[7,13]],sd);sh([[9,9],[13,8],[17,9],[21,8],[24,10],[23,15],[20,17],[12,17],[9,15]],sk);r(10,top+10,2,4,ink);r(20,top+10,2,4,ink);r(9,top+14,3,1,sd);r(21,top+14,3,1,sd);r(15,top+17,3,1,sd);sh([[7,7],[13,5],[16,7],[12,10],[9,11]],hc);sh([[20,6],[25,7],[26,12],[23,10]],hc);}
 }else{r(9,top+7,2,7,hl);r(20,top+6,2,8,hl);}
 if(p.long){if(!side){sh([[4,11],[8,12],[10,18],[7,21],[3,18]],hc);sh([[24,11],[28,12],[29,18],[25,21],[22,18]],hc);r(5,top+15,1,3,hl);r(26,top+15,1,3,hl);}else{sh([[23,11],[28,12],[29,19],[25,21],[21,17]],hc);r(26,top+15,1,3,hl);}}
 if(p.hat){
 const cap=p.role==='farmer'?'#d9b777':p.role==='healer'?'#f4dfd4':light,brim=p.role==='guard'?'#30394e':shirt;
 sh([[10,-1],[22,-1],[26,1],[28,5],[28,8],[4,8],[4,5],[7,1]],ink);sh([[10,0],[22,0],[25,2],[26,6],[6,6],[6,4],[8,2]],cap);r(10,top+1,11,1,cream);
 if(side){sh([[3,6],[22,6],[20,10],[2,10],[1,8]],ink);r(2,top+7,18,2,brim);}else{sh([[4,6],[28,6],[29,9],[3,9]],ink);r(5,top+7,22,1,brim);}
 if(p.role==='healer'&&!back){r(14,top+2,4,1,'#b85f69');r(15,top+1,2,3,'#b85f69');}
 }
 if(p.glasses&&!back){if(side){r(7,top+9,5,1,ink);r(7,top+13,5,1,ink);r(7,top+10,1,3,ink);r(11,top+10,1,3,ink);r(12,top+10,6,1,ink);}else{for(const x of [8,18]){r(x,top+9,6,1,ink);r(x,top+14,6,1,ink);r(x,top+10,1,4,ink);r(x+5,top+10,1,4,ink);}r(14,top+11,4,1,ink);}}
 return d==='right'?a.map(row=>row.slice().reverse()):a;
}
const roles=['resident','mother','researcher','labassistant','healer','shopkeeper','rival','leader','trainer','farmer','guard','sailor'];
const catalog=[...roles.flatMap((kind,i)=>[0,1,2].map(v=>({id:'generic-'+kind+'-'+v,kind,seed:i*119+v*37+5}))),...Object.keys(named).map(id=>({id,named:true}))];
function sheet(entry){const p=entry.named?namedProfile(entry.id):profile(entry),out=Array.from({length:192},()=>Array(160).fill(null));for(let row=0;row<4;row++)for(let c=0;c<5;c++){const q=pixels(p,directions[row],c);for(let y=0;y<H;y++)for(let x=0;x<W;x++)out[row*H+y][c*W+x]=q[y][x];}return out;}
// Named assets use published sheets; generic actors retain their deterministic individual palettes.
const imageCache=new Map(),frameCache=new Map(),LIMIT=384;
function namedImage(id){
 if(!named[id]||typeof root.Image!=='function')return null;
 if(!imageCache.has(id)){const im=new root.Image();imageCache.set(id,im);im.src='assets/npc-styles-hd/'+id+'.png?v=11.25.3';}return imageCache.get(id);
}
// Fractional distance phase is shared with the player; integer atlas poses remain
// unchanged. Fall back to elapsed time only when no movement geometry is known.
function strideFor(n,now){
 if(!n.walking)return 0;
 if(Number.isFinite(n.gaitPhase))return ((n.gaitPhase%4)+4)%4;
 const motion=root.CRITTERS_ACTOR_VISUALS?.npcMotion(n,now);
 if(motion&&Number.isFinite(n.fromX)&&Number.isFinite(n.fromY)&&Number.isFinite(n.walkStart)){
  return root.CRITTERS_PLAYER_STYLES?.stridePhase(motion.distance,'walk')??((motion.distance*2%4+4)%4);
 }
 return Math.max(0,now-(n.walkStart||0))/85%4;
}
function phaseFor(n,now){return n.walking?1+Math.floor(strideFor(n,now)):0;}
function frameRect(d,phase){const row=Math.max(0,directions.indexOf(d)),col=Math.max(0,Math.min(4,Math.floor(phase)||0));return {sx:col*W,sy:row*H,sw:W,sh:H};}
function canvasFor(p,d,phase){
 const key=JSON.stringify([p.role,p.shirt,p.skin,p.hair,p.long,p.hat,p.pack,p.apron,p.glasses,d,phase]);
 if(frameCache.has(key)){const a=frameCache.get(key);frameCache.delete(key);frameCache.set(key,a);return a;}
 const canvas=root.document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const q=pixels(p,d,phase);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(q[y][x]){c.fillStyle=q[y][x];c.fillRect(x,y,1,1);}
 frameCache.set(key,canvas);if(frameCache.size>LIMIT)frameCache.delete(frameCache.keys().next().value);return canvas;
}
function draw(ctx,n,x,y,area='',now=0,id=null,reduced=false){
 const d=directions.includes(n.face)?n.face:'down',phase=phaseFor(n,now),im=id?namedImage(id):null;
 const styles=root.CRITTERS_PLAYER_STYLES,pose=styles?.stridePose(n.walking?'walk':'idle',strideFor(n,now),d,reduced)||{lift:0,tilt:0};
 ctx.save();ctx.translate(x,y-pose.lift);ctx.rotate(pose.tilt);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 if(im?.complete&&im.naturalWidth===160&&im.naturalHeight===192){
  const q=frameRect(d,phase),frame=styles?.smoothFrame(im,q);
  if(frame)ctx.drawImage(frame,-16,-44,32,48);else ctx.drawImage(im,q.sx,q.sy,q.sw,q.sh,-16,-44,32,48);
 }else{
  const p=(id&&namedProfile(id))||profile(n,area),raw=canvasFor(p,d,phase);
  const frame=styles?.smoothFrame(raw,{sx:0,sy:0,sw:W,sh:H})||raw;
  ctx.drawImage(frame,-16,-44,32,48);
 }
 ctx.restore();return true;
}
const api=Object.freeze({profile,namedProfile,pixels,sheet,catalog,directions,W,H,ANCHOR,SCALE,draw,phaseFor,strideFor,frameRect});
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_NPC_STYLES_HD=api;
})(typeof globalThis!=='undefined'?globalThis:this);
