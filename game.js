(()=>{
'use strict';
const $=id=>document.getElementById(id),C=$('world'),ctx=C.getContext('2d');ctx.imageSmoothingEnabled=false;
const S=32;let W=34,H=26;
const actorVisuals=window.CRITTERS_ACTOR_VISUALS;
let mapEditor=null,playtestSession=null; // temporary development mode; map-editor.js owns its UI and patches
const T={grass:0,path:1,tree:2,roof:3,wall:4,door:5,rice:6,flower:7,wood:8,desk:9,mat:10,tall:11,rock:12,water:13,hedge:14,gate:15,stone:16,stairsNorth:17,stairsEast:18,stairsSouth:19,stairsWest:20,cliffNorth:21,cliffEast:22,cliffSouth:23,cliffWest:24,ledgeNorth:25,ledgeEast:26,ledgeSouth:27,ledgeWest:28,void:29,fence:30,raisedGrass:31};
const palette=['#75a65e','#c6ae82','#38683d','#88684f','#baa78a','#403127','#b7bd6a','#88a961','#b38c6d','#856348','#d9c595','#507e41','#867c6b','#5a9aa5','#397b3e','#7b5c39','#b6b1a0','#b5ab8c','#b5ab8c','#b5ab8c','#b5ab8c','#777265','#777265','#777265','#777265','#a19172','#a19172','#a19172','#a19172','#23342f','#8e6845','#91b477'];
const strengths={Fire:['Grass','Ice','Steel'],Water:['Fire','Rock','Ground'],Grass:['Water','Shadow','Ground'],Rock:['Electric','Venom'],Electric:['Water','Flying'],Ice:['Dragon','Ghost','Ground'],Flying:['Beast','Fighting'],Shadow:['Ghost','Psychic'],Ghost:['Psychic','Primordial'],Dragon:['Electric','Primordial'],Venom:['Grass','Flying'],Beast:['Dragon','Shadow'],Primordial:['Beast','Fire'],Psychic:['Fighting','Venom'],Fighting:['Rock','Ice','Normal','Steel'],Normal:[],Steel:['Rock','Ice'],Ground:['Electric','Steel','Venom']};
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},symbols={Rock:'RK',Water:'WA',Electric:'EL',Grass:'GR',Beast:'BE',Flying:'FL',Venom:'VE',Fire:'FI',Ice:'IC',Ghost:'GH',Shadow:'SH',Psychic:'PS',Fighting:'FG',Dragon:'DR',Primordial:'PR',Normal:'NO',Steel:'ST',Ground:'GD'};
const sprites={male:new Image(),female:new Image()};sprites.male.src='assets/male.png';sprites.female.src='assets/female.png';
const npcSheet=new Image();npcSheet.src='assets/npc-characters.svg';
// Three approved cinematic tree assets, bundled as self-contained SVG wrappers
// around the supplied transparent artwork. Tile collision stays unchanged.
const treeArt=['broadleaf','tiered','round'].map(name=>{
 const img=new Image();img.src='assets/trees/'+name+'.svg?v=51';return img;
});
function treeArtReady(){return treeArt.every(img=>img.complete&&img.naturalWidth>0)}
function treeVariant(x,y){
 // Stable across reloads, with greater tall-tree variety on wooded routes.
 return ((x*17+y*31+(x*y)%11)%3+3)%3;
}
function drawSnowEvergreen(x,y,a,b,now){
 const seed=naturalSeed(a,b),height=48+seed%13,width=28+seed%5;
 queueSolarShadow(x,y,width,height);
 sceneryLayer(s.area+':winter-tree:'+a+','+b,x-width/2,y-height,width,height,y,()=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(reducedWorldMotion()?0:Math.sin(now*.001+a)*.008);
  ctx.fillStyle='#675d50';ctx.fillRect(-3,-12,6,12);
  for(let k=2;k>=0;k--){
   const top=-height+k*13,half=width*(.28+k*.1);
   ctx.fillStyle='#345b55';ctx.beginPath();ctx.moveTo(0,top);ctx.lineTo(-half,top+24);ctx.lineTo(half,top+24);ctx.closePath();ctx.fill();
   ctx.fillStyle='#dce9e6';ctx.beginPath();ctx.moveTo(0,top+2);ctx.lineTo(-half*.78,top+18);ctx.lineTo(0,top+15);ctx.lineTo(half*.78,top+18);ctx.closePath();ctx.fill();
  }
  ctx.restore();
 });
}
function drawCinematicTrees(ox,oy,w,h,now){
 for(let y=Math.max(0,Math.floor(oy/S)-1);y<Math.min(H,Math.ceil((oy+h)/S)+4);y++)for(let x=Math.max(0,Math.floor(ox/S)-2);x<Math.min(W,Math.ceil((ox+w)/S)+2);x++){
  if(tiles[y]?.[x]!==T.tree||buildingSceneryReserved(s.area,x,y))continue;
  if(isSnowDistrict(s.area)){drawSnowEvergreen(x*S+S*.5-ox,(y+1)*S-oy,x,y,now);continue;}
  const type=treeVariant(x,y),custom=uploadedArt(naturalTreeName(s.area,naturalSeed(x,y))),img=custom||treeArt[type];
  if(!img?.complete||!img.naturalWidth)continue;
  const rootX=x*S+S*.5-ox,rootY=(y+1)*S-oy;
  const dense=s.area==='forest'||s.area==='route2';
  const bamboo=naturalTreeName(s.area,naturalSeed(x,y)).includes('bamboo');
  const crowded=tiles[y]?.[x-1]===T.tree||tiles[y]?.[x+1]===T.tree;
  const width=bamboo?(crowded?32:40):dense||crowded?(type===1?42:48):(type===1?58:66);
  const art=custom?cleanSceneryArt(img,naturalTreeName(s.area,naturalSeed(x,y))):img;
  const ratio=artHeight(art)/artWidth(art),height=custom?Math.min(width*1.8,width*ratio):width*(type===1?1.34:type===2?1.07:1.13);
  const drawWidth=custom?Math.min(width,height/ratio):width;
  if(rootX+width/2<0||rootX-width/2>w||rootY-height>h||rootY<0)continue;
  queueSolarShadow(rootX,rootY-4,drawWidth,height);
  const bend=reducedWorldMotion()?0:Math.sin(now*.00086-x*.43-y*.22)*.012*weatherWind();
  sceneryLayer(s.area+':tree:'+x+','+y,rootX-drawWidth/2,rootY-4-height,drawWidth,height,rootY,()=>{ctx.save();ctx.translate(rootX,rootY-4);ctx.rotate(bend);ctx.drawImage(art,-drawWidth/2,-height,drawWidth,height);ctx.restore()});
 }
}
// Dedicated hand-crafted-quality researcher art, one 4x4 sheet (32px cells).
const npcResearcher=new Image();npcResearcher.src='assets/npc-researcher.png?v=18';
const npcLabAssistant=new Image();npcLabAssistant.src='assets/npc-lab-assistant.png?v=20-player-style';
const NPC_VARIANTS=['Villager Boy','Villager Girl','Researcher','Lab Assistant','Center Nurse','Center Clerk','Village Elder','School Teacher','Merchant','Item Shopkeeper','Gear Shopkeeper','Rice Farmer','Fisherman','Ranger','Samurai','Shrine Maiden','Monk','Blacksmith','Guard','Rival Trainer','Gym Trainer','Gym Leader','Village Child','Traveler','Festival Dancer','Mountain Hermit','Ninja','Scholar'];
const NPC_ROWS={down:0,left:1,right:2,up:3};
function pickNpcSprite(x,y,kind='',id=''){
 const special={researcher:2,labassistant:3,center:4,shop:9,leader:21,switch:27};
 if(id==='eclipse-hq-commander')return 21;
 if(id.startsWith('eclipse-hq-'))return 26;
 if(id==='eclipse-marsh-contact'||id.startsWith('eclipse-op-'))return 25;
 if(id==='paragon-1')return 21;
 if(id==='paragon-2')return 19;
 if(id==='paragon-3')return 27;
 if(id==='paragon-4')return 20;
 if(kind in special)return special[kind];
 if(kind==='construction-worker')return x%2?17:18;
 if(kind==='gymtrainer')return 20;
 if(kind==='routetrainer')return (x+y)%2?19:13;
 const area=s?.area||'village';
 const pools={
  village:[0,1,6,7,11,12,15,22,23,24,26],
  home:[1,6,7],
  neighbor:[0,1,22,6],
  lab:[3,2,27],
  route1:[11,12,13,23,0,1],
  town:[5,7,8,9,10,0,1,22],
  route2:[13,14,23,25,1],
  forest:[13,23,25,26],
  route3:[12,17,23,25,18],
  cave:[25,18,17],
  garden:[15,7,1,24,22],
  gym:[20,21,15]
 };
 const arr=pools[area]||pools.village;
 return arr[Math.abs((x*17+y*29+area.length*13))%arr.length];
}
// Uploaded artwork is loaded lazily and always retains a procedural fallback.
const uploadedArtCache=new Map(),cleanArtCache=new WeakMap(),failedUploadedArt=new Set();
const ART_CACHE_LIMIT=180;
function trimArtworkCache(){
 if(uploadedArtCache.size<=ART_CACHE_LIMIT)return;
 for(const [name,im] of uploadedArtCache){if(uploadedArtCache.size<=ART_CACHE_LIMIT)break;if(im.complete)uploadedArtCache.delete(name)}
}
// Only scenery objects are cleaned; terrain textures, NPC sheets and Critter art
// are not chroma-keyed. Remove contiguous border matte, never interior green pixels.
function cleanSceneryArt(im,name){
 if(!/^(tree-|house-|shop-|lab-blue|barn-|rock-|rocks-|lantern-|crate|barrel|fallen-log|tree-stump|grass-tuft|tall-grass|flowers-|rubble-|ruin-column)/.test(name))return im;
 if(cleanArtCache.has(im))return cleanArtCache.get(im);
 let result=im;
 try{
  const w=im.naturalWidth,h=im.naturalHeight;if(w*h>1500000)return im;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);
  const img=cx.getImageData(0,0,w,h),d=img.data;
  const corners=[0,w-1,(h-1)*w,w*h-1].map(i=>Array.from(d.slice(i*4,i*4+4)));
  const green=p=>p[3]>230&&p[1]>p[0]*1.07&&p[1]>p[2]*1.14;
  const matte=corners.find(p=>green(p)&&corners.filter(q=>q[3]>230&&Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<24).length>=3);
  if(matte){
   const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
   const push=i=>{if(i<0||i>=w*h||seen[i])return;seen[i]=1;const k=i*4;if(d[k+3]===0||Math.hypot(d[k]-matte[0],d[k+1]-matte[1],d[k+2]-matte[2])<29){queue[tail++]=i;d[k+3]=0}};
   for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
   while(head<tail){const i=queue[head++];if(i%w)push(i-1);if(i%w<w-1)push(i+1);push(i-w);push(i+w)}
   cx.putImageData(img,0,0);
  }
  // Normalize only grass-like background remnants near the image perimeter
  // or lower ground strip, preserving interior foliage and roof colors.
  const ground=[117,166,94];
  const samples=corners.filter(green);
  if(matte)samples.push(matte);
  let recolored=false;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(y*w+x)*4,r=d[k],g=d[k+1],b=d[k+2];
   if(d[k+3]<30||g<r*1.06||g<b*1.12)continue;
   const lower=y>=h*.83,edge=x<w*.12||x>=w*.88;
   if(!lower&&!edge)continue;
   const near=samples.some(p=>Math.hypot(r-p[0],g-p[1],b-p[2])<60);
   const grassLike=lower&&g>=95&&g<=205&&r>=55&&r<=155&&b>=35&&b<=135&&Math.abs(r-b)<60;
   if(near||grassLike){d[k]=ground[0];d[k+1]=ground[1];d[k+2]=ground[2];recolored=true}
  }
  if(recolored)cx.putImageData(img,0,0);
  let l=w,t=h,rr=-1,b=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>20){l=Math.min(l,x);rr=Math.max(rr,x);t=Math.min(t,y);b=Math.max(b,y)}
  if(rr>=l&&b>=t&&(recolored||matte||l||t||rr<w-1||b<h-1)){
   const out=document.createElement('canvas');out.width=rr-l+1;out.height=b-t+1;out.getContext('2d').drawImage(c,l,t,out.width,out.height,0,0,out.width,out.height);result=out;
  }
 }catch(err){console.warn('Scenery cleanup skipped',name,err)}
 cleanArtCache.set(im,result);return result;
}
const artWidth=im=>im.naturalWidth||im.width,artHeight=im=>im.naturalHeight||im.height;
let sceneryForeground=null,sceneryPlayer=null,solarCasters=null;
const frameSunByArea=new Map();
const sceneryOpacity=new Map();
function solarShadowAt(hour,weather='clear'){
 if(hour<=6||hour>=18)return null;
 const phase=(hour-6)/12,altitude=Math.sin(Math.PI*phase);
 const length=.18+1.4*(1-altitude);
 const opacity=.24*Math.min(1,altitude*3)*({rain:.35,storm:.2,fog:.3,snow:.65,cloudy:.55}[weather]??1);
 return {dx:-Math.cos(Math.PI*phase)*length,dy:-.32*length,opacity};
}
function startSceneryLayer(x,y){sceneryForeground=[];solarCasters=[];frameSunByArea.clear();sceneryPlayer={x,y,now:performance.now()}}
function queueSolarShadow(x,y,w,h,kind='tree'){
 if(!solarCasters||!OUTDOOR_GRID[s.area])return;
 if(!frameSunByArea.has(s.area))frameSunByArea.set(s.area,solarShadowAt(worldHour(),regionalWeather()));
 const sun=frameSunByArea.get(s.area);if(!sun)return;
 solarCasters.push({x,y,w,h,kind,sun});
}
function drawSolarShadows(){
 for(const o of solarCasters||[]){
  const {x,y,w,h,kind,sun}=o,dx=sun.dx*h,dy=sun.dy*h;
  ctx.save();ctx.fillStyle='rgba(24,42,48,'+sun.opacity+')';
  ctx.beginPath();
  if(kind==='building'){
   const half=w*.44,depth=Math.min(h*.15,25);
   ctx.moveTo(x-half,y);ctx.lineTo(x+half,y);ctx.lineTo(x+half+dx,y+dy-depth);ctx.lineTo(x-half+dx,y+dy-depth);ctx.closePath();
  }else{
   const radius=Math.max(3,w*.29),len=Math.hypot(dx,dy);
   ctx.moveTo(x-radius*.22,y);ctx.lineTo(x+dx-radius*.55,y+dy);ctx.lineTo(x+dx+radius*.55,y+dy);ctx.lineTo(x+radius*.22,y);ctx.closePath();
   ctx.ellipse(x+dx,y+dy,radius,Math.max(3,radius*.55+len*.08),Math.atan2(dy,dx),0,Math.PI*2);
  }
  ctx.fill();ctx.restore();
 }
}
function sceneryLayer(id,x,y,w,h,base,draw){
 if(!sceneryForeground||!sceneryPlayer){draw();return}
 const p=sceneryPlayer,overlap=p.x+9>x&&p.x-9<x+w&&p.y>y&&p.y-actorVisuals.HEIGHT<y+h&&p.y<=base;
 const old=sceneryOpacity.get(id)||{alpha:1,at:p.now};
 const dt=Math.min(100,Math.max(0,p.now-old.at)),target=overlap?.38:1;
 const alpha=target+(old.alpha-target)*Math.exp(-dt/150);
 sceneryOpacity.set(id,{alpha,at:p.now});
 sceneryForeground.push({base,alpha,draw});
}
function queueWorldActor(base,draw){
 if(!sceneryForeground){draw();return}
 sceneryForeground.push({base,alpha:1,draw});
}
function finishSceneryLayer(){
 drawSolarShadows();
 const list=sceneryForeground||[];sceneryForeground=null;sceneryPlayer=null;solarCasters=null;
 for(const o of list.sort((a,b)=>a.base-b.base)){ctx.save();ctx.globalAlpha=o.alpha;o.draw();ctx.restore()}
 const now=performance.now();for(const [id,o] of sceneryOpacity)if(now-o.at>2000)sceneryOpacity.delete(id);
}

const RESIDENTIAL_ART=new Set(["armchair-front-alt","armchair-front","bamboo-screen","bed-east","bed-north","bed-south","bed-west","bonsai-blue-pot","bonsai-red-pot","book-table","bookshelf-front","bookshelf-side-a","bookshelf-side-b","ceramic-jar","chair-front-alt","chair-front","chair-side-a","chair-side-b","clock-front","clock-side","crate-a","crate-b","cushion-blue","cushion-green","cushion-purple","cushion-red","desk-front-alt","desk-front","dining-table-horizontal-a","dining-table-horizontal-b","dining-table-vertical-a","dining-table-vertical-b","dresser-front-alt","dresser-front","floor-lantern","flowering-plant","folding-screen-a","folding-screen-b","folding-screen-c","fridge-front-alt","fridge-front","futon-east","futon-north","futon-south","futon-west","hide-rug","hutch-front-narrow","hutch-front","hutch-side","low-table-seats-a","low-table-seats-b","low-table-seats-c","low-table-seats-d","nightstand-front","nightstand-variant-2","nightstand-variant-3","nightstand-variant-4","plant-brown-pot","plant-tall-a","plant-tall-b","prep-counter-front","prep-counter-narrow","round-rug-blue","round-rug-cream","round-tea-table-a","round-tea-table-b","round-tea-table-c","round-tea-table-d","rug-blue","rug-red","sink-front-alt","sink-front","sink-side-a","sink-side-b","small-chest","small-flower-pot","sofa-front-alt","sofa-front","sofa-side-a","sofa-side-b","square-lantern","storage-chest","stove-front-alt","stove-front","stove-side-a","stove-side-b","table-horizontal-a","table-horizontal-b","table-vertical-a","table-vertical-b","tatami-mat","vanity-back","vanity-front","vanity-side","vase-flowers","wall-banner","wall-family-portrait","wall-floral-picture","wall-herb-rack","wall-landscape","wall-scroll-a","wall-scroll-b","wardrobe-front-alt","wardrobe-front","wardrobe-side","wooden-bucket","woven-basket"]);
function uploadedArtPath(name){
 if(/^assets2?\/[a-zA-Z0-9_./-]+\.(png|svg|webp)$/.test(name)&&!name.includes('..'))return name;
 if(RESIDENTIAL_ART.has(name))return 'assets/residential-furniture/'+name+'.png';
 if(name.startsWith('outdoor-'))return 'assets/outdoor-scenery/'+name+'.png';
 if(/^(family-home|neighbor-house|research-laboratory|critter-center|critter-shop|grass-gym)-(closed|ajar|half-open|open)$/.test(name))return 'assets2/interactive-animated/building-doors/'+name+'.png';
 if(/^(wooden-chest|supply-crate|storage-cabinet|display-case|mailbox)-/.test(name))return 'assets2/interactive-animated/interactive-props/'+name+'.png';
 if(/^(paper-lantern|stone-lantern|village-well|water-channel|small-waterfall|wind-chime)-/.test(name))return 'assets2/interactive-animated/environment-animated/'+name+'.png';
 if(/^(starter-display-station|index-calibration-machine|specimen-containment-tank|research-workstation|scanning-station|storage-pod)-/.test(name))return 'assets2/interactive-animated/laboratory-animated/'+name+'.png';
 if(name.startsWith('lab-')&&name!=='lab-blue')return 'assets2/laboratory/'+name+'.png';
 if(name.startsWith('gym-'))return 'assets2/grass-gym/'+name+'.png';
 if(name.startsWith('critter-shop-'))return 'assets2/critter-shop/'+name+'.png';
 if(name.startsWith('critter-center-'))return 'assets2/critter-center/'+name+'.png';
 return 'assets/'+name+'.png';
}
function uploadedArt(name){
 if(failedUploadedArt.has(name))return null;
 let im=uploadedArtCache.get(name);
 if(!im){im=new Image();im.decoding='async';im.onerror=()=>{failedUploadedArt.add(name);if(uploadedArtCache.get(name)===im)uploadedArtCache.delete(name)};uploadedArtCache.set(name,im);im.src=uploadedArtPath(name)}
 else{uploadedArtCache.delete(name);uploadedArtCache.set(name,im)}
 return im.complete&&im.naturalWidth>0&&im.naturalHeight>0?im:null;
}
function drawUploadedArt(name,x,y,w,h){
 const im=uploadedArt(name);if(!im)return false;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(cleanSceneryArt(im,name),x,y,w,h);ctx.restore();return true;
}
function drawUploadedFit(name,x,y,w,h){
 const im=uploadedArt(name);if(!im)return false;
 const art=cleanSceneryArt(im,name),k=Math.min(w/artWidth(art),h/artHeight(art)),iw=artWidth(art)*k,ih=artHeight(art)*k;
 ctx.drawImage(art,x+(w-iw)/2,y+h-ih,iw,ih);return true;
}
// Dedicated 4x4 sheets share the existing researcher direction convention.
const NPC_DEDICATED_ROWS=Object.freeze({down:0,up:1,left:2,right:3});
const npcFrameCache=new WeakMap();
function uploadedNpcName(p,area){
 if(area==='home'&&(p.editorRef==='npc:14,11'||(p.homeX??p.x)===14&&(p.homeY??p.y)===11))return 'npc-mother';
 if(/^(mother|mom)$/i.test(p.name||''))return 'npc-mother';
 if(p.kind==='center')return 'npc-center-nurse';
 if(p.id==='farmer-fieldwork')return 'npc-rice-farmer';
 if(p.kind==='rival'||p.id==='rival'||p.id==='champion-rival')return 'npc-rival';
 if(p.kind==='leader'&&area==='gym')return 'npc-gym-leader-grass';
 if(p.kind==='leader'&&p.id==='water-leader')return 'npc-gym-leader-water';
 if(p.kind==='researcher'||/^researcher$/i.test(p.name||''))return 'npc-researcher';
 if(p.kind==='labassistant'||/^lab assistant$/i.test(p.name||''))return 'npc-lab-assistant';
 return null;
}
function npcSheetMetrics(im){
 if(!im||!im.complete||im.naturalWidth!==128||im.naturalHeight!==128)return null;
 if(npcFrameCache.has(im))return npcFrameCache.get(im);
 const result=[];
 try{
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
  const c=canvas.getContext('2d',{willReadFrequently:true});if(!c)return null;
  c.drawImage(im,0,0);const data=c.getImageData(0,0,128,128).data;
  for(let row=0;row<4;row++){
   const frames=[];
   for(let col=0;col<4;col++){
    let minX=32,minY=32,maxX=-1,maxY=-1;
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
     if(data[((row*32+y)*128+col*32+x)*4+3]<24)continue;
     minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
    }
    if(maxX<0){frames.push(null);continue}
    let sum=0,n=0;
    for(let y=minY+Math.floor((maxY-minY)*.2);y<=minY+Math.floor((maxY-minY)*.65);y++)for(let x=minX;x<=maxX;x++){
     if(data[((row*32+y)*128+col*32+x)*4+3]>=100){sum+=x;n++}
    }
    frames.push({sx:col*32+minX,sy:row*32+minY,sw:maxX-minX+1,sh:maxY-minY+1,anchorX:(n?sum/n:(minX+maxX)/2)-minX+.5});
   }
   result.push(frames);
  }
 }catch(e){npcFrameCache.set(im,null);return null}
 npcFrameCache.set(im,result);return result;
}
function npcWalkColumn(moving,now,start=0){
 if(!moving)return 0;
 return [0,1,2,3][Math.floor(Math.max(0,now-start)/130)%4];
}
function npcFaceToward(p,x,y){
 const dx=x-p.x,dy=y-p.y;
 if(!dx&&!dy)return p.face||'down';
 return Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
}
function drawDedicatedNpc(im,p,x,y,now=performance.now()){
 if(!im||!im.complete||im.naturalWidth!==128||im.naturalHeight!==128)return false;
 const row=NPC_DEDICATED_ROWS[p.face]??0;
 // Movement support is opt-in; existing stationary actors never change hitboxes.
 const col=npcWalkColumn(p.walking===true,now,p.walkStart||0);
 const metrics=npcSheetMetrics(im),f=metrics?.[row]?.[col]||metrics?.[row]?.[0];
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(f){
  const fit=window.CRITTERS_NPC_STYLES.fit(f.sw,f.sh),scale=fit.scale;
  ctx.drawImage(im,f.sx,f.sy,f.sw,f.sh,x-f.anchorX*scale,y-fit.h,fit.w,fit.h);
 }else{
  ctx.drawImage(im,0,row*32,32,32,x-16,y-32,32,32);
 }
 ctx.restore();return true;
}
// Task effects enhance existing sprites without inventing action-specific frame sheets.
function npcActivityKind(task){
 if(task==='Resting'||task==='Relaxing')return 'rest';
 if(task==='Tending rice'||task==='Checking fields'||task==='Finishing work')return 'farm';
 if(task==='Researching'||task==='Reviewing notes'||task==='Checking equipment')return 'research';
 if(['Organizing supplies','Working','Checking harbor supplies','Inspecting ruins','Clearing snow','Checking springs','Maintaining boardwalks','Inspecting terraces','Running errands'].includes(task))return 'work';
 if(task==='Tending garden')return 'farm';
 if(task==='Sightseeing'||task==='Sheltering'||task==='Stretching')return 'observe';
 if(task==='Preparing breakfast'||task==='Housework')return 'home';
 if(task==='Observing')return 'observe';
 return null;
}
function drawNpcActivity(p,x,y,now=performance.now(),area=s.area){
 if(p.alertUntil>now){
  actorVisuals.marker(ctx,x,y,'alert',reducedWorldMotion()?0:Math.round(Math.sin(now/90)*2));return;
 }
 if(p.walking||modal||battle||narratorBlocking()||trainerApproach||now<(p.pauseUntil||0))return;
 const kind=npcActivityKind(p.task);if(!kind||kind==='rest'&&p.task==='Resting'&&!isInterior(area))return;
 const phase=(now/1000+((p.homeX??p.home?.x??p.x??0)*13+(p.homeY??p.home?.y??p.y??0)*7)*.13)%3;
 if(phase>1.25)return;
 const t=phase/1.25,side=p.face==='left'?-1:1,fx=x+side*13,fy=y-24;
 ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*2);
 if(kind==='rest'){
  ctx.fillStyle='#e6e9ef';ctx.font='bold 10px monospace';ctx.fillText(p.task==='Resting'?'z':'♪',x+10+t*5,y-43-t*10);
 }else if(kind==='farm'){
  for(let i=0;i<3;i++){ctx.fillStyle=i%2?'#c2b57b':'#6e9c4f';ctx.fillRect(fx+side*i*4,fy+15-i*3-t*5,3,5)}
 }else if(kind==='research'){
  ctx.fillStyle='#78d6c9';for(let i=0;i<3;i++)ctx.fillRect(fx+i*3,fy-7-i*4-t*5,2,5);
  ctx.strokeStyle='#d5f4e8';ctx.strokeRect(fx-3,fy-4,10,7);
 }else if(kind==='work'){
  ctx.fillStyle='#d8be93';for(let i=0;i<3;i++)ctx.fillRect(fx+side*i*3,fy-5-i*4-t*7,3,3);
 }else if(kind==='home'){
  ctx.strokeStyle='#f0e2be';ctx.lineWidth=1.5;for(let i=0;i<2;i++){ctx.beginPath();ctx.moveTo(fx+i*4,fy+4);ctx.quadraticCurveTo(fx+i*4+4,fy-4,fx+i*4,fy-10-t*6);ctx.stroke()}
 }else{
  ctx.fillStyle='#f4e3aa';ctx.font='bold 12px monospace';ctx.fillText('…',x+8,y-48-t*4);
 }
 ctx.restore();
}
const legendaryWorldImages=new Map();
function drawNpc(p,x,y,area=s.area){
 if(p.legendarySpeciesId){
  const sp=speciesRegistry.get(p.legendarySpeciesId),path=critterSpritePath({speciesId:p.legendarySpeciesId});
  if(path){let im=legendaryWorldImages.get(path);if(!im){im=new Image();im.src=path;legendaryWorldImages.set(path,im);}if(im.complete&&im.naturalWidth){const k=Math.min(54/im.naturalWidth,54/im.naturalHeight);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x-im.naturalWidth*k/2,y-im.naturalHeight*k,im.naturalWidth*k,im.naturalHeight*k);ctx.restore();return;}}
  // Neutral non-human encounter marker until approved creature art exists.
  ctx.save();ctx.fillStyle='rgba(30,40,48,.22)';ctx.beginPath();ctx.ellipse(x,y-3,15,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=sp?.types?.includes('Fire')?'#ae7654':sp?.types?.includes('Rock')?'#8d9a88':'#7e7498';
  ctx.strokeStyle='#e0d9c7';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-40);ctx.lineTo(x+15,y-21);ctx.lineTo(x,y-8);ctx.lineTo(x-15,y-21);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();return;
 }
 actorVisuals.shadow(ctx,x,y);
 // Preserve explicit custom editor art; published named HD sheets replace standard named art.
 if(p.editorArt&&!window.CRITTERS_NPC_STYLES_HD.namedProfile(p.editorArt)){const im=uploadedArt(p.editorArt);if(im&&(drawDedicatedNpc(im,p,x,y)||drawUploadedFit(p.editorArt,x-16,y-40,32,40)))return;}
 const name=p.editorArt||uploadedNpcName(p,area);
 return window.CRITTERS_NPC_STYLES_HD.draw(ctx,p,x,y,area,performance.now(),name);
}
function battleTrainerArt(id){
 if(id==='tutorial'||id==='rival'||id==='champion-rival'||id?.startsWith('rival-'))return 'npc-rival';
 if(id==='leader')return 'npc-gym-leader-grass';
 if(id==='water-leader')return 'npc-gym-leader-water';
 return null;
}
function battleTrainerPortrait(id){
 const name=battleTrainerArt(id);if(!name)return '';
 return '<span aria-hidden="true" style="display:inline-block;width:32px;height:32px;vertical-align:middle;image-rendering:pixelated;background:url(assets/'+name+'.png) 0 0 / 128px 128px no-repeat"></span> ';
}
const villageBuildings={home:new Image(),lab:new Image(),neighbor:new Image()};
for(const kind of Object.keys(villageBuildings))villageBuildings[kind].src='assets/village-'+kind+'.svg';
let doorTransition=null;
const PROP_ANIMATION_MS=180,propAnimations=new Map();
const worldMotionQuery=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
const reducedWorldMotion=()=>!!worldMotionQuery?.matches;
function loopArt(frames,ms=220,offset=0){
 const index=reducedWorldMotion()?0:Math.floor((performance.now()+offset)/ms)%frames.length;
 const name=frames[index];return uploadedArt(name)?name:frames[0];
}
function warmFrames(frames){for(const n of frames)uploadedArt(n)}
function doorArtFrames(base){return ['closed','ajar','half-open','open'].map(f=>base+'-'+f)}
function propArtFrames(base){return ['closed','opening-1','opening-2','open'].map(f=>base+'-'+f)}
function villageDoorBase(h){return {home:'family-home',neighbor:'neighbor-house',lab:'research-laboratory'}[h.kind]}
function roomDoorBase(room){return {home:'neighbor-house',center:'critter-center',shop:'critter-shop'}[room.kind]}
function beginDoorAnimation(base,x,y,complete,nativeFacade=false){
 if(doorTransition||worldTransitionBusy||screen!=='game'||modal)return;
 if(!nativeFacade)warmFrames(doorArtFrames(base));doorTransition={area:s.area,x,y,base,start:performance.now(),complete};
 releaseMovement();
}
function buildingAnimationArt(base,x,y){
 const frames=doorArtFrames(base);warmFrames(frames);
 const t=doorTransition?.area===s.area&&doorTransition.x===x&&doorTransition.y===y?Math.min(3,Math.floor((performance.now()-doorTransition.start)/90)):
 npcResidenceDoor?.x===x&&npcResidenceDoor.y===y&&npcResidenceDoor.until>performance.now()?2:0;
 return uploadedArt(frames[t])?frames[t]:frames[0];
}
function drawWinterEaves(x,y,w,h){
 ctx.save();ctx.fillStyle='#eaf2ef';
 ctx.beginPath();ctx.moveTo(x+w*.12,y+h*.18);ctx.lineTo(x+w*.88,y+h*.18);ctx.lineTo(x+w*.94,y+h*.23);ctx.lineTo(x+w*.06,y+h*.23);ctx.closePath();ctx.fill();
 ctx.fillStyle='#b9d5df';
 for(let i=0;i<6;i++){const xx=x+w*(.15+i*.13);ctx.beginPath();ctx.moveTo(xx,y+h*.23);ctx.lineTo(xx+3,y+h*.23);ctx.lineTo(xx+1,y+h*.23+5+i%3*2);ctx.closePath();ctx.fill()}
 ctx.restore();
}
function drawAnimatedBuilding(base,h,doorX,doorY,ox,oy){
 const winter=s.area==='snowTown',name=buildingAnimationArt(base,doorX,doorY),im=uploadedArt(name);
 if(!im)return false;
 // Frames contain the whole facade. Match the full footprint, anchor the
 // central doorway to the real entrance, and allow the roof to rise above it.
 const w=h.w*S,footH=(h.h+2)*S,ratio=im.naturalHeight/im.naturalWidth;
 const height=SETTLEMENT_PLANS[s.area]?w*ratio:Math.max(footH,w*ratio),center=(doorX+.5)*S-ox;
 const x=center-w/2,y=(h.y+h.h+2)*S-oy-height,baseY=y+height;
 for(let yy=h.y;yy<h.y+h.h+2;yy++)for(let xx=h.x;xx<h.x+h.w;xx++)
  seamlessGround(T.grass,xx*S-ox,yy*S-oy,xx,yy);
 queueSolarShadow(x+w/2,baseY,w,height,'building');
 sceneryLayer(s.area+':building:'+h.x+','+h.y,x,y,w,height,baseY,()=>{
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x,y,w,height);if(winter)drawWinterEaves(x,y,w,height);ctx.restore();
 });
 return true;
}
function interactivePropBase(o){
 if(o.id==='home-supplies')return 'supply-crate';
 if(o.id==='home-storage'||o.id==='estate-storage')return 'wooden-chest';
 if(o.id==='home-keepsake')return 'display-case';
 if(TOWN_ROOMS[s.area]?.kind==='home'&&o.id.endsWith('-cabinet'))return 'storage-cabinet';
 return null;
}
function startPropAnimation(id,base){
 if(!base)return;warmFrames(propArtFrames(base));propAnimations.set(s.area+':'+id,performance.now());
}
function interactivePropArt(id,base,collected=false){
 const frames=propArtFrames(base);warmFrames(frames);
 const key=s.area+':'+id,start=propAnimations.get(key),elapsed=start===undefined?Infinity:performance.now()-start;
 if(elapsed>1500)propAnimations.delete(key);
 const i=elapsed<900?(reducedWorldMotion()?3:Math.min(3,Math.floor(elapsed/PROP_ANIMATION_MS))):collected?3:0;
 return uploadedArt(frames[i])?frames[i]:frames[0];
}
function labAnimation(o){
 const families={
  'lab-starters':['starter-display-station-idle','starter-display-station-lights-'],
  'lab-terminal':['index-calibration-machine-idle','index-calibration-machine-blink-'],
  'lab-tools':['research-workstation-idle','research-workstation-screen-'],
  'lab-right':['scanning-station-idle','scanning-station-pulse-']
 };
 const f=families[o.id];if(!f)return null;
 const frames=[f[0],...['1','2','3'].map(n=>f[1]+n)];warmFrames(frames);
 return loopArt(frames,240,o.x*41);
}
function villageDoorAt(x,y){
 if(s?.area!=='village')return null;
 return VILLAGE_HOUSES.find(h=>h.door===x&&h.y+h.h+1===y)||null;
}
function openVillageDoor(h){
 return beginDoorAnimation(villageDoorBase(h),h.door,h.y+h.h+1,()=>region(h.kind==='lab'?'lab':h.kind==='neighbor'?'neighbor':'home',17,23));
}
function finishDoorAnimation(){
 if(!doorTransition||worldTransitionBusy||performance.now()-doorTransition.start<360)return;
 const {complete}=doorTransition;doorTransition=null;complete();
}
let s=null,screen='title',tiles=[],npcs=[],dialog=[],dialogDone=null,modal=false,battle=null,frame=0,held={},last=0,editing=false;
const VILLAGE_HOUSES=[
 {x:3,y:3,w:9,h:5,door:7,kind:'home'},
 {x:20,y:3,w:10,h:6,door:24,kind:'lab'},
 {x:23,y:17,w:8,h:4,door:27,kind:'neighbor'}
];
const VILLAGE_FENCES=[
 [2,16,11,16],[2,23,11,23],[2,9,6,9],[10,9,12,9],
 [21,16,27,16],[29,16,32,16]
];
const VILLAGE_LANTERNS=[[13,10],[19,11],[22,10],[27,10],[19,16],[29,15],[13,23]];
const VILLAGE_STONES=[[12,18],[30,12],[4,11],[30,23]];
let villageObstacles=new Set();
const key=(x,y)=>x+','+y;
function villageCollider(x,y){if(x>=1&&x<W-1&&y>=1&&y<H-1)villageObstacles.add(key(x,y))}
function buildVillageColliders(){
 villageObstacles=new Set();
 for(const h of VILLAGE_HOUSES)for(let y=h.y+1;y<=h.y+h.h+1;y++)for(let x=h.x;x<h.x+h.w;x++){
  if(buildingBlocksTile(h,x,y,'village'))villageCollider(x,y);
 }
 for(const [a,y,b] of VILLAGE_FENCES)for(let x=a;x<b;x++)villageCollider(x,y);
 for(const [x,y] of VILLAGE_LANTERNS)villageCollider(x,y);
 for(const [x,y] of VILLAGE_STONES)if(tiles[y]?.[x]!==T.path)villageCollider(x,y);
}

// Phase 1: curated indoor scenes. Objects share one definition for rendering,
// inspection and solid footprints. No party swapping/module work outside Centers.
let interiorObjects=[],interiorBlocked=new Set();
// Phase 2 authored settlement plans. All future Gym types remain unassigned.
const SETTLEMENT_PLANS=Object.freeze({
  "harborTown": {
    "district": "Harbor",
    "lots": [
      [
        6,
        5,
        9,
        5,
        "home"
      ],
      [
        20,
        5,
        10,
        5,
        "center"
      ],
      [
        39,
        17,
        9,
        5,
        "shop"
      ],
      [
        48,
        5,
        11,
        6,
        "gym"
      ],
      [
        5,
        27,
        7,
        4,
        "home"
      ]
    ],
    "feature": "harbor",
    "public": [
      30,
      30
    ],
    "streets": [
      [
        [
          3,
          15
        ],
        [
          34,
          15
        ],
        [
          34,
          25
        ],
        [
          65,
          25
        ]
      ],
      [
        [
          13,
          15
        ],
        [
          13,
          34
        ],
        [
          30,
          34
        ]
      ],
      [
        [
          53,
          15
        ],
        [
          53,
          25
        ]
      ],
      [
        [
          30,
          34
        ],
        [
          30,
          43
        ],
        [
          58,
          43
        ]
      ]
    ],
    "water": [
      [
        36,
        44,
        31,
        8
      ]
    ],
    "greens": [
      [
        5,
        38,
        12,
        10
      ]
    ],
    "stone": [
      [
        24,
        27,
        14,
        9
      ],
      [
        28,
        41,
        32,
        3
      ]
    ]
  },
  "marshTown": {
    "district": "Wetlands",
    "lots": [
      [
        8,
        4,
        8,
        5,
        "center"
      ],
      [
        29,
        8,
        9,
        5,
        "home"
      ],
      [
        48,
        24,
        9,
        5,
        "gym"
      ],
      [
        10,
        29,
        9,
        5,
        "shop"
      ],
      [
        31,
        39,
        7,
        4,
        "home"
      ]
    ],
    "feature": "pond",
    "public": [
      32,
      24
    ],
    "streets": [
      [
        [
          3,
          13
        ],
        [
          20,
          13
        ],
        [
          20,
          22
        ],
        [
          41,
          22
        ],
        [
          41,
          33
        ],
        [
          67,
          33
        ]
      ],
      [
        [
          20,
          22
        ],
        [
          20,
          38
        ],
        [
          36,
          38
        ],
        [
          36,
          47
        ]
      ],
      [
        [
          41,
          22
        ],
        [
          54,
          22
        ],
        [
          54,
          33
        ]
      ]
    ],
    "water": [
      [
        3,
        18,
        13,
        8
      ],
      [
        45,
        6,
        20,
        11
      ],
      [
        42,
        39,
        20,
        12
      ]
    ],
    "greens": [
      [
        23,
        30,
        11,
        6
      ]
    ],
    "stone": [
      [
        26,
        21,
        12,
        8
      ]
    ]
  },
  "canyonTown": {
    "district": "Canyon",
    "lots": [
      [
        8,
        5,
        9,
        5,
        "shop"
      ],
      [
        37,
        6,
        11,
        5,
        "gym"
      ],
      [
        16,
        24,
        10,
        5,
        "center"
      ],
      [
        44,
        29,
        9,
        5,
        "home"
      ],
      [
        6,
        39,
        7,
        4,
        "home"
      ]
    ],
    "feature": "court",
    "public": [
      36,
      34
    ],
    "streets": [
      [
        [
          3,
          16
        ],
        [
          28,
          16
        ],
        [
          28,
          23
        ],
        [
          55,
          23
        ],
        [
          60,
          23
        ]
      ],
      [
        [
          28,
          23
        ],
        [
          28,
          36
        ],
        [
          43,
          36
        ]
      ],
      [
        [
          12,
          16
        ],
        [
          12,
          46
        ],
        [
          28,
          46
        ],
        [
          28,
          36
        ]
      ]
    ],
    "rocks": [
      [
        3,
        20,
        7,
        15
      ],
      [
        48,
        18,
        11,
        3
      ],
      [
        31,
        41,
        11,
        8
      ]
    ],
    "greens": [
      [
        19,
        38,
        8,
        6
      ]
    ],
    "stone": [
      [
        31,
        30,
        12,
        9
      ]
    ]
  },
  "volcanicTown": {
    "district": "Volcanic",
    "lots": [
      [
        37,
        5,
        10,
        5,
        "gym"
      ],
      [
        11,
        8,
        9,
        5,
        "center"
      ],
      [
        5,
        29,
        9,
        5,
        "home"
      ],
      [
        44,
        26,
        10,
        5,
        "shop"
      ],
      [
        26,
        38,
        7,
        4,
        "home"
      ]
    ],
    "feature": "court",
    "public": [
      30,
      23
    ],
    "streets": [
      [
        [
          3,
          24
        ],
        [
          18,
          24
        ],
        [
          18,
          17
        ],
        [
          42,
          17
        ],
        [
          42,
          23
        ],
        [
          60,
          23
        ]
      ],
      [
        [
          18,
          24
        ],
        [
          18,
          39
        ],
        [
          29,
          39
        ],
        [
          29,
          46
        ]
      ],
      [
        [
          42,
          23
        ],
        [
          42,
          36
        ],
        [
          60,
          36
        ]
      ]
    ],
    "water": [
      [
        23,
        4,
        10,
        8
      ],
      [
        49,
        41,
        10,
        8
      ]
    ],
    "rocks": [
      [
        4,
        39,
        9,
        8
      ],
      [
        48,
        5,
        10,
        7
      ]
    ],
    "greens": [
      [
        20,
        29,
        10,
        7
      ]
    ],
    "stone": [
      [
        24,
        20,
        12,
        9
      ]
    ]
  },
  "snowTown": {
    "district": "Snowfield",
    "lots": [
      [
        6,
        6,
        9,
        5,
        "center"
      ],
      [
        23,
        22,
        9,
        5,
        "shop"
      ],
      [
        42,
        6,
        9,
        5,
        "home"
      ],
      [
        44,
        29,
        11,
        5,
        "gym"
      ],
      [
        9,
        32,
        7,
        4,
        "home"
      ]
    ],
    "feature": "garden",
    "public": [
      30,
      15
    ],
    "streets": [
      [
        [
          3,
          15
        ],
        [
          56,
          15
        ],
        [
          60,
          20
        ]
      ],
      [
        [
          17,
          15
        ],
        [
          17,
          28
        ],
        [
          30,
          28
        ],
        [
          30,
          42
        ],
        [
          56,
          42
        ]
      ],
      [
        [
          40,
          15
        ],
        [
          40,
          35
        ],
        [
          50,
          35
        ]
      ],
      [
        [
          17,
          28
        ],
        [
          10,
          28
        ],
        [
          10,
          41
        ]
      ]
    ],
    "water": [
      [
        5,
        19,
        10,
        8
      ]
    ],
    "greens": [
      [
        34,
        4,
        6,
        8
      ],
      [
        34,
        43,
        7,
        6
      ]
    ],
    "stone": [
      [
        25,
        12,
        12,
        7
      ]
    ]
  },
  "highlandTown": {
    "district": "Highland",
    "lots": [
      [
        6,
        8,
        9,
        5,
        "home"
      ],
      [
        42,
        5,
        10,
        5,
        "gym"
      ],
      [
        20,
        20,
        9,
        5,
        "shop"
      ],
      [
        42,
        32,
        10,
        5,
        "center"
      ],
      [
        8,
        36,
        7,
        4,
        "home"
      ]
    ],
    "feature": "garden",
    "public": [
      32,
      37
    ],
    "streets": [
      [
        [
          3,
          14
        ],
        [
          22,
          14
        ],
        [
          22,
          17
        ],
        [
          56,
          17
        ]
      ],
      [
        [
          22,
          17
        ],
        [
          22,
          30
        ],
        [
          35,
          30
        ],
        [
          35,
          45
        ],
        [
          60,
          45
        ]
      ],
      [
        [
          10,
          30
        ],
        [
          22,
          30
        ]
      ],
      [
        [
          53,
          17
        ],
        [
          53,
          28
        ],
        [
          60,
          28
        ]
      ]
    ],
    "rocks": [
      [
        4,
        22,
        13,
        4
      ],
      [
        38,
        22,
        21,
        4
      ],
      [
        19,
        40,
        8,
        3
      ]
    ],
    "greens": [
      [
        26,
        4,
        11,
        8
      ],
      [
        6,
        43,
        12,
        5
      ]
    ],
    "stone": [
      [
        28,
        34,
        12,
        8
      ]
    ]
  },
  "ancientTown": {
    "district": "Ruins",
    "lots": [
      [
        28,
        5,
        10,
        5,
        "gym"
      ],
      [
        6,
        7,
        9,
        5,
        "home"
      ],
      [
        9,
        29,
        9,
        5,
        "center"
      ],
      [
        43,
        26,
        9,
        5,
        "shop"
      ],
      [
        50,
        7,
        7,
        4,
        "home"
      ]
    ],
    "feature": "court",
    "public": [
      33,
      25
    ],
    "streets": [
      [
        [
          3,
          17
        ],
        [
          23,
          17
        ],
        [
          23,
          22
        ],
        [
          42,
          22
        ],
        [
          42,
          15
        ],
        [
          67,
          15
        ]
      ],
      [
        [
          23,
          22
        ],
        [
          23,
          39
        ],
        [
          47,
          39
        ],
        [
          47,
          33
        ],
        [
          67,
          33
        ]
      ],
      [
        [
          14,
          17
        ],
        [
          14,
          38
        ]
      ],
      [
        [
          33,
          13
        ],
        [
          33,
          22
        ]
      ]
    ],
    "rocks": [
      [
        3,
        3,
        2,
        12
      ],
      [
        28,
        40,
        12,
        4
      ],
      [
        58,
        21,
        8,
        7
      ]
    ],
    "greens": [
      [
        4,
        20,
        10,
        6
      ],
      [
        52,
        40,
        12,
        8
      ]
    ],
    "stone": [
      [
        27,
        21,
        13,
        10
      ],
      [
        26,
        35,
        14,
        5
      ]
    ]
  }
});
function settlementLots(area){
 const p=SETTLEMENT_PLANS[area];if(!p)return [];
 let homes=0;
 return p.lots.map(([x,y,w,h,kind])=>{
  const suffix=kind==='home'?'House'+(++homes===1?'A':'B'):kind==='center'?'Center':kind==='shop'?'Shop':'Gym';
  return {x,y,w,h,kind,door:x+Math.floor(w/2),id:area+suffix,label:kind==='gym'?'GYM':kind==='center'?'CRITTER CENTER':kind==='shop'?'CRITTER SHOP':'RESIDENCE',style:kind};
 });
}
function settlementRoomDefinitions(){
 const entries=[];
 for(const [area,p] of Object.entries(SETTLEMENT_PLANS))for(const b of settlementLots(area)){
  entries.push([b.id,{parent:area,name:p.district+' '+(b.kind==='center'?'Critter Center':b.kind==='shop'?'Critter Shop':b.kind==='gym'?'Gym':b.id.endsWith('A')?'Residence':'Guest House'),kind:b.kind,door:[b.door,b.y+b.h+1]}]);
 }
 return Object.fromEntries(entries);
}
const TOWN_ROOMS=Object.freeze({
 townHouseA:{parent:'town',name:'Komorebi Town Residence',kind:'home',door:[8,11]},
 townCenter:{parent:'town',name:'Komorebi Town Critter Center',kind:'center',door:[25,11]},
 townShop:{parent:'town',name:'Komorebi Town Critter Shop',kind:'shop',door:[8,22]},
 townHouseB:{parent:'town',name:'Komorebi Town Guest House',kind:'home',door:[25,22]},
 gardenCenter:{parent:'garden',name:'Garden Town Critter Center',kind:'center',door:[6,8]},
 gardenHouse:{parent:'garden',name:'Garden Residence',kind:'home',door:[7,23]},
 gardenShop:{parent:'garden',name:'Garden Town Critter Shop',kind:'shop',door:[25,23]},
 championshipHall:{parent:'leagueGrounds',name:'Championship Hall',kind:'championship',door:[20,10]},
 eclipseHQ:{parent:'eclipseSite',name:'The Veil Directorate Headquarters',kind:'eclipse',door:[12,9]},
 ...settlementRoomDefinitions()
});
const isInterior=area=>['home','neighbor','lab','homesteadHome'].includes(area)||Object.hasOwn(TOWN_ROOMS,area);
function reservedGymAt(x,y){return settlementLots(s.area).find(b=>b.kind==='gym'&&b.door===x&&b.y+b.h+1===y)}
function townDoorAt(x,y){return Object.entries(TOWN_ROOMS).find(([id,d])=>d.parent===s.area&&d.door[0]===x&&d.door[1]===y)?.[0]||null}
// Phase 12.1: shared challenge registry. Only approved, fully authored gyms activate.
const GYM_CHALLENGES=Object.freeze([
 {id:'grass',room:'gym',town:'garden',number:1,type:'Grass',active:true,trainerIds:['g1','g2','g3'],leaderId:'leader',puzzle:'gate'},
 {id:'harborTown',room:'harborTownGym',town:'harborTown',number:2,type:'Water',active:true,badgeName:'Tide Badge',trainerIds:['harbor-g1','harbor-g2','harbor-g3'],leaderId:'water-leader',puzzle:'tide-valves',
 trainers:[
 {id:'harbor-g1',name:'Harbor Deckhand',x:8,y:17,award:110,team:[{speciesId:'cr-069-streamink',level:17},{speciesId:'cr-125-zephip',level:18}],dialogue:['Let us see how you handle the coastal currents.']},
 {id:'harbor-g2',name:'Tide Keeper',x:22,y:17,award:125,team:[{speciesId:'cr-072-miasmoth',level:18},{speciesId:'cr-175-marshling',level:19}],dialogue:['A steady team can weather any tide.']},
 {id:'harbor-g3',name:'Harbor Navigator',x:15,y:12,award:140,team:[{speciesId:'cr-168-astralkip',level:19},{speciesId:'cr-069-streamink',level:20}],dialogue:['Keep your balance and plan your next move.']}
 ],leader:{id:'water-leader',name:'Harbor Gym Leader',x:15,y:6,award:260,team:[{speciesId:'cr-069-streamink',level:21},{speciesId:'cr-175-marshling',level:22},{speciesId:'cr-163-thundrill',level:23}],dialogue:['A strong trainer adapts like water.']}},
 {id:'marshTown',room:'marshTownGym',town:'marshTown',number:3,type:'Venom',active:true,badgeName:'Reed Badge',trainerIds:['marsh-g1','marsh-g2','marsh-g3'],leaderId:'marsh-leader',puzzle:'reed-bridges',
 trainers:[
 {id:'marsh-g1',name:'Wetland Ranger',x:7,y:19,award:150,team:[{speciesId:'cr-053-poisonip',level:22},{speciesId:'cr-079-plumehop',level:23}],dialogue:['Watch your footing on the boardwalk.']},
 {id:'marsh-g2',name:'Reed Keeper',x:22,y:14,award:165,team:[{speciesId:'cr-054-corrofin',level:23},{speciesId:'cr-072-miasmoth',level:24}],dialogue:['A good strategy can weather the marsh.']},
 {id:'marsh-g3',name:'Marsh Naturalist',x:7,y:10,award:180,team:[{speciesId:'cr-048-dusklet',level:24},{speciesId:'cr-166-acidillo',level:25}],dialogue:['The most direct route is not always the best.']}
 ],leader:{id:'marsh-leader',name:'Marsh Gym Leader',x:15,y:6,award:320,team:[{speciesId:'cr-054-corrofin',level:26},{speciesId:'cr-166-acidillo',level:27},{speciesId:'cr-201-sporefang',level:28}],dialogue:['Patience and adaptability are the strengths of the wetlands.']}},
 {id:'canyonTown',room:'canyonTownGym',town:'canyonTown',number:4,type:'Rock',active:true,badgeName:'Summit Badge',trainerIds:['canyon-g1','canyon-g2','canyon-g3','canyon-g4'],leaderId:'canyon-leader',puzzle:'counterweights',
 trainers:[
 {id:'canyon-g1',name:'Stone Mason',x:7,y:19,award:190,team:[{speciesId:'cr-023-mastolith',level:27},{speciesId:'cr-076-slatetail',level:28}],dialogue:['A sturdy foundation makes a strong team.']},
 {id:'canyon-g2',name:'Canyon Climber',x:23,y:19,award:205,team:[{speciesId:'cr-076-slatetail',level:28},{speciesId:'cr-159-brookettle',level:29}],dialogue:['Every climb requires patience.']},
 {id:'canyon-g3',name:'Quarry Keeper',x:7,y:12,award:220,team:[{speciesId:'cr-144-gemhorn',level:29},{speciesId:'cr-197-spectrill',level:30}],dialogue:['Think carefully before striking.']},
 {id:'canyon-g4',name:'Ridge Veteran',x:23,y:12,award:235,team:[{speciesId:'cr-207-comboon',level:30},{speciesId:'cr-076-slatetail',level:31},{speciesId:'cr-098-echomind',level:31}],dialogue:['The summit is almost within reach.']}
 ],leader:{id:'canyon-leader',name:'Canyon Gym Leader',x:15,y:6,award:400,team:[{speciesId:'cr-076-slatetail',level:31},{speciesId:'cr-144-gemhorn',level:32},{speciesId:'cr-197-spectrill',level:33},{speciesId:'cr-207-comboon',level:34}],dialogue:['Strength is knowing when to stand firm and when to adapt.']}},
 {id:'volcanicTown',room:'volcanicTownGym',town:'volcanicTown',number:5,type:'Fire',active:true,badgeName:'Ember Badge',trainerIds:['volcanic-g1','volcanic-g2','volcanic-g3','volcanic-g4'],leaderId:'volcanic-leader',puzzle:'thermal-balance',
 trainers:[
 {id:'volcanic-g1',name:'Furnace Technician',x:7,y:19,award:250,team:[{speciesId:'cr-162-pyrelark',level:33},{speciesId:'cr-178-flarefox',level:34}],dialogue:['Control the heat before it controls you.']},
 {id:'volcanic-g2',name:'Spring Engineer',x:23,y:19,award:265,team:[{speciesId:'cr-161-torchmink',level:34},{speciesId:'cr-148-sootsprite',level:35}],dialogue:['Even extreme temperatures can be balanced.']},
 {id:'volcanic-g3',name:'Thermal Researcher',x:7,y:12,award:280,team:[{speciesId:'cr-174-psychelet',level:35},{speciesId:'cr-177-cindlet',level:36}],dialogue:['Pressure and timing are everything.']},
 {id:'volcanic-g4',name:'Foundry Veteran',x:23,y:12,award:295,team:[{speciesId:'cr-178-flarefox',level:36},{speciesId:'cr-162-pyrelark',level:37},{speciesId:'cr-161-torchmink',level:37}],dialogue:['Show me a team that can withstand the heat.']}
 ],leader:{id:'volcanic-leader',name:'Volcanic Gym Leader',x:15,y:6,award:480,team:[{speciesId:'cr-148-sootsprite',level:37},{speciesId:'cr-161-torchmink',level:38},{speciesId:'cr-174-psychelet',level:39},{speciesId:'cr-177-cindlet',level:40}],dialogue:['Fire is not simply destruction. Master its energy and you can accomplish anything.']}},
 {id:'snowTown',room:'snowTownGym',town:'snowTown',number:6,type:'Ice',active:true,badgeName:'Glacier Badge',trainerIds:['snow-g1','snow-g2','snow-g3','snow-g4'],leaderId:'snow-leader',puzzle:'ice-beacons',
 trainers:[
 {id:'snow-g1',name:'Winter Guide',x:5,y:19,award:310,team:[{speciesId:'cr-117-glacibun',level:39},{speciesId:'cr-116-frostip',level:40}],dialogue:['Learn to stop on the rough stone before crossing the ice.']},
 {id:'snow-g2',name:'Ice Sculptor',x:24,y:19,award:325,team:[{speciesId:'cr-122-crystip',level:40},{speciesId:'cr-121-chillume',level:41}],dialogue:['Every frozen surface has a different path.']},
 {id:'snow-g3',name:'Glacier Ranger',x:5,y:10,award:340,team:[{speciesId:'cr-119-rimesnout',level:41},{speciesId:'cr-205-pallowl',level:42},{speciesId:'cr-208-blizzlet',level:42}],dialogue:['Plan ahead, even when the ice carries you farther than expected.']},
 {id:'snow-g4',name:'Alpine Veteran',x:24,y:10,award:355,team:[{speciesId:'cr-190-hailhorn',level:42},{speciesId:'cr-116-frostip',level:43},{speciesId:'cr-117-glacibun',level:43}],dialogue:['A patient trainer can weather any winter.']}
 ],leader:{id:'snow-leader',name:'Snow Gym Leader',x:15,y:6,award:570,team:[{speciesId:'cr-119-rimesnout',level:43},{speciesId:'cr-121-chillume',level:44},{speciesId:'cr-205-pallowl',level:45},{speciesId:'cr-190-hailhorn',level:46},{speciesId:'cr-208-blizzlet',level:47}],dialogue:['The glacier teaches us to turn momentum into strength.']}},
 {id:'highlandTown',room:'highlandTownGym',town:'highlandTown',number:7,type:'Flying',active:true,badgeName:'Gale Badge',trainerIds:['highland-g1','highland-g2','highland-g3','highland-g4'],leaderId:'highland-leader',puzzle:'wind-lanes',
 trainers:[
 {id:'highland-g1',name:'Ridge Scout',x:5,y:19,award:370,team:[{speciesId:'cr-123-updrift',level:46},{speciesId:'cr-125-zephip',level:47}],dialogue:['Read the wind before crossing the ridge.']},
 {id:'highland-g2',name:'Wind Surveyor',x:24,y:19,award:385,team:[{speciesId:'cr-124-gustwing',level:47},{speciesId:'cr-147-clouduck',level:48}],dialogue:['A steady tailwind makes all the difference.']},
 {id:'highland-g3',name:'Sky Ranger',x:5,y:12,award:400,team:[{speciesId:'cr-078-breezlet',level:48},{speciesId:'cr-141-jabmink',level:49},{speciesId:'cr-070-thermalet',level:49}],dialogue:['Flying teams can approach a battle from many angles.']},
 {id:'highland-g4',name:'Summit Veteran',x:24,y:12,award:415,team:[{speciesId:'cr-110-stonewisp',level:49},{speciesId:'cr-105-ignifawn',level:50},{speciesId:'cr-124-gustwing',level:50}],dialogue:['Show me how you adapt to changing conditions.']}
 ],leader:{id:'highland-leader',name:'Highland Gym Leader',x:15,y:6,award:650,team:[{speciesId:'cr-147-clouduck',level:50},{speciesId:'cr-078-breezlet',level:51},{speciesId:'cr-141-jabmink',level:52},{speciesId:'cr-070-thermalet',level:53},{speciesId:'cr-124-gustwing',level:54}],dialogue:['The strongest wings are guided by a clear purpose.']}},
 {id:'ancientTown',room:'ancientTownGym',town:'ancientTown',number:8,type:'Ghost',active:true,badgeName:'Relic Badge',trainerIds:['ancient-g1','ancient-g2','ancient-g3','ancient-g4'],leaderId:'ancient-leader',puzzle:'relic-inscriptions',
 trainers:[
 {id:'ancient-g1',name:'Archive Keeper',x:5,y:20,award:430,team:[{speciesId:'cr-085-veiloo',level:53},{speciesId:'cr-132-echomoth',level:54}],dialogue:['Read the inscriptions; the past still has much to teach us.']},
 {id:'ancient-g2',name:'Relic Guardian',x:24,y:20,award:445,team:[{speciesId:'cr-176-spooklet',level:54},{speciesId:'cr-197-spectrill',level:55},{speciesId:'cr-130-hauntlet',level:55}],dialogue:['Not every obstacle can be overcome by brute strength.']},
 {id:'ancient-g3',name:'Spirit Scholar',x:5,y:12,award:460,team:[{speciesId:'cr-128-wispkin',level:55},{speciesId:'cr-134-lanternik',level:56},{speciesId:'cr-089-rotwhisk',level:56}],dialogue:['Even the faintest echo can guide you forward.']},
 {id:'ancient-g4',name:'Sanctum Veteran',x:24,y:12,award:475,team:[{speciesId:'cr-206-kickquill',level:56},{speciesId:'cr-191-polarip',level:57},{speciesId:'cr-198-glimmergeist',level:57}],dialogue:['The last challenge demands everything you have learned.']}
 ],leader:{id:'ancient-leader',name:'Ancient Gym Leader',x:15,y:6,award:800,team:[{speciesId:'cr-128-wispkin',level:57},{speciesId:'cr-176-spooklet',level:58},{speciesId:'cr-197-spectrill',level:59},{speciesId:'cr-206-kickquill',level:60},{speciesId:'cr-198-glimmergeist',level:61},{speciesId:'cr-134-lanternik',level:62}],dialogue:['Your journey has brought you here. Show me what you have learned, and carry that wisdom onward.']}}
]);
function gymChallenge(id){return GYM_CHALLENGES.find(g=>g.id===id||g.room===id)||null}
function gymTrainerDefinition(id){
 for(const g of GYM_CHALLENGES)if(g.active&&g.number>1){
  const t=g.trainers?.find(t=>t.id===id)||(g.leader?.id===id?g.leader:null);
  if(t)return {gym:g,trainer:t,leader:t.id===g.leaderId};
 }
 return null;
}
function normalizeGymProgress(state){
 const old=state.gymProgress&&typeof state.gymProgress==='object'&&!Array.isArray(state.gymProgress)?state.gymProgress:{};
 const earned=old.earned&&typeof old.earned==='object'&&!Array.isArray(old.earned)?old.earned:{};
 // Preserve legacy numeric badge counts, including any existing later progress.
 const legacy=Math.max(0,Math.min(8,Math.floor(Number(state.badges)||0)));
 for(const g of GYM_CHALLENGES)if(g.number<=legacy)earned[g.id]=true;
 if(state.defeated?.leader)earned.grass=true;
 if(earned.grass===true){state.puzzles=state.puzzles||{};state.puzzles.gate=true;}
 state.gymProgress={...old,earned,puzzles:old.puzzles&&typeof old.puzzles==='object'&&!Array.isArray(old.puzzles)?old.puzzles:{}};
 state.badges=GYM_CHALLENGES.filter(g=>earned[g.id]===true).length;state.cut=state.badges>=1;
 return state.gymProgress;
}
function gymEarned(g,state=s){return !!g&&(state.gymProgress?.earned?.[g.id]===true||(g.number===1&&state.badges>=1))}
function leagueEligible(state=s){return GYM_CHALLENGES.every(g=>gymEarned(g,state));}
function gymRequirements(g,state=s){
 if(!g||!g.active)return {ready:false,reason:'Official challenge not available yet.'};
 if(gymEarned(g,state))return {ready:false,reason:'You have already earned this badge.'};
 if(GYM_CHALLENGES.some(q=>q.number<g.number&&!gymEarned(q,state)))return {ready:false,reason:'Earn the previous regional badges first.'};
 if(g.trainerIds.some(id=>!state.defeated?.[id]))return {ready:false,reason:'Defeat all Gym trainers first.'};
 if(g.puzzle&&!(g.number===1?state.puzzles?.gate:state.gymProgress?.puzzles?.[g.id]))return {ready:false,reason:'Complete the Gym challenge mechanism first.'};
 return {ready:true,reason:''};
}
function completeGymPuzzle(g,state=s){
 if(!g?.active||gymEarned(g,state)||GYM_CHALLENGES.some(q=>q.number<g.number&&!gymEarned(q,state))||g.trainerIds.some(id=>!state.defeated?.[id]))return false;
 normalizeGymProgress(state);
 if(g.number===1){state.puzzles=state.puzzles||{};state.puzzles.gate=true;}
 else state.gymProgress.puzzles[g.id]=true;
 return true;
}
function awardGymBadge(g,state=s){
 if(!gymRequirements(g,state).ready)return false;
 normalizeGymProgress(state);state.gymProgress.earned[g.id]=true;
 state.badges=GYM_CHALLENGES.filter(q=>state.gymProgress.earned[q.id]===true).length;state.cut=state.badges>=1;
 return true;
}
function gymProgressPanel(){
 return '<div class="watchSectionTitle">Regional Gyms · '+s.badges+'/8 badges</div>'+GYM_CHALLENGES.map(g=>{
  const earned=gymEarned(g),status=earned?'Badge earned':!g.active?'Challenge pending':GYM_CHALLENGES.some(q=>q.number<g.number&&!gymEarned(q))?'Locked':gymRequirements(g).ready?'Leader ready':g.trainerIds.some(id=>!s.defeated?.[id])?'Defeat trainers':'Complete puzzle';
  return '<div class="watchRow"><span><b>'+g.number+'. '+escapeHtml(hoshinoActive()?(hoshinoRuntime.blueprint.region.places.find(p=>p.type==='gym'&&p.gymOrder===g.number)?.name||g.type+' Gym'):(g.number===1?'Grass Gym':TOWN_ROOMS[g.room]?.name||g.town))+'</b><small> · '+escapeHtml(g.type||'')+' · '+escapeHtml(g.badgeName||'Grass Badge')+' · '+g.trainerIds.filter(id=>s.defeated?.[id]).length+'/'+g.trainerIds.length+' trainers</small></span><span>'+status+'</span></div>';
 }).join('');
}
function populateGymChallenge(area){
 const g=gymChallenge(area);
 if(!g?.active){npc(15,6,['This Gym is open for exploration and practice. Official challenges are not yet available.'],'gym-attendant');return;}
 for(const t of g.trainers||[])npc(t.x,t.y,t.dialogue||['Ready for your Gym challenge?'],'gymtrainer',t.id);
 if(g.leader)npc(g.leader.x,g.leader.y,g.leader.dialogue||['Welcome to the Gym.'],'leader',g.leader.id);
 if(g.mechanism)npc(g.mechanism.x,g.mechanism.y,['Complete the Gym mechanism.'],'switch',g.id+'-mechanism');
}
function roomSize(id){const kind=TOWN_ROOMS[id]?.kind;if(kind==='championship')return {w:38,h:34};return kind==='home'?{w:16,h:14}:kind==='shop'?{w:20,h:15}:kind==='center'?{w:24,h:17}:kind==='gym'?{w:30,h:24}:{w:34,h:26}}
function roomExit(id){const d=roomSize(id);return [Math.floor(d.w/2),d.h-1]}
function enterTownRoom(id){const room=TOWN_ROOMS[id];if(!room)return;if(room.kind==='championship'&&!leagueEligible())return notifyWorld('Earn all eight regional Gym badges to enter the Championship Hall.');if(room.kind==='eclipse'&&!eclipseHQAvailable(s))return notifyWorld('Complete the three field operations and all three legendary chapters before entering.');if(room.kind==='gym'||room.kind==='championship'||room.kind==='eclipse'){recordWalkingStep();const [x,y]=roomExit(id);return region(id,x,y-2,'',true)}return beginDoorAnimation(roomDoorBase(room),room.door[0],room.door[1],()=>{recordWalkingStep();const [x,y]=roomExit(id);return region(id,x,y-2,'',true)})}
function exitTownRoom(){const d=TOWN_ROOMS[s.area];if(d)return region(d.parent,d.door[0],d.door[1]+1,'',true)}
function townServiceParent(){return TOWN_ROOMS[s.area]?.parent||s.area}

// Authored furniture sizes in tiles. Keep original placement centers and bottom anchors.
const INTERIOR_SIZE=Object.freeze({
 'home-bed':[2.4,3.3],'home-desk':[3.2,1.8],'home-bookcase':[2.5,2.7],
 'home-tea':[2.6,2.6],'home-storage':[2,1.6],'home-keepsake':[2.4,1.7],'home-supplies':[1.6,1.4],
 'neighbor-bed':[2.5,3],'neighbor-tea':[2.8,2.5],'neighbor-cupboard':[2.6,2.5],
 'neighbor-bamboo':[1.2,1.8],'neighbor-scroll':[2.5,1],
 'estate-bed':[2.5,3.3],'estate-terminal':[2.5,2],'estate-storage':[2.2,1.5],
 'estate-table':[3.8,2.5],'estate-books':[2.6,2.7],'estate-incubators':[5,2],
 'lab-left':[4.6,2.8],'lab-right':[3.5,2.8],'lab-terminal':[2.2,2.5],
 'lab-books':[2.2,3.2],'lab-tools':[3.5,2.6],'lab-starters':[4,3],'lab-board':[4,1],
 reception:[6,2.8],diagnostics:[2,2.5],monitor:[2.5,2.4],storage:[2,2.4],waiting:[2.6,1.4],
 checkout:[5,2.5],stock1:[2.3,3],stock2:[2.3,3],display:[2.5,1.8],stockroom:[1.8,1.6],
 bed:[2.2,2.8],table:[2.3,2.3],shelf:[2.3,2.4],cabinet:[2,2.4]
});
function interiorVisualBounds(o){
 const size=INTERIOR_SIZE[o.id]||INTERIOR_SIZE[o.id.split('-').pop()]||[Math.min(o.w,3),Math.min(o.h,3)];
 const [w,h]=size;
 return {x:o.x+(o.w-w)/2,y:o.y+o.h-h,w,h};
}
function interiorFootprint(o){
 const v=interiorVisualBounds(o);
 if(o.kind==='board')return {x:Math.floor(v.x),y:o.y,w:Math.ceil(v.w),h:0};
 // Only the base of upright objects occupies the floor; their upper art can overlap the actor.
 const depth=['bookshelf','terminal','display','counter','chest'].includes(o.kind)?Math.min(v.h,1.35):v.h;
 const left=Math.ceil(v.x-.5),right=Math.ceil(v.x+v.w-.5);
 const top=Math.ceil(v.y+v.h-depth-.5),bottom=Math.ceil(v.y+v.h-.5);
 return {x:left,y:top,w:Math.max(1,right-left),h:Math.max(1,bottom-top)};
}
function interiorObjectAt(x,y){
 return interiorObjects.find(o=>{const b=interiorFootprint(o);return b.h>0?x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h:o.kind==='board'&&x>=o.x&&x<o.x+o.w&&y===o.y;});
}
function addInteriorObject(id,x,y,w,h,kind,title,description,action=''){
 const o={id,x,y,w,h,kind,title,description,action};
 interiorObjects.push(o);
 const b=interiorFootprint(o);
 for(let yy=b.y;yy<b.y+b.h;yy++)for(let xx=b.x;xx<b.x+b.w;xx++)interiorBlocked.add(key(xx,yy));
 return o;
}
// Each district receives an interior identity without assigning a Gym battle type.
const EXPANSION_INTERIOR_THEMES=Object.freeze({
 harborTown:{floor:'#b8c7bd',wall:'#557b80',trim:'#d2c6a3',rug:'rug-blue',bed:'bed-south',table:'round-tea-table-a',centerFloor:'076',shopFloor:'063',gym:'court'},
 marshTown:{floor:'#c4c0a0',wall:'#657b5e',trim:'#d5c5a0',rug:'tatami-mat',bed:'futon-south',table:'low-table-seats-b',centerFloor:'077',shopFloor:'064',gym:'ring'},
 canyonTown:{floor:'#c7ae8b',wall:'#926b54',trim:'#e1c5a0',rug:'rug-red',bed:'bed-east',table:'table-horizontal-a',centerFloor:'078',shopFloor:'069',gym:'terrace'},
 volcanicTown:{floor:'#a8a39a',wall:'#665d59',trim:'#b58c73',rug:'hide-rug',bed:'bed-south',table:'dining-table-horizontal-a',centerFloor:'079',shopFloor:'070',gym:'split'},
 snowTown:{floor:'#c9d5d5',wall:'#70878e',trim:'#e3e7dd',rug:'round-rug-blue',bed:'bed-north',table:'round-tea-table-c',centerFloor:'080',shopFloor:'071',gym:'gallery'},
 highlandTown:{floor:'#c5b69b',wall:'#68785d',trim:'#d6c6a4',rug:'round-rug-cream',bed:'futon-west',table:'low-table-seats-a',centerFloor:'081',shopFloor:'062',gym:'lanes'},
 ancientTown:{floor:'#b9b5a1',wall:'#777267',trim:'#d7cbb2',rug:'rug-red',bed:'bed-west',table:'table-horizontal-b',centerFloor:'082',shopFloor:'063',gym:'pillars'}
});
function expansionInteriorTheme(area){return EXPANSION_INTERIOR_THEMES[TOWN_ROOMS[area]?.parent]||null}
function furnishExpansionRoom(area,add){
 const room=TOWN_ROOMS[area],theme=expansionInteriorTheme(area),index=Object.keys(EXPANSION_INTERIOR_THEMES).indexOf(room.parent);
 const mirror=index%2===1,swap=(x,w)=>mirror?W-x-w:x;
 const item=(id,x,y,w,h,kind,title,desc,art,action='')=>{
  const o=add(id,x,y,w,h,kind,title,desc,action);
  o.art=art;return o;
 };
 if(room.kind==='home'){
  const guest=area.endsWith('B'),flip=guest?!mirror:mirror;
  const x=(a,w)=>flip?W-a-w:a;
  if(room.parent==='harborTown')item('harborNotes',x(2,3),3,3,1,'board','Coastal Chart','A chart of the local shoreline and harbor.','wall-landscape');
  if(room.parent==='marshTown')item('wetlandNotes',x(2,3),3,3,1,'board','Wetland Landscape','A landscape of the reed beds and raised walking paths.','wall-landscape');
  if(room.parent==='ancientTown')item('ruinsNotes',x(2,3),3,3,1,'board','Ruins Landscape','A painting of weathered stone walls and overgrown pathways.','wall-landscape');
  if(room.parent==='highlandTown')item('highlandNotes',x(2,3),3,3,1,'board','Highland Landscape','A painting of hillside gardens and distant mountain ridges.','wall-landscape');
  if(room.parent==='snowTown')item('winterNotes',x(2,3),3,3,1,'board','Winter Landscape','A painting of snow-covered peaks and frozen lakes.','wall-landscape');
  if(room.parent==='volcanicTown')item('thermalNotes',x(2,3),3,3,1,'board','Mineral Springs','A painting of the local mineral springs and dark ridges.','wall-landscape');
  if(room.parent==='canyonTown')item('canyonNotes',x(2,3),3,3,1,'board','Mountain Landscape','A painting of the layered sandstone ridges.','wall-landscape');
  item('bed',x(2,3),4,3,3,'bed','Bed','A comfortable place to rest.',theme.bed);
  item('table',x(10,4),7,4,3,'table','Dining Area','A place to share a meal.',theme.table);
  item('shelf',x(2,3),9,3,3,'bookshelf','Bookshelf','Local field guides and books.','bookshelf-front');
  item('cabinet',x(11,3),4,3,2,'chest','Storage Cabinet','Household supplies.','wardrobe-front');
  item('plant',x(12,2),11,2,2,'display','Houseplant','A carefully tended plant.',guest?'bonsai-blue-pot':'plant-tall-a');
  item('desk',x(5,2),4,2,2,'desk','Writing Desk','Notes from everyday life.','desk-front');
 }else if(room.kind==='center'){
  item('reception',8,5,8,3,'counter','Reception Counter','Heal your party and maintain your Index.','critter-center-reception-counter-002','center');
  item('diagnostics',swap(2,3),4,3,3,'terminal','Diagnostic Station','Critter health diagnostics.','critter-center-diagnostic-terminal-015');
  item('monitor',swap(19,3),4,3,3,'counter','Treatment Station','Medical equipment.','critter-center-treatment-counter-027');
  item('shelf',swap(2,3),10,3,3,'bookshelf','Reference Shelf','Guides to Critter care.','critter-center-supply-shelf-005');
  item('storage',swap(19,3),10,3,3,'chest','Supply Cabinet','Emergency supplies.','critter-center-supply-shelf-013');
  item('waiting',swap(5,4),12,4,2,'table','Waiting Bench','A place to wait comfortably.','critter-center-bench-047');
  item('plant',swap(17,2),13,2,2,'display','Plant','A maintained indoor plant.','critter-center-plant-052');
 }else{
  item('checkout',6,5,8,3,'counter','Checkout Counter','Shop for supplies and Index upgrades.','critter-shop-checkout-counter-001','shop');
  item('stock1',swap(2,3),4,3,4,'bookshelf','Healing Supplies','Potions and Revives.','critter-shop-potion-shelf-010');
  item('stock2',swap(15,3),4,3,4,'bookshelf','Index Accessories','Index supplies and upgrades.','critter-shop-accessory-display-004');
  item('display',swap(2,3),10,3,2,'display','Evolution Stones','A merchandise display.','critter-shop-merchandise-display-003');
  item('stockroom',swap(15,3),10,3,2,'chest','Stock Crates','Sealed merchandise.','critter-shop-crate-033');
  item('feature',swap(5,3),9,3,2,'table',room.parent==='harborTown'?'Travel Supplies':'Featured Supplies',room.parent==='harborTown'?'Supplies for travelers along the coast.':'A selection of supplies.',index%2?'critter-shop-food-table-020':'critter-shop-treat-table-018');
 }
}
function furnishExpansionGym(area,add){
 if(area==='harborTownGym'){furnishHarborGym(add);return;}
 if(area==='marshTownGym'){furnishMarshGym(add);return;}
 if(area==='canyonTownGym'){furnishCanyonGym(add);return;}
 if(area==='volcanicTownGym'){furnishVolcanicGym(add);return;}
 if(area==='snowTownGym'){furnishSnowGym(add);return;}
 if(area==='highlandTownGym'){furnishHighlandGym(add);return;}
 if(area==='ancientTownGym'){furnishAncientGym(add);return;}
 const theme=expansionInteriorTheme(area),gym=theme.gym;
 // Practice hall fixtures are deliberately non-battling, with unobstructed
 // entrance, middle aisle, arena and attendant access.
 const item=(id,x,y,w,h,kind,title,art)=>{
  const o=add(id,x,y,w,h,kind,title,'This practice facility is open. Official Gym challenges will be added later.');o.art=art;return o;
 };
 for(const x of [3,24])item('bench'+x,x,19,3,2,'table','Training Bench','gym-bench-01');
 for(const x of [2,26])item('plant'+x,x,5,2,2,'display','Planter','gym-potted-plant-01');
 const layout={court:[[4,11],[24,11]],ring:[[5,9],[23,9],[5,15],[23,15]],terrace:[[4,8],[24,8],[7,15],[21,15]],split:[[4,10],[24,10],[4,14],[24,14]],gallery:[[3,8],[25,8],[3,13],[25,13]],lanes:[[7,8],[21,8],[7,15],[21,15]],pillars:[[5,8],[23,8],[5,13],[23,13],[5,17],[23,17]]};
 for(const [i,[x,y]] of layout[gym].entries())item('fixture'+i,x,y,2,2,'display','Practice Marker','critter-center-wall-column-060');
 item('notice',13,4,4,1,'board','Practice Hall Notice','wall-banner');
}
function furnishHarborGym(add){
 for(const x of [3,24]){const o=add('bench'+x,x,20,3,2,'table','Waiting Bench','A place to prepare.');o.art='gym-bench-01';}
 const notice=add('tideNotice',13,4,4,1,'board','Tide Instructions','Defeat all three trainers, then operate the west, east and central valves in that order.');notice.art='wall-banner';
 for(const [id,x,y] of [['west',5,15],['east',24,15],['central',14,10]]){
  const o=add('valve-'+id,x,y,1,1,'terminal','Tide Valve — '+id,'Controls the training pool.','harbor-valve-'+id);o.art='critter-center-diagnostic-terminal-015';
 }
}
function harborGymGeometry(){
 // Water channels surround a central bridge and two side lanes.
 rect(3,8,9,6,T.water);rect(18,8,9,6,T.water);
 rect(3,9,9,2,T.water);rect(18,9,9,2,T.water);
 rect(6,8,3,6,T.path);rect(21,8,3,6,T.path);
 if(!s.gymProgress?.puzzles?.harborTown&&!gymEarned(gymChallenge('harborTown')))rect(1,8,W-2,1,T.water);
}
function operateHarborValve(id){
 const g=gymChallenge('harborTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.harborTown)return notifyWorld('The tide gates are already open.');
 if(!gymEarned(gymChallenge('grass'))||g.trainerIds.some(t=>!s.defeated?.[t]))return notifyWorld('Earn the Grass badge and defeat all three Harbor Gym trainers first.');
 normalizeGymProgress(s);
 const order=['west','east','central'],raw=s.gymProgress.harborSequence;
 const seq=Array.isArray(raw)&&raw.length<3&&raw.every((v,i)=>v===order[i])?raw:[];
 if(order[seq.length]!==id){s.gymProgress.harborSequence=[];save();return notifyWorld('The valves reset. West, east, then central.');}
 s.gymProgress.harborSequence=[...seq,id];
 if(seq.length===2){if(!completeGymPuzzle(g)){s.gymProgress.harborSequence=[];save();return notifyWorld('Earn all previous badges and defeat the Gym trainers first.');}s.gymProgress.harborSequence=[];if(!hoshinoActive())build();save();return notifyWorld('The tide gates open. The Gym Leader is now accessible!');}
 save();return notifyWorld('Valve activated. '+(seq.length+1)+'/3.');
}
// Marsh challenge: successive drawbridges connect three islands and the leader deck.
function furnishMarshGym(add){
 const board=add('reedNotice',13,4,4,1,'board','Boardwalk Instructions','Defeat each island trainer to unlock its bridge control. Follow the connected decks to the leader.');board.art='wall-banner';
 for(const [id,x,y] of [['west',9,19],['east',24,14],['north',9,10]]){
  const o=add('bridge-'+id,x,y,1,1,'terminal','Bridge Control — '+id,'Lower the next boardwalk section.','marsh-bridge-'+id);o.art='critter-center-diagnostic-terminal-015';
 }
}
function marshGymGeometry(state=s){
 const bridges=state.gymProgress?.marshBridges||{},done=state.gymProgress?.puzzles?.marshTown||gymEarned(gymChallenge('marshTown'),state);
 // Full interior flooded except the arrival deck, isolated islands and finished bridges.
 rect(1,4,W-2,H-5,T.water);
 rect(12,20,6,3,T.path);rect(5,17,7,5,T.path);rect(10,20,3,2,T.path);
 rect(19,12,8,5,T.path);rect(5,8,7,5,T.path);rect(12,4,7,4,T.path);
 if(done||bridges.west){rect(11,18,12,2,T.path);rect(20,16,3,3,T.path);}
 if(done||bridges.east){rect(10,13,11,2,T.path);rect(8,12,3,3,T.path);}
 if(done||bridges.north){rect(10,8,6,2,T.path);rect(13,7,3,2,T.path);}
}
function operateMarshBridge(id){
 const g=gymChallenge('marshTown'),index=['west','east','north'].indexOf(id);
 if(index<0)return;
 if(gymEarned(g)||s.gymProgress?.puzzles?.marshTown)return notifyWorld('All boardwalks are open.');
 if(!gymEarned(gymChallenge('harborTown')))return notifyWorld('Earn the Tide Badge first.');
 if(!s.defeated?.[g.trainerIds[index]])return notifyWorld('Defeat the trainer on this island first.');
 normalizeGymProgress(s);
 const bridges=s.gymProgress.marshBridges||(s.gymProgress.marshBridges={});
 if(index>0&&!bridges[['west','east','north'][index-1]])return notifyWorld('Open the preceding bridge first.');
 if(bridges[id])return notifyWorld('This bridge is already lowered.');
 if(index===2&&!completeGymPuzzle(g))return notifyWorld('Earn all previous badges and defeat all three Gym trainers first.');
 bridges[id]=true;
 if(!hoshinoActive())build();save();return notifyWorld(index===2?'The final boardwalk is open. Challenge the Gym Leader!':'The boardwalk lowers, revealing the next island.');
}
// Counterweights toggle pairs of gates. The southern corridor always stays open.
function canyonGateState(mask){
 return {west:!!(mask&1),east:!!(mask&2),summit:mask===3};
}
function canyonGymGeometry(state=s){
 const done=state.gymProgress?.puzzles?.canyonTown||gymEarned(gymChallenge('canyonTown'),state);
 const gates=canyonGateState(done?3:(state.gymProgress?.canyonWeights||0));
 rect(1,4,W-2,H-5,T.stone);
 rect(1,15,W-2,1,T.rock);rect(1,8,W-2,1,T.rock);
 rect(14,16,2,4,T.rock);
 if(gates.west)rect(6,15,3,1,T.path);
 if(gates.east)rect(21,15,3,1,T.path);
 if(done)rect(13,8,5,1,T.path);
}
function furnishCanyonGym(add){
 const note=add('weightNotice',12,21,1,1,'terminal','Challenge Instructions','After defeating the two lower trainers, engage both counterweights to open the upper galleries. Defeat both upper trainers, then release the summit seal.');note.art='critter-center-diagnostic-terminal-015';
 for(const [id,x,y] of [['west',9,18],['east',21,18],['seal',15,10]]){
  const o=add('weight-'+id,x,y,1,1,'terminal',id==='seal'?'Summit Seal':'Counterweight — '+id,'Stone gate control.','canyon-weight-'+id);o.art='critter-center-diagnostic-terminal-015';
 }
}
function operateCanyonWeight(id){
 const g=gymChallenge('canyonTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.canyonTown)return notifyWorld('The summit seal is open.');
 if(!gymEarned(gymChallenge('marshTown')))return notifyWorld('Earn the Reed Badge first.');
 normalizeGymProgress(s);
 if(id==='seal'){
  if((s.gymProgress.canyonWeights||0)!==3||!completeGymPuzzle(g))return notifyWorld('Engage both counterweights and defeat all four trainers first.');
  if(!hoshinoActive())build();save();return notifyWorld('The summit seal opens. Challenge the Gym Leader!');
 }
 if(!['west','east'].includes(id))return;
 const i=id==='west'?0:1;
 if(!s.defeated?.[g.trainerIds[i]])return notifyWorld('Defeat the nearby trainer first.');
 const bit=1<<i;
 // Latching counterweights cannot strand the player in an upper gallery.
 s.gymProgress.canyonWeights=(s.gymProgress.canyonWeights||0)|bit;
 if(!hoshinoActive())build();save();return notifyWorld('The '+id+' stone gate rises.');
}
// Thermal balance puzzle: four regulators cycle between three pressure settings.
// No timed hazards, damage or closing routes: players can always retreat.
const THERMAL_TARGET=[1,2,0,1];
function thermalSettings(state){
 const raw=state.gymProgress?.thermalSettings;
 return Array.from({length:4},(_,i)=>Number.isInteger(raw?.[i])&&raw[i]>=0&&raw[i]<=2?raw[i]:[0,0,1,2][i]);
}
function thermalBalanced(values){return THERMAL_TARGET.every((v,i)=>values[i]===v)}
function volcanicGymGeometry(state=s){
 const done=state.gymProgress?.puzzles?.volcanicTown||gymEarned(gymChallenge('volcanicTown'),state);
 rect(1,4,W-2,H-5,T.stone);
 // Two long geothermal channels flank the safe central service corridor.
 rect(10,10,3,10,T.water);rect(17,10,3,10,T.water);
 // Permanent crosswalks provide access to each regulator and trainer.
 for(const y of [11,17]){rect(10,y,3,2,T.path);rect(17,y,3,2,T.path);}
 rect(13,9,4,13,T.path);
 rect(1,8,W-2,1,T.rock);
 if(done)rect(13,8,4,1,T.path);
}
function furnishVolcanicGym(add){
 const controls=[['A',5,18,'Warm'],['B',25,18,'Hot'],['C',5,11,'Cool'],['D',25,11,'Warm']];
 for(const [id,x,y,target] of controls){
  const o=add('thermal-'+id,x,y,1,1,'terminal','Pressure regulator '+id,'Target: '+target+'. Cycle Cool, Warm, Hot.','thermal-'+id);o.art='critter-center-diagnostic-terminal-015';
 }
 const note=add('thermalNotice',12,21,1,1,'terminal','Thermal Instructions','Defeat all four trainers. Set A to Warm, B to Hot, C to Cool and D to Warm. Then use the central balance console.');note.art='critter-center-diagnostic-terminal-015';
 const console=add('thermal-balance',15,9,1,1,'terminal','Balance Console','Check all four regulator settings.','thermal-balance');console.art='critter-center-diagnostic-terminal-015';
}
function operateThermalControl(id){
 const g=gymChallenge('volcanicTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.volcanicTown)return notifyWorld('The thermal chamber is stabilized.');
 if(!gymEarned(gymChallenge('canyonTown')))return notifyWorld('Earn the Summit Badge first.');
 normalizeGymProgress(s);
 const values=thermalSettings(s),labels=['Cool','Warm','Hot'];
 if(id==='balance'){
  if(g.trainerIds.some(t=>!s.defeated?.[t]))return notifyWorld('Defeat all four Gym trainers before balancing the chamber.');
  if(!thermalBalanced(values))return notifyWorld('Pressure is not balanced. '+values.map((v,i)=>'ABCD'[i]+': '+labels[v]).join(' · '));
  if(!completeGymPuzzle(g))return;
  if(!hoshinoActive())build();save();return notifyWorld('Thermal pressure stabilized. The leader chamber is open!');
 }
 const i=['A','B','C','D'].indexOf(id);if(i<0)return;
 if(!s.defeated?.[g.trainerIds[i]])return notifyWorld('Defeat the nearby trainer before using this regulator.');
 values[i]=(values[i]+1)%3;s.gymProgress.thermalSettings=values;save();
 return notifyWorld('Regulator '+id+': '+labels[values[i]]+'. Target: '+labels[THERMAL_TARGET[i]]+'.');
}
// Ice is represented by T.tall only in this room; no encounter logic applies.
const SNOW_BEACONS=[{id:'west',x:5,y:15},{id:'east',x:24,y:15},{id:'north',x:15,y:10}];
function snowGymGeometry(state=s){
 const done=state.gymProgress?.puzzles?.snowTown||gymEarned(gymChallenge('snowTown'),state);
 rect(1,4,W-2,H-5,T.stone);
 rect(1,8,W-2,1,T.rock);
 if(done)rect(13,8,4,1,T.path);
 // Broad ice fields with rough perimeter lanes and stopping islands.
 rect(7,10,16,10,T.tall);
 rect(14,20,3,3,T.path);
 rect(7,15,3,1,T.path);rect(20,15,3,1,T.path);
 rect(14,11,3,1,T.path);rect(14,17,3,1,T.path);
 for(const [x,y] of [[11,12],[18,12],[11,18],[18,18]])rect(x,y,1,1,T.rock);
}
function furnishSnowGym(add){
 const note=add('iceNotice',12,21,1,1,'terminal','Glacier Instructions','Slide across the pale ice. Rough stone stops your movement. Defeat all four trainers, light three beacons and use the summit console.');note.art='critter-center-diagnostic-terminal-015';
 const seal=add('iceSeal',15,9,1,1,'terminal','Glacier Seal','Requires three illuminated beacons and four trainer victories.','snow-seal');seal.art='critter-center-diagnostic-terminal-015';
}
function snowIceAt(x,y){return s?.area==='snowTownGym'&&tiles[y]?.[x]===T.tall}
function snowSlideNext(x,y,d,isIce,blocked){
 if(!isIce(x,y))return null;
 const v=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[d];
 if(!v)return null;
 const nx=x+v[0],ny=y+v[1];return blocked(nx,ny)?null:{x:nx,y:ny};
}
let snowSlideDirection=null;
function snowSlideTick(now){
 if(!snowSlideDirection)return false;
 if(s?.area!=='snowTownGym'||screen!=='game'||modal||battle||narratorBlocking()||worldTransitionBusy||doorTransition||trainerApproachLocked()){snowSlideDirection=null;return false}
 if(now-visual.start<visual.duration)return true;
 const next=snowSlideNext(s.x,s.y,snowSlideDirection,snowIceAt,(x,y)=>solidAt(x,y)||npcs.some(p=>p.x===x&&p.y===y));
 if(!next){snowSlideDirection=null;return false}
 const d=snowSlideDirection,oldX=s.x,oldY=s.y;move(d,true);
 if(s.x===oldX&&s.y===oldY){snowSlideDirection=null;return false;}return true;
}
function visitSnowBeacon(){
 if(s.area!=='snowTownGym'||!gymEarned(gymChallenge('volcanicTown')))return;
 const b=SNOW_BEACONS.find(b=>b.x===s.x&&b.y===s.y);if(!b)return;
 normalizeGymProgress(s);
 const lights=s.gymProgress.snowBeacons||(s.gymProgress.snowBeacons={});
 if(!lights[b.id]){lights[b.id]=true;save();}
}
function operateSnowSeal(){
 const g=gymChallenge('snowTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.snowTown)return notifyWorld('The glacier seal is already open.');
 if(!gymEarned(gymChallenge('volcanicTown')))return notifyWorld('Earn the Ember Badge first.');
 if(!SNOW_BEACONS.every(b=>s.gymProgress?.snowBeacons?.[b.id]))return notifyWorld('Light all three floor beacons first.');
 if(!completeGymPuzzle(g))return notifyWorld('Defeat all four Gym trainers first.');
 if(!hoshinoActive())build();save();return notifyWorld('The glacier seal opens. Challenge the Gym Leader!');
}
const HIGHLAND_CONTROLS=[{id:'west',x:8,y:17,target:1,trainer:'highland-g1'},{id:'east',x:21,y:17,target:2,trainer:'highland-g2'},{id:'summit',x:15,y:10,target:1,trainer:'highland-g4'}];
function highlandSettings(state=s){
 const old=state.gymProgress?.highlandWind;
 return HIGHLAND_CONTROLS.map((_,i)=>[0,1,2].includes(old?.[i])?old[i]:0);
}
function highlandGymGeometry(){
 const values=highlandSettings(),done=gymEarned(gymChallenge('highlandTown'))||s.gymProgress?.puzzles?.highlandTown;
 rect(1,4,W-2,H-5,T.stone);
 rect(1,8,W-2,1,T.rock);
 if(done)rect(13,8,4,1,T.path);
 rect(1,15,W-2,1,T.rock);
 if(done||values[0]===1)rect(4,15,4,1,T.path);
 if(done||values[1]===2)rect(22,15,4,1,T.path);
 rect(12,19,6,4,T.path);
}
function furnishHighlandGym(add){
 const note=add('windNotice',13,20,1,1,'terminal','Wind Lane Instructions','Defeat the ridge trainers and align the west vane East, the east vane West, and the summit vane East. Then use the summit seal.');note.art='critter-center-diagnostic-terminal-015';
 for(const b of HIGHLAND_CONTROLS){const o=add('wind-'+b.id,b.x,b.y,1,1,'terminal','Wind Vane — '+b.id,'Rotate the vane to redirect the wind.','highland-wind-'+b.id);o.art='critter-center-diagnostic-terminal-015';}
 const seal=add('windSeal',16,9,1,1,'terminal','Summit Seal','Requires all four trainer victories and correctly aligned vanes.','highland-seal');seal.art='critter-center-diagnostic-terminal-015';
}
function operateHighlandWind(id){
 const g=gymChallenge('highlandTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.highlandTown)return notifyWorld('The wind lanes are already open.');
 if(!gymEarned(gymChallenge('snowTown')))return notifyWorld('Earn the Glacier Badge first.');
 const i=HIGHLAND_CONTROLS.findIndex(b=>b.id===id);if(i<0)return;
 if(!s.defeated?.[HIGHLAND_CONTROLS[i].trainer])return notifyWorld('Defeat the nearby Gym trainer first.');
 normalizeGymProgress(s);const values=highlandSettings(),labels=['North','East','West'];
 // Once a lower lane is aligned it remains open, so retreat is always possible.
 if(i<2&&values[i]===HIGHLAND_CONTROLS[i].target)return notifyWorld('This vane is aligned and its lane is open.');
 values[i]=(values[i]+1)%3;s.gymProgress.highlandWind=values;if(!hoshinoActive())build();save();
 return notifyWorld('Wind vane '+id+': '+labels[values[i]]+'. Target: '+labels[HIGHLAND_CONTROLS[i].target]+'.');
}
function operateHighlandSeal(){
 const g=gymChallenge('highlandTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.highlandTown)return notifyWorld('The summit seal is already open.');
 if(!highlandSettings().every((v,i)=>v===HIGHLAND_CONTROLS[i].target))return notifyWorld('Align all three wind vanes first.');
 if(!completeGymPuzzle(g))return notifyWorld('Earn the previous badges and defeat all four Gym trainers first.');
 if(!hoshinoActive())build();save();return notifyWorld('The summit seal opens. Challenge the Gym Leader!');
}
// Independent Gym inscriptions; never reuse the regional archive quest flags.
const ANCIENT_GLYPHS=[{id:'dawn',x:8,y:18,trainer:'ancient-g1'},{id:'echo',x:21,y:18,trainer:'ancient-g2'},{id:'memory',x:8,y:11,trainer:'ancient-g3'},{id:'twilight',x:21,y:11,trainer:'ancient-g4'}];
function ancientGlyphProgress(state=s){
 const raw=state.gymProgress?.ancientGlyphs;
 if(!Array.isArray(raw))return [];
 const seq=[];
 for(const id of raw){if(ANCIENT_GLYPHS[seq.length]?.id!==id)break;seq.push(id);}
 return seq;
}
function ancientGymGeometry(state=s){
 const seq=ancientGlyphProgress(state),done=gymEarned(gymChallenge('ancientTown'),state)||state.gymProgress?.puzzles?.ancientTown;
 rect(1,4,W-2,H-5,T.stone);
 rect(1,8,W-2,1,T.rock);
 if(done)rect(13,8,4,1,T.path);
 rect(1,15,W-2,1,T.rock);
 if(done||seq.length>=2){rect(4,15,4,1,T.path);rect(22,15,4,1,T.path);}
 rect(13,16,5,7,T.path);
 for(const [x,y] of [[11,11],[18,11],[11,19],[18,19]])rect(x,y,1,2,T.rock);
}
function furnishAncientGym(add){
 const note=add('relicNotice',12,21,1,1,'terminal','Ancient Inscription','Four memories open the sanctum: Dawn, Echo, Memory, Twilight. Defeat each guardian before activating its inscription.');note.art='critter-center-diagnostic-terminal-015';
 for(const b of ANCIENT_GLYPHS){const o=add('glyph-'+b.id,b.x,b.y,1,1,'terminal','Inscription — '+b.id,'An ancient carved symbol.','ancient-glyph-'+b.id);o.art='critter-center-diagnostic-terminal-015';}
 const seal=add('relicSeal',16,9,1,1,'terminal','Sanctum Seal','Requires four inscriptions and four guardian victories.','ancient-seal');seal.art='critter-center-diagnostic-terminal-015';
}
function operateAncientGlyph(id){
 const g=gymChallenge('ancientTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.ancientTown)return notifyWorld('The sanctum is already open.');
 if(GYM_CHALLENGES.some(q=>q.number<g.number&&!gymEarned(q)))return notifyWorld('Earn the seven previous badges first.');
 const b=ANCIENT_GLYPHS.find(q=>q.id===id);if(!b)return;
 const seq=ancientGlyphProgress();
 if(seq.includes(id))return notifyWorld('This inscription is already illuminated.');
 if(!s.defeated?.[b.trainer])return notifyWorld('Defeat the nearby guardian first.');
 if(ANCIENT_GLYPHS[seq.length]?.id!==id)return notifyWorld('The inscription remains quiet. Next symbol: '+ANCIENT_GLYPHS[seq.length]?.id+'.');
 normalizeGymProgress(s);s.gymProgress.ancientGlyphs=[...seq,id];if(!hoshinoActive())build();save();
 return notifyWorld('Inscription illuminated: '+id+' ('+(seq.length+1)+'/4).');
}
function operateAncientSeal(){
 const g=gymChallenge('ancientTown');
 if(gymEarned(g)||s.gymProgress?.puzzles?.ancientTown)return notifyWorld('The sanctum is already open.');
 if(ancientGlyphProgress().length!==ANCIENT_GLYPHS.length)return notifyWorld('Illuminate all four inscriptions first.');
 if(!completeGymPuzzle(g))return notifyWorld('Earn the previous badges and defeat all four guardians first.');
 if(!hoshinoActive())build();save();return notifyWorld('The sanctum opens. Challenge the final Gym Leader!');
}
function furnishInterior(area){
 interiorObjects=[];interiorBlocked=new Set();
 // Always maintain a free central aisle and unobstructed exit at (17,25).
 if(TOWN_ROOMS[area]){
  const room=TOWN_ROOMS[area],add=(id,x,y,w,h,kind,title,desc,action='')=>addInteriorObject(area+'-'+id,x,y,w,h,kind,title,[desc],action);
  if(room.kind==='gym'){
   furnishExpansionGym(area,add);
  }else if(SETTLEMENT_PLANS[room.parent]){
   furnishExpansionRoom(area,add);
  }else if(room.kind==='center'){
   add('reception',7,5,10,2,'counter','Reception Counter','Heal your party and maintain your Index.','center');
   add('diagnostics',2,4,3,3,'terminal','Diagnostic Station','Critter health diagnostics.');
   add('monitor',19,4,3,3,'counter','Treatment Station','Medical equipment.');
   add('shelf',2,10,3,3,'bookshelf','Reference Shelf','Guides to Critter care.');
   add('storage',19,10,3,3,'chest','Supply Cabinet','Emergency supplies.');
   add('waiting',6,11,3,2,'table','Waiting Area','Travelers can rest here.');
  }else if(room.kind==='shop'){
   add('checkout',6,5,8,2,'counter','Checkout Counter','Shop for supplies and Index upgrades.','shop');
   add('stock1',2,4,3,4,'bookshelf','Healing Supplies','Potions and Revives.');
   add('stock2',15,4,3,4,'bookshelf','Index Accessories','Batteries and modules.');
   add('display',2,10,3,2,'display','Evolution Stones','Colorful evolution stones.');
   add('stockroom',15,10,3,2,'chest','Stock Crates','Sealed merchandise.');
  }else{
   add('bed',2,4,3,3,'bed','Futon','A neatly arranged sleeping area.');
   add('table',11,7,3,2,'table','Tea Table','A quiet place to share tea.');
   add('shelf',2,9,3,2,'bookshelf','Bookshelf','Local field guides.');
   add('cabinet',11,10,3,2,'chest','Storage Cabinet','Household supplies.');
  }
 }else if(area==='homesteadHome'){
  addInteriorObject('estate-bed',5,6,6,4,'bed','Your Bed',['Rest and restore your Critters.'],'estate-rest');
  addInteriorObject('estate-terminal',24,6,4,3,'terminal','Home Terminal',['Manage your property.'],'estate-terminal');
  addInteriorObject('estate-storage',26,19,4,2,'chest','Home Storage',['Access your shared family storage.'],'estate-storage');
  addInteriorObject('estate-table',22,13,5,3,'table','Dining Table',['A quiet place to relax.']);
  addInteriorObject('estate-books',5,16,4,4,'bookshelf','Bookshelf',['Your field guides and adventure keepsakes.']);
  if(farmStage()>=2)addInteriorObject('estate-incubators',12,5,9,2,'counter','Incubation Station',['Incubator capacity: '+farmCapacity().incubators+'. Manage through the terminal.']);
 }else if(area==='lab'){
  addInteriorObject('lab-left',4,5,7,4,'counter','Field Research Bench',[
   'Sample jars, carefully labeled leaf specimens and a magnifying lens fill the workbench.',
   'The researchers are studying how different environments affect Critter behavior.'
  ]);
  addInteriorObject('lab-right',24,5,6,4,'counter','Testing Workbench',[
   'Several instruments hum softly beside an unfinished Critter Index component.'
  ]);
  addInteriorObject('lab-terminal',27,11,3,3,'terminal','Index Calibration Terminal',[
   'Diagnostic screens show capture-beam strength, watch stability and module slots.',
   'The lab assistant has already checked the calibration.'
  ]);
  addInteriorObject('lab-books',5,13,3,5,'bookshelf','Research Archive',[
   'Field journals describe the rural routes, the bamboo forest and the mountain foothills.',
   'A note recommends returning to the research lab after earning the first badge.'
  ]);
  addInteriorObject('lab-tools',23,16,5,3,'counter','Parts Assembly Table',[
   'Tools, small circuit boards and spare wristwatch straps are arranged in neat rows.'
  ]);
  addInteriorObject('lab-starters',13,12,6,2,'display','Starter Display',[
   'Three secure display stands are labeled Rock, Water and Electric.',
   'The researcher will let you choose your partner.'
  ]);
  addInteriorObject('lab-board',13,3,8,1,'board','Research Noticeboard',[
   'TODAY: Inspect the Index, complete starter registration, and prepare the Route 1 field survey.'
  ]);
 }else if(area==='home'){
  addInteriorObject('home-bed',5,6,6,4,'bed','Your Bed',[
   'Your familiar bed is neatly made. The adventure starts just outside your door.'
  ]);
  addInteriorObject('home-desk',24,6,6,3,'desk','Writing Desk',[
   'A map of the village sits beneath a handwritten note: Visit the research laboratory.'
  ]);
  addInteriorObject('home-bookcase',5,16,4,4,'bookshelf','Family Bookshelf',[
   'Old field guides and stories about the three legendary Critters fill the shelves.'
  ]);
  addInteriorObject('home-tea',22,12,5,3,'table','Family Tea Table',[
   'There is a fresh pot of green tea and two ceramic cups.'
  ]);
  addInteriorObject('home-storage',26,19,4,2,'chest','Home Storage Chest',[
   'Your extra captured Critters are registered to home storage.',
   'To change your active party, visit a Critter Center technician.'
  ]);
  addInteriorObject('home-keepsake',12,5,4,2,'display','Family Keepsakes',[
   'A framed family portrait and an old Critter Index watch rest on the shelf.'
  ]);
  addInteriorObject('home-supplies',7,12,3,2,'chest','Travel Supply Box',[
   'A small box is packed for your first adventure.'
  ],'potion');
 }else if(area==='neighbor'){
  addInteriorObject('neighbor-bed',5,6,6,4,'bed','Guest Futon',[
   'A folded futon sits beside a traditional paper-screen window.'
  ]);
  addInteriorObject('neighbor-tea',22,11,5,3,'table','Low Dining Table',[
   'The smell of tea and freshly cooked rice fills the room.'
  ]);
  addInteriorObject('neighbor-cupboard',26,17,4,3,'bookshelf','Kitchen Cupboard',[
   'Bowls, polished wooden trays, and jars of rice are stacked neatly.'
  ]);
  addInteriorObject('neighbor-bamboo',5,16,4,3,'display','Bamboo Arrangement',[
   'A beautifully arranged bamboo branch welcomes visitors.'
  ]);
  addInteriorObject('neighbor-scroll',13,5,7,1,'board','Village Painting',[
   'A painting shows the village beneath the mountains during spring.'
  ]);
 }
}
function inspectInterior(o){
 startPropAnimation(o.id,interactivePropBase(o));
 if(o.id==='eclipse-shutdown-terminal')return eclipseShutdownDialogue();
 if(o.id==='championship-reception'||o.id==='championship-notice'||o.id==='hall-of-fame-terminal')return championshipReception();
 if(o.action?.startsWith('harbor-valve-'))return operateHarborValve(o.action.slice(13));
 if(o.action?.startsWith('marsh-bridge-'))return operateMarshBridge(o.action.slice(13));
 if(o.action?.startsWith('canyon-weight-'))return operateCanyonWeight(o.action.slice(14));
 if(o.action?.startsWith('thermal-'))return operateThermalControl(o.action.slice(8));
 if(o.action==='snow-seal')return operateSnowSeal();
 if(o.action?.startsWith('highland-wind-'))return operateHighlandWind(o.action.slice(14));
 if(o.action==='highland-seal')return operateHighlandSeal();
 if(o.action?.startsWith('ancient-glyph-'))return operateAncientGlyph(o.action.slice(14));
 if(o.action==='ancient-seal')return operateAncientSeal();
 if(o.action==='center')return center();
 if(o.action==='shop')return shop();
 if(o.id==='home-bookcase'||o.id==='lab-books')return storyArchiveDialogue();
 if(o.action==='estate-rest'&&s.homestead?.owned){s.party.forEach(p=>{if(isEgg(p))return;p.hp=p.maxHp;cureMajorStatus(p);refillMovePP(p)});save();return notifyWorld('You rested. Your party has fully recovered.');}
 if(o.action==='estate-terminal'&&s.homestead?.owned)return homesteadTerminal();
 if(o.action==='estate-storage'&&s.homestead?.owned)return homesteadStorage();
 if(o.action==='potion'){
  s.discoveries=s.discoveries||{};
  if(!s.discoveries[o.id]){
   s.discoveries[o.id]=true;
   s.inventory.Potion=(s.inventory.Potion||0)+1;
   save();
   return notifyWorld(['Inside the supply box is a Potion!','Potion ×1 added to your inventory.']);
  }
  return notifyWorld(['The travel supply box is empty. You already collected its Potion.']);
 }
 return notifyWorld(o.description);
}


// Phase 3 — Route 1 countryside locations use the same coordinates for art,
// collision and interaction. One-time finds are recorded in s.discoveries.
const ROUTE1_SITES=[
 {id:'r1-sign',x:5,y:11,kind:'sign',title:'Countryside Trail Sign',
  text:['← Hinode Village       Komorebi Town →','NORTH: Farmer’s Lookout     SOUTH: Irrigation Paddies']},
 {id:'r1-shrine',x:14,y:5,kind:'shrine',title:'Roadside Stone Shrine',
  text:['A tiny countryside shrine is decorated with folded paper streamers.','Someone has left fresh flowers as a wish for safe travels.']},
 {id:'r1-lookout',x:10,y:5,kind:'sign',title:'Farmer’s Lookout',
  text:['A carved wooden sign reads: The valley is at its greenest after the rain.','From here you can see rice paddies stretching toward the first town.']},
 {id:'r1-satchel',x:25,y:20,kind:'satchel',title:'Forgotten Field Satchel',
  text:['A farmer’s satchel hangs from a short wooden post.'],reward:'Potion'},
 {id:'r1-journal',x:28,y:11,kind:'notice',title:'Route 1 Field Journal',
  text:['Field Journal: Wild Critters are attracted to tall grass and flooded rice paddies.','Travelers should keep a supply of Potions and check their Critter Index.']},
 {id:'r1-cache',x:7,y:21,kind:'chest',title:'Weathered Supply Crate',
  text:['A small crate tucked behind the southern paddies.'],reward:'Revive'}
];
// Phase 15: optional walk-over landmarks; these never block map routes.
const EXPLORATION_SITES=[
 {id:'exp-river-bridge',area:'route4',x:21,y:13,title:'Willow Bridge',text:'The old bridge crosses the river between the two towns.',credits:60},
 {id:'exp-ridge-lookout',area:'ridge',x:16,y:7,title:'Ridge Lookout',text:'From the ridge you can see the valleys below.',credits:75},
 {id:'exp-bamboo',area:'route2',x:11,y:7,title:'Bamboo Wayfinder',text:'A ranger marked a shortcut through the bamboo.',reward:'Potion',quantity:1},
 {id:'exp-forest',area:'forest',x:17,y:9,title:'Hidden Forest Shrine',text:'A shrine glows beneath ancient trees.',reward:'Revive',quantity:1},
 {id:'exp-foothills',area:'route3',x:20,y:7,title:'Mountain Lookout',text:'The lookout reveals a beautiful valley.',credits:85},
 {id:'exp-cave',area:'cave',x:17,y:19,title:'Crystal Alcove',text:'Shimmering crystals hide emergency supplies.',reward:'Revive',quantity:1},
 {id:'exp-garden',area:'garden',x:16,y:13,title:'Garden Memorial',text:'A stone honors travelers who protect Critters.',credits:100}
];
// Optional discoveries lie on the new winding side trails; the original story gates are unchanged.
EXPLORATION_SITES.push(
 {id:'longtrail-route1',area:'route1',x:67,y:51,title:"Paddyfield Rest Stop",text:"A quiet trail winds between the rice fields.",credits:45},
 {id:'longtrail-route4',area:'route4',x:67,y:51,title:"Willow River Bend",text:"A sheltered bend offers a view of the river.",credits:60},
 {id:'longtrail-forest',area:'forest',x:67,y:47,title:"Old Growth Clearing",text:"The forest opens around an ancient grove.",credits:65},
 {id:'longtrail-route2',area:'route2',x:67,y:43,title:"Bamboo Hollow",text:"The dense bamboo gives way to a sunny clearing.",credits:55},
 {id:'longtrail-route3',area:'route3',x:67,y:44,title:"Foothill Overlook",text:"The mountains rise beyond this sheltered trail.",credits:70},
 {id:'longtrail-ridge',area:'ridge',x:67,y:47,title:"Ridge Trail Cairn",text:"Travelers have marked this high trail with stones.",credits:65},
 {id:'longtrail-coastRoute',area:'coastRoute',x:55,y:49,title:"Dune Lookout",text:"Sea breezes reach this secluded coastal path.",credits:75},
 {id:'longtrail-marshRoute',area:'marshRoute',x:67,y:51,title:"Reedbed Clearing",text:"A quiet clearing overlooks the wetlands.",credits:75},
 {id:'longtrail-canyonRoute',area:'canyonRoute',x:63,y:51,title:"Sandstone Bend",text:"Layered canyon walls surround the trail.",credits:85},
 {id:'longtrail-volcanicRoute',area:'volcanicRoute',x:59,y:44,title:"Lava Ridge Lookout",text:"Old volcanic rock rises from the landscape.",credits:90},
 {id:'longtrail-ashPass',area:'ashPass',x:59,y:43,title:"Ashen Rest Stop",text:"A sheltered hollow offers respite from the ash.",credits:90},
 {id:'longtrail-snowRoute',area:'snowRoute',x:59,y:44,title:"Snowfield Lookout",text:"Snow-covered slopes stretch beyond the trail.",credits:95},
 {id:'longtrail-ancientRoute',area:'ancientRoute',x:62,y:47,title:"Weathered Stone Trail",text:"The old trail passes the remains of a forgotten settlement.",credits:100},
 {id:'longtrail-victoryRoad',area:'victoryRoad',x:67,y:44,title:"Ascension Pass Overlook",text:"The distant championship grounds can be seen from here.",credits:110}
);
// Optional pocket areas use existing regional encounter catalogs; no new
// species assignments, time restrictions, or main-story prerequisites.
const SECRET_AREAS={
 willowHollow:{name:'Willow Hollow',parent:'route4',entrance:[6,5],returnAt:[6,6],spawn:[17,22],badge:0},
 grotto:{name:'Bamboo Grotto',parent:'route2',entrance:[11,5],returnAt:[11,6],spawn:[17,22],badge:0},
 ruins:{name:'Forgotten Ruins',parent:'forest',entrance:[17,6],returnAt:[17,7],spawn:[17,22],badge:0},
 cavern:{name:'Crystal Cavern',parent:'cave',entrance:[17,5],returnAt:[17,6],spawn:[17,22],badge:1}
};
const EXPLORATION_OBJECTS=[
 {id:'starting-home-bloom-berry-chest',area:'village',x:6,y:10,kind:'chest',title:'Home Supply Chest',text:'A wooden chest stocked with Bloom Berries for your adventure.',reward:'Bloom Berry',quantity:99},
 {id:'willow-shrine',area:'route4',x:9,y:5,kind:'cache',title:'Willow Shrine',text:'A traveler left a small emergency supply box beside the shrine.',reward:'Potion',quantity:2},
 {id:'river-cache',area:'route4',x:37,y:26,kind:'cache',title:'Riverside Supply Crate',text:'A weathered supply crate rests along the river trail.',reward:'PP Potion'},
 {id:'willow-hollow-cache',area:'willowHollow',x:23,y:8,kind:'chest',title:'Hidden Hollow Cache',text:'A preserved supply chest rests in the quiet hollow.',reward:'Revive',credits:90},
 {id:'ridge-cache',area:'ridge',x:27,y:23,kind:'cache',title:'Abandoned Trail Pack',text:'A forgotten traveler pack lies at the end of the ridge trail.',reward:'Potion',quantity:2},
 {id:'r2-stump-cache',area:'route2',x:12,y:8,kind:'cache',title:'Hollow Bamboo Stump',text:'A small packet is tucked inside the hollow stem.',reward:'Potion',quantity:2},
 {id:'r3-rock-cache',area:'route3',x:22,y:7,kind:'cache',title:'Loose Mountain Stone',text:'Something glints beneath the loose stone.',credits:75},
 {id:'garden-cache',area:'garden',x:16,y:18,kind:'cache',title:'Pondside Offering Box',text:'A forgotten supply packet rests beside the pond.',reward:'PP Potion'},
 {id:'grotto-cache',area:'grotto',x:11,y:8,kind:'chest',title:'Grotto Supply Chest',text:'A waterproof chest holds supplies.',reward:'Revive'},
 {id:'ruins-inscription',area:'ruins',x:17,y:18,kind:'sign',title:'Worn Inscription',text:'The inscription reads: First the rising sun, then the flowing water, then the enduring stone.'},
 {id:'ruins-sun',area:'ruins',x:9,y:15,kind:'rune',rune:'sun',title:'Sun Rune'},
 {id:'ruins-water',area:'ruins',x:17,y:15,kind:'rune',rune:'water',title:'Water Rune'},
 {id:'ruins-stone',area:'ruins',x:25,y:15,kind:'rune',rune:'stone',title:'Stone Rune'},
 {id:'ruins-cache',area:'ruins',x:17,y:5,kind:'chest',title:'Sealed Ruins Chest',text:'The old chamber contains a preserved supply cache.',reward:'Revive',quantity:2,credits:120},
 {id:'cavern-cache',area:'cavern',x:24,y:8,kind:'chest',title:'Crystal Chamber Cache',text:'An abandoned explorer left emergency supplies.',reward:'PP Potion',quantity:2,credits:90}
];
// Quest objects are separate from inventory and cannot be collected before acceptance.
EXPLORATION_OBJECTS.push(
 {id:'quest-lost-critter',area:'route1',x:12,y:6,kind:'quest',title:'Lost Critter',quest:'lost-companion',text:'The frightened Critter recognizes the caretaker’s call and follows you safely.'},
 {id:'quest-delivery',area:'town',x:22,y:13,kind:'quest',title:'Supply Delivery Desk',quest:'farm-delivery',text:'The delivery desk accepts the sealed farm supplies.'},
 {id:'quest-repair',area:'route2',x:12,y:10,kind:'quest',title:'Damaged Trail Marker',quest:'trail-repair',text:'You straighten the marker and secure it with the provided repair kit.'}
);
// Phase 11: optional regional expeditions, independent of the main story.
const REGIONAL_EXPEDITIONS=[
 ['coastRoute','harborTown','Coastal Survey','Harbor Surveyor','Tidepool Lookout',11,24,'Potion',120],
 ['marshRoute','marshTown','Wetland Survey','Wetland Surveyor','Reedbed Lookout',19,25,'PP Potion',140],
 ['canyonRoute','canyonTown','Canyon Survey','Mountain Surveyor','Sandstone Overlook',15,22,'Revive',160],
 ['volcanicRoute','volcanicTown','Spring Survey','Spring Surveyor','Mineral Spring Overlook',13,23,'Potion',180],
 ['ashPass','volcanicTown','Ash Pass Survey','Spring Surveyor','Ashen Trail Marker',28,21,'PP Potion',180],
 ['snowRoute','snowTown','Winter Survey','Winter Surveyor','Frozen Lake Overlook',19,26,'Revive',200],
 ['ancientRoute','ancientTown','Ruins Survey','Ruins Surveyor','Old Stone Courtyard',19,25,'PP Potion',220],
 ['victoryRoad','highlandTown','Mountain Survey','Highland Surveyor','High Mountain Overlook',19,25,'Revive',240]
];
for(const [route,town,title,giver,landmark,x,y,item,credits] of REGIONAL_EXPEDITIONS){
 EXPLORATION_SITES.push({id:'regional-'+route,area:route,x,y,title:landmark,text:'You record the landscape in your Critter Index.',credits:Math.floor(credits/2)});
}
Object.assign(SECRET_AREAS,{
 coastalNook:{name:'Sheltered Coastal Nook',parent:'coastRoute',entrance:[7,21],returnAt:[8,22],spawn:[17,22],badge:0},
 marshHideaway:{name:'Reedbed Hideaway',parent:'marshRoute',entrance:[16,26],returnAt:[17,26],spawn:[17,22],badge:0},
 mountainAlcove:{name:'Mountain Alcove',parent:'canyonRoute',entrance:[16,23],returnAt:[15,24],spawn:[17,22],badge:0},
 springCavern:{name:'Mineral Spring Cavern',parent:'volcanicRoute',entrance:[11,23],returnAt:[12,24],spawn:[17,22],badge:0},
 snowShelter:{name:'Snowfield Shelter',parent:'snowRoute',entrance:[21,16],returnAt:[20,17],spawn:[17,22],badge:0},
 oldArchive:{name:'Old Stone Archive',parent:'ancientRoute',entrance:[12,23],returnAt:[11,24],spawn:[17,22],badge:0}
});
// Regional secrets use the parent habitat and existing save/exit machinery.
for(const id of ['coastalNook','marshHideaway','mountainAlcove','springCavern','snowShelter','oldArchive']){
 EXPLORATION_OBJECTS.push({id:id+'-cache',area:id,x:24,y:8,kind:'chest',title:'Explorer Supply Chest',text:'A protected supply chest contains useful travel supplies.',reward:'Revive',quantity:1,credits:120});
}
EXPLORATION_OBJECTS.push(
 {id:'regional-harbor-marker',area:'coastRoute',x:10,y:21,kind:'quest',title:'Weathered Trail Marker',quest:'regional-harbor-repair',text:'You secure the loose marker.'},
 {id:'regional-marsh-marker',area:'marshRoute',x:12,y:26,kind:'quest',title:'Boardwalk Marker',quest:'regional-marsh-repair',text:'You replace the faded trail marker.'},
 {id:'regional-archive-clue',area:'oldArchive',x:17,y:18,kind:'sign',title:'Stone Inscription',text:'Trace the path of the water, then stone, then sun.'},
 {id:'history-ruins-tablet',area:'ruins',x:20,y:6,kind:'sign',title:'Founders Tablet',text:'A weathered record of the earliest settlements.'},
 {id:'history-archive-tablet',area:'oldArchive',x:17,y:6,kind:'sign',title:'Keepers Tablet',text:'A preserved record of the old regional sanctuaries.'},
 ...['water','stone','sun'].map((rune,i)=>({id:'archive-'+rune,area:'oldArchive',x:9+i*8,y:15,kind:'archive-rune',rune,title:rune+' Rune'}))
);
const PUZZLE_RUNES=['sun','water','stone'];
function secretEntranceAt(area,x,y){
 return Object.entries(SECRET_AREAS).find(([id,d])=>d.parent===area&&d.entrance[0]===x&&d.entrance[1]===y);
}
function explorationObjectAt(area,x,y){return EXPLORATION_OBJECTS.find(o=>o.area===area&&o.x===x&&o.y===y)}
function explorationBlocked(area,x,y){
 const o=explorationObjectAt(area,x,y);
 return !!(o&&(o.id!=='quest-lost-critter'||s.sideQuests?.[o.quest]?.status==='active'&&!s.sideQuests[o.quest].objectDone))||!!secretEntranceAt(area,x,y)||(area==='ruins'&&y===11&&x>=15&&x<=19&&!s?.puzzles?.ruinsOpened)||(area==='oldArchive'&&y===11&&x>=15&&x<=19&&!s?.puzzles?.archiveOpened);
}
function inspectExplorationObject(o){
 if(o.kind==='chest'&&!s.discoveries?.[o.id])startPropAnimation(o.id,'wooden-chest');
 if(o.kind==='quest'){
  const state=s.sideQuests?.[o.quest];
  if(!state||state.status!=='active')return notifyWorld(state?.status==='complete'?'Your work here is finished.':'Someone nearby may know more about this.');
  if(state.objectDone)return notifyWorld('This objective is already complete. Return to the quest giver.');
  state.objectDone=true;save();return notifyWorld([o.text,'Objective complete. Return to '+sideQuest(o.quest).giver+'.']);
 }
 if(o.kind==='sign'){if(REGIONAL_HISTORY_RECORDS.some(q=>q.id===o.id))return regionalHistoryDialogue(o.id);return notifyWorld(o.text);}
 if(o.kind==='archive-rune'){
  if(s.puzzles.archiveOpened)return notifyWorld('The archive passage is open.');
  const seq=Array.isArray(s.puzzles.archiveSequence)?s.puzzles.archiveSequence:[];
  if(o.rune!==['water','stone','sun'][seq.length]){s.puzzles.archiveSequence=[];save();return notifyWorld('The sequence resets. Read the inscription again.')}
  s.puzzles.archiveSequence=[...seq,o.rune];if(seq.length===2){s.puzzles.archiveOpened=true;s.puzzles.archiveSequence=[];save();return notifyWorld('The archive barrier opens!')}
  save();return notifyWorld('The rune lights up.');
 }
 if(o.kind==='rune'){
  if(s.puzzles.ruinsOpened)return notifyWorld('The rune glows steadily. The chamber is already open.');
  let seq=Array.isArray(s.puzzles.ruinsSequence)?s.puzzles.ruinsSequence:[];
  if(o.rune!==PUZZLE_RUNES[seq.length]){s.puzzles.ruinsSequence=[];save();return notifyWorld('The runes dim. The sequence has reset.')}
  seq=[...seq,o.rune];s.puzzles.ruinsSequence=seq;
  if(seq.length===PUZZLE_RUNES.length){s.puzzles.ruinsOpened=true;s.puzzles.ruinsSequence=[];save();return notifyWorld('The final rune glows. The stone barrier opens!')}
  save();return notifyWorld('The '+o.rune+' rune lights up.');
 }
 if(o.area==='oldArchive'&&o.kind==='chest'&&!s.puzzles.archiveOpened)return notifyWorld('Solve the archive inscription first.');
 if(s.discoveries[o.id])return notifyWorld('You already collected this cache.');
 return discoverExplorationSite(o);
}
function enterSecret(id,d){
 if(!s.introComplete||s.badges<d.badge)return notifyWorld('The passage is not accessible yet.');
 s.discoveries['secret-'+id]=true;save();return region(id,...d.spawn,'You discovered '+d.name+'!',true);
}
function exitSecret(){
 const d=SECRET_AREAS[s.area];if(d)return region(d.parent,...d.returnAt,'',true);
}
function buildSecretArea(area){
 borders(T.rock);rect(1,1,W-2,H-2,T.rock);
 const ground=area==='grotto'||area==='willowHollow'?T.grass:T.stone;
 rect(4,3,26,20,ground);rect(15,22,4,3,T.path);put(17,25,T.door);
 if(area==='grotto'){rect(7,5,8,4,T.tall);rect(21,10,6,7,T.tall);rect(5,12,6,4,T.water);rect(15,5,4,17,T.path)}
 if(area==='willowHollow'){rect(5,5,8,7,T.water);rect(21,7,6,8,T.flower);rect(14,4,5,19,T.path);rect(19,7,5,3,T.path);for(const [x,y] of [[6,17],[9,15],[23,17],[26,5]])put(x,y,T.tree)}
 if(area==='ruins'){
  rect(4,11,26,1,T.rock);rect(15,11,5,1,T.path);
  rect(15,12,5,10,T.path);rect(15,3,5,8,T.path);
 }
 if(area==='cavern'){rect(7,8,5,7,T.water);rect(21,14,5,4,T.rock);rect(15,4,5,18,T.path)}
 if(['coastalNook','marshHideaway','springCavern','snowShelter'].includes(area)){rect(5,5,8,7,T.water);rect(15,4,5,19,T.path);rect(19,7,6,3,T.path);if(area==='marshHideaway')rect(22,12,6,7,T.tall);}
 if(area==='mountainAlcove'){rect(7,6,5,6,T.rock);rect(21,14,5,4,T.rock);rect(15,4,5,19,T.path);}
 if(area==='oldArchive'){rect(4,11,26,1,T.rock);rect(15,11,5,1,T.path);rect(15,12,5,10,T.path);}
}
function prepareExplorationGeometry(){
 for(const d of Object.values(SECRET_AREAS))if(d.parent===s.area){
  put(...d.entrance,T.path);put(...d.returnAt,T.path);
  if(d.parent==='cave'){rect(16,6,3,8,T.stone);put(...d.returnAt,T.path)}
 }
 for(const o of EXPLORATION_OBJECTS)if(o.area===s.area)put(o.x,o.y,T.path);
 for(const o of EXPLORATION_SITES)if(o.area===s.area&&o.id.startsWith('regional-'))put(o.x,o.y,T.path);
}
function drawExtraExploration(ox,oy){
 for(const [id,d] of Object.entries(SECRET_AREAS))if(d.parent===s.area){
  const x=d.entrance[0]*S-ox,y=d.entrance[1]*S-oy;
  ctx.fillStyle='#344a39';ctx.fillRect(x+3,y+4,26,26);ctx.fillStyle='#142822';ctx.fillRect(x+8,y+10,16,20);
  ctx.fillStyle='#82937a';ctx.fillRect(x+4,y+4,24,5);
  if(s.discoveries?.['secret-'+id]){ctx.fillStyle='#e6cc80';ctx.fillRect(x+12,y+3,8,2)}
 }
 for(const o of EXPLORATION_OBJECTS)if(o.area===s.area){
  const x=o.x*S-ox,y=o.y*S-oy;
  if(o.kind==='quest'&&o.id==='quest-lost-critter'){
   if(s.sideQuests?.[o.quest]?.status!=='active'||s.sideQuests[o.quest].objectDone)continue;
   ctx.fillStyle='#563b36';ctx.beginPath();ctx.ellipse(x+16,y+22,11,5,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#d8b77b';ctx.beginPath();ctx.ellipse(x+16,y+16,9,10,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#4b3835';ctx.fillRect(x+11,y+13,2,3);ctx.fillRect(x+19,y+13,2,3);continue;
  }
  if(o.kind==='rune'||o.kind==='archive-rune'){
   const lit=o.kind==='archive-rune'?(s.puzzles?.archiveOpened||s.puzzles?.archiveSequence?.includes(o.rune)):s.puzzles?.ruinsOpened||s.puzzles?.ruinsSequence?.includes(o.rune);
   ctx.fillStyle=lit?'#c8ba70':'#53605a';ctx.fillRect(x+6,y+6,20,22);
   ctx.fillStyle=lit?'#fff3a6':'#b5c3ae';ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillText({sun:'Sun',water:'≈',stone:'◇'}[o.rune],x+16,y+22);ctx.textAlign='left';
  }else{
   const art=o.art||(o.kind==='quest'&&o.id.startsWith('regional-')?'outdoor-signpost-1-120':o.kind==='sign'?'ruin-inscription':o.kind==='chest'?interactivePropArt(o.id,'wooden-chest',!!s.discoveries?.[o.id]):o.id==='r2-stump-cache'?'tree-stump':'rubble-02');
   if(!drawUploadedFit(art,x+2,y+2,S-4,S-4)){ctx.fillStyle='#75634e';ctx.fillRect(x+7,y+10,18,17);ctx.fillStyle='#b39a70';ctx.fillRect(x+7,y+10,18,4)}
   if(o.kind==='chest'&&!s.discoveries?.[o.id]){ctx.fillStyle='#e7cb78';ctx.fillRect(x+14,y+15,4,4)}
  }
 }
 if((s.area==='ruins'&&!s.puzzles?.ruinsOpened)||(s.area==='oldArchive'&&!s.puzzles?.archiveOpened))for(let x=15;x<=19;x++){ctx.fillStyle='#6b756b';ctx.fillRect(x*S-ox,11*S-oy,S,S);ctx.strokeStyle='#3c4a42';ctx.strokeRect(x*S-ox+1,11*S-oy+1,S-2,S-2)}
}
function explorationSiteAt(area,x,y){return EXPLORATION_SITES.find(o=>o.area===area&&o.x===x&&o.y===y)}
function discoverExplorationSite(o){
 if(!o||s.discoveries?.[o.id])return false;
 s.discoveries=s.discoveries||{};s.discoveries[o.id]=true;
 const messages=[o.title+'.',o.text];
 if(o.reward){s.inventory[o.reward]=(s.inventory[o.reward]||0)+(o.quantity||1);messages.push('Found '+o.reward+' ×'+(o.quantity||1)+'!')}
 if(o.credits){s.money+=o.credits;messages.push('Found '+o.credits+' money!')}
 save();notifyWorld(messages);return true;
}
// Detail art is bounded by existing geometry; no new blockers or discoveries.
function routeSiteArt(kind){
 return {sign:'outdoor-signpost-1-120',notice:'outdoor-noticeboard-1-116',shrine:'outdoor-shrine-3-221',satchel:'outdoor-sack-1-155',chest:'crate'}[kind]||null;
}
function explorationGroundArt(id){
 return {'regional-coastRoute':'outdoor-rock-1-058','regional-marshRoute':'outdoor-rock-2-084','regional-canyonRoute':'stone-circle','regional-volcanicRoute':'stone-circle','regional-ashPass':'outdoor-rock-3-073','regional-snowRoute':'outdoor-rock-1-058','regional-ancientRoute':'ruin-paving','regional-victoryRoad':'stone-circle','exp-bamboo':'pebbles','exp-forest':'ruin-paving','exp-foothills':'stone-circle','exp-cave':'rubble-01','exp-garden':'ruin-inscription'}[id]||null;
}
function environmentalRockArt(area,x,y){
 const seed=naturalSeed(x,y);
 if(area==='cave')return ['stalagmite-01','stalagmite-02','rubble-01','rubble-02','stalactite-01','stalactite-02'][seed%6];
 if(area==='forest'&&seed%7===0)return ['ruin-column-broken','ruin-column-base','ruin-wall-01'][seed%3];
 if(area==='route3'&&seed%11===0)return 'rubble-02';
 return null;
}
function drawEnvironmentalDetails(ox,oy,w,h){
 const area=s.area;
 if(!['cave','forest','route3'].includes(area))return;
 const x0=Math.max(0,Math.floor(ox/S)),x1=Math.min(W,Math.ceil((ox+w)/S));
 const y0=Math.max(0,Math.floor(oy/S)),y1=Math.min(H,Math.ceil((oy+h)/S));
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  // Only existing solid rock tiles may host upright formations.
  if(tiles[y]?.[x]!==T.rock||npcs.some(p=>p.x===x&&p.y===y)||explorationSiteAt(area,x,y))continue;
  const art=environmentalRockArt(area,x,y);if(art)drawUploadedFit(art,x*S-ox,y*S-oy,S,S);
 }
}
function drawBridgeDeck(x,y,w,ox,oy){
 for(let i=0;i<w;i++)if(tiles[y]?.[x+i]!==T.path)return false;
 if(!uploadedArt('outdoor-bridge-1-098'))return false;
 ctx.save();ctx.beginPath();ctx.rect(x*S-ox,y*S-oy,w*S,S);ctx.clip();
 drawUploadedArt('outdoor-bridge-1-098',x*S-ox,y*S-oy,w*S,S);ctx.restore();return true;
}
function drawExplorationSites(ox,oy){
 drawExtraExploration(ox,oy);
 for(const o of EXPLORATION_SITES){
  if(o.area!==s.area)continue;
  const x=o.x*S+16-ox,y=o.y*S+16-oy;
  const art=explorationGroundArt(o.id);
  if(art)drawUploadedFit(art,x-16,y-16,S,S);
  if(s.discoveries?.[o.id])continue;
  ctx.fillStyle='#12372a';ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffe49a';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#fff1a0';ctx.font='bold 17px system-ui';ctx.textAlign='center';
  ctx.fillText('✦',x,y+6);ctx.textAlign='left';
 }
}
let route1Blocked=new Set();
function route1SiteAt(x,y){return s.area==='route1'?ROUTE1_SITES.find(o=>o.x===x&&o.y===y):null}
function inspectRoute1Site(o){
 if(o.kind==='chest'&&!s.discoveries?.[o.id])startPropAnimation(o.id,'supply-crate');
 if(o.reward){
  s.discoveries=s.discoveries||{};
  if(s.discoveries[o.id])return notifyWorld(['The '+o.title.toLowerCase()+' is empty.']);
  s.discoveries[o.id]=true;s.inventory[o.reward]=(s.inventory[o.reward]||0)+1;
  save();return notifyWorld([o.text[0],'You found '+o.reward+' ×1! It was added to your inventory.']);
 }
 return notifyWorld(o.text);
}

// Match the drawn building rectangle, not the wider legacy tile footprint.
function buildingSceneryReserved(area,x,y){
 const buildings=area==='village'?VILLAGE_HOUSES:TOWN_EXTERIORS[area]||[];
 return buildings.some(h=>x>=h.x-1&&x<h.x+h.w+1&&y>=h.y-3&&y<h.y+h.h+2);
}
function clearBuildingScenery(){
 if(!['village','town','garden'].includes(s.area)&&!SETTLEMENT_PLANS[s.area])return;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  if(!buildingSceneryReserved(s.area,x,y))continue;
  villageObstacles.delete(key(x,y));
  if([T.tree,T.rock,T.hedge,T.tall,T.flower,T.rice].includes(tiles[y][x])){
   put(x,y,T.grass);villageObstacles.delete(key(x,y));
  }
 }
}
function buildingBlocksTile(h,x,y,area){
 if(SETTLEMENT_PLANS[area])return x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h+2&&!(x===h.door&&y===h.y+h.h+1);
 const b=h.art||area==='village'?exteriorRect(h):{x:h.x,y:h.y,w:h.w,h:h.h+2,door:h.door??h.x+Math.floor(h.w/2)};
 const center=x+.5;
 if(center<b.x||center>=b.x+b.w||y<=h.y)return false;
 if(y===h.y+h.h+1&&x===b.door&&area==='village')return false;
 return y<h.y+h.h+2;
}
const SADDLE_NAME='Saddle',SADDLE_PRICE=300;
function waterMount(state=s){return state?.party?.find(p=>!isEgg(p)&&defendTypes(p).includes('Water'))||null}
function ownsSaddle(state=s){return (state?.inventory?.[SADDLE_NAME]||0)>0}
function canSwim(state=s){return !!(state?.introComplete&&ownsSaddle(state)&&waterMount(state))}
function swimmableWater(area,t){return t===T.water&&!!(OUTDOOR_GRID[area]||editorLandSlot(area))&&!isVolcanicDistrict(area)&&area!=='ashPass'}
function playerWaterPassable(area,t,state=s){return swimmableWater(area,t)&&canSwim(state)}
function swimmingNow(){if(hoshinoActive()){const nav=hoshinoRuntime.nav,p=nav.position(),t=nav.tile(p.x,p.y);return canSwim()&&(t==='water'||t?.terrain==='water'&&!t.overlay);}return !!s&&playerWaterPassable(s.area,tiles?.[s.y]?.[s.x])}
 let playerInteractionUntil=0;
 function markPlayerInteraction(){playerInteractionUntil=performance.now()+220;}
 function drawPlayerTravel(x,y,frame,moving=false,hop=false,lift=0){const now=performance.now(),water=swimmingNow(),reduced=reducedWorldMotion();const pose=window.CRITTERS_PLAYER_STYLES.animationFor({moving,mode:s.movementMode,phase:frame,water,interacting:now<playerInteractionUntil,hop,reduced,now});if(!water){actorVisuals.shadow(ctx,x,y+lift,lift);return sprite(s.gender,x,y,s.face,pose.phase,1.25,pose.animation);}const p=waterMount(),bob=reduced?0:Math.sin(now/180)*1.7,base=y+bob;ctx.save();ctx.strokeStyle='rgba(212,245,250,.78)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,base-2,19,5,0,0,Math.PI*2);ctx.stroke();const im=pastureImage(p);if(im){const k=35/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;ctx.drawImage(im,x-w/2,base-h+3,w,h)}else{ctx.fillStyle='#387f9b';ctx.beginPath();ctx.ellipse(x,base-7,15,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#86c8d7';ctx.beginPath();ctx.ellipse(x,base-9,10,5,0,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#8c6749';ctx.fillRect(x-6,base-15,12,4);ctx.restore();sprite(s.gender,x,base-14,s.face,pose.phase,1.05,pose.animation)}
function purchaseSaddle(state=s){if(!state||ownsSaddle(state)||!Number.isFinite(state.money)||state.money<SADDLE_PRICE)return false;state.inventory=state.inventory||{};state.money-=SADDLE_PRICE;state.inventory[SADDLE_NAME]=1;return true}
function solidAt(x,y,player=false,previewSwim=false){
 if(x<0||y<0||x>=W||y>=H)return true;
 if(editorPlacedAt(s.area,x,y,true))return true;
 const buildings=s.area==='village'?VILLAGE_HOUSES:TOWN_EXTERIORS[s.area]||[];
 if(SETTLEMENT_PLANS[s.area]&&settlementPublicProps(s.area).some(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h))return true;
 const house=buildings.find(h=>x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h+2);
 if(house)return buildingBlocksTile(house,x,y,s.area);
 if(s.area==='village'&&villageObstacles.has(key(x,y)))return true;
 if(isInterior(s.area)&&(interiorBlocked.has(key(x,y))||y<4))return true;
 if(s.area==='route1'&&route1Blocked.has(key(x,y)))return true;
 if(explorationBlocked(s.area,x,y))return true;
 if(yardFootprint(s.area).solid.has(key(x,y)))return true;
 return terrainSolid(tiles[y][x])&&!(player&&playerWaterPassable(s.area,tiles[y][x]))&&!(previewSwim&&swimmableWater(s.area,tiles[y][x]));
}
// Visual-only movement: collision, saves, encounters, and interactions remain on the existing grid.
let visual={x:0,y:0,fromX:0,fromY:0,toX:0,toY:0,start:0,duration:130,ready:false};
function snapVisual(){if(!s)return;gaitDistance=0;visual={x:s.x,y:s.y,fromX:s.x,fromY:s.y,toX:s.x,toY:s.y,start:performance.now(),duration:130,ready:true}}
function updateVisual(now=performance.now()){
 if(!s)return;
 if(!visual.ready){snapVisual();return}
 const t=Math.min(1,Math.max(0,(now-visual.start)/visual.duration));
 // Linear interpolation produces a constant walking speed without slow-down at each tile.
 const x=visual.fromX+(visual.toX-visual.fromX)*t,y=visual.fromY+(visual.toY-visual.fromY)*t;
 gaitDistance+=Math.hypot(x-visual.x,y-visual.y);
 visual.x=x;visual.y=y;
}
// Run is the original movement pace; Walk takes longer between grid steps.
const movementStepInterval=()=>s?.movementMode==='walk'?235:135;
const movementStepDuration=()=>movementStepInterval();
// Advance the gait by actual distance travelled, not keyboard state or wall-clock time.
let gaitDistance=0;
function playerGaitFrame(){
 const moving=Math.abs(visual.x-visual.toX)+Math.abs(visual.y-visual.toY)>.001;
 if(!moving)return 0;
 const cycle=s?.movementMode==='walk'?2:2.5;
 return [0,1,2,3][Math.floor(gaitDistance/cycle*4)%4];
}
function syncMovementToggle(){ /* Movement mode is intentionally hidden in the overworld. */ }
function toggleMovementMode(){
 if(!s||screen!=='game'||modal||trainerApproachLocked())return;
 s.movementMode=s.movementMode==='walk'?'run':'walk';
 syncMovementToggle();save();
}
function beginStep(x,y){
 watchLastStep=performance.now();setWatchHUDMoving(true);
 updateVisual();visual.fromX=visual.x;visual.fromY=visual.y;
 visual.toX=x;visual.toY=y;visual.start=performance.now();
 visual.duration=movementStepDuration();visual.hop=false;
}

const read=()=>{try{return JSON.parse(localStorage.getItem('critters-v1'))}catch{return null}};
function backUpLegacySaveBeforeMigration(){
 // Immutable recovery copy before any v56+ ID migration/autosave.
 const key='critters-v1-before-species-id-migration';
 try{
  if(localStorage.getItem(key))return;
  const raw=localStorage.getItem('critters-v1');
  if(!raw)return;
  const existing=JSON.parse(raw);
  if(existing&&existing.speciesIdSchema!==2)localStorage.setItem(key,raw);
 }catch(err){console.warn('Could not back up pre-migration save',err)}
}
function backUpStatSaveBeforeMigration(storage=localStorage){
 const key='critters-v1-before-stat-migration';
 try{
  const raw=storage.getItem('critters-v1');
  if(!raw||JSON.parse(raw)?.statSchema===2||storage.getItem(key))return true;
  storage.setItem(key,raw);return storage.getItem(key)===raw;
 }catch(err){console.warn('Could not back up pre-stat save',err);return false;}
}
let saveWarningShown=false;
function save(){if(!s||!speciesDataReady||!moveDataReady)return false;try{if(hoshinoActive())hoshinoRuntime.atlas.record(s);normalizeStoryState(s);window.CRITTERS_PLAYER_STYLES.normalizeAppearance(s);s.version=4;s.statSchema=STAT_FORMULA_VERSION;if(playtestSession)return true;localStorage.setItem('critters-v1',JSON.stringify(s));$('continue').hidden=false;saveWarningShown=false;return true}catch(err){console.warn('Save unavailable',err);if(!saveWarningShown&&screen==='game'){saveWarningShown=true;notifyWorld('Save unavailable. Check browser storage before leaving the game.')}return false}}
function show(page){lastHoshinoCamera=null;playerInteractionUntil=0;if(page==='title'&&playtestSession){finishPlaytest();return}finishWatchGesture(false);watchLastStep=-Infinity;watchLayoutKey='';setWatchHUDMoving(false);cancelTrainerApproach();clearWorldNarrator();releaseMovement();if(page==='title'){outdoorChunks.clear();pastureActors.clear();}document.querySelectorAll('.screen').forEach(p=>p.classList.toggle('show',p.id===page));screen=page;if(page==='game'){resetOutdoorCamera();snapVisual();resizeGameCanvas();syncMovementToggle()}}

// Editable Critter moves and species: authored in data/moves.json and data/critters.json.
// Missing/retired IDs fall back to safe basic moves instead of breaking old saves.
const PARTY_LIMIT=8;
const MAX_CRITTER_LEVEL=100;
// Critter IDs are the authoritative Index numbers, not a separate display field.
const STARTER_SPECIES_IDS={Water:'cr-001-starter-water-1',Rock:'cr-004-starter-rock-1',Electric:'cr-007-starter-electric-1'};
const starterSpeciesId=type=>STARTER_SPECIES_IDS[type]||type;
const critterIndexNumber=species=>{const match=/^cr-(\d{3})-/.exec(species?.speciesId||'');return match?Number(match[1]):9999};
function migrateSpeciesIds(){
 if(!s||!speciesRegistry.size)return;
 const alias=new Map();
 for(const sp of speciesRegistry.values())if(sp.legacySpeciesId&&sp.legacySpeciesId!==sp.speciesId)alias.set(sp.legacySpeciesId,sp.speciesId);
 const translate=id=>speciesRegistry.has(id)?id:(alias.get(id)||id);
 const moveRecord=p=>{
  if(!p||typeof p!=='object')return;
  if(p.speciesId)p.speciesId=translate(p.speciesId);
  for(const e of p.evolutionHistory||[]){if(e.from)e.from=translate(e.from);if(e.to)e.to=translate(e.to)}
 };
 for(const p of [...(s.party||[]),...(s.storage||[]),...(s.homestead?.pairs||[]).flatMap(q=>[...(q?.parents||[]),...(q?.egg?.parents||[])])])moveRecord(p);
 // Never guess a legacy starter from party position, type, or level.
 // Same-type wild catches may be in any party slot or Home storage.
 // Only explicit provenance written when the starter was chosen is trustworthy.
 for(const p of [...(s.party||[]),...(s.storage||[])])
  if(!p.speciesId&&p.starterOrigin===true&&s.starter&&p.type===s.starter)
   p.speciesId=starterSpeciesId(s.starter);
 for(const pair of s.homestead?.pairs||[]){if(!pair)continue;pair.speciesId=translate(pair.speciesId);if(pair.egg){moveRecord(pair.egg);for(const p of pair.egg.parents||[])moveRecord(p)}}
 for(const e of [...(s.homestead?.incubators||[]),...[...(s.party||[]),...(s.storage||[])].filter(isEgg).map(p=>p.egg)]){if(!e)continue;moveRecord(e);for(const p of e.parents||[])moveRecord(p)}
 for(const p of s.captureLog||[])moveRecord(p);
 if(s.collection&&typeof s.collection==='object'){
  for(const field of ['seen','caught']){
   const entries=s.collection[field];if(!entries||typeof entries!=='object')continue;
   for(const [oldId,value] of Object.entries(entries)){
    const id=translate(oldId);if(id===oldId)continue;
    // Keep existing discovery history when a migrated key collides with an already-new key.
    if(!entries[id])entries[id]=value;
    delete entries[oldId];
   }
  }
  for(const item of Object.values(s.collection.caught||{}))if(item?.evolvedFrom)item.evolvedFrom=translate(item.evolvedFrom);
 }
 if(s.evolutionNews)for(const e of s.evolutionNews){if(e.fromId)e.fromId=translate(e.fromId);if(e.toId)e.toId=translate(e.toId)}
 s.speciesIdSchema=2;
}
const moveRegistry=new Map(),speciesRegistry=new Map();
// Phase 17.5: Gen III type-based damage classes, including the original
// Critters types. Status is independent of type; Typeless never gains STAB.
const TYPE_DAMAGE_CATEGORY=Object.freeze({"Normal":"physical","Fighting":"physical","Flying":"physical","Venom":"physical","Ground":"physical","Rock":"physical","Ghost":"physical","Steel":"physical","Beast":"physical","Typeless":"physical","Fire":"special","Water":"special","Grass":"special","Electric":"special","Psychic":"special","Ice":"special","Dragon":"special","Shadow":"special","Primordial":"special"});
function damageCategory(move){
 if(move?.category==='status')return 'status';
 return Object.hasOwn(TYPE_DAMAGE_CATEGORY,move?.type)?TYPE_DAMAGE_CATEGORY[move.type]:null;
}
function registerClassifiedMove(move){
 const category=damageCategory(move);if(!category)return false;
 moveRegistry.set(move.id,{...move,category});return true;
}
const moveFallbacks=[
 {id:'opening-flick',name:'Opening Flick',type:'Typeless',category:'physical',power:30,accuracy:100,pp:35,target:'enemy',priority:1},
 {id:'brace-up',name:'Brace Up',type:'Typeless',category:'status',power:0,accuracy:100,pp:20,target:'self',priority:0,effect:{id:'raise_stat',stat:'defense',stages:1,chance:100}}
];
moveFallbacks.forEach(registerClassifiedMove);
let moveDataReady=false,speciesDataReady=false;
const moveSlug=v=>String(v||'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const isKnownType=t=>Object.prototype.hasOwnProperty.call(strengths,t);
const defaultMoveIds=(type,level)=>{
 const options=[...moveRegistry.values()].filter(m=>m.type===type&&!m.exclusive&&m.requiredLevelGuide<=level&&m.target==='enemy'&&m.power>0&&damageCategory(m)!=='status'&&m.id!=='opening-flick').sort((a,b)=>a.requiredLevelGuide-b.requiredLevelGuide);
 const ids=['opening-flick'];if(options.length)ids.push(options[0].id);if(level>=5&&options.length>1)ids.push(options[1].id);
 if(level>=9)ids.push('brace-up');
 return [...new Set(ids)].slice(0,4);
};
function validMove(id){return moveRegistry.get(id)||null}
function speciesFor(p){return p?.speciesId?speciesRegistry.get(p.speciesId):null}
// Render only approved local sprite paths. Legacy/non-art Critters retain their type icons.
function completeCritterArt(art){
 const valid=p=>typeof p==='string'&&/^assets\/critters\/[a-z0-9/_-]+\.png$/.test(p);
 const pair=v=>v&&valid(v.spritePath)&&valid(v.rearSpritePath);
 return art?.status==='ready'&&!!pair(art)&&Object.values(art.genderVariants||{}).every(pair);
}
function critterSpritePath(p){
 const spec=p?.art?p:speciesFor(p);
 const art=spec?.art;
 const variant=p?.gender&&art?.genderVariants?.[p.gender];
 const path=completeCritterArt(art)?(variant?.spritePath||art.spritePath):null;
 return typeof path==='string'&&/^assets\/critters\/[a-z0-9/_-]+\.png$/.test(path)?path:null;
}
function critterSpriteTag(p,cssClass){
 const path=critterSpritePath(p);
 return path?'<img class="'+cssClass+'" src="'+escapeHtml(path)+'" alt="'+escapeHtml(p?.name||speciesFor(p)?.name||'Critter')+'" decoding="async">':'';
}
function registeredLearnset(spec){
 return Array.isArray(spec?.levelUp)?spec.levelUp.filter(q=>Number.isInteger(q.level)&&q.level>=1&&q.level<=100&&typeof q.moveId==='string').sort((a,b)=>a.level-b.level):[];
}
// An offspring inherits at most one future level-up move from its base species.
function inheritableMove(id){
 const m=validMove(id);return !!m&&!id.startsWith('starter-')&&!['Dragon','Primordial','Beast'].includes(m.type)&&!m.exclusive&&!m.legendary&&!/signature|legendary|exclusive/i.test(m.description||'');
}
function eggMoveCandidates(e){
 const sp=speciesRegistry.get(e?.speciesId);
 if(!sp||breedingLegendary(sp))return [];
 const future=new Set(registeredLearnset(sp).filter(q=>q.level>1&&inheritableMove(q.moveId)).map(q=>q.moveId));
 const atOne=new Set(registeredLearnset(sp).filter(q=>q.level===1).map(q=>q.moveId));
 return [...new Set((e.parents||[]).flatMap(p=>Array.isArray(p?.moves)?p.moves:[]))].filter(id=>future.has(id)&&!atOne.has(id)).sort();
}
function normalizeEggMove(e,rng=Math.random){
 if(!moveDataReady||!speciesDataReady)return e.inheritedMoveId||null;
 if(Object.prototype.hasOwnProperty.call(e,'inheritedMoveId'))return e.inheritedMoveId;
 const choices=eggMoveCandidates(e);
 e.inheritedMoveId=choices.length?choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))]:null;
 return e.inheritedMoveId;
}
function inheritedMoveFor(p){
 const id=p?.inheritedMoveId;
 return inheritableMove(id)&&id?id:null;
}
function moveAllowedFor(p,move){
 if(!move)return false;
 if(!move.exclusive)return true;
 return Array.isArray(move.exclusiveSpeciesIds)&&move.exclusiveSpeciesIds.includes(p?.speciesId)&&p.level>=(move.signatureMinLevel||1);
}
function learnedSignature(p){
 const id=speciesFor(p)?.signatureMoveId,move=validMove(id);
 return move?.signature&&moveAllowedFor(p,move)&&registeredLearnset(speciesFor(p)).some(e=>e.moveId===id&&e.level<=p.level)?id:null;
}
function keepInheritedMove(p,ids){
 const unique=[...new Set(ids)].filter(id=>moveAllowedFor(p,validMove(id)));
 const authored=opponentLoadouts.has(p);
 const inherited=authored?null:inheritedMoveFor(p),signature=authored?null:learnedSignature(p);
 const reserved=[...new Set([signature,inherited].filter(id=>id&&moveAllowedFor(p,validMove(id))))];
 if(authored)return unique.slice(-4);
 const chosen=[...reserved],spec=speciesFor(p),latest=[...unique].reverse();
 const attack=id=>{const m=validMove(id);return m?.target==='enemy'&&m.category!=='status'&&m.power>0;};
 // Keep learned damage for each current type ahead of filling the remaining
 // slots with recent moves. Signatures and inherited moves retain priority.
 for(const type of spec?.types||[p.type]){
  if(chosen.length>=4||chosen.some(id=>attack(id)&&validMove(id).type===type))continue;
  const id=latest.find(id=>!chosen.includes(id)&&attack(id)&&validMove(id).type===type);
  if(id)chosen.push(id);
 }
 if(chosen.length<4&&!chosen.some(attack)){
  const id=latest.find(attack);if(id&&!chosen.includes(id))chosen.push(id);
 }
 for(const id of latest)if(chosen.length<4&&!chosen.includes(id))chosen.push(id);
 return [...unique.filter(id=>chosen.includes(id)&&!reserved.includes(id)),...reserved];
}
function inheritedMoveHTML(p){
 const id=inheritedMoveFor(p);return id?'<div class="watchPartyMeta">Inherited move: '+escapeHtml(validMove(id).name)+'</div>':'';
}
// Authored opponent loadouts are battle-local, never a modification of player learnsets.
const opponentLoadouts=new WeakMap();
function legalLearnedMoves(p){
 const authored=opponentLoadouts.get(p);if(authored?.length)return authored.filter(id=>moveAllowedFor(p,validMove(id)));
 const species=speciesFor(p),list=registeredLearnset(species).filter(e=>e.level<=p.level&&moveAllowedFor(p,validMove(e.moveId))).map(e=>e.moveId);
 if(species&&list.length)return [...new Set(list)];
 return defaultMoveIds(p.type,p.level);
}
// Phase 17.9: old display labels may differ from permanent move IDs.
const LEGACY_MOVE_LABELS=Object.freeze({'thunder-wave':'nerve-jolt','confuse-ray':'confound','quick-attack':'quick-nudge','double-team':'sidestep'});
function savedMoveId(value){
 if(typeof value!=='string')return null;
 if(validMove(value))return value;
 const key=moveSlug(value);
 if(validMove(key))return key;
 if(Object.hasOwn(LEGACY_MOVE_LABELS,key)&&validMove(LEGACY_MOVE_LABELS[key]))return LEGACY_MOVE_LABELS[key];
 const matches=[...moveRegistry.values()].filter(m=>moveSlug(m.name)===key);
 return matches.length===1?matches[0].id:null;
}
function savedMovePP(p){
 const previous=p?.movePP,result=new Map();
 if(!previous||typeof previous!=='object'||Array.isArray(previous))return result;
 for(const [key,value] of Object.entries(previous)){
  if(!Number.isFinite(value))continue;
  const id=savedMoveId(key);if(!id)continue;
  const pp=Math.max(0,Math.min(validMove(id).pp,Math.floor(value)));
  if(key===id||!Number.isFinite(previous[id]))result.set(id,key===id?pp:Math.min(result.get(id)??pp,pp));
 }
 return result;
}
function normalizeMoves(p){
 if(!p||isEgg(p))return p;
 if((!moveDataReady||(p.speciesId&&!speciesDataReady))&&((Array.isArray(p.moves)&&p.moves.length)||Object.keys(p.movePP||{}).length))return p;
 const current=Array.isArray(p.moves)?p.moves:[];
 const mapped=current.map(savedMoveId).filter(Boolean);
 const target=legalLearnedMoves(p);
 // Species learnsets are authoritative on registration; upgrades won't erase equipped
 // valid moves except when the four-slot capacity is exceeded.
 let ids=keepInheritedMove(p,speciesFor(p)?target:[...new Set([...mapped,...target])]);
 if(!ids.length)ids=['opening-flick'];
 if(!ids.some(id=>{const m=validMove(id);return m?.target==='enemy'&&m.category!=='status'&&m.power>0})){const inherited=inheritedMoveFor(p);ids=inherited?['opening-flick',...ids.filter(id=>id!=='opening-flick'&&id!==inherited).slice(-2),inherited]:['opening-flick',...ids.filter(id=>id!=='opening-flick')].slice(0,4)}
 const prevPP=savedMovePP(p);
 p.moves=ids;
 p.movePP=Object.fromEntries(ids.map(id=>[id,prevPP.get(id)??(validMove(id)?.pp||35)]));
 normalizeMajorStatus(p);
 return p;
}
function gainLevelMoves(p){
 const spec=speciesFor(p);
 const options=registeredLearnset(spec).filter(e=>e.level===p.level&&moveAllowedFor(p,validMove(e.moveId)));
 const learned=options.filter(e=>!(p.moves||[]).includes(e.moveId)).map(e=>validMove(e.moveId).name);
 normalizeMoves(p);
 return learned;
}
function getMove(p,id){
 const move=validMove(id);
 if(move)return move;
 return moveFallbacks[0];
}
function refillMovePP(p){if(!p||isEgg(p))return;normalizeMoves(p);for(const id of p.moves)p.movePP[id]=getMove(p,id).pp}
async function loadCritterMoveData(){
 try{
  const res=await fetch('data/moves.json?v=2.76-spread-combat',{cache:'no-store'});
  if(!res.ok)throw Error('moves HTTP '+res.status);
  const data=await res.json();
  if(!Array.isArray(data.moves)||data.moves.length<315)throw Error('move catalog missing moves');
  for(const m of data.moves)if(m?.id&&typeof m.name==='string'&&typeof m.type==='string'&&Number.isFinite(m.pp)&&m.pp>0&&['physical','special','status'].includes(m.category))registerClassifiedMove(m);
  if(moveRegistry.size<315)throw Error('Incomplete move catalog');
  for(const m of EMERALD_WEATHER_MOVES)registerClassifiedMove(m);
  moveDataReady=true;
 }catch(err){moveDataReady=false;console.warn('Critter move database unavailable',err)}
 try{
  const res=await fetch('data/critters.json?v=2.74-tufto-family',{cache:'no-store'});
  if(!res.ok)throw Error('species HTTP '+res.status);
  const data=await res.json();
  const validated=validateActiveStatCatalog(data);
  if(!validated)throw Error('Invalid or stale scaled species catalog');
  speciesRegistry.clear();
  for(const sp of validated){
   if(sp.art?.status==='ready'&&!completeCritterArt(sp.art))sp.art={...sp.art,status:'awaiting-upload'};
   speciesRegistry.set(sp.speciesId,sp);
  }
  speciesDataReady=true;
 }catch(err){speciesDataReady=false;console.warn('Critter species registry unavailable',err)}
 if(s&&speciesDataReady&&moveDataReady){migrateSpeciesIds();for(const p of [...s.party,...s.storage]){if(isEgg(p))continue;refreshSpeciesMetadata(p);normalizeMoves(p)}migrateHomestead();migrateCollection();save();if(indexTab==='encyclopedia'&&encyclopediaSection==='critters'&&screen==='game'&&!battle)renderIndex()}
 if(battle&&speciesDataReady&&moveDataReady){for(const p of battle.enemies)normalizeMoves(p);if(battle.phase==='choose')renderBattle('Move library loaded. Choose your team’s actions.')}
 return speciesDataReady&&moveDataReady;
}

function speciesGenderRatio(sp){
 if(breedingLegendary(sp)||sp?.genderRatio?.malePercent===null)return null;
 const n=sp?.genderRatio?.malePercent;return Number.isFinite(n)?Math.max(0,Math.min(100,n)):50;
}
function rollSpeciesGender(sp,rng=Math.random){const ratio=speciesGenderRatio(sp);return ratio===null?'genderless':rng()*100<ratio?'male':'female'}
function normalizeCritterGender(p){
 if(!p||isEgg(p))return p;
 const sp=speciesFor(p);
 if(sp&&speciesGenderRatio(sp)===null)p.gender='genderless';
 else if(!['male','female'].includes(p.gender)&&!(p.gender==='genderless'&&!sp)){
  // A legacy save may load before the species catalog. Defer its first roll.
  if(p.speciesId&&!sp&&!speciesDataReady)return p;
  p.gender=rollSpeciesGender(sp);
 }
 return p;
}
function normalizeEggGender(e){
 const sp=speciesRegistry.get(e.speciesId);
 if(!sp)return e.gender;
 if(speciesGenderRatio(sp)===null)e.gender='genderless';
 else if(!['male','female'].includes(e.gender))e.gender=rollSpeciesGender(sp);
 return e.gender;
}
function critterGenderLabel(p){return p?.gender==='male'?' · Male':p?.gender==='female'?' · Female':p?.gender==='genderless'?' · Genderless':'';}
function critter(type,level=5){
 level=Math.min(MAX_CRITTER_LEVEL,Math.max(1,Math.floor(Number(level)||1)));
 const spec=speciesRegistry.get(type);
 const starterType=Object.entries(STARTER_SPECIES_IDS).find(([,id])=>id===type)?.[0];
 const primary=spec?.types?.[0]||starterType||type;
 const hp=spec?.baseStats?.hp?Math.max(1,spec.baseStats.hp+(level-1)*4):20+level*4;
 const p={type:primary,types:spec?.types||[primary],speciesId:spec?.speciesId||(starterType?type:null),name:spec?.name||(starterType?starterType+' Starter':primary),baseStats:spec?.baseStats||null,level,hp,maxHp:hp,xp:0,xpSchema:1,status:'',moves:[],movePP:{},nature:rollNature(),individualValues:rollIndividualValues(),effortValues:effortValuesFor(null)};
 p.statSchema=STAT_FORMULA_VERSION;
 const created=refreshSpeciesMetadata(p);
 if(STAT_FORMULA_VERSION===2)created.hp=created.maxHp=combatStat(created,'hp');
 return normalizeMoves(created);
}
// Capture energy is a permanent Index subsystem, separate from battle PP and modules.
const BEAM_BATTERIES=Object.freeze([{name:'Standard Battery',capacity:10,price:0},{name:'Extended Battery',capacity:20,price:500},{name:'High-Capacity Battery',capacity:35,price:1500},{name:'Ultra Battery',capacity:50,price:3500}]);
const BEAM_RECHARGE_PRICE=30;
function normalizeBeamBattery(state){
 const old=state.beamBattery;
 const tier=Number.isInteger(old?.tier)?Math.max(0,Math.min(BEAM_BATTERIES.length-1,old.tier)):0;
 const capacity=BEAM_BATTERIES[tier].capacity;
 const charge=Number.isFinite(old?.charge)?Math.max(0,Math.min(capacity,Math.floor(old.charge))):capacity;
 state.beamBattery={tier,charge};return state.beamBattery;
}
function beamStatus(state=s){
 const b=normalizeBeamBattery(state),spec=BEAM_BATTERIES[b.tier];
 return {...b,capacity:spec.capacity,name:spec.name};
}
function consumeBeamCharge(state){
 const b=normalizeBeamBattery(state);if(b.charge<=0)return false;b.charge--;return true;
}
function rechargeBeam(state){
 const b=normalizeBeamBattery(state),cap=BEAM_BATTERIES[b.tier].capacity;
 if(b.charge>=cap||!Number.isFinite(state.money)||state.money<BEAM_RECHARGE_PRICE)return false;
 state.money-=BEAM_RECHARGE_PRICE;b.charge=cap;return true;
}
function upgradeBeam(state,tier){
 const b=normalizeBeamBattery(state),next=BEAM_BATTERIES[tier];
 if(!Number.isInteger(tier)||tier!==b.tier+1||!next||!Number.isFinite(state.money)||state.money<next.price)return false;
 state.money-=next.price;b.tier=tier;b.charge=next.capacity;return true;
}
function beamChargeLabel(){const b=beamStatus();return b.charge+'/'+b.capacity+' charges'}
function beamMeterHTML(){
 const b=beamStatus();return '<div class="watchSelectionStats">Capture Beam · '+b.charge+' / '+b.capacity+' charges</div><div class="watchMeter" role="meter" aria-label="Capture Beam charge" aria-valuemin="0" aria-valuemax="'+b.capacity+'" aria-valuenow="'+b.charge+'"><div style="width:'+(100*b.charge/b.capacity)+'%"></div></div>';
}
function canFireBeam(){return !!(battle?.kind==='wild'&&battle.enemies[0]?.hp>0&&!hiddenCharge('enemy',0)&&beamStatus().charge>0)}
function beamBattleButton(id){
 if(battle.kind!=='wild')return '';
 return '<button type="button" class="btn" id="'+id+'" '+(canFireBeam()?'':'disabled')+'>'+itemIconHTML('capture-beam','system')+'Capture Beam · '+Math.round(captureChance(battle.enemies[0])*100)+'% · '+beamChargeLabel()+'</button>'+(beamStatus().charge===0?'<small>Battery empty. Recharge at a Critter Shop.</small>':'');
}
function beamShopHTML(){
 const b=beamStatus(),next=BEAM_BATTERIES[b.tier+1];
 return '<h3>Capture Beam battery</h3><p>'+itemIconHTML(b.tier,'beam-battery')+b.name+' · '+beamChargeLabel()+'</p>'+beamMeterHTML()+'<div class="options"><button class="btn" id="beamRecharge" '+(b.charge===b.capacity||s.money<BEAM_RECHARGE_PRICE?'disabled':'')+'>Recharge fully — '+BEAM_RECHARGE_PRICE+' ◇</button>'
 +(next?'<button class="btn" id="beamUpgrade" '+(s.money<next.price?'disabled':'')+'>'+itemIconHTML(b.tier+1,'beam-battery')+'Upgrade to '+next.name+' · '+next.capacity+' charges — '+next.price+' ◇</button>':'<p>Maximum battery capacity installed.</p>')+'</div><p class="muted">Every fired capture beam consumes one charge. Upgrades include a full charge.</p>';
}
function migrateBloomBerryInventory(inventory){
 if(Object.hasOwn(inventory,'Growth Capsule')){
  inventory['Bloom Berry']=(inventory['Bloom Berry']||0)+Math.max(0,Number(inventory['Growth Capsule'])||0);
  delete inventory['Growth Capsule'];
 }
}
function migrate(){
 if(!s)return;
 window.CRITTERS_PLAYER_STYLES.normalizeAppearance(s);
 normalizeBeamBattery(s);
 s.movementMode=s.movementMode==='walk'?'walk':'run';
 s.equippedHandItem=equippedHandItem(s);
 // A returning player may click Continue after the catalogs already loaded.
 // Migrate before normalizing party metadata in either loading order.
 if(speciesRegistry.size)migrateSpeciesIds();
 s.area=s.area||'village';
 // A disabled or replaced map may no longer contain a saved construction sector.
 if(editorLandSlot(s.area)&&!OUTDOOR_GRID[s.area]){s.area=s.introComplete?(editorLandAnchor(s.area)||'village'):'village';s.x=17;s.y=13;}
 if(!['village','lab','home','neighbor','route1','town','route2','forest','route3','cave','garden','gym','homestead','homesteadHome','grotto','ruins','cavern','route4','ridge','willowHollow'].includes(s.area)&&!SECRET_AREAS[s.area]&&!TOWN_ROOMS[s.area]&&!OUTDOOR_GRID[s.area])s.area='village';
 ensureMapDiscovery();
 s.x=Number.isFinite(s.x)?s.x:17;s.y=Number.isFinite(s.y)?s.y:16;s.face=['up','down','left','right'].includes(s.face)?s.face:'down';
 if(!Array.isArray(s.party))s.party=s.starter?[critter(starterSpeciesId(s.starter),5)]:[];
 s.party=s.party.map(p=>isEgg(p)?eggPartyEntry(p.egg):normalizeMoves(refreshSpeciesMetadata({...critter(p.speciesId||p.type||'Rock',p.level||5),...p,statSchema:p.statSchema??1,xpSchema:p.xpSchema??0,nature:p.nature??'hardy',individualValues:p.individualValues??null,level:Math.min(MAX_CRITTER_LEVEL,Math.max(1,Math.floor(Number(p.level)||1))),xp:Number(p.level)>=MAX_CRITTER_LEVEL?0:p.xp,maxHp:p.maxHp||36,hp:typeof p.hp==='number'?p.hp:36}))); 
 if(!Array.isArray(s.storage))s.storage=[];s.storage=s.storage.map(p=>isEgg(p)?eggPartyEntry(p.egg):normalizeMoves(refreshSpeciesMetadata({...critter(p.speciesId||p.type||'Grass',p.level||3),...p,statSchema:p.statSchema??1,xpSchema:p.xpSchema??0,nature:p.nature??'hardy',individualValues:p.individualValues??null,level:Math.min(MAX_CRITTER_LEVEL,Math.max(1,Math.floor(Number(p.level)||1))),xp:Number(p.level)>=MAX_CRITTER_LEVEL?0:p.xp})));
 // Preserve excess Critters from older saves instead of silently dropping them.
 if(s.party.length>PARTY_LIMIT)s.storage.push(...s.party.splice(PARTY_LIMIT));
 s.wildStepsSinceEncounter=Number.isInteger(s.wildStepsSinceEncounter)?Math.max(0,Math.min(100,s.wildStepsSinceEncounter)):4;
 s.regionalWildEncounters=s.regionalWildEncounters&&typeof s.regionalWildEncounters==='object'&&!Array.isArray(s.regionalWildEncounters)?s.regionalWildEncounters:{};
 s.captureCount=s.captureCount||0;s.captureLog=Array.isArray(s.captureLog)?s.captureLog.filter(q=>q&&typeof q.type==='string').slice(-80):[];collectionData();s.money=Number.isFinite(s.money)?s.money:250;
 s.editorAnimationEvents=s.editorAnimationEvents&&typeof s.editorAnimationEvents==='object'&&!Array.isArray(s.editorAnimationEvents)?Object.fromEntries(Object.entries(s.editorAnimationEvents).filter(([id,v])=>/^editor-[a-zA-Z0-9-]+$/.test(id)&&v===true)):{};
 s.inventory=s.inventory||{Potion:4,Revive:1};if(ownsSaddle())s.inventory[SADDLE_NAME]=1;else delete s.inventory[SADDLE_NAME];migrateBloomBerryInventory(s.inventory);s.modules=Array.isArray(s.modules)?s.modules:[];s.installed=Array.isArray(s.installed)?s.installed:[];
 s.defeated=s.defeated||{};s.puzzles=s.puzzles||{};normalizeGymProgress(s);normalizeParagonProgress(s);
 migrateHomestead();
 s.rivalPassed=!!s.rivalPassed;s.introComplete=!!s.introComplete;
 s.worldMinutes=Number.isFinite(s.worldMinutes)?((s.worldMinutes%1440)+1440)%1440:8*60;
 s.worldDay=Number.isFinite(s.worldDay)&&s.worldDay>=1?Math.floor(s.worldDay):1;
 s.discoveries=s.discoveries&&typeof s.discoveries==='object'?s.discoveries:{};
 s.sideQuests=s.sideQuests&&typeof s.sideQuests==='object'&&!Array.isArray(s.sideQuests)?s.sideQuests:{};
 s.questCaptureCounts=s.questCaptureCounts&&typeof s.questCaptureCounts==='object'&&!Array.isArray(s.questCaptureCounts)?s.questCaptureCounts:{};
 s.earlyJourney=s.earlyJourney&&typeof s.earlyJourney==='object'&&!Array.isArray(s.earlyJourney)?s.earlyJourney:{};
 normalizeStoryState();
 if(s.area==='eclipseHQ'&&!eclipseHQAvailable(s)){s.area='eclipseSite';s.x=12;s.y=10;}
 normalizeTrainerProgress();ensureHallOfFame(s);
 if(s.captureLog?.some(q=>q.area==='route1'&&q.speciesId))s.earlyJourney.firstCapture=true;
 if(s.collection?.seen&&Object.values(s.collection.seen).some(q=>q&&q.firstArea==='route1'))s.earlyJourney.firstEncounter=true;
 if(s.starter&&!s.rival)s.rival={Rock:'Water',Water:'Electric',Electric:'Rock'}[s.starter];
 s.statSchema=STAT_FORMULA_VERSION;
 const size=outdoorSize(s.area);s.x=Math.max(0,Math.min(size.w-1,Math.floor(s.x)));s.y=Math.max(0,Math.min(size.h-1,Math.floor(s.y)));
}
function put(x,y,t){if(x>=0&&x<W&&y>=0&&y<H)tiles[y][x]=t}
function rect(x,y,w,h,t){for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)put(a,b,t)}
// Live routines are transient, local to the active area, and never written to saves.
// Explicit anchors preserve story roles when actors move.
const EXPANSION_TRAINERS=Object.freeze({"exp-coastRoute-1":{"area":"coastRoute","name":"Coastal Scout","levels":[17,18],"types":["Water","Flying"],"award":90,"patrol":true,"doubles":false},"exp-coastRoute-2":{"area":"coastRoute","name":"Traveling Trainer","levels":[19,20],"types":["Water","Flying"],"award":105,"patrol":false,"doubles":false},"exp-marshRoute-1":{"area":"marshRoute","name":"Wetland Ranger","levels":[20,21],"types":["Venom","Water","Grass"],"award":115,"patrol":true,"doubles":false},"exp-marshRoute-2":{"area":"marshRoute","name":"Traveling Trainer","levels":[22,23],"types":["Venom","Water","Grass"],"award":130,"patrol":false,"doubles":false},"exp-canyonRoute-1":{"area":"canyonRoute","name":"Canyon Hiker","levels":[24,25,26],"types":["Rock","Ground","Steel","Fighting"],"award":140,"patrol":true,"doubles":false},"exp-canyonRoute-2":{"area":"canyonRoute","name":"Traveling Trainer","levels":[26,27,28],"types":["Rock","Ground","Steel","Fighting"],"award":155,"patrol":false,"doubles":true},"exp-volcanicRoute-1":{"area":"volcanicRoute","name":"Trail Surveyor","levels":[28,29,30],"types":["Fire","Ground","Rock"],"award":165,"patrol":true,"doubles":false},"exp-volcanicRoute-2":{"area":"volcanicRoute","name":"Traveling Trainer","levels":[30,31,32],"types":["Fire","Ground","Rock"],"award":180,"patrol":false,"doubles":false},"exp-ashPass-1":{"area":"ashPass","name":"Ash Pass Explorer","levels":[32,33,34],"types":["Fire","Shadow","Steel"],"award":190,"patrol":true,"doubles":false},"exp-ashPass-2":{"area":"ashPass","name":"Traveling Trainer","levels":[34,35,36],"types":["Fire","Shadow","Steel"],"award":205,"patrol":false,"doubles":false},"exp-snowRoute-1":{"area":"snowRoute","name":"Snowfield Guide","levels":[36,37,38,39],"types":["Ice","Steel"],"award":215,"patrol":true,"doubles":false},"exp-snowRoute-2":{"area":"snowRoute","name":"Traveling Trainer","levels":[38,39,40,41],"types":["Ice","Steel"],"award":230,"patrol":false,"doubles":true},"exp-ancientRoute-1":{"area":"ancientRoute","name":"Ruin Explorer","levels":[40,41,42,43],"types":["Ghost","Psychic","Rock"],"award":240,"patrol":true,"doubles":false},"exp-ancientRoute-2":{"area":"ancientRoute","name":"Traveling Trainer","levels":[42,43,44,45],"types":["Ghost","Psychic","Rock"],"award":255,"patrol":false,"doubles":false},"exp-victoryRoad-1":{"area":"victoryRoad","name":"Veteran Challenger","levels":[44,45,46,47],"types":["Fighting","Steel","Ground","Flying","Electric","Rock"],"award":265,"patrol":true,"doubles":false},"exp-victoryRoad-2":{"area":"victoryRoad","name":"Traveling Trainer","levels":[46,47,48,49],"types":["Fighting","Steel","Ground","Flying","Electric","Rock"],"award":280,"patrol":false,"doubles":false}});
const NPC_PATROLS={rt2:[[24,13],[28,13]],rt3:[[12,13],[8,13]]};
const NPC_STATIONARY=new Set(['leader','switch','property-sign','gymtrainer','rival','site-attendant','editor-npc']);
// Living world: keep essential staff and story actors available throughout the day.
function shopIsOpen(hour=worldHour()){return hour>=7&&hour<20}
// Phase 10: deterministic local personalities, staggered schedules and distinct route shapes.
const NPC_LIFESTYLES=['stroller','gardener','observer','errands','restful','explorer'];
function npcRoutineSeed(area,p){
 let n=2166136261;for(const ch of area+':'+(p.id||'')+':'+p.homeX+','+p.homeY)n=Math.imul(n^ch.charCodeAt(0),16777619);
 return n>>>0;
}
function assignNpcLifestyles(area,actors){
 const assigned=[];
 for(const p of actors){
  const seed=npcRoutineSeed(area,p);
  const close=assigned.filter(q=>Math.abs(q.homeX-p.homeX)+Math.abs(q.homeY-p.homeY)<=8);
  const preferred=p.kind==='groundskeeper'?1:p.kind==='guide'?2:p.id?.includes('traveler')?5:seed%NPC_LIFESTYLES.length;
  let style=preferred;
  for(let i=0;i<NPC_LIFESTYLES.length;i++){const k=(preferred+i)%NPC_LIFESTYLES.length;if(!close.some(q=>q.lifestyle===NPC_LIFESTYLES[k])){style=k;break}}
  p.lifestyle=NPC_LIFESTYLES[style];p.routineSeed=seed;
  p.scheduleOffset=(seed%91-45)/60;
  p.routineDelay=650+style*370+seed%540;
  p.walkPace=360+style*35+seed%80;
  p.nextRoutine=performance.now()+150+style*310+seed%650;
  if(!NPC_STATIONARY.has(p.kind)&&p.kind!=='routetrainer'&&!p.patrol)assigned.push(p);
 }
}
function npcLocalHour(p,hour){return (hour+(p.scheduleOffset||0)+24)%24}
function npcLifestylePlan(area,p,hour,weather='clear'){
 const x=p.homeX,y=p.homeY,seed=p.routineSeed??npcRoutineSeed(area,p);
 const style=p.lifestyle||NPC_LIFESTYLES[seed%NPC_LIFESTYLES.length];
 const h=npcLocalHour(p,hour),night=h<5||h>=20;
 const turn=seed%4,flip=seed%2?1:-1;
 const offset=(a,b)=>{for(let i=0;i<turn;i++)[a,b]=[-b,a];return [x+a*flip,y+b]};
 const points=(...pairs)=>[[x,y],...pairs.map(([a,b])=>offset(a,b))];
 if(night)return {task:'Resting',points:[[x,y]],radius:5};
 if(weather==='storm'||weather==='rain'&&style!=='gardener'||weather==='snow'&&style==='restful')return {task:'Sheltering',points:[[x,y]],radius:5};
 const morning=h<9,evening=h>=17;
 switch(style){
  case 'gardener':return {task:evening?'Finishing work':'Tending garden',points:points([1,0],[1,1],[0,1]),radius:3};
  case 'observer':return {task:'Sightseeing',points:points([0,2]),radius:3};
  case 'errands':return {task:evening?'Returning home':'Running errands',points:points([2,0],[2,1],[-1,1]),radius:4};
  case 'restful':return {task:morning?'Stretching':'Relaxing',points:morning?points([1,0]):[[x,y]],radius:3};
  case 'explorer':return {task:'Exploring',points:points([0,3],[2,2],[2,0]),radius:5};
  default:return {task:evening?'Relaxing':'Walking',points:evening?points([-1,0]):points([1,0],[2,0],[2,-1]),radius:4};
 }
}
function npcRoutineDialogue(p){
 const task=p.task||npcRoutinePlan(s.area,p,worldHour(),s.starter)?.task;
 const lines={'Resting':'It is late. I am resting until morning.','Preparing breakfast':'Good morning! I am getting ready for the day.','Housework':'I am taking care of things around the house.','Relaxing':'It is nice to unwind after a long day.','Walking':'I am enjoying a little walk.','Checking fields':'I am checking the fields before work.','Tending rice':'The rice needs tending today.','Finishing work':'I am finishing up before nightfall.','Working':'There is plenty of work to do today.','Reviewing notes':'I am reviewing the research notes tonight.'};
 const extra={'Tending garden':'I am looking after the plants today.','Sightseeing':'I like to stop and enjoy the view.','Running errands':'I have a few things to take care of.','Exploring':'I am taking a different route today.','Stretching':'A little exercise is a good way to start the day.','Sheltering':'I am staying close by until the weather improves.','Returning home':'I am heading home for the day.','Checking harbor supplies':'I am checking the supplies by the harbor.','Inspecting ruins':'I am looking after the old stonework.','Clearing snow':'I am keeping the winter paths clear.','Checking springs':'I am checking the paths near the springs.','Maintaining boardwalks':'I am checking the wooden walkways.','Inspecting terraces':'I am looking after the terraces.'};
 const progress=p.kind==='guide'&&s.badges>0?'You have earned '+s.badges+' '+(s.badges===1?'badge':'badges')+'. Keep exploring at your own pace.':null;
 return [...(lines[task]||extra[task]?[lines[task]||extra[task]]:[]),...p.text,...(progress?[progress]:[])];
}
// Residential schedules only apply to ambient residents with known building entrances.
// Story, quest and service NPCs never leave their assigned area.
function npcResidence(area,p){
 if(p.residence)return p.residence;
 if(p.kind)return null;
 if(area==='village')return {x:27,y:23,doorY:22,interior:'neighbor'};
 if(area==='town'&&p.homeX===9&&p.homeY===12)return {x:8,y:12,doorY:11};
 return null;
}
function npcNight(hour=worldHour()){return hour<5||hour>=20}
function npcResidenceRest(p,hour=worldHour(),weather=regionalWeather()){
 const h=npcLocalHour(p,hour);return h<5||h>=20||weather==='storm'||(weather==='rain'&&p.lifestyle==='restful');
}
function npcEnterResidence(p,home,now){
 p.indoors=true;p.x=-100;p.y=-100;npcFinishWalk(p);p.task='Resting';
 p.nextRoutine=now+500;
 npcResidenceDoor={x:home.x,y:home.doorY,until:now+320};
}
let npcResidenceDoor=null;
function tickNpcResidence(p,now){
 const home=npcResidence(s.area,p);if(!home)return false;
 if(npcResidenceRest(p)){
  if(p.indoors)return true;
  p.task='Returning home';
  if(p.x===home.x&&p.y===home.y){npcEnterResidence(p,home,now);return true}
  const step=npcFindStep(p,home.x,home.y,W+H,true,true);
  if(step)npcBeginWalk(p,step,now);
  p.nextRoutine=now+(step?(p.walkPace||420)+100:1200+(p.routineSeed||0)%500);return true;
 }
 if(p.indoors){
  if(!npcStepAllowed(p,home.x,home.y,true,true)){p.nextRoutine=now+500;return true}
  p.indoors=false;p.x=home.x;p.y=home.y;p.face='down';npcFinishWalk(p);
  p.returningToPost=true;p.nextRoutine=now+500+(p.routineSeed||0)%700;
  npcResidenceDoor={x:home.x,y:home.doorY,until:now+320};
  return true;
 }
 if(p.returningToPost){
  p.task='Walking';
  if(p.x===p.homeX&&p.y===p.homeY){p.returningToPost=false;return false}
  const step=npcFindStep(p,p.homeX,p.homeY,W+H,true,true);
  if(step)npcBeginWalk(p,step,now);
  p.nextRoutine=now+(step?500:1200);return true;
 }
 return false;
}
function npcRoutinePlan(area,p,hour,starter){
 const x=p.homeX,y=p.homeY;
 if(p.patrol||NPC_PATROLS[p.id])return {task:'Patrolling',points:p.patrol||NPC_PATROLS[p.id],patrol:true};
 if(p.kind==='center'||p.kind==='shop'||p.kind==='gym-attendant')return {task:p.kind==='center'?'Checking equipment':p.kind==='shop'?(shopIsOpen(hour)?'Organizing supplies':'Reviewing inventory'):'Observing',points:[[x,y]],radius:1};
 if(p.workPoints){const h=npcLocalHour(p,hour),rest=h<5||h>=20||regionalWeather(area)==='storm';return {task:rest?'Observing':p.workTask||'Working',points:rest?[[x,y]]:p.workPoints,radius:5};}
 if(NPC_STATIONARY.has(p.kind)||p.kind==='routetrainer'||(p.kind==='researcher'&&!starter))return null;
 if(area==='garden'&&x===25&&y===11)return null;
 const night=hour<5||hour>=20,morning=hour<8,evening=hour>=17;
 if(p.kind==='researcher'||p.kind==='labassistant')return {task:night?'Reviewing notes':'Researching',points:p.kind==='researcher'?[[x,y],[x-2,y]]:[[x,y],[x,y+2],[x+1,y+1]],radius:3};
 if(p.kind==='construction-worker'){const plan=npcLifestylePlan(area,p,hour,regionalWeather(area));return {...plan,task:night?'Observing':plan.task==='Sheltering'?'Sheltering':'Working'};}
 if(p.id==='farmer-fieldwork')return {task:night?'Observing':morning?'Checking fields':evening?'Finishing work':'Tending rice',points:night?[[x,y]]:[[x,y],[x+2,y],[x,y-1]],radius:3};
 if(p.kind==='sidequest')return {task:'Observing',points:[[x,y],[x+1,y]],radius:1};
 if(area==='home'||area==='neighbor'){const plan=npcLifestylePlan(area,p,hour,'sheltered');return {...plan,task:night?'Resting':morning?'Preparing breakfast':evening?'Relaxing':'Housework'};}
 return npcLifestylePlan(area,p,hour,regionalWeather(area));
}
function npcReservedCell(area,x,y,w,h){
 if(x<2||y<2||x>=w-2||y>=h-2)return true;
 if(TOWN_ROOMS[area]){const [ex,ey]=roomExit(area);if(Math.abs(x-ex)<=1&&y>=ey-3)return true}
 if(['home','neighbor','lab','homesteadHome','gym'].includes(area)&&x>=15&&x<=19&&y>=22)return true;
 if(area==='garden'&&x>=23&&x<=26&&y>=9&&y<=12)return true;
 if(area==='homestead'&&((x>=8&&x<=10&&y>=9&&y<=11)||y>=16))return true;
 if(Object.values(TOWN_ROOMS).some(r=>r.parent===area&&Math.abs(x-r.door[0])<=1&&y>=r.door[1]&&y<=r.door[1]+3))return true;
 if(area==='village'&&VILLAGE_HOUSES.some(b=>Math.abs(x-b.door)<=1&&y>=b.y+b.h&&y<=b.y+b.h+3))return true;
 // Protect all edge openings including their inner three-tile approach.
 for(const [side,[,a,b]] of Object.entries(OUTDOOR_LINKS[area]||{})){
  const cross=side==='left'||side==='right'?y:x;
  const depth=side==='left'?x:side==='right'?w-1-x:side==='up'?y:h-1-y;
  if(depth<=3&&cross>=a-1&&cross<=b+1)return true;
 }
 return false;
}
function npcStepAllowed(p,x,y,patrol=false,residential=false){
 const home=residential&&npcResidence(s.area,p);
 const doorstep=home&&Math.abs(x-home.x)<=1&&y>=home.y&&y<=home.y+1;
 if((npcReservedCell(s.area,x,y,W,H)&&!doorstep)||solidAt(x,y)||tiles[y]?.[x]===T.door)return false;
 if(s.x===x&&s.y===y||npcs.some(q=>q!==p&&!q.indoors&&((q.x===x&&q.y===y)||(q.walking&&q.fromX===x&&q.fromY===y)||(q.homeX===x&&q.homeY===y))))return false;
 if(explorationSiteAt(s.area,x,y)||explorationObjectAt(s.area,x,y)||secretEntranceAt(s.area,x,y))return false;
 if(!patrol&&tiles[y]?.[x]===T.path&&y>=12&&y<=14&&OUTDOOR_GRID[s.area]&&!(x===p.homeX&&y===p.homeY))return false;
 return true;
}
function npcFindStep(p,tx,ty,radius,patrol=false,residential=false){
 if(p.x===tx&&p.y===ty)return null;
 const q=[{x:p.x,y:p.y,first:null}],seen=new Set([key(p.x,p.y)]);
 for(let i=0;i<q.length&&i<(residential?W*H:100);i++){
  const a=q[i];
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=a.x+dx,y=a.y+dy,k=key(x,y);
   if(seen.has(k)||Math.abs(x-p.homeX)+Math.abs(y-p.homeY)>radius||!npcStepAllowed(p,x,y,patrol,residential)||!elevationStepAllowed(tiles[a.y]?.[a.x],tiles[y]?.[x],elevationDirection(dx,dy)))continue;
   seen.add(k);const first=a.first||{x,y};if(x===tx&&y===ty)return first;q.push({x,y,first});
  }
 }
 return null;
}
function npcVisualPosition(p,now=performance.now()){
 if(!p.walking)return {x:p.x,y:p.y};
 const t=Math.max(0,Math.min(1,(now-p.walkStart)/p.walkDuration));
 return {x:p.fromX+(p.x-p.fromX)*t,y:p.fromY+(p.y-p.fromY)*t};
}
function npcFinishWalk(p){p.walking=false;p.fromX=p.x;p.fromY=p.y}
function npcBeginWalk(p,step,now){
 p.face=npcFaceToward(p,step.x,step.y);p.fromX=p.x;p.fromY=p.y;p.x=step.x;p.y=step.y;p.walking=true;p.walkStart=now;p.walkDuration=p.kind==='routetrainer'||p.patrol?420:p.walkPace||420;
}
function trainerSeesPlayer(p,px,py,range,blocked){
 const d=dirs[p.face];if(!d)return false;
 for(let i=1;i<=range;i++){
  const x=p.x+d[0]*i,y=p.y+d[1]*i;
  if(blocked(x,y))return false;
  if(x===px&&y===py)return true;
 }
 return false;
}
// Trainer encounter state is transient; no new save data or battle rules.
let trainerApproach=null;
function trainerApproachLocked(){return !!trainerApproach}
function cancelTrainerApproach(){
 if(trainerApproach?.p){npcFinishWalk(trainerApproach.p);trainerApproach.p.alertUntil=0}
 trainerApproach=null;
}
function beginTrainerApproach(p,now=performance.now()){
 if(trainerApproach)return false;
 p.face=npcFaceToward(p,s.x,s.y);
 trainerApproach={p,area:s.area,x:s.x,y:s.y,phase:'alert',until:now+650,deadline:now+4200};
 p.alertUntil=now+650;releaseMovement();return true;
}
function trainerApproachStep(p,px,py){
 const dx=px-p.x,dy=py-p.y;
 if(Math.abs(dx)+Math.abs(dy)<=1)return null;
 if(dx!==0&&dy!==0)return null;
 return {x:p.x+Math.sign(dx),y:p.y+Math.sign(dy)};
}
function finishTrainerApproach(now){
 const e=trainerApproach;if(!e)return;
 const p=e.p;npcFinishWalk(p);p.alertUntil=0;p.pauseUntil=now+2200;
 p.face=npcFaceToward(p,s.x,s.y);s.face=npcFaceToward(s,p.x,p.y);
 trainerApproach=null;releaseMovement();
 say(p.text,()=>{if(s.area===e.area&&!s.defeated[p.id])startTrainer(p.id)});
}
function tickTrainerApproach(now){
 const e=trainerApproach;if(!e)return false;
 const p=e.p;
 if(s.area!==e.area||s.x!==e.x||s.y!==e.y||!npcs.includes(p)||s.defeated[p.id]||battle||screen!=='game'){cancelTrainerApproach();return false}
 if(document.hidden||modal||worldTransitionBusy||doorTransition||narratorBlocking())return true;
 if(p.walking){if(now-p.walkStart<p.walkDuration)return true;npcFinishWalk(p)}
 if(now<e.until)return true;
 const step=trainerApproachStep(p,e.x,e.y);
 if(Math.abs(p.x-e.x)+Math.abs(p.y-e.y)===1){finishTrainerApproach(now);return true}
 if(!step||now>=e.deadline||!npcStepAllowed(p,step.x,step.y,true)||!elevationStepAllowed(tiles[p.y]?.[p.x],tiles[step.y]?.[step.x],elevationDirection(step.x-p.x,step.y-p.y))){
  // Do not initiate a battle through an intervening obstacle or from a distance.
  cancelTrainerApproach();p.pauseUntil=now+2200;return true;
 }
 e.phase='walk';npcBeginWalk(p,step,now);p.walkDuration=260;e.until=now+260;return true;
}
function checkTrainerSight(){
 if(trainerApproach||!s.introComplete||modal||battle||narratorBlocking()||worldTransitionBusy||doorTransition||firstAlive()<0)return false;
 for(const p of npcs){
  if(!(NPC_PATROLS[p.id]||p.patrol||EXPANSION_TRAINERS[p.id])||s.defeated[p.id]||p.walking||performance.now()<(p.pauseUntil||0))continue;
  if(!trainerSeesPlayer(p,s.x,s.y,4,(x,y)=>solidAt(x,y)||npcs.some(q=>q!==p&&(q.x===x&&q.y===y||q.walking&&q.fromX===x&&q.fromY===y))))continue;
  return beginTrainerApproach(p);
 }
 return false;
}
let npcLastTick=0;
function tickNpcRoutines(now=performance.now()){
 if(!s||screen!=='game'||modal||battle||narratorBlocking()||worldTransitionBusy||doorTransition||document.hidden)return;
 if(trainerApproach&&tickTrainerApproach(now))return;
 if(now-npcLastTick<100)return;npcLastTick=now;
 for(const p of npcs){
  if(p.walking){if(now-p.walkStart<p.walkDuration)continue;npcFinishWalk(p)}
  if(now<(p.pauseUntil||0)||now<(p.nextRoutine||0))continue;
  if(tickNpcResidence(p,now))continue;
  const plan=npcRoutinePlan(s.area,p,worldHour(),s.starter);
  if(!plan)continue;
  p.task=plan.task;
  const points=plan.points,radius=plan.patrol?8:plan.radius||3;
  const scheduleKey=plan.task+':'+JSON.stringify(points);
  if(p.routineTask!==scheduleKey){p.routineTask=scheduleKey;p.routineIndex=plan.patrol?0:(p.routineSeed||0)%points.length}
  if(points.length===1&&p.x===points[0][0]&&p.y===points[0][1]){p.nextRoutine=now+2800+(p.routineSeed||0)%1800;continue}
  let i=(p.routineIndex||0)%points.length;
  if(p.x===points[i][0]&&p.y===points[i][1]){i=(i+1)%points.length;p.routineIndex=i;p.nextRoutine=now+(plan.patrol?850:p.routineDelay||2200);continue}
  const step=npcFindStep(p,points[i][0],points[i][1],radius,!!plan.patrol);
  if(step){npcBeginWalk(p,step,now);p.nextRoutine=now+(plan.patrol?500:p.walkDuration+100+(p.routineSeed||0)%170)}
  else{p.routineIndex=(i+1)%points.length;p.nextRoutine=now+900+(p.routineSeed||0)%900}
 }
 checkTrainerSight();
}
function pauseNpcForInteraction(p){
 if(!p)return;
 npcFinishWalk(p);p.pauseUntil=performance.now()+2200;p.face=npcFaceToward(p,s.x,s.y);
}
function npc(x,y,text,kind='',id=''){
 const sprite=pickNpcSprite(x,y,kind,id);
 const face=((x*31+y*7)%7===0)?'left':((x*13+y*11)%9===0)?'right':'down';
 npcs.push({x,y,homeX:x,homeY:y,text,kind,id,sprite,face,walking:false});
}
function borders(type=T.tree){for(let x=0;x<W;x++){put(x,0,type);put(x,H-1,type)}for(let y=0;y<H;y++){put(0,y,type);put(W-1,y,type)}}
function houses(list){list.forEach(([x,y,w=7,h=5])=>{rect(x,y,w,h,T.roof);rect(x,y+h,w,2,T.wall);put(x+Math.floor(w/2),y+h+1,T.door)})}
function roads(){rect(1,12,32,3,T.path)}
function nature(seed,area){for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(tiles[y][x]===T.grass){const n=(x*43+y*59+x*y*7+seed)%113;if(n<area)put(x,y,T.tall);else if(n===44||n===79)put(x,y,T.flower)}}
// Phase 18: side quests are completely optional and never gate main-story routes.
// Capture quests track captures AFTER acceptance. Landmark quests use existing finds.
const SIDE_QUESTS=[
 {id:'farmer-fieldwork',title:'Farmer’s Field Notes',giver:'Rice Farmer',area:'route1',
  description:'Help document two wild Critters caught in the rice fields.',kind:'captures',captureArea:'route1',required:2,
  reward:{credits:90,item:'Potion',quantity:1}},
 {id:'bamboo-survey',title:'Bamboo Wildlife Survey',giver:'Town Naturalist',area:'town',
  description:'Capture two wild Critters on Route 2 to help with a habitat survey.',kind:'captures',captureArea:'route2',required:2,
  reward:{item:'Grass Stone',quantity:1}},
 {id:'forest-shrine',title:'The Forgotten Shrine',giver:'Forest Guide',area:'forest',
  description:'Find the glowing shrine hidden within the forest.',kind:'landmark',landmark:'exp-forest',
  reward:{item:'Ghost Stone',quantity:1}},
 {id:'garden-memorial',title:'Garden Memories',giver:'Garden Caretaker',area:'garden',
  description:'Find the Garden Memorial and learn its story.',kind:'landmark',landmark:'exp-garden',
  reward:{item:'Water Stone',quantity:1}},
 {id:'lost-companion',hub:'farmer-fieldwork',title:'A Missing Companion',giver:'Rice Farmer',area:'route1',kind:'object',description:'Find the missing companion near the northern lookout. Bring it safely back; do not use the capture beam.',reward:{credits:100,item:'Potion',quantity:2}},
 {id:'farm-delivery',hub:'farmer-fieldwork',requires:'lost-companion',title:'From Farm to Komorebi Town',giver:'Rice Farmer',area:'route1',kind:'object',description:'Deliver the sealed farm supplies to the desk next to the Komorebi Town Critter Center, then report back.',reward:{credits:140,item:'PP Potion'}},
 {id:'trail-repair',hub:'bamboo-survey',title:'A Safer Trail',giver:'Town Naturalist',area:'town',kind:'object',description:'Repair the damaged trail marker on the northern bamboo path, then return.',reward:{credits:100,item:'Potion',quantity:2}},
 {id:'grotto-research',hub:'bamboo-survey',requires:'trail-repair',title:'Grotto Field Study',giver:'Town Naturalist',area:'town',kind:'landmark',landmark:'secret-grotto',description:'Discover the Bamboo Grotto and report its location.',reward:{credits:150,item:'Revive'}},
 {id:'ruins-research',hub:'forest-shrine',requires:'forest-shrine',title:'Reading the Ruins',giver:'Forest Guide',area:'forest',kind:'puzzle',description:'Find the Forgotten Ruins and solve its rune puzzle.',reward:{credits:180,item:'PP Potion',quantity:2}},
 {id:'garden-challenge',hub:'garden-memorial',title:'A Friendly Challenge',giver:'Garden Caretaker',area:'garden',kind:'trainer',description:'Win an optional friendly battle with the caretaker. Speak again to collect your reward.',reward:{credits:160,item:'Revive'}},
 {id:'cavern-research',hub:'garden-memorial',requires:'garden-challenge',title:'Beyond the Crystal Alcove',giver:'Garden Caretaker',area:'garden',kind:'landmark',landmark:'secret-cavern',description:'After earning your first badge, discover Crystal Cavern and report back.',reward:{credits:200,item:'PP Potion',quantity:2}}
];
for(const [route,town,title,giver,landmark,x,y,item,credits] of REGIONAL_EXPEDITIONS){
 const hub='regional-hub-'+town;
 SIDE_QUESTS.push({id:'survey-'+route,hub,title,giver,area:town,kind:'landmark',landmark:'regional-'+route,description:'Discover '+landmark+' on the nearby route and report back.',reward:{credits,item}});
}
for(const [id,town,giver,title] of [['regional-harbor-repair','harborTown','Harbor Surveyor','Repair the Coastal Marker'],['regional-marsh-repair','marshTown','Wetland Surveyor','Repair the Boardwalk Marker']])SIDE_QUESTS.push({id,hub:'regional-hub-'+town,title,giver,area:town,kind:'object',description:'Inspect and repair the marked trail fixture on the neighboring route.',reward:{credits:150,item:'Potion',quantity:2}});
SIDE_QUESTS.push({id:'regional-archive-study',hub:'regional-hub-ancientTown',title:'Archive Field Study',giver:'Ruins Surveyor',area:'ancientTown',kind:'archive-puzzle',description:'Find the Old Stone Archive and solve its inscription puzzle.',reward:{credits:300,item:'Revive',quantity:2}});
function sideQuest(id){return SIDE_QUESTS.find(q=>q.id===id)||null}
function sideQuestProgress(q){
 const saved=s.sideQuests?.[q.id];if(!saved)return 0;
 if(q.kind==='landmark')return s.discoveries?.[q.landmark]?1:0;
 if(q.kind==='object')return saved.objectDone?1:0;
 if(q.kind==='puzzle')return s.puzzles?.ruinsOpened?1:0;
 if(q.kind==='archive-puzzle')return s.puzzles?.archiveOpened?1:0;
 if(q.kind==='trainer')return saved.won?1:0;
 return Math.max(0,(s.questCaptureCounts?.[q.captureArea]||0)-(saved.baseline||0));
}
function sideQuestGoal(q){return q.kind==='captures'?q.required:1}
function sideQuestRewardLabel(q){
 return [q.reward.credits?q.reward.credits+' money':'',q.reward.item?q.reward.item+' ×'+(q.reward.quantity||1):''].filter(Boolean).join(' + ');
}
function questUnlocked(q){return !q.requires||s.sideQuests?.[q.requires]?.status==='complete'}
function questHub(id){
 const quests=SIDE_QUESTS.filter(q=>q.id===id||q.hub===id);
 if(!quests.length)return;
 open(quests[0].giver+' · Side Quests','<p>Choose an optional assignment.</p><div class="options">'+quests.map(q=>{
  const state=s.sideQuests?.[q.id],status=state?.status==='complete'?'Completed':!questUnlocked(q)?'Locked':state?'In progress':'Available';
  return '<button class="btn" data-quest-select="'+escapeHtml(q.id)+'" '+(!questUnlocked(q)?'disabled':'')+'>'+escapeHtml(q.title)+' · '+status+'</button>';
 }).join('')+'</div>');
 document.querySelectorAll('[data-quest-select]').forEach(b=>b.onclick=()=>talkSideQuest(b.dataset.questSelect,true));
}
function talkSideQuest(id,refresh=false){
 const q=sideQuest(id);if(!q||!questUnlocked(q))return;
 const state=s.sideQuests?.[id],progress=Math.min(sideQuestGoal(q),sideQuestProgress(q));
 const done=!!state&&state.status==='complete',ready=!!state&&state.status==='active'&&progress>=sideQuestGoal(q);
 const message=done?'Thank you again! Your help made a difference.':
  ready?'You did it! I have a reward for your work.':
  state?'Keep exploring. You have made '+progress+' / '+sideQuestGoal(q)+' progress.':
  'Would you like to help? This is optional, and your main journey will continue normally.';
 if(!refresh)return say([q.giver+': '+message],()=>talkSideQuest(id,true));
 open(q.giver+' · Side Quest','<h3>'+escapeHtml(q.title)+'</h3><p>'+escapeHtml(q.description)+'</p>'
  +'<p><b>Progress:</b> '+progress+' / '+sideQuestGoal(q)+'</p>'
  +'<p><b>Reward:</b> '+escapeHtml(sideQuestRewardLabel(q))+'</p>'
  +'<div class="options">'
  +(ready?'<button class="btn primary" id="questClaim">Claim reward</button>':'')
  +(!state?'<button class="btn primary" id="questAccept">Accept quest</button>':'')
  +(state?.status==='active'&&q.kind==='trainer'&&!ready?'<button class="btn primary" id="questBattle">Start friendly battle</button>':'')
  +'<button class="btn" id="questClose">Back to quests</button></div>');
 if($('questAccept'))$('questAccept').onclick=()=>{
  s.sideQuests[q.id]={status:'active',baseline:q.kind==='captures'?(s.questCaptureCounts?.[q.captureArea]||0):0};
  save();indexNotice('Quest accepted: '+q.title+'.');talkSideQuest(q.id,true);
 };
 if($('questClaim'))$('questClaim').onclick=()=>{
  const active=s.sideQuests[q.id];if(!active||active.status!=='active'||sideQuestProgress(q)<sideQuestGoal(q))return;
  if(q.reward.credits)s.money+=q.reward.credits;
  if(q.reward.item)s.inventory[q.reward.item]=(s.inventory[q.reward.item]||0)+(q.reward.quantity||1);
  active.status='complete';save();indexNotice('Quest completed: '+q.title+'. Reward: '+sideQuestRewardLabel(q)+'.');
  talkSideQuest(q.id,true);
 };
 const challenge=$('questBattle');if(challenge)challenge.onclick=()=>{close();startTrainer('quest-garden')};
 $('questClose').onclick=()=>questHub(q.hub||q.id);
}
function sideQuestIndex(){
 return '<div class="watchSectionTitle">Side quests <small>'+SIDE_QUESTS.filter(q=>s.sideQuests?.[q.id]?.status==='complete').length+'/'+SIDE_QUESTS.length+' complete</small></div>'
  +SIDE_QUESTS.map(q=>{
   const state=s.sideQuests?.[q.id],progress=Math.min(sideQuestGoal(q),sideQuestProgress(q));
   const status=state?.status==='complete'?'Completed':!questUnlocked(q)?'Locked':!state?'Not accepted':progress>=sideQuestGoal(q)?'Return to '+q.giver:progress+' / '+sideQuestGoal(q);
   return '<div class="watchRow"><span><b>'+escapeHtml(q.title)+'</b><small> · '+escapeHtml(q.giver)+' · '+escapeHtml(q.description)+'</small></span><span>'+escapeHtml(status)+'</span></div>';
  }).join('')
  +'<div class="watchReadOnly">Side quests are optional. Accept and claim rewards by speaking to their NPCs.</div>';
}
function build(preview=false){
 if(!preview){cancelTrainerApproach();npcResidenceDoor=null;snowSlideDirection=null;migrate()}
 if(editorLandSlot(s.area))return buildEditorLand(preview);
 applyAreaSize(s.area);tiles=Array.from({length:H},()=>Array(W).fill(['lab','gym','home','neighbor','homesteadHome'].includes(s.area)?T.wood:T.grass));npcs=[];villageObstacles=new Set();interiorObjects=[];interiorBlocked=new Set();route1Blocked=new Set();
 if(REGIONAL_EXPANSION[s.area])buildExpansionArea(s.area);
 else if(s.area==='championshipHall'){buildChampionshipHall();}
 else if(s.area==='eclipseHQ'){buildEclipseHQ();}
 else if(TOWN_ROOMS[s.area]&&SETTLEMENT_PLANS[TOWN_ROOMS[s.area].parent]){
  borders(T.wall);put(...roomExit(s.area),T.door);furnishInterior(s.area);
  const room=TOWN_ROOMS[s.area];
  if(room.kind==='gym'){if(s.area==='harborTownGym')harborGymGeometry();if(s.area==='marshTownGym')marshGymGeometry();if(s.area==='canyonTownGym')canyonGymGeometry();if(s.area==='volcanicTownGym')volcanicGymGeometry();if(s.area==='snowTownGym')snowGymGeometry();if(s.area==='highlandTownGym')highlandGymGeometry();if(s.area==='ancientTownGym')ancientGymGeometry();populateGymChallenge(s.area);}
  else if(room.kind==='center')npc(12,4,['Welcome to the Critter Center.'],'center');
  else if(room.kind==='shop')npc(10,4,['Welcome to the Critter Shop.'],'shop');
  else npc(8,7,['Welcome to our home.']);
 }
 else switch(s.area){
 case 'coastalNook':case 'marshHideaway':case 'mountainAlcove':case 'springCavern':case 'snowShelter':case 'oldArchive':case 'grotto':case 'ruins':case 'cavern':case 'willowHollow':buildSecretArea(s.area);break;
 case 'homestead':{
 const stage=homesteadConstructionStage(),owned=!!s.homestead?.owned;
 borders();rect(15,12,W-16,3,T.path);rect(15,10,3,4,T.path);
 // Fixed lot perimeter and a gate which remains closed until purchase.
 rect(3,3,12,8,T.hedge);rect(4,4,10,6,T.grass);
 rect(6,5,6,5,T.path);
 if(stage===1)rect(6,5,6,2,T.stone);
 if(stage===2){rect(6,5,6,3,T.wall);rect(6,8,6,2,T.stone)}
 if(stage>=3)houses([[6,5,6,3]]);
 if(owned){put(9,10,T.path);rect(9,11,2,3,T.path);put(9,9,T.door);rect(9,14,7,1,T.path);buildFarmGrounds()}else if(stage>=3)put(9,9,T.wall);
 if(stage<4){
  npc(13,11,['We are working on the new building. Please keep clear of the site.'],'construction-worker','builder1');
  npc(18,10,['There is still work to do.'],'construction-worker','builder2');
  if(stage<3)npc(5,12,['Mind the materials!'],'construction-worker','builder3');
 }else if(!owned)npc(16,10,['The work here is finished.'],'property-sign');
 else npc(16,10,['Welcome home.'],'property-sign');
 break;
 }
 case 'homesteadHome':
 borders(T.wall);put(17,25,T.door);furnishInterior('homesteadHome');break;
 case 'village':
 // One art system: original house roof/wall tiles are NOT placed in the village.
 borders();roads();rect(16,12,3,13,T.path);rect(7,10,2,3,T.path);rect(24,11,2,2,T.path);
 // Connected worn paths between home, farms, lab, and the village exit.
 rect(11,11,6,2,T.path);rect(9,10,3,2,T.path);
 rect(21,14,7,2,T.path);rect(20,15,2,9,T.path);
 rect(21,23,8,1,T.path);rect(13,19,3,2,T.path);rect(12,20,2,3,T.path);
 // Terraced rice fields, irrigation channels, woodland clusters.
 for(let y=17;y<23;y++)for(let x=2;x<11;x++)if((x+y)%11!==0)put(x,y,T.rice);
 for(let y=2;y<11;y++)for(let x=12;x<20;x++)if((x+3*y)%7===0)put(x,y,T.tree);
 nature(8,0);
 // Clear the entire east/west trail opening and its visible shoulders.
 // Border trees used to be painted over the path at x=0 and x=W-1.
 for(const edge of [0,W-1]){
  // The lower shoulder remains wooded where the fence blocks movement.
  for(let y=11;y<=15;y++)put(edge,y,T.grass);
  for(let y=12;y<=14;y++)put(edge,y,T.path);
 }
 // The portal checks at x=32 remain unchanged, but the art now meets the edge.
 for(let x=1;x<=3;x++)for(let y=12;y<=14;y++)put(x,y,T.path);
 for(let x=W-4;x<W-1;x++)for(let y=12;y<=14;y++)put(x,y,T.path);
 buildVillageColliders();
 npc(12,14,['Welcome to the valley! The scientist works in the northeast laboratory.']);
 npc(22,15,['Follow the eastern road toward Route 1!']);
 break;
 case 'townHouseA':case 'townHouseB':case 'gardenHouse':case 'townCenter':case 'gardenCenter':case 'townShop':case 'gardenShop':{
  borders(T.wall);put(...roomExit(s.area),T.door);furnishInterior(s.area);
  const room=TOWN_ROOMS[s.area];
  if(room.kind==='center')npc(12,4,['Welcome to the Critter Center.'],'center');
  else if(room.kind==='shop')npc(10,4,['Welcome to the Critter Shop.'],'shop');
  else npc(8,7,['Welcome to our home.','Travel safely on the regional trails.']);
  break;
 }
 case 'home':
 case 'neighbor':
 borders(T.wall);put(17,25,T.door);
 furnishInterior(s.area);
 npc(14,11,s.area==='home'?['Your family is happy you came home.','The research lab has been preparing for your first journey.']:['Welcome! We have tea if you want to rest a moment.','The rice paddies look beautiful at sunset.']);
 if(s.area==='neighbor'&&npcNight()){npc(12,10,['Welcome to our home. We are resting for the night.']);npc(20,10,['We will head back outside in the morning.'])}
 break;
 case 'lab':
 borders(T.wall);put(17,25,T.door);
 furnishInterior('lab');
 npc(17,7,['Welcome to the research laboratory!','Your Critter Index is a capture device, inventory and party manager.','Choose a Rock, Water or Electric starter.'],'researcher');
 npc(21,10,['Lab Assistant: I help maintain the Critter Index and calibrate its capture beam.','The researcher has three starter Critters ready for you.'],'labassistant');
 if(postgameRivalAvailable(s))npc(11,12,['Your childhood rival is waiting for a friendly challenge.'],'rival','postgame-rival');
 break;
 case 'route1':
 // A winding countryside road with connected side trails and terrace paddies.
 borders();roads();
 // Western and eastern portals are three tiles wide; no trees sit above them.
 for(const edge of [0,1,W-2,W-1])for(let y=11;y<=15;y++)
  put(edge,y,y>=12&&y<=14?T.path:T.grass);
 // North farmer lookout branch and south irrigation exploration loop.
 rect(11,5,3,8,T.path);
 rect(9,5,5,2,T.path);
 rect(22,14,3,8,T.path);
 rect(18,20,7,2,T.path);
 rect(17,17,2,5,T.path);
 rect(14,16,5,2,T.path);
 // Rice terraces in coherent fields rather than randomly interleaved squares.
 for(let y=3;y<=10;y++)for(let x=3;x<=30;x++){
  if(tiles[y][x]!==T.grass)continue;
  if((x<=9&&y>=5)||(x>=15&&x<=29&&y<=10))
   put(x,y,((x*7+y*3)%11<8)?T.rice:T.tall);
 }
 for(let y=16;y<=23;y++)for(let x=3;x<=30;x++){
  if(tiles[y][x]!==T.grass)continue;
  if(x<=13||x>=19)put(x,y,((x*5+y*7)%10<7)?T.rice:T.tall);
 }
 // Shallow irrigation channels. Crossings are explicitly kept walkable.
 for(let x=3;x<=10;x++)put(x,9,T.water);
 for(let x=15;x<=30;x++)put(x,9,T.water);
 for(let x=3;x<=13;x++)put(x,19,T.water);
 for(let x=26;x<=30;x++)put(x,19,T.water);
 // Clear walking routes and little crossings on the agricultural side trails.
 rect(11,5,3,8,T.path);rect(22,14,3,8,T.path);
 rect(18,20,7,2,T.path);rect(17,17,2,5,T.path);rect(14,16,5,2,T.path);
 rect(1,12,32,3,T.path);
 // Organic groves and ancient stones away from main road, houses and portals.
 for(const [x,y] of [[3,3],[5,3],[7,4],[17,3],[19,4],[27,3],[30,4],[4,23],[10,23],[28,23],[31,21],[31,23]])put(x,y,T.tree);
 for(const [x,y] of [[15,7],[29,16],[5,16],[9,22]])if(tiles[y][x]===T.grass)put(x,y,T.rock);
 // Distinct interactive landmarks; their own footprint is always solid.
 for(const o of ROUTE1_SITES){put(o.x,o.y,T.grass);route1Blocked.add(key(o.x,o.y))}
 // Keep the two existing NPCs and the trainer’s battle progression.
 npc(9,11,['Route 1 has wild Critters hiding in the rice fields.','The northern lookout and southern paddies are worth exploring.'],'sidequest','farmer-fieldwork');
 npc(20,13,['Want to test your team against mine?'],'routetrainer','rt1');
 break;
 case 'town':
 borders();roads();rect(16,8,2,5,T.path);rect(16,15,2,7,T.path);houses([[4,5,8,5],[21,5,9,5],[4,17,8,4],[21,17,9,4]]);
 npc(9,12,['Welcome to Komorebi Town, between the rice fields and the bamboo woods!']);
 npc(22,15,['The Critter Center is just north of here. Go inside for healing and Index maintenance.']);
 npc(14,18,['The supply shop is southwest of here.']);
 npc(16,10,['This town is a good place to rest before Route 2.'],'sidequest','bamboo-survey');
 break;
 case 'route2':
 borders();roads();rect(10,1,3,12,T.path);rect(25,15,2,8,T.path);
 for(let y=2;y<12;y++)for(let x=2;x<32;x++)if(x<10||x>12)if((x*13+y*7)%7<5)put(x,y,T.tree);
 for(let y=16;y<24;y++)for(let x=3;x<31;x++)if(x<25||x>26)if((x*19+y*11)%8<4)put(x,y,T.tall);
 rect(10,1,3,3,T.path);
 npc(18,13,['The bamboo forest twists around the walking paths.','A hidden woodland clearing lies to the north.']);npc(24,13,['I spotted you on the trail!'],'routetrainer','rt2');
 break;
 case 'forest':
 borders();rect(15,13,4,12,T.path);rect(5,9,24,3,T.path);rect(15,7,4,6,T.path);
 for(let y=2;y<24;y++)for(let x=2;x<32;x++)if(tiles[y][x]===T.grass&&(x*23+y*11)%7<4)put(x,y,(x+y)%3===0?T.tall:T.tree);
 rect(15,13,4,12,T.path);rect(5,9,24,3,T.path);rect(15,7,4,6,T.path);
 npc(9,9,['You found the Hidden Forest!','Rare habitats and additional wild encounters reward exploration.'],'sidequest','forest-shrine');
 break;
 case 'route3':
 borders();roads();rect(19,1,3,12,T.path);rect(6,15,2,8,T.path);
 for(let y=2;y<24;y++)for(let x=2;x<32;x++)if(tiles[y][x]===T.grass&&(x*17+y*13)%8<4)put(x,y,(x+y)%3===0?T.tall:T.rock);
 rect(19,1,3,12,T.path);rect(1,12,32,3,T.path);
 npc(25,13,['Mountain foothills rise above the trail.','A cave to the east is blocked by thick vines until you earn the first badge.']);npc(12,13,['A challenging battle ahead!'],'routetrainer','rt3');
 break;
 case 'cave':
 borders(T.rock);rect(15,13,4,12,T.stone);rect(4,8,27,7,T.stone);rect(10,4,16,16,T.stone);
 for(let y=3;y<23;y++)for(let x=3;x<31;x++)if(tiles[y][x]===T.stone&&(x*13+y*21)%18===0)put(x,y,T.rock);
 rect(15,13,4,12,T.stone);
 npc(8,10,['The mountain cave echoes with wild Critter calls.']);
 break;
 case 'route4':
 borders();
 // Willow-lined river crossing, marshes and a walkable central bridge.
 rect(19,1,6,H-2,T.water);rect(1,12,W-2,3,T.path);
 rect(8,5,3,8,T.path);rect(5,5,6,2,T.path);rect(30,14,3,13,T.path);rect(30,25,10,3,T.path);
 rect(3,17,12,13,T.flower);rect(28,3,12,7,T.tall);
 for(let y=2;y<H-1;y++)for(let x=2;x<W-1;x++)if(tiles[y][x]===T.grass&&(x*17+y*23)%19<4)put(x,y,T.tree);
 rect(8,5,3,8,T.path);rect(5,5,6,2,T.path);rect(30,14,3,13,T.path);rect(30,25,10,3,T.path);
 rect(1,12,W-2,3,T.path);
 npc(12,11,['The river trail leads to Garden Town.','There is an old shrine north of the bridge.']);
 break;
 case 'ridge':
 borders(T.rock);rect(1,12,W-2,3,T.path);rect(14,6,4,7,T.path);rect(26,14,3,11,T.path);
 for(let y=2;y<H-1;y++)for(let x=2;x<W-1;x++)if(tiles[y][x]===T.grass&&(x*19+y*13)%17<5)put(x,y,(x+y)%3===0?T.tree:T.rock);
 rect(1,12,W-2,3,T.path);rect(14,6,4,7,T.path);rect(26,14,3,11,T.path);
 npc(19,11,['This old ridge trail connects the bamboo woods with the mountain foothills.']);
 break;
 case 'garden':
 borders();roads();rect(23,8,3,5,T.path);rect(5,8,2,5,T.path);houses([[2,3,9,4],[20,3,10,5],[3,18,8,4],[20,18,10,4]]);
 for(let x=12;x<19;x++)for(let y=3;y<11;y++)if((x+y)%4===0)put(x,y,T.flower);
 rect(11,16,8,6,T.water);rect(14,16,2,6,T.path);
 npc(7,12,['Garden Town is famous for koi ponds, lanterns and the Grass Gym.'],'sidequest','garden-memorial');
 npc(14,13,['The Critter Center is in the northwest of Garden Town.']);
 npc(20,15,['Visit the shop in the southeast for supplies before the Gym.']);
 npc(25,11,['The Grass Gym entrance is directly north.','Inside is an overgrown hedge maze.']);
 break;
 case 'gym':
 borders(T.wall);rect(3,4,28,18,T.path);for(let x=6;x<29;x+=6)rect(x,6,2,15,T.hedge);
 for(let i=0;i<4;i++)rect(6+i*6,9+(i%2)*7,2,3,T.path);
 rect(16,18,3,4,T.path);rect(15,2,6,6,T.path);rect(15,4,6,3,T.mat);put(17,25,T.door);
 if(!s.puzzles.gate)rect(15,12,4,2,T.gate);
 npc(9,14,['The first gym trainer guards the garden paths.'],'gymtrainer','g1');
 npc(23,17,['The second trainer specializes in Grass Critters.'],'gymtrainer','g2');
 npc(10,8,['The third trainer is waiting among the hedges.'],'gymtrainer','g3');
 npc(17,5,['Welcome to my garden!','Show me how your Critters have grown.'],'leader');
 npc(17,15,['These roots block the central path. Defeat all three trainers and activate the garden mechanism.'],'switch');
 break;
 }
 // Older saves may place the character inside geometry introduced by the rebuild.
 // Relocate only when necessary, to the closest free walkable square.
 decorateExpandedOutdoor();
 prepareOutdoorPortals();
 prepareExplorationGeometry();
 clearBuildingScenery();
 // Author an unobstructed two-cell apron and visible door for every town room.
 for(const room of Object.values(TOWN_ROOMS))if(room.parent===s.area){
  const [dx,dy]=room.door;put(dx,dy,T.door);
  for(let xx=dx-1;xx<=dx+1;xx++)for(let yy=dy+1;yy<=dy+2;yy++)if(tiles[yy]?.[xx]!==T.roof&&tiles[yy]?.[xx]!==T.wall)put(xx,yy,T.path);
 }
 expandPlayableOutdoor(s.area);
 if(SETTLEMENT_PLANS[s.area]){buildSettlement(s.area);prepareExplorationGeometry();populateExpansionArea(s.area);}
 shapeEarlyNeighborhood(s.area);
 shapeRegionalWorld(s.area);
 extendEditorOutdoor(s.area);
 if(mapEditor)applyEditorBuild(s.area);
 restoreEditorExtensionPortals(s.area);
 // Reconstruct overnight occupancy from saved time, including preview chunks.
 assignNpcLifestyles(s.area,npcs);
 for(const p of npcs){if(npcResidence(s.area,p)&&npcResidenceRest(p)){p.indoors=true;p.x=-100;p.y=-100;npcFinishWalk(p);p.task='Resting'}}
 if(!preview&&TOWN_ROOMS[s.area]&&(s.x<1||s.x>=W-1||s.y<1||s.y>=H-1)){const [ex,ey]=roomExit(s.area);s.x=ex;s.y=ey-2}
 if(!preview&&(solidAt(s.x,s.y,true)||npcs.some(p=>p.x===s.x&&p.y===s.y&&!p.indoors))){
  const originX=s.x,originY=s.y;
  let found=false;
  for(let radius=1;radius<W+H&&!found;radius++){
   for(let dy=-radius;dy<=radius&&!found;dy++)for(let dx=-radius;dx<=radius;dx++){
    if(Math.abs(dx)+Math.abs(dy)!==radius)continue;
    const nx=originX+dx,ny=originY+dy;
    if(nx<1||ny<1||nx>=W-1||ny>=H-1||solidAt(nx,ny)||npcs.some(p=>p.x===nx&&p.y===ny))continue;
    s.x=nx;s.y=ny;found=true;break;
   }
  }
  if(!found){for(let yy=1;yy<H-1&&!found;yy++)for(let xx=1;xx<W-1;xx++)if(!solidAt(xx,yy)&&!npcs.some(p=>p.x===xx&&p.y===yy)){s.x=xx;s.y=yy;found=true;break}}
 }
 if(!preview){
  snapVisual();
  if(OUTDOOR_GRID[s.area])rememberOutdoorChunk(s.area,{tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H,constructionKey:s.area==='homestead'?homesteadGeometryKey():null});
 }

}
const worldNarratorQueue=[];let worldNarratorCurrent=null,worldNarratorTimer=null,worldNarratorFadeTimer=null;
function narratorBlocking(){return !!worldNarratorCurrent&&!worldNarratorCurrent.notice}
function hideWorldNarrator(){
 clearTimeout(worldNarratorTimer);worldNarratorTimer=null;
 clearTimeout(worldNarratorFadeTimer);worldNarratorFadeTimer=null;
 const dialog=$('dialog');
 dialog.classList.add('show','idle');dialog.setAttribute('aria-hidden','true');$('game').classList.remove('narrating','dialogue-active');
 // Keep the outgoing words and frame intact during the shared HUD fade.
 worldNarratorFadeTimer=setTimeout(()=>{
  worldNarratorFadeTimer=null;
  if(!dialog.classList.contains('idle'))return;
  dialog.classList.remove('notice');$('dialogText').textContent='';$('dialogHint').textContent='';
 },150);
}
function clearWorldNarrator(){hideWorldNarrator();worldNarratorQueue.length=0;worldNarratorCurrent=null;pendingStoryScene=null}
function suspendWorldNotice(){if(worldNarratorCurrent?.notice){worldNarratorQueue.unshift(worldNarratorCurrent);worldNarratorCurrent=null;hideWorldNarrator()}}
function say(lines,callback){enqueueWorldNarration(lines,false,callback)}
function notifyWorld(lines){enqueueWorldNarration(lines,true)}
function indexNotice(message){notifyWorld('Critter Index: '+message)}
function enqueueWorldNarration(lines,notice,callback){
 const list=(Array.isArray(lines)?lines:[lines]).filter(x=>typeof x==='string'&&x.trim());
 if(!list.length){if(callback)callback();return}
 if(notice&&[worldNarratorCurrent,...worldNarratorQueue].some(n=>n?.notice&&n.lines.join('\n')===list.join('\n')))return;
 const entry={lines:list.slice(),notice,callback};
 if(!notice&&worldNarratorCurrent?.notice){suspendWorldNotice();worldNarratorQueue.unshift(entry)}else worldNarratorQueue.push(entry);
 pumpWorldNarrator();
}
function pumpWorldNarrator(){
 if(worldNarratorCurrent||!worldNarratorQueue.length||modal||screen!=='game')return;
 worldNarratorCurrent=worldNarratorQueue.shift();if(!worldNarratorCurrent.notice)releaseMovement();renderWorldNarrator();
}
function renderWorldNarrator(){
 const n=worldNarratorCurrent;if(!n)return;
 clearTimeout(worldNarratorFadeTimer);worldNarratorFadeTimer=null;
 $('dialog').removeAttribute('aria-hidden');
 $('dialogText').textContent=n.lines[0];$('dialog').classList.remove('idle');$('dialog').classList.toggle('notice',n.notice);$('dialog').classList.add('show');$('game').classList.add('narrating');$('game').classList.toggle('dialogue-active',!n.notice);
 $('dialogHint').textContent=n.notice?'':'Tap anywhere to continue ▸';
 if(n.notice)worldNarratorTimer=setTimeout(advance,Math.max(2700,Math.min(6500,n.lines[0].length*45)));
}
function advance(){
 if(!worldNarratorCurrent||modal)return;
 clearTimeout(worldNarratorTimer);worldNarratorTimer=null;
 const n=worldNarratorCurrent;n.lines.shift();if(n.lines.length){renderWorldNarrator();return}
 worldNarratorCurrent=null;hideWorldNarrator();if(n.callback)n.callback();pumpWorldNarrator();
}
// Extract each sprite's visible alpha bounds once. Different walk frames contain
// different transparent padding; cropping and centering on feet eliminates the
// apparent sideways drifting and keeps every frame on the same ground line.
const spriteFrames={male:null,female:null};
function spriteMetrics(gender){
 if(spriteFrames[gender])return spriteFrames[gender];
 const im=sprites[gender];if(!im.complete||!im.naturalWidth)return null;
 const rows=gender==='female'?3:4,cellH=Math.floor(im.naturalHeight/rows);
 // Male sheet centers are approximately 27, 52, 76, 101 on a 128px sheet.
 const cuts=(gender==='male'?[0,39,64,89,128]:[0,32,64,96,128]).map(v=>Math.round(v*im.naturalWidth/128));
 const canvas=document.createElement('canvas');
 canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 if(!g)return null;
 g.drawImage(im,0,0);
 const data=g.getImageData(0,0,canvas.width,canvas.height).data;
 const result=[];
 for(let row=0;row<rows;row++){
  const frames=[];
  for(let col=0;col<4;col++){
   const cellStart=cuts[col],cellW=cuts[col+1]-cellStart;
   let minX=cellW,minY=cellH,maxX=-1,maxY=-1,torsoX=0,torsoN=0;
   for(let y=0;y<cellH;y++)for(let x=0;x<cellW;x++){
    const alpha=data[((row*cellH+y)*canvas.width+cellStart+x)*4+3];
    if(alpha<24)continue;
    if(x<minX)minX=x;if(y<minY)minY=y;
    if(x>maxX)maxX=x;if(y>maxY)maxY=y;
   }
   if(maxX<0){frames.push({sx:cellStart,sy:row*cellH,sw:cellW,sh:cellH,anchorX:cellW/2});continue}
   // Anchor horizontal position to the upper body, not to swinging legs.
   const torsoTop=minY+Math.floor((maxY-minY)*0.2);
   const torsoBottom=minY+Math.floor((maxY-minY)*0.65);
   for(let y=torsoTop;y<=torsoBottom;y++)for(let x=minX;x<=maxX;x++){
    if(data[((row*cellH+y)*canvas.width+cellStart+x)*4+3]>=100){torsoX+=x;torsoN++}
   }
   const center=torsoN?torsoX/torsoN:(minX+maxX)/2;
   frames.push({sx:cellStart+minX,sy:row*cellH+minY,sw:maxX-minX+1,sh:maxY-minY+1,anchorX:center-minX});
  }
  result.push(frames);
 }
 spriteFrames[gender]=result;
 return result;
}
function sprite(gender,x,y,d,f,scale=1,animation='idle'){
 // Phase 11.24.4: fixed native atlas rectangles, no per-frame cropping or anchor drift.
 const style=window.CRITTERS_PLAYER_STYLES.resolve(gender,s?.playerStyle);
 const primary=window.CRITTERS_PLAYER_STYLES.imageFor(style.id),hd=primary?.complete&&primary.naturalWidth===384&&primary.naturalHeight===192;
 const selected=hd?primary:window.CRITTERS_PLAYER_STYLES.imageFor(style.id,false);
 if(hd||(selected?.complete&&selected.naturalWidth===192&&selected.naturalHeight===96)){
  const q=window.CRITTERS_PLAYER_STYLES.frameRect(d,animation,f,hd);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(selected,q.sx,q.sy,q.sw,q.sh,x-q.anchorX*q.scale,y-q.anchorY*q.scale,q.sw*q.scale,q.sh*q.scale);
  const outfit=trainerOutfitColor();if(outfit){ctx.fillStyle=outfit;ctx.fillRect(x-2,y-18,4,4)}ctx.restore();return;
 }
 const im=sprites[gender];
 if(!im.complete||!im.naturalWidth){ctx.fillStyle='#c9685e';ctx.fillRect(x-10,y-28,20,28);return}
 const girl=gender==='female';f=animation==='walk'||animation==='run'?Math.max(0,Math.min(3,Math.floor(f)||0)):0;let row={down:0,up:1,left:2,right:3}[d],col=f;
 if(girl&&d==='left'){row=2;col=f%2}
 if(girl&&d==='right'){row=2;col=2+f%2}
 const frameData=spriteMetrics(gender)?.[row]?.[col];
 if(!frameData)return;
 const {sx,sy,sw,sh,anchorX}=frameData;
 // The character's feet stay on the same world coordinate in all frames.
 const pixelScale=1.58*scale;
 ctx.drawImage(im,sx,sy,sw,sh,x-anchorX*pixelScale,y-sh*pixelScale,sw*pixelScale,sh*pixelScale);
 const outfit=trainerOutfitColor();if(outfit){ctx.save();ctx.fillStyle=outfit;ctx.fillRect(x-3*scale,y-sh*pixelScale*.53,6*scale,4*scale);ctx.fillRect(x-2*scale,y-sh*pixelScale*.53+4*scale,3*scale,4*scale);ctx.restore()}
}
// Terrain topology is visual only: N/E/S/W mask, with stable world-edge links.
function terrainNeighbor(a,b,dx,dy){
 const x=a+dx,y=b+dy;
 if(x>=0&&y>=0&&x<W&&y<H)return tiles[y]?.[x];
 if(!OUTDOOR_GRID[s.area])return undefined;
 const id=s.area,k=id+':'+x+','+y;
 if(terrainBoundaryCache.has(k))return terrainBoundaryCache.get(k);
 const o=terrainOrigin(id),q=editorResolveWorld(o.x+x,o.y+y);
 let value;
 if(q&&q.area!==id&&OUTDOOR_GRID[q.area]){
  let chunk=terrainNeighborChunks.get(q.area);
  if(!chunk){chunk=mapEditor?.active?editorCaptureArea(q.area):outdoorChunk(q.area);terrainNeighborChunks.set(q.area,chunk)}
  value=chunk.tiles[q.y]?.[q.x];
 }else if(!q&&!(dx&&dy)){
  const dir=dx<0?'left':dx>0?'right':dy<0?'up':'down',link=OUTDOOR_LINKS[id]?.[dir],cross=dx?b:a;
  if(link&&OUTDOOR_GRID[link[0]]&&cross>=link[1]&&cross<=link[2])value=T.path;
 }
 terrainBoundaryCache.set(k,value);return value;
}
const terrainBoundaryCache=new Map(),terrainNeighborChunks=new Map(),terrainOrigins=new Map();
function resetTerrainFrame(){terrainBoundaryCache.clear();terrainNeighborChunks.clear();terrainOrigins.clear()}
function terrainOrigin(id){if(!terrainOrigins.has(id))terrainOrigins.set(id,outdoorOrigin(id));return terrainOrigins.get(id)}
function terrainWorldCell(a,b){const o=OUTDOOR_GRID[s.area]?terrainOrigin(s.area):{x:0,y:0};return [a+o.x,b+o.y]}
function terrainWorldSeed(a,b){const [u,v]=terrainWorldCell(a,b);return naturalSeed(u,v)}
const TERRAIN_CORNERS=[[-1,-1],[1,-1],[1,1],[-1,1]];
function terrainTopology(a,b,match){
 const n=match(terrainNeighbor(a,b,0,-1)),e=match(terrainNeighbor(a,b,1,0)),so=match(terrainNeighbor(a,b,0,1)),w=match(terrainNeighbor(a,b,-1,0));
 const adjacent=[[n,w],[n,e],[so,e],[so,w]];
 return {n,e,so,w,outer:adjacent.map(([u,v])=>!u&&!v),inner:adjacent.map(([u,v],i)=>u&&v&&!match(terrainNeighbor(a,b,...TERRAIN_CORNERS[i])))};
}
// Shared device-pixel bounds eliminate fractional-zoom hairline gaps.
function terrainFillCell(x,y,color){
 const m=ctx.getTransform();ctx.fillStyle=color;
 if(m.a>0&&m.d>0&&!m.b&&!m.c){
  const x0=(Math.round(x*m.a+m.e)-m.e)/m.a,x1=(Math.round((x+S)*m.a+m.e)-m.e)/m.a;
  const y0=(Math.round(y*m.d+m.f)-m.f)/m.d,y1=(Math.round((y+S)*m.d+m.f)-m.f)/m.d;
  ctx.fillRect(x0,y0,x1-x0,y1-y0);
 }else ctx.fillRect(x,y,S,S);
}
function terrainLandColor(a,b){
 if(s.area==='coastRoute'&&b>=coastalShoreline(a)-3)return '#d9c69c';
 return expansionGroundColor(s.area,T.grass)||'#75a65e';
}
function terrainLandFacing(t){return t===T.grass||t===T.tall||t===T.flower||t===T.rice||t===T.tree||t===T.rock||t===T.hedge}
function terrainCornerCuts(x,y,cuts,r,color){
 ctx.fillStyle=color;for(let i=0;i<4;i++)if(cuts[i]){
  const [dx,dy]=TERRAIN_CORNERS[i],cx=x+(dx>0?S:0),cy=y+(dy>0?S:0);
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx-dx*r,cy);ctx.quadraticCurveTo(cx,cy,cx,cy-dy*r);ctx.closePath();ctx.fill();
 }
}
function terrainClipShape(x,y,cuts,r){
 const [tl,tr,br,bl]=cuts.map(v=>v?r:0);
 ctx.beginPath();ctx.moveTo(x+tl,y);ctx.lineTo(x+S-tr,y);ctx.quadraticCurveTo(x+S,y,x+S,y+tr);
 ctx.lineTo(x+S,y+S-br);ctx.quadraticCurveTo(x+S,y+S,x+S-br,y+S);
 ctx.lineTo(x+bl,y+S);ctx.quadraticCurveTo(x,y+S,x,y+S-bl);ctx.lineTo(x,y+tl);ctx.quadraticCurveTo(x,y,x+tl,y);ctx.closePath();ctx.clip();
}
function terrainGrain(x,y,a,b,count=5,color='rgba(44,91,43,.075)'){
 const [u,v]=terrainWorldCell(a,b);ctx.fillStyle=color;
 for(let k=0;k<count;k++){const h=naturalSeed(u*7+k,v*11+k);ctx.fillRect(x+h%(S-3),y+(h>>>8)%(S-1),1+h%3,1)}
}
function terrainEdges(a,b,top){
 const facing=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>terrainLandFacing(terrainNeighbor(a,b,dx,dy))),sides=[[0,3],[0,1],[2,1],[2,3]];
 return {facing,cuts:top.outer.map((v,i)=>v&&sides[i].every(j=>facing[j])),inner:top.inner.map((v,i)=>v&&terrainLandFacing(terrainNeighbor(a,b,...TERRAIN_CORNERS[i])))};
}
function terrainMask(a,b,accept){
 return [[0,-1],[1,0],[0,1],[-1,0]].reduce((m,[dx,dy],i)=>m|(accept(terrainNeighbor(a,b,dx,dy))?1<<i:0),0);
}
function pathArt(mask,stone=false){
 const prefix=stone?'stone-path':'dirt';
 const full=stone?'stone-path-full':'dirt-path';
 // Straight original is E/W; corner 01 opens E/S; junction 02 opens N/E/S.
 const shapes={10:['horizontal',0],5:['horizontal',1],6:['turn-01',0],12:['turn-01',1],9:['turn-01',2],3:['turn-01',3],7:['junction-02',0],14:['junction-02',1],13:['junction-02',2],11:['junction-02',3],15:['junction-01',0]};
 const v=shapes[mask];return v?[prefix+'-'+v[0],v[1]]:[full,0];
}
function drawTerrainArt(name,x,y,turn=0){
 const im=uploadedArt(name);if(!im||im.naturalWidth!==32||im.naturalHeight!==32)return false;
 // Avoid per-cell save/restore for the common unrotated case.
 if(!turn){ctx.drawImage(im,x,y,S,S);return true}
 ctx.save();ctx.translate(x+S/2,y+S/2);ctx.rotate(turn*Math.PI/2);ctx.drawImage(im,-S/2,-S/2,S,S);ctx.restore();return true;
}
function drawConnectedTerrain(t,x,y,a,b){
 const seed=((a*73856093)^(b*19349663))>>>0;
 const outdoor=!!OUTDOOR_GRID[s.area];
 if(t===T.grass&&outdoor){
  const name=seed%29===0?'grass-pebbles':seed%13===0?'grass-02':seed%5===0?'grass-01':'grass-plain';
  return drawTerrainArt(name,x,y)||drawTerrainArt('grass-plain',x,y);
 }
 if(t===T.path||t===T.stone){
  // Keep broad roads filled; only narrow corridors use shaped edges.
  const mask=terrainMask(a,b,n=>n===T.path||n===T.stone);
  const [name,turn]=pathArt(mask,t===T.stone);
  const full=t===T.stone?'stone-path-full':'dirt-path';
  const wide=[[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy],i)=>{
   const [ex,ey]=[[1,0],[0,1],[-1,0],[0,-1]][i];
   const matches=v=>v===T.path||v===T.stone;
   return matches(terrainNeighbor(a,b,dx,dy))&&matches(terrainNeighbor(a,b,ex,ey))&&matches(terrainNeighbor(a,b,dx+ex,dy+ey));
  });
  return wide?drawTerrainArt(full,x,y):drawTerrainArt(name,x,y,turn)||drawTerrainArt(full,x,y);
 }
 if(t===T.water){
  const bank=terrainMask(a,b,n=>n!==undefined&&n!==T.water);
  // The bank sprite is grass above water. Use it only on a single natural land edge.
  const natural=terrainMask(a,b,n=>n===T.grass||n===T.flower||n===T.tall||n===T.tree);
  const turns={1:0,2:1,4:2,8:3};
  if(outdoor&&bank===natural&&Object.prototype.hasOwnProperty.call(turns,bank)&&drawTerrainArt('riverbank-01',x,y,turns[bank]))return true;
  return drawTerrainArt(['water-01','water-02','water-03'][seed%3],x,y)||drawTerrainArt('water-01',x,y);
 }
 if(t===T.rock&&s.area==='cave'){
  const mask=terrainMask(a,b,n=>n===T.rock);
  if(mask===15&&drawTerrainArt(seed%2?'cliff-high-01':'cliff-high-02',x,y))return true;
 }
 return false;
}
// Stable, area-aware natural artwork; never modifies tile or encounter data.
function naturalSeed(x,y){return ((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)}
// New outdoor scenery is selected deterministically, without changing map data.
const OUTDOOR_SCENERY=Object.freeze({
 trees:['outdoor-tree-1-026','outdoor-tree-2-052','outdoor-tree-3-018'],
 rocks:['outdoor-rock-1-058','outdoor-rock-2-084','outdoor-rock-3-073'],
 flowers:['outdoor-flowers-grass-1-045','outdoor-flowers-grass-2-076','outdoor-flowers-grass-3-063'],
 shrubs:['outdoor-shrub-1-036','outdoor-shrub-2-068','outdoor-shrub-3-037']
});
function naturalTreeName(area,seed){
 if(area==='route2')return seed%3===0?OUTDOOR_SCENERY.trees[1]:'outdoor-bamboo-3-059';
 if(area==='forest'||area==='route3'||area==='ridge')return OUTDOOR_SCENERY.trees[1+seed%2];
 return OUTDOOR_SCENERY.trees[seed%3];
}
function naturalTileName(t,a,b){
 const n=naturalSeed(a,b);
 if(t===T.tall)return ['tall-grass-01','tall-grass-02','tall-grass-03'][n%3];
 if(t===T.rice)return ['paddy-01','paddy-02','paddy-03'][n%3];
 if(t===T.flower)return OUTDOOR_SCENERY.flowers[n%3];
 if(t===T.rock)return OUTDOOR_GRID[s.area]?OUTDOOR_SCENERY.rocks[n%3]:['rock-small','rock-moss','rocks-cluster'][n%3];
 if(t===T.hedge)return OUTDOOR_GRID[s.area]&&s.area!=='homestead'?OUTDOOR_SCENERY.shrubs[n%3]:'hedge-horizontal';
 return null;
}
function naturalTileReady(t,a,b){const name=naturalTileName(t,a,b);return !!(name&&uploadedArt(name))}
function drawNaturalTile(t,x,y,a,b){
 const name=naturalTileName(t,a,b);if(!name||!uploadedArt(name))return false;
 // Ground is painted by the continuous terrain pass; avoid square grass stamps.
 if(t===T.rice||t===T.tall){
  ctx.save();ctx.translate(x+S/2,y+S);ctx.rotate(windAt(a,b,performance.now())*.018);
  const result=t===T.rice?drawUploadedArt(name,-S/2,-S,S,S):drawUploadedFit(name,-S/2,-S,S,S);ctx.restore();return result;
 }
 return drawUploadedFit(name,x,y,S,S);
}
function naturalDecoration(area,seed,t,nearTree){
 if(t===T.water&&area==='garden'&&seed%13===0)return seed%2?'lily-pads':'lily-flowers';
 if(t!==T.grass)return null;
 if(isSnowDistrict(area))return null;
 if(sanctuaryKind(area)||area==='eclipseSite'||area==='leagueGrounds')return null;
 if(area==='ancientRoute'||area==='ancientTown')return seed%43===0?'outdoor-shrub-3-037':seed%59===0?'outdoor-flowers-grass-2-076':null;
 if(area==='highlandTown')return seed%31===0?OUTDOOR_SCENERY.flowers[seed%3]:seed%53===0?'outdoor-shrub-3-037':null;
 if(area==='ashPass')return seed%89===0?'outdoor-stump-1-075':null;
 if(isVolcanicDistrict(area))return seed%53===0?'outdoor-shrub-3-037':null;
 if(area==='canyonRoute'||area==='canyonTown')return seed%41===0?'outdoor-shrub-3-037':seed%67===0?'outdoor-flowers-grass-2-076':null;
 if(area==='marshRoute'||area==='marshTown')return seed%37===0?'outdoor-shrub-3-037':seed%31===0?OUTDOOR_SCENERY.flowers[seed%3]:null;
 if(area==='coastRoute'||area==='harborTown')return seed%29===0?OUTDOOR_SCENERY.flowers[seed%3]:seed%43===0?'outdoor-shrub-3-037':null;
 if(nearTree&&(area==='forest'||area==='route2')){
  if(seed%59===0)return 'outdoor-log-1-069';
  if(seed%47===0)return 'outdoor-stump-1-075';
  if(seed%19===0)return seed%2?'mushrooms-brown':'mushrooms-red';
 }
 if((area==='garden'||area==='village'||area==='town')&&seed%41===0)return OUTDOOR_SCENERY.shrubs[seed%3];
 if(seed%17===0)return OUTDOOR_SCENERY.flowers[seed%3];
 return null;
}
// Curated landscaping from the new outdoor pack, never on a road or entrance.
// Ordered garden modules: symmetric public frontage, domestic side yards,
 // and service areas. Dimensions are in tiles, not arbitrary sprite stretches.
const YARD_MODULES=Object.freeze({
 home:{
  front:[['outdoor-planter-1-161',1,1,1],['outdoor-garden-bed-1-165',1,2,2],['outdoor-flowers-grass-1-045',0,1,1],['outdoor-shrub-3-037',1,1,1]],
  side:[['outdoor-clothesline-3-203',1,2,1],['outdoor-trellis-1-169',1,1,2],['outdoor-woodpile-2-100',1,1,1],['outdoor-basket-1-158',1,1,1]]
 },
 lab:{
  front:[['outdoor-planter-2-154',1,1,1],['outdoor-bench-2-148',1,2,1],['outdoor-shrub-2-068',1,1,1],['outdoor-flowers-grass-2-076',0,1,1]],
  side:[['outdoor-noticeboard-2-143',1,1,1],['outdoor-crate-1-151',1,1,1],['outdoor-planter-1-161',1,1,1]]
 },
 center:{
  front:[['outdoor-planter-1-161',1,1,1],['outdoor-bench-2-148',1,2,1],['outdoor-garden-bed-3-211',1,2,2],['outdoor-flowers-grass-2-076',0,1,1]],
  side:[['outdoor-shrub-2-068',1,1,1],['outdoor-bench-3-158',1,2,1],['outdoor-planter-2-154',1,1,1]]
 },
 shop:{
  front:[['outdoor-planter-2-154',1,1,1],['outdoor-market-stall-2-167',1,2,2],['outdoor-basket-1-158',1,1,1],['outdoor-flowers-grass-3-063',0,1,1]],
  side:[['outdoor-crate-1-151',1,1,1],['outdoor-barrel-1-144',1,1,1],['outdoor-sack-1-155',1,1,1],['outdoor-crate-3-190',1,1,1]]
 },
 gym:{
  front:[['outdoor-stone-lantern-3-217',1,1,1],['outdoor-garden-bed-3-211',1,2,2],['outdoor-shrub-2-068',1,1,1],['outdoor-flowers-grass-3-063',0,1,1]],
  side:[['outdoor-planter-3-227',1,1,1],['outdoor-rock-3-073',1,1,1],['outdoor-trellis-1-169',1,1,2],['outdoor-flowers-grass-2-076',0,1,1]]
 }
});
const yardCache=new WeakMap(),yardFootprintCache=new WeakMap();
function yardFootprint(area){
 if(!yardFootprintCache.has(tiles)){
  const occupied=new Set(),solid=new Set();
  for(const o of buildingYardLayout(area))for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++){const k=key(x,y);occupied.add(k);if(o.solid)solid.add(k)}
  yardFootprintCache.set(tiles,{occupied,solid});
 }
 return yardFootprintCache.get(tiles);
}
function yardBuildings(area){
 if(area==='village')return VILLAGE_HOUSES.map(h=>({...h,style:h.kind==='lab'?'lab':'home'}));
 return (TOWN_EXTERIORS[area]||[]).map(h=>({...h,style:h.style|| (h.label==='GRASS GYM'?'gym':h.label==='CRITTER CENTER'?'center':h.art?.startsWith('shop-')?'shop':'home'),door:h.door??(h.label==='GRASS GYM'?24:Object.values(TOWN_ROOMS).find(r=>r.parent===area&&r.door[0]>=h.x&&r.door[0]<h.x+h.w&&r.door[1]===h.y+h.h+1)?.door[0]??h.x+Math.floor(h.w/2))}));
}
function yardCellAllowed(area,x,y,buildings){
 if(x<2||y<2||x>=W-2||y>=H-2||tiles[y]?.[x]!==T.grass||buildingSceneryReserved(area,x,y))return false;
 if((area==='highlandTown'||area==='ancientTown')&&y>=28&&x>=3&&x<=21)return false;
 if(buildings.some(h=>Math.abs(x-h.door)<=1&&y>=h.y+h.h&&y<=h.y+h.h+4))return false;
 if(villageObstacles.has(key(x,y))||route1Blocked.has(key(x,y))||settlementPublicProps(area).some(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h))return false;
 if(npcs.some(p=>Math.abs((p.homeX??p.x)-x)+Math.abs((p.homeY??p.y)-y)<=1))return false;
 if(explorationSiteAt(area,x,y)||explorationObjectAt(area,x,y)||secretEntranceAt(area,x,y))return false;
 return true;
}
function yardContains(o,x,y){return x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h}
function buildingYardLayout(area){const items=baseBuildingYardLayout(area);return mapEditor?mapEditor.patchList(area,items,o=>'yard:'+o.x+','+o.y+':'+o.name):items}
function baseBuildingYardLayout(area){
 if(!['village','town','garden'].includes(area)&&!SETTLEMENT_PLANS[area])return [];
 if(yardCache.has(tiles))return yardCache.get(tiles);
 const buildings=yardBuildings(area),used=new Set(),out=[];
 const road=(x,y)=>[T.path,T.stone,T.door].includes(tiles[y]?.[x]);
 const occupied=(x,y)=>out.some(o=>o.solid&&yardContains(o,x,y));
 // Check connectivity of all remaining grass/path cells within the local yard.
 // Solid props must not close a one-cell passage or isolate an entrance.
 function fits(x,y,w,h,solid){
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
   if(used.has(key(xx,yy))||!yardCellAllowed(area,xx,yy,buildings))return false;
   if(solid&&[[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>road(xx+dx,yy+dy)))return false;
  }
  if(solid){
   const blocked=(xx,yy)=>xx>=x&&xx<x+w&&yy>=y&&yy<y+h||occupied(xx,yy)||!yardCellAllowed(area,xx,yy,buildings)&&!road(xx,yy);
   const perimeter=[];
   for(let xx=x;xx<x+w;xx++)perimeter.push([xx,y-1],[xx,y+h]);
   for(let yy=y;yy<y+h;yy++)perimeter.push([x-1,yy],[x+w,yy]);
   const open=perimeter.filter(([xx,yy])=>!blocked(xx,yy));
   if(!open.length)return false;
   const minX=x-2,maxX=x+w+1,minY=y-2,maxY=y+h+1;
   const seen=new Set([key(...open[0])]),q=[open[0]];
   for(let i=0;i<q.length;i++){
    const [xx,yy]=q[i];for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
     const nx=xx+dx,ny=yy+dy,k=key(nx,ny);
     if(nx<minX||nx>maxX||ny<minY||ny>maxY||seen.has(k)||blocked(nx,ny))continue;
     seen.add(k);q.push([nx,ny]);
    }
   }
   if(open.some(([xx,yy])=>!seen.has(key(xx,yy))))return false;
  }
  return true;
 }
 function place(spec,x,y){
  const [name,solid,w,h]=spec;if(!fits(x,y,w,h,solid))return false;
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)used.add(key(xx,yy));
  out.push({name,solid,x,y,w,h});return true;
 }
 for(const h of buildings){
  const front=h.y+h.h+2,modules=YARD_MODULES[h.style];
  // Mirror the front beds and planters around the door, with an open central approach.
  for(const side of [-1,1]){
   const offset=side<0?-3:3;
   for(let i=0;i<modules.front.length;i++){
    const spec=modules.front[i],w=spec[2];
    const base=h.door+offset+(side<0?1-w:0);
    const candidates=[[base,front+i%2*2],[base+side*2,front+i%2*2],[base,front+3],[base+side*3,front+2]];
    for(const [x,y] of candidates)if(place(spec,x,y))break;
   }
   // Parallel flower borders, not random vegetation on the walking approach.
   for(let d=0;d<3;d++)for(let k=0;k<3;k++){
    const x=h.door+side*(2+k),y=front+d;
    if((d+k)%2===0)place(['outdoor-flowers-grass-'+(h.style==='gym'?'3-063':'2-076'),0,1,1],x,y);
   }
  }
  // Functional side-yard grouping: laundry and vegetables at homes,
  // deliveries beside shops, quieter seating at public buildings.
  for(let side of [-1,1]){
   for(let i=0;i<modules.side.length;i++){
    const spec=modules.side[i],w=spec[2];
    const x=side<0?h.x-2-w:h.x+h.w+2;
    const y=h.y+h.h-1+i%3*2;
    for(const [xx,yy] of [[x,y],[x+side,y],[x,front+Math.floor(i/2)*2]])if(place(spec,xx,yy))break;
   }
  }
  // Finish each frontage with small, walkable flower clusters on eligible grass.
  for(let x=h.x-1;x<=h.x+h.w;x++)for(let y=front;y<=front+2;y++)
   if(Math.abs(x-h.door)>1&&(x+y)%3===0)place(['outdoor-flowers-grass-1-045',0,1,1],x,y);
 }
 yardCache.set(tiles,out);return out;
}
function drawBuildingYards(ox,oy,w,h){
 for(const o of buildingYardLayout(s.area)){
  const x=o.x*S-ox,y=o.y*S-oy,ww=o.w*S,hh=o.h*S;
  if(x+ww<0||y+hh<0||x>w||y>h)continue;
  if(o.solid){
   queueSolarShadow(x+ww/2,y+hh,ww*.7,Math.min(hh,42));
   sceneryLayer(s.area+':yard:'+o.x+','+o.y,x+2,y+2,ww-4,hh-4,y+hh,()=>drawUploadedFit(o.name,x+2,y+2,ww-4,hh-4));
  }else drawUploadedFit(o.name,x+3,y+5,ww-6,hh-8);
 }
}
function drawNaturalDetails(ox,oy,w,h){
 if(!OUTDOOR_GRID[s.area]||s.area==='homestead')return;
 const x0=Math.max(1,Math.floor(ox/S)),x1=Math.min(W-1,Math.ceil((ox+w)/S));
 const y0=Math.max(1,Math.floor(oy/S)),y1=Math.min(H-1,Math.ceil((oy+h)/S));
 const yard=yardFootprint(s.area).occupied,publicProps=settlementPublicProps(s.area),actors=new Set(npcs.filter(p=>!p.indoors).map(p=>key(p.x,p.y)));
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const t=tiles[y]?.[x];if(t!==T.grass&&t!==T.water||buildingSceneryReserved(s.area,x,y)||yard.has(key(x,y))||publicProps.some(o=>yardContains(o,x,y)))continue;
  // Avoid actor positions, doors, roads and named sites; small ground details are walkable.
  if(actors.has(key(x,y)))continue;
  if(s.area==='village'&&villageObstacles.has(key(x,y)))continue;
  if(s.area==='route1'&&route1Blocked.has(key(x,y)))continue;
  const neighbors=[tiles[y-1]?.[x],tiles[y+1]?.[x],tiles[y]?.[x-1],tiles[y]?.[x+1]];
  if(neighbors.some(v=>v===T.door||v===T.path||v===T.stone))continue;
  const name=naturalDecoration(s.area,naturalSeed(x,y),t,neighbors.includes(T.tree));
  if(name&&!mapEditor?.nativeChange(s.area,'public:natural:'+x+','+y)&&!explorationSiteAt(s.area,x,y)&&!explorationObjectAt(s.area,x,y)&&!secretEntranceAt(s.area,x,y))drawUploadedFit(name,x*S-ox+4,y*S-oy+7,S-8,S-10);
 }
 drawEditorNaturalOverrides(s.area,ox,oy,w,h);
}
// Continuous ground colors with irregular world-space texture. No square
// terrain sprites are stamped into the grass, roads, ponds or cave floor.
// Paint the union of walkable road cells. Shared edges are never outlined.
function drawContinuousPath(t,x,y,a,b){
 const road=v=>v===T.path||v===T.stone,top=terrainTopology(a,b,road),{facing,cuts,inner}=terrainEdges(a,b,top);
 const stone=t===T.stone,canyon=s.area==='canyonTown'||s.area==='canyonRoute',fill=stone?((s.area==='ancientRoute'||s.area==='ancientTown')?'#979b88':s.area==='highlandTown'?'#b0ad96':isSnowDistrict(s.area)?'#a6b6bd':isVolcanicDistrict(s.area)?'#797775':canyon?'#b7a38a':'#aaa899'):expansionGroundColor(s.area,T.path)||'#c6ae82';
 const land=terrainLandColor(a,b),seed=terrainWorldSeed(a,b),r=5;
 terrainFillCell(x,y,fill);terrainCornerCuts(x,y,cuts,r,land);
 ctx.save();terrainClipShape(x,y,cuts,r);
 const edges=[[0,0,0,5],[S,0,S-5,0],[0,S,0,S-5],[0,0,5,0]];
 for(let i=0;i<4;i++){
  if(!facing[i])continue;const [x0,y0,x1,y1]=edges[i],g=ctx.createLinearGradient(x+x0,y+y0,x+x1,y+y1);
  g.addColorStop(0,land+'88');g.addColorStop(1,land+'00');ctx.fillStyle=g;
  if(x0===x1)ctx.fillRect(x,y+Math.min(y0,y1),S,5);else ctx.fillRect(x+Math.min(x0,x1),y,5,S);
 }
 terrainCornerCuts(x,y,inner,5,land+'66');
 if(stone&&(s.area==='ancientRoute'||s.area==='ancientTown')){
  ctx.strokeStyle='#626e5945';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y+16);ctx.lineTo(x+S,y+16);ctx.moveTo(x+12,y);ctx.lineTo(x+12,y+16);ctx.moveTo(x+23,y+16);ctx.lineTo(x+23,y+S);ctx.stroke();
  if(seed%3===0){ctx.fillStyle='#6f895b55';ctx.fillRect(x+2,y+3,8,3);ctx.fillRect(x+3,y+6,4,3);}
 }
 terrainGrain(x,y,a,b,5,stone?'rgba(76,77,66,.11)':'rgba(107,81,45,.10)');ctx.restore();
}
function drawCoastalDeck(x,y,a,b){
 ctx.fillStyle='#a68660';ctx.fillRect(x,y,S,S);
 for(let k=0;k<4;k++){ctx.fillStyle=k%2?'#b89a70':'#c3a57c';ctx.fillRect(x,y+k*8+1,S,7);ctx.fillStyle='#775e45';ctx.fillRect(x,y+k*8,S,1)}
 ctx.fillStyle='#68513c';
 for(const xx of [3,S-4])for(const yy of [5,21])ctx.fillRect(x+xx,y+yy,1,2);
}
function drawMarshWaterPlants(x,y,a,b,now){
 const seed=naturalSeed(a,b);
 const edge=[[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>terrainNeighbor(a,b,dx,dy)===T.grass||terrainNeighbor(a,b,dx,dy)===T.tall);
 if(!edge||seed%4!==0)return;
 ctx.save();ctx.beginPath();ctx.rect(x+5,y+5,S-10,S-10);ctx.clip();
 const drift=reducedWorldMotion()?0:Math.sin(now*.0012+a+b)*.8;
 ctx.fillStyle='#708f58';
 for(let k=0;k<3;k++){const px=x+8+(seed+k*7)%15,py=y+9+((seed>>>5)+k*11)%14;ctx.beginPath();ctx.ellipse(px+drift,py,4+k%2,3,0,.35,Math.PI*2-.3);ctx.lineTo(px+drift,py);ctx.fill();}
 if(seed%3===0){ctx.fillStyle='#d6c4b5';ctx.beginPath();ctx.arc(x+16+drift,y+14,2.2,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function drawMarshDeck(x,y,a,b){
 const deck=(x,y)=>marshDeckCell(s.area,x,y)||sanctuaryDeckCell(s.area,x,y);
 const vertical=deck(a,b-1)&&deck(a,b+1);
 ctx.fillStyle='#6b614b';ctx.fillRect(x,y,S,S);
 for(let k=0;k<4;k++){
  ctx.fillStyle=k%2?'#a59572':'#b6a681';
  if(vertical)ctx.fillRect(x,y+k*8+1,S,7);else ctx.fillRect(x+k*8+1,y,7,S);
 }
 ctx.fillStyle='#615442';
 for(const xx of [3,S-4])for(const yy of [5,21])ctx.fillRect(x+xx,y+yy,2,2);
 // Only edge trim: the walkable deck remains full width.
 ctx.fillStyle='#76684e';
 if(!deck(a-1,b)&&vertical)ctx.fillRect(x,y,2,S);
 if(!deck(a+1,b)&&vertical)ctx.fillRect(x+S-2,y,2,S);
}
function drawContinuousWater(x,y,a,b){
 const top=terrainTopology(a,b,v=>v===T.water),{facing,cuts,inner}=terrainEdges(a,b,top),land=terrainLandColor(a,b),r=5;
 const coastal=s.area==='coastRoute'||s.area==='harborTown'||s.area==='legendaryReserveA',marsh=s.area==='marshRoute'||s.area==='marshTown'||s.area==='legendaryReserveB',thermal=isVolcanicDistrict(s.area)||s.area==='legendaryReserveC';
 const fill=thermal?'#508c86':coastal?'#417f91':marsh?'#52796c':'#548f9b';
 const bank=thermal?'#c9b38b':coastal?'#dfd5af':marsh?'#a6a77c':'#9abda0',shallow=thermal?'#a2c7b1':coastal?'#8ec5bc':marsh?'#83a58b':'#80b4b1';
 terrainFillCell(x,y,fill);terrainCornerCuts(x,y,cuts,r,land);
 ctx.save();terrainClipShape(x,y,cuts,r);
 const edges=[[0,0,0,7],[S,0,S-7,0],[0,S,0,S-7],[0,0,7,0]];
 for(let i=0;i<4;i++){
  if(!facing[i])continue;const [x0,y0,x1,y1]=edges[i],g=ctx.createLinearGradient(x+x0,y+y0,x+x1,y+y1);
  g.addColorStop(0,bank);g.addColorStop(.35,shallow);g.addColorStop(1,shallow+'00');ctx.fillStyle=g;
  if(x0===x1)ctx.fillRect(x,y+Math.min(y0,y1),S,7);else ctx.fillRect(x+Math.min(x0,x1),y,7,S);
 }
 terrainCornerCuts(x,y,inner,6,shallow+'99');ctx.restore();
}
function drawSnowGround(t,x,y,a,b){
 terrainFillCell(x,y,'#dce7e6');terrainGrain(x,y,a,b,6,'#bcced344');
 if(t===T.tall||t===T.flower){
  ctx.strokeStyle='#7f9290';ctx.lineWidth=1.3;
  for(let k=0;k<4;k++){const px=x+5+k*7,py=y+27-k%2*3;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+2,py-9);ctx.lineTo(px+5,py-12);ctx.stroke()}
 }
}
function drawFrozenLake(x,y,a,b){
 const top=terrainTopology(a,b,v=>v===T.water),{facing,cuts,inner}=terrainEdges(a,b,top),seed=terrainWorldSeed(a,b);
 terrainFillCell(x,y,'#9ebdc9');terrainCornerCuts(x,y,cuts,4,'#dce7e6');ctx.save();terrainClipShape(x,y,cuts,4);
 ctx.fillStyle='#c5d9df';
 if(facing[0])ctx.fillRect(x,y,S,2);if(facing[1])ctx.fillRect(x+S-2,y,2,S);if(facing[2])ctx.fillRect(x,y+S-2,S,2);if(facing[3])ctx.fillRect(x,y,2,S);
 terrainCornerCuts(x,y,inner,4,'#dce7e677');
 ctx.strokeStyle='#e2f0ee88';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+5,y+7+seed%9);ctx.lineTo(x+16,y+15);ctx.lineTo(x+25,y+12);ctx.stroke();ctx.restore();
}
function drawAshGround(t,x,y,a,b){
 terrainFillCell(x,y,'#817d7d');terrainGrain(x,y,a,b,8,'#c1b9b04a');terrainGrain(x,y,a,b,5,'#5d585944');
 if(t===T.tall){
  ctx.strokeStyle='#59534d';ctx.lineWidth=1.4;
  for(let k=0;k<4;k++){const px=x+5+k*7,py=y+27-k%2*3;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+2,py-11);ctx.lineTo(px+5,py-15);ctx.moveTo(px+1,py-7);ctx.lineTo(px-3,py-10);ctx.stroke()}
 }
}
function seamlessGround(t,x,y,a,b){
 const colors={[T.grass]:'#75a65e',[T.path]:'#c6ae82',[T.stone]:'#aaa899',[T.water]:'#629fa5',[T.rice]:'#829d68',[T.tall]:'#75a65e',[T.flower]:'#75a65e'};
 const color=(t===T.grass||t===T.tall||t===T.flower||t===T.path)?expansionGroundColor(s.area,t)||colors[t]:colors[t];if(!color)return false;
 if(t===T.water){if(isSnowDistrict(s.area))drawFrozenLake(x,y,a,b);else drawContinuousWater(x,y,a,b);return true;}
 if(isSnowDistrict(s.area)&&(t===T.grass||t===T.tall||t===T.flower)){drawSnowGround(t,x,y,a,b);return true;}
 if(t===T.path&&coastalDeckCell(s.area,a,b)){drawCoastalDeck(x,y,a,b);return true;}
 if(t===T.path&&(marshDeckCell(s.area,a,b)||sanctuaryDeckCell(s.area,a,b))){drawMarshDeck(x,y,a,b);return true;}
 if(s.area==='leagueGrounds'&&t===T.path&&leagueStairCell(a,b)){drawHighlandSteps(x,y);return true;}
 if(s.area==='highlandTown'&&t===T.path&&highlandStepCell(a,b)){drawHighlandSteps(x,y);return true;}
 if(s.area==='ashPass'&&(t===T.grass||t===T.tall)){drawAshGround(t,x,y,a,b);return true;}
 const ground=t===T.grass||t===T.tall||t===T.flower;
 if(ground)terrainFillCell(x,y,terrainLandColor(a,b));else if(!OUTDOOR_GRID[s.area]||(t!==T.path&&t!==T.stone))terrainFillCell(x,y,color);
 const n=naturalSeed(a,b);
 if(OUTDOOR_GRID[s.area]&&(t===T.path||t===T.stone)){
  drawContinuousPath(t,x,y,a,b);return true;
 }
 if(OUTDOOR_GRID[s.area]&&ground){
  terrainGrain(x,y,a,b,5,terrainLandColor(a,b)==='#d9c69c'?'#a58d6430':'rgba(44,91,43,.075)');
  if(t===T.grass)return true;
 }
 if(t===T.water){
  ctx.fillStyle='rgba(203,237,229,.13)';ctx.fillRect(x+((n>>>4)%23),y+((n>>>12)%26),5+n%8,1);
 }else if(!ground||!OUTDOOR_GRID[s.area]){
  const dark=t===T.path||t===T.stone?'rgba(91,76,54,.12)':'rgba(33,91,44,.13)';
  ctx.fillStyle=dark;
  for(let k=0;k<4;k++){const h=naturalSeed(a*5+k,b*7+k);ctx.fillRect(x+(h%30),y+((h>>>8)%30),1+(h%3),1)}
 }
 if(t===T.tall||t===T.flower||t===T.rice){
  const art=naturalTileName(t,a,b);
  if(t===T.rice){drawRiceClump(x,y,a,b,performance.now());return true}
  // Sparse vegetation remains organic and does not cover the entire ground cell.
  if(art&&uploadedArt(art)){ctx.save();ctx.translate(x+16,y+28);if(t===T.tall)ctx.rotate(windAt(a,b,performance.now())*.02);drawUploadedFit(art,-13,-23,26,25);ctx.restore()}
  else if(t===T.flower){ctx.fillStyle='#e8cfb7';ctx.fillRect(x+9,y+13,3,3);ctx.fillStyle='#dca2ad';ctx.fillRect(x+21,y+21,3,3)}
  else{ctx.strokeStyle='#467b43';for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(x+6+k*6,y+27);ctx.lineTo(x+9+k*6,y+14);ctx.stroke()}}
 }
 return true;
}
// Grass Gym artwork follows the authored tile grid; rendering never changes collision.
function gymTileArt(t,a,b){
 if(t===T.wall)return 'gym-plain-wall-01';
 if(t===T.hedge){
  const n=tiles[b-1]?.[a]===T.hedge, south=tiles[b+1]?.[a]===T.hedge;
  const e=tiles[b]?.[a+1]===T.hedge,w=tiles[b]?.[a-1]===T.hedge;
  return n&&south&&e&&w?'gym-hedge-cross-01':n||south||e||w?'gym-hedge-straight-01':'gym-hedge-column-01';
 }
 if(t===T.gate)return 'gym-vine-wall-06';
 if(t===T.mat)return 'gym-leaf-platform-01';
 if(t===T.door||t===T.path)return 'gym-floor-stone-01';
 if(t===T.grass||t===T.flower)return 'gym-floor-grass-01';
 return 'gym-floor-wood-01';
}
function drawGymTile(t,x,y,a,b){
 const solid=t===T.wall||t===T.hedge||t===T.gate;
 const base=solid?'gym-floor-moss-stone-01':gymTileArt(t,a,b);
 ctx.fillStyle=solid?'#627b52':t===T.path||t===T.door?'#a3a696':'#897b56';
 ctx.fillRect(x,y,S+.5,S+.5);
 drawUploadedArt(base,x,y,S+.5,S+.5);
 if(solid&&!drawUploadedArt(gymTileArt(t,a,b),x,y,S+.5,S+.5)){
  ctx.fillStyle=t===T.wall?'#6c7165':t===T.gate?'#644c31':'#397b3e';ctx.fillRect(x+1,y+1,S-2,S-2);
 }
 if(t===T.door){ctx.fillStyle='#dfd4a9';ctx.fillRect(x+5,y+S-4,S-10,3)}
}
function drawGymDecor(ox,oy){
 const fit=(n,x,y,w,h)=>drawUploadedFit(n,x*S-ox,y*S-oy,w*S,h*S);
 // Decoration remains inside the outer wall footprint or the existing switch tile.
 for(const x of [3, W-5])fit('gym-window-wall-01',x,0,2,1);
 for(const x of [9,W-11])fit('gym-wall-banner-01',x,0,2,1);
 for(const x of [1,W-2])fit('gym-lamp-wall-01',x,0,1,1);
 for(const y of [4,12,20])for(const x of [0,W-1])fit('gym-potted-plant-01',x,y,1,1);
 for(const x of [6,12,18,24])if(tiles[6]?.[x]===T.hedge)fit('gym-flower-bush-01',x,6,1,1);
 const p=npcs.find(p=>p.kind==='switch');
 if(p){
  const x=(p.homeX??p.x),y=(p.homeY??p.y);
  fit('gym-leaf-switch-01',x,y,1,1);
  ctx.fillStyle=s.puzzles.gate?'#a9e4a5':'#e4b56a';ctx.beginPath();ctx.arc((x+.5)*S-ox,(y+.8)*S-oy,3,0,Math.PI*2);ctx.fill();
 }
}
// Terrain-only cliff faces stay inside their solid tile; no scenery overlaps roads.
function drawCanyonCliff(x,y,a,b){
 const n=terrainNeighbor(a,b,0,-1)===T.rock,e=terrainNeighbor(a,b,1,0)===T.rock;
 const south=terrainNeighbor(a,b,0,1)===T.rock,w=terrainNeighbor(a,b,-1,0)===T.rock;
 const seed=naturalSeed(a,b),top=south?S:19;
 ctx.fillStyle='#b49a70';ctx.fillRect(x,y,S,S);
 ctx.fillStyle='#8c614b';ctx.fillRect(x+(w?0:2),y+(n?0:2),S-(w?0:2)-(e?0:2),S-(n?0:2));
 ctx.fillStyle='#ba9270';ctx.fillRect(x+(w?0:3),y+(n?0:3),S-(w?0:3)-(e?0:3),top-(n?0:3));
 ctx.fillStyle='#d2b28c';ctx.fillRect(x+(w?0:4),y+(n?0:4),S-(w?0:4)-(e?0:4),Math.max(2,top-9));
 if(!south){
  ctx.fillStyle='#a7795a';ctx.fillRect(x+2,y+21,S-4,3);
  ctx.fillStyle='#6f4f42';ctx.fillRect(x+2,y+27,S-4,3);
  queueSolarShadow(x+S/2,y+S,S,20);
 }
 ctx.fillStyle='#775b4533';
 for(let k=0;k<3;k++)ctx.fillRect(x+4+(seed+k*13)%22,y+5+((seed>>>6)+k*7)%Math.max(4,top-6),3,1);
}
function drawBasaltRidge(x,y,a,b){
 const seed=naturalSeed(a,b),south=terrainNeighbor(a,b,0,1)===T.rock;
 ctx.fillStyle='#454443';ctx.fillRect(x,y,S,S);
 for(let k=0;k<4;k++){
  const xx=x+k*8,top=y+2+((seed>>> (k*3))%5),bottom=y+(south?32:27+k%2*3);
  ctx.fillStyle=['#77716b','#625f5c','#817a70','#575352'][((seed%4)+k)%4];ctx.fillRect(xx+1,top,7,bottom-top);
  ctx.fillStyle='#93877a';ctx.fillRect(xx+2,top,5,2);
  ctx.fillStyle='#383637';ctx.fillRect(xx+6,top+3,2,bottom-top-3);
 }
 if(!south)queueSolarShadow(x+S/2,y+S,S,22);
}
// Eroded ash ridges are entirely contained within solid terrain cells.
function drawAshRidge(x,y,a,b){
 const seed=naturalSeed(a,b),south=terrainNeighbor(a,b,0,1)===T.rock;
 const west=terrainNeighbor(a,b,-1,0)===T.rock,east=terrainNeighbor(a,b,1,0)===T.rock;
 ctx.fillStyle='#777473';ctx.fillRect(x,y,S,S);
 const l=west?0:2,r=east?S:S-2;
 ctx.fillStyle='#494649';ctx.fillRect(x+l,y+2,r-l,S-2);
 ctx.fillStyle='#777377';ctx.beginPath();ctx.moveTo(x+l,y+4);ctx.lineTo(x+l+(seed%5),y+1);ctx.lineTo(x+r-3,y+2);ctx.lineTo(x+r,y+7);ctx.lineTo(x+r,y+(south?S:20));ctx.lineTo(x+l,y+(south?S:23));ctx.closePath();ctx.fill();
 ctx.fillStyle='#a7a29e';ctx.fillRect(x+l+2,y+5,Math.max(2,r-l-4),3);
 if(!south){ctx.fillStyle='#5c5657';ctx.fillRect(x+l,y+24,r-l,3);queueSolarShadow(x+S/2,y+S,S,19)}
 ctx.fillStyle='#bdb7af55';for(let k=0;k<4;k++)ctx.fillRect(x+3+(seed+k*11)%24,y+8+((seed>>>5)+k*7)%12,3,1);
}
function drawHighlandWall(x,y,a,b){
 ctx.fillStyle='#8da779';ctx.fillRect(x,y,S,S);
 ctx.fillStyle='#5f6b5d';ctx.fillRect(x,y+8,S,24);
 for(let row=0;row<3;row++)for(let k=-1;k<3;k++){
  const left=Math.max(0,k*16+(row%2)*8),right=Math.min(S,k*16+(row%2)*8+15);
  if(right>left){ctx.fillStyle=(a+b+k+row)%2?'#99988a':'#858b7d';ctx.fillRect(x+left,y+9+row*7,right-left,6)}
 }
 ctx.fillStyle='#a6b397';ctx.fillRect(x,y+4,S,6);
 queueSolarShadow(x+S/2,y+S,S,13);
}
function drawHighlandSteps(x,y){
 ctx.fillStyle='#a49f8b';ctx.fillRect(x,y,S,S);
 for(let k=0;k<4;k++){ctx.fillStyle='#c3bda4';ctx.fillRect(x,y+k*8,S,5);ctx.fillStyle='#817d70';ctx.fillRect(x,y+k*8+5,S,2)}
}
function drawAncientMasonry(x,y,a,b,kind){
 const seed=naturalSeed(a,b);
 ctx.fillStyle='#8a9c75';ctx.fillRect(x,y,S,S);
 if(kind==='pillar'){
  ctx.fillStyle='#666e65';ctx.fillRect(x+5,y+25,22,6);ctx.fillStyle='#8e9182';ctx.fillRect(x+9,y+6,14,20);
  ctx.fillStyle='#b2b0a0';ctx.fillRect(x+7,y+3,18,6);ctx.fillStyle='#737969';ctx.fillRect(x+19,y+10,4,15);
  queueSolarShadow(x+S/2,y+S,22,28);
 }else{
  ctx.fillStyle='#666e65';ctx.fillRect(x,y+8,S,24);
  for(let row=0;row<3;row++)for(let k=-1;k<3;k++){
   const l=Math.max(0,k*16+(row%2)*8),r=Math.min(S,k*16+(row%2)*8+15);
   if(r>l){ctx.fillStyle=(seed+row+k)%2?'#999b89':'#858b7b';ctx.fillRect(x+l,y+9+row*7,r-l,6)}
  }
  ctx.fillStyle='#b0b19a';ctx.fillRect(x,y+4,S,6);queueSolarShadow(x+S/2,y+S,S,15);
 }
 ctx.fillStyle='#647d4e';for(let k=0;k<4;k++)ctx.fillRect(x+6+(seed+k*7)%20,y+18+((seed>>>5)+k*3)%10,4,2);
}
function drawSanctuaryMonument(x,y,a,b){
 const kind=sanctuaryKind(s.area),colors=kind==='coast'?['#8c9894','#c9c6ae']:kind==='marsh'?['#536e60','#9aa88b']:['#4b4849','#928478'];
 ctx.fillStyle=expansionGroundColor(s.area,T.grass);ctx.fillRect(x,y,S,S);
 ctx.fillStyle=colors[0];ctx.fillRect(x+3,y+25,S-6,6);
 if(b===32){ctx.fillRect(x,y+8,S,19);ctx.fillStyle=colors[1];ctx.fillRect(x,y+5,S,6);ctx.fillStyle='#343a3940';ctx.fillRect(x+2,y+19,S-4,2);}
 else{ctx.fillRect(x+9,y+4,14,23);ctx.fillStyle=colors[1];ctx.fillRect(x+6,y+2,20,5);ctx.fillRect(x+11,y+10,3,13);ctx.fillRect(x+7,y+24,18,3);}
 queueSolarShadow(x+S/2,y+S,S-4,b===32?16:28);
}
function drawEclipseGround(x,y,a,b,kind){
 const metal='#737c80',dark='#394348';
 ctx.fillStyle='#a39e8e';ctx.fillRect(x,y,S,S);
 if(kind==='fenceH'||kind==='fenceV'){
  ctx.fillStyle=dark;
  if(kind==='fenceH'){
   ctx.fillRect(x,y+11,S,3);ctx.fillRect(x,y+24,S,3);
   for(let k=2;k<S;k+=7)ctx.fillRect(x+k,y+7,2,22);
  }else{
   ctx.fillRect(x+13,y,3,S);ctx.fillRect(x+20,y,2,S);
   for(let k=2;k<S;k+=7)ctx.fillRect(x+11,y+k,13,2);
  }
  queueSolarShadow(x+S/2,y+S,kind==='fenceH'?S:12,20);return;
 }
 if(kind==='lab'||kind==='warehouse'){
  const front=b===9;ctx.fillStyle=kind==='lab'?'#8d999b':'#656f73';ctx.fillRect(x,y,S,S);
  ctx.fillStyle=front?'#4c5659':'#a4abad';ctx.fillRect(x,y+3,S,3);
  if(front){ctx.fillStyle='#3c464a';ctx.fillRect(x+4,y+9,24,18);ctx.fillStyle=kind==='lab'?'#749097':'#596469';ctx.fillRect(x+6,y+11,20,14);queueSolarShadow(x+S/2,y+S,S,32);}
  else{ctx.fillStyle='#596367';ctx.fillRect(x+3,y+1,2,S-2);ctx.fillStyle='#bac0bb';ctx.fillRect(x+6,y+6,23,1);}
  return;
 }
 if(kind==='cargo'){
  if(!drawUploadedFit('outdoor-crate-1-151',x+2,y+3,S-4,S-5)){ctx.fillStyle='#897354';ctx.fillRect(x+4,y+6,24,24);ctx.fillStyle='#514b40';ctx.fillRect(x+4,y+14,24,3);}
 }else if(kind==='equipment'){
  ctx.fillStyle=dark;ctx.fillRect(x+3,y+6,26,25);ctx.fillStyle=metal;ctx.fillRect(x+5,y+8,22,18);
  ctx.fillStyle='#3a4747';for(let i=0;i<4;i++)ctx.fillRect(x+8,y+11+i*3,16,1);
 }else{
  ctx.fillStyle=dark;ctx.fillRect(x+14,y+14,4,16);ctx.fillStyle='#d4c69d';ctx.fillRect(x+3,y+4,26,14);ctx.fillStyle='#68654f';ctx.fillRect(x+6,y+8,20,2);ctx.fillRect(x+6,y+12,14,2);
 }
 queueSolarShadow(x+S/2,y+S,24,20);
}
function drawLeagueFeature(x,y,a,b,kind){
 if(kind==='palace'){
  // Connected monumental facade: layered roof, stone columns and central closed doors.
  const center=a>=17&&a<=24,front=b>=8;
  ctx.fillStyle=front?'#e0d6bf':'#475e63';ctx.fillRect(x,y,S,S);
  if(!front){
   ctx.fillStyle='#657d7c';ctx.fillRect(x,y+2,S,4);
   ctx.fillStyle='#354b52';ctx.fillRect(x,y+24,S,5);
   if(b===3||b===6){ctx.fillStyle='#b6a57b';ctx.fillRect(x,y+1,S,3);}
  }else{
   ctx.fillStyle='#a7a18e';ctx.fillRect(x,y+S-4,S,4);
   if(center&&b>=9){ctx.fillStyle='#554a40';ctx.fillRect(x+1,y,S-2,S);ctx.fillStyle='#bca778';ctx.fillRect(x+S-3,y,2,S);}
   else{ctx.fillStyle='#f3e7ce';ctx.fillRect(x+3,y,7,S);ctx.fillStyle='#66777b';ctx.fillRect(x+14,y+3,14,S-7);}
   if(b===10)queueSolarShadow(x+S/2,y+S,S,35);
  }
  return;
 }
 ctx.fillStyle='#8da779';ctx.fillRect(x,y,S,S);
 ctx.fillStyle='#8b8f80';ctx.fillRect(x+3,y+23,S-6,8);
 if(kind==='pillar'){ctx.fillStyle='#ddd1b6';ctx.fillRect(x+9,y+3,14,24);ctx.fillStyle='#a79b80';ctx.fillRect(x+5,y+2,22,5);}
 else{ctx.fillStyle='#b4b2a0';ctx.fillRect(x,y+9,S,20);ctx.fillStyle='#ddd1b6';ctx.fillRect(x,y+6,S,5);}
 queueSolarShadow(x+S/2,y+S,S,kind==='pillar'?28:15);
}

const ELEVATION_DIRECTIONS=['up','right','down','left'];
const ELEVATION_NAMES=['north','east','south','west'];
function terrainIsStairs(t){return t>=17&&t<=20}
function terrainIsLedge(t){return t>=25&&t<=28}
function terrainIsCliff(t){return t>=21&&t<=24}
function terrainSolid(t){return t===undefined||[T.tree,T.roof,T.wall,T.desk,T.rock,T.water,T.hedge,T.gate,T.void,T.fence].includes(t)||terrainIsCliff(t)||terrainIsLedge(t)}
function stairAllows(t,d){if(!terrainIsStairs(t))return true;const i=t-17;return d===ELEVATION_DIRECTIONS[i]||d===ELEVATION_DIRECTIONS[(i+2)%4]}
function ledgeAllows(t,d){return terrainIsLedge(t)&&d===ELEVATION_DIRECTIONS[t-25]}
// Raised ground is a single explicit height tier. Legacy directional tiles
// remain usable even when no raised ground is present.
function elevationStepAllowed(from,to,d){
 if(!stairAllows(from,d)||!stairAllows(to,d))return false;
 const highFrom=from===T.raisedGrass,highTo=to===T.raisedGrass;
 if(highFrom===highTo)return true;
 if(highFrom&&terrainIsStairs(to))return d===ELEVATION_DIRECTIONS[(to-17+2)%4];
 if(highTo&&terrainIsStairs(from))return d===ELEVATION_DIRECTIONS[from-17];
 return false;
}
function elevationHopAllowed(from,landing){return landing!==T.raisedGrass;}
function elevationDirection(dx,dy){return dx===0&&dy===-1?'up':dx===1&&dy===0?'right':dx===0&&dy===1?'down':dx===-1&&dy===0?'left':null;}
function terrainArtPath(t){
 if(t===T.void)return 'assets/editor-terrain/void.svg';
 if(t<17||t>28)return null;
 const type=t<=20?'stairs':t<=24?'cliff':'ledge';
 return 'assets/editor-terrain/'+type+'-'+ELEVATION_NAMES[(t-17)%4]+'.svg';
}
function drawElevationTile(t,x,y,a,b){
 if(t===T.void){terrainFillCell(x,y,'#23342f');return}
 terrainFillCell(x,y,terrainLandColor(a,b));
 const art=terrainArtPath(t);
 if(!drawUploadedArt(art,x,y,S,S))terrainFillCell(x,y,palette[t]);
 if(!terrainIsCliff(t)&&!terrainIsLedge(t))return;
 const face=(t-17)%4,side=face%2===0?[1,0]:[0,1],left=terrainNeighbor(a,b,-side[0],-side[1])===t,right=terrainNeighbor(a,b,...side)===t;
 if(!left&&!right)return;
 const turn=[2,3,0,1][face],ledge=terrainIsLedge(t);
 ctx.save();ctx.translate(x+S/2,y+S/2);ctx.rotate(turn*Math.PI/2);ctx.translate(-S/2,-S/2);
 const bands=ledge?[[8,3,'#a8b77b'],[11,3,'#c7b695'],[14,7,'#91836b'],[21,4,'#6b6354']]:[[0,6,'#a8a18a'],[6,3,'#69695b'],[9,16,'#777465'],[25,7,'#524f46']];
 const flip=face===0||face===1;for(const [yy,h,c] of bands){ctx.fillStyle=c;if(flip?right:left)ctx.fillRect(0,yy,2,h);if(flip?left:right)ctx.fillRect(S-2,yy,2,h)}ctx.restore();
}
function terrainHopHeight(now=performance.now()){
 if(!visual.hop)return 0;
 const p=Math.max(0,Math.min(1,(now-visual.start)/visual.duration));return Math.sin(p*Math.PI)*18;
}

// Connected editor barriers use the same solid cells as their rendered
// footprints. Existing authored walls and hedge art are not replaced.
function drawEditorBarrier(t,x,y,a,b){
 const outdoor=!!OUTDOOR_GRID[s.area],wood=t===T.fence,hedge=t===T.hedge;
 terrainFillCell(x,y,outdoor?terrainLandColor(a,b):palette[T.wood]);
 const mask=terrainMask(a,b,n=>n===t),cx=x+S/2,cy=y+S/2;
 const arms=[[0,-1],[1,0],[0,1],[-1,0]];
 const half=wood?3:hedge?10:8,body=wood?'#886442':hedge?'#38683a':'#928879',shadow=wood?'#533b28':hedge?'#264a2c':'#60594f',light=wood?'#c39a65':hedge?'#67954d':'#c0b6a2';
 // Each arm ends at the shared edge; no sprite extends onto adjacent paths.
 const band=(r,color,offset=0)=>{
  ctx.fillStyle=color;
  ctx.fillRect(cx-r,cy-r+offset,r*2,r*2);
  for(let i=0;i<4;i++)if(mask&(1<<i)){
   if(i===0)ctx.fillRect(cx-r,y,r*2,S/2+offset);
   else if(i===1)ctx.fillRect(cx,cy-r+offset,S/2,r*2);
   else if(i===2)ctx.fillRect(cx-r,cy+offset,r*2,S/2-offset);
   else ctx.fillRect(x,cy-r+offset,S/2,r*2);
  }
 };
 band(half+1,shadow);band(half,body);
 if(wood){
  ctx.fillStyle=light;
  if(mask&10)ctx.fillRect(mask&8?x:cx,cy-2,(mask&8?S/2:0)+(mask&2?S/2:0),2);
  if(mask&5)ctx.fillRect(cx-2,mask&1?y:cy,2,(mask&1?S/2:0)+(mask&4?S/2:0));
  ctx.fillStyle=shadow;ctx.fillRect(cx-4,cy-5,8,11);ctx.fillStyle=body;ctx.fillRect(cx-3,cy-5,6,9);ctx.fillStyle=light;ctx.fillRect(cx-3,cy-5,6,2);
 }else{
  ctx.fillStyle=light;ctx.fillRect(cx-half+2,cy-half+2,half*2-4,3);
  if(mask&10)ctx.fillRect(mask&8?x:cx,cy-half+2,(mask&8?S/2:0)+(mask&2?S/2:0),2);
  if(mask&5)ctx.fillRect(cx-half+2,mask&1?y:cy,2,(mask&1?S/2:0)+(mask&4?S/2:0));
 }
}
function drawTile(t,x,y,a,b){
 if(mapEditor?.active){const layer=editorTileLayer(t);if(!editorLayerVisible(layer)){if(editorLayerVisible('terrain')&&layer!=='terrain')terrainFillCell(x,y,terrainLandColor(a,b));return}}
 if(t===T.fence||((t===T.wall||t===T.hedge)&&mapEditor?.areaPatch(s.area).tiles[a+','+b]===t))return drawEditorBarrier(t,x,y,a,b);
 if(t===T.raisedGrass){terrainFillCell(x,y,palette[T.raisedGrass]);terrainGrain(x,y,a,b,5,'rgba(44,91,43,.085)');return}
 if(t>=17&&t<=29)return drawElevationTile(t,x,y,a,b);
 if(s.area==='eclipseSite'&&t===T.door&&a===12&&b===9){ctx.fillStyle='#38434b';ctx.fillRect(x,y,S,S);ctx.fillStyle='#78848b';ctx.fillRect(x+2,y+2,S-4,3);ctx.fillRect(x+2,y+2,3,S-2);ctx.fillRect(x+S-5,y+2,3,S-2);ctx.fillStyle='#a8c4ad';ctx.fillRect(x+S-9,y+S/2,4,5);return;}
 if(s.area==='leagueGrounds'&&t===T.door&&a===20&&b===10){ctx.fillStyle='#514b40';ctx.fillRect(x,y,S,S);ctx.fillStyle='#cdb785';ctx.fillRect(x,y,3,S);ctx.fillRect(x+S-3,y,3,S);ctx.fillRect(x,y,S,3);ctx.fillStyle='#bfa66b';ctx.fillRect(x+S/2-2,y+S*.55,4,5);return;}
 if(s.area==='leagueGrounds'&&(t===T.roof||t===T.rock)){const feature=leagueFeature(a,b);if(feature){drawLeagueFeature(x,y,a,b,feature);return;}}
 if(s.area==='victoryRoad'&&t===T.rock&&victoryRidgeCell(a,b,W,H)){drawCanyonCliff(x,y,a,b);return;}
 if(s.area==='eclipseSite'&&(t===T.rock||t===T.roof)){const kind=eclipseGroundKind(a,b);if(kind){drawEclipseGround(x,y,a,b,kind);return;}}
 if(t===T.rock&&sanctuaryMonumentCell(s.area,a,b)){drawSanctuaryMonument(x,y,a,b);return;}
 if(t===T.rock&&(s.area==='ancientRoute'||s.area==='ancientTown')){
  const ruin=ancientRuinKind(s.area,a,b);if(ruin){drawAncientMasonry(x,y,a,b,ruin);return;}
 }
 if(s.area==='highlandTown'&&t===T.rock&&highlandWallCell(a,b)){drawHighlandWall(x,y,a,b);return;}
 if(isSnowDistrict(s.area)&&t===T.tree){drawSnowGround(T.grass,x,y,a,b);return;}
 if(isSnowDistrict(s.area)&&t===T.rock){drawSnowGround(T.grass,x,y,a,b);ctx.fillStyle='#778a91';ctx.fillRect(x+2,y+9,S-4,S-11);ctx.fillStyle='#f2f6f2';ctx.fillRect(x+3,y+4,S-6,12);queueSolarShadow(x+S/2,y+S,S,16);return;}
 if(t===T.rock&&s.area==='ashPass'&&ashRidgeCell(a,b,W,H)){drawAshRidge(x,y,a,b);return;}
 if(t===T.rock&&isVolcanicDistrict(s.area)&&volcanicRidgeCell(s.area,a,b,W,H)){drawBasaltRidge(x,y,a,b);return;}
 if(t===T.rock&&(s.area==='canyonRoute'||s.area==='canyonTown')&&canyonCliffCell(s.area,a,b,W,H)){drawCanyonCliff(x,y,a,b);return;}
 if(s.area==='gym')return drawGymTile(t,x,y,a,b);
 if(!isInterior(s.area)&&s.area!=='gym'&&seamlessGround(t,x,y,a,b))return;
 // All natural terrain shares a single continuous grass surface. Tile cells now
 // describe objects/foliage rather than independent rectangular patches of color.
 const natural=t===T.grass||t===T.tall||t===T.rice||t===T.flower||(t===T.tree&&treeArtReady());
 if(OUTDOOR_GRID[s.area]&&(t===T.tree||t===T.rock||t===T.hedge)){seamlessGround(T.grass,x,y,a,b);if(t!==T.tree)queueSolarShadow(x+S/2,y+S,S,t===T.rock?15:24);}
 if(!natural&&!(OUTDOOR_GRID[s.area]&&(t===T.tree||t===T.rock||t===T.hedge))){ctx.fillStyle=palette[t]||palette[0];ctx.fillRect(x,y,S+0.5,S+0.5)}
 const hash=(v)=>{const z=Math.sin(v*127.1+83.7)*43758.5453;return z-Math.floor(z)};
 const variation=hash(a*3.71+b*1.91);
 // Only selected terrain tiles are enabled. Existing collision and encounter IDs are unchanged.
 if(!isInterior(s.area)&&s.area!=='gym'){
  ctx.imageSmoothingEnabled=false;
  if(drawConnectedTerrain(t,x,y,a,b))return;
  if(t===T.grass&&drawTerrainArt('grass-plain',x,y))return;
  if(drawNaturalTile(t,x,y,a,b))return;
 }
 if(natural){
   // Tiny blades and irregular clumps repeat across world space with no grid outline.
   ctx.fillStyle='rgba(26,79,44,.14)';
   for(let k=0;k<3;k++){
     const u=hash((a+1)*17.23+(b+1)*2.1+k*7.1),v=hash((a+1)*5.17+(b+1)*19.9+k*3.1);
     const px=x+3+u*25,py=y+3+v*24;
     ctx.fillRect(px,py,2,3+variation*2);
   }
   if(t===T.flower){
     ctx.fillStyle='#e5ce9c';ctx.fillRect(x+10,y+15,3,3);
     ctx.fillStyle='#dfb3ad';ctx.fillRect(x+19,y+10,4,4);
   }else if(t===T.tall){
     ctx.fillStyle='#467b43';
     for(let k=0;k<5;k++){
       const px=x+4+(k*7+(a*3+b*5)%5)%27,py=y+11+(k*9+b*3)%15;
       ctx.fillRect(px,py-8,2,11);ctx.fillRect(px+2,py-11,2,9);
     }
     ctx.fillStyle='#83b260';ctx.fillRect(x+6,y+17,9,2);
   }else if(t===T.rice){
     // Flooded rice-paddy floor; plants sway in the animated world pass.
     ctx.fillStyle='#648e69';ctx.fillRect(x,y,S+.5,S+.5);
     ctx.fillStyle='rgba(48,110,111,.58)';ctx.fillRect(x+2,y+18,28,13);
     ctx.fillStyle='rgba(181,218,183,.31)';ctx.fillRect(x+4,y+23,22,1);
     ctx.fillStyle='rgba(35,70,44,.30)';
     for(let k=0;k<4;k++){ctx.beginPath();ctx.ellipse(x+5+k*7,y+27,3,1.5,0,0,Math.PI*2);ctx.fill();}
   }
 }
 if(t===T.path){
   // Fine shared grit softens uniform sand without drawing tile seams.
   ctx.fillStyle='#ae9671';
   for(let k=0;k<4;k++){
     const dx=hash(a*17+b*3+k*19)*27,dy=hash(a*5+b*13+k*11)*27;
     ctx.fillRect(x+dx,y+dy,2,2)
   }
 }
 if(t===T.tree&&!uploadedArt(naturalTreeName(s.area,naturalSeed(a,b)))&&!treeArtReady()){
   if(s.area==='village'){
     // Natural rounded foliage rather than square tree stamps; never place
     // ornamental canopy outside of its solid tree footprint onto paths.
     ctx.fillStyle='#294b32';ctx.beginPath();ctx.ellipse(x+16,y+18,15,13,0,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#675642';ctx.fillRect(x+14,y+17,5,14);
     const variety=(a*37+b*19)%3;
     ctx.fillStyle=['#356847','#3b7248','#477c4b'][variety];
     ctx.beginPath();ctx.arc(x+13,y+12,11,0,Math.PI*2);ctx.fill();
     ctx.beginPath();ctx.arc(x+22,y+12,9,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#62975c';ctx.beginPath();ctx.ellipse(x+14,y+8,9,5,-.3,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#86a86b';ctx.fillRect(x+9,y+5,6,2);
   }else{
     ctx.fillStyle='#23492d';ctx.fillRect(x+12,y+15,9,18);
     ctx.fillStyle='#234e36';ctx.beginPath();ctx.arc(x+16,y+15,16,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#4c8851';ctx.beginPath();ctx.arc(x+12,y+11,11,0,Math.PI*2);ctx.fill();
     ctx.fillStyle='#6b9a57';ctx.fillRect(x+6,y+6,10,5);
   }
 }
 if(t===T.rock){ctx.fillStyle='#66615a';ctx.beginPath();ctx.ellipse(x+17,y+21,13,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#aa9e89';ctx.fillRect(x+9,y+12,14,5)}
 if(t===T.roof){
   ctx.fillStyle='#ad8064';for(let k=0;k<4;k++)ctx.fillRect(x,y+k*8,S,2);
   ctx.fillStyle='rgba(42,34,25,.15)';ctx.fillRect(x,y+28,S,4);
 }
 if(t===T.wall){ctx.fillStyle='#5d473b';ctx.fillRect(x+3,y,3,30);ctx.fillRect(x+25,y,3,30)}
 if(t===T.door){ctx.fillStyle='#342b27';ctx.fillRect(x+5,y+2,23,30);ctx.fillStyle='#e9c47e';ctx.fillRect(x+23,y+17,3,3)}
 if(t===T.desk){ctx.fillStyle='#52392b';ctx.fillRect(x+3,y+4,26,24)}
 if(t===T.hedge){ctx.fillStyle='#225832';ctx.fillRect(x+1,y+1,30,30);ctx.fillStyle='#76ad55';ctx.fillRect(x+4,y+5,24,9)}
 if(t===T.gate){ctx.fillStyle='#674a31';ctx.fillRect(x+6,y,5,32);ctx.fillRect(x+22,y,5,32)}
 if(t===T.water){ctx.fillStyle='#bee7e5';ctx.fillRect(x+4,y+7,12,3);ctx.fillRect(x+15,y+20,12,3)}
 if(t===T.stone){ctx.fillStyle='#cac0ab';ctx.fillRect(x+3,y+11,16,2)}
}
// Art direction prototype for the starting village. These features are deliberately
// decorative; existing exits, NPCs and interaction hitboxes stay unchanged.
// A single cohesive village art pass. Buildings, fences, lanterns and stone colliders
// all read the same placement data so players cannot walk through visible obstacles.
// Exterior artwork is tied to existing footprints, not new doors or services.
// Town service buildings are visual landmarks; their NPC interactions are unchanged.
const TOWN_EXTERIORS={
 ...Object.fromEntries(Object.keys(SETTLEMENT_PLANS).map(id=>[id,settlementLots(id)])),
 town:[
  {x:4,y:5,w:8,h:5,art:'house-terracotta'},
  {x:21,y:5,w:9,h:5,label:'CRITTER CENTER'},
  {x:4,y:17,w:8,h:4,art:'shop-red'},
  {x:21,y:17,w:9,h:4,art:'house-slate'}
 ],
 garden:[
  {x:2,y:3,w:9,h:4,label:'CRITTER CENTER'},
  {x:20,y:3,w:10,h:5,label:'GRASS GYM'},
  {x:3,y:18,w:8,h:4,art:'house-sage-porch'},
  {x:20,y:18,w:10,h:4,art:'shop-green'}
 ]
};
const VILLAGE_EXTERIOR_ART={home:'house-terracotta',lab:'lab-blue',neighbor:'house-slate'};
function exteriorRect(h){
 const door=h.door??h.x+Math.floor(h.w/2);
 const center=door+.5;
 // Keep the sprite's central doorway aligned with the existing door cell.
 const width=2*Math.min(center-h.x,h.x+h.w-center);
 return {x:center-width/2,y:h.y,w:width,h:h.h+2,door};
}
function exteriorFootprintIntact(h){
 for(let y=h.y;y<h.y+h.h+2;y++)for(let x=h.x;x<h.x+h.w;x++){
  const t=tiles[y]?.[x];
  if(t!==T.roof&&t!==T.wall&&t!==T.door)return false;
 }
 return true;
}
function drawBuildingExterior(name,h,ox,oy,clear=false){
 const im=uploadedArt(name);if(!im)return false;
 const b=exteriorRect(h);
 if(clear){
  // Replace the old roof/wall raster only after the new image is ready.
  for(let y=h.y;y<h.y+h.h+2;y++)for(let x=h.x;x<h.x+h.w;x++){
   ctx.fillStyle=palette[T.grass]||'#5f8e5f';ctx.fillRect(x*S-ox,y*S-oy,S,S);
   seamlessGround(T.grass,x*S-ox,y*S-oy,x,y);
  }
 }
 const x=b.x*S-ox,y=b.y*S-oy,w=b.w*S,height=b.h*S;
 const art=cleanSceneryArt(im,name);
 queueSolarShadow(x+w/2,y+height,w,height,'building');
 sceneryLayer(s.area+':building:'+h.x+','+h.y,x,y,w,height,y+height,()=>{ctx.save();ctx.imageSmoothingEnabled=false;ctx.beginPath();ctx.rect(h.x*S-ox,h.y*S-oy,h.w*S,(h.h+2)*S);ctx.clip();ctx.drawImage(art,x,y,w,height);ctx.restore()});return true;
}
function drawExteriorSign(h,ox,oy){
 const x=(h.x+h.w/2)*S-ox,y=(h.y+h.h+.1)*S-oy;
 ctx.save();ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 const width=Math.min(h.w*S-12,ctx.measureText(h.label).width+20);
 ctx.fillStyle='#342e27';ctx.fillRect(x-width/2,y-10,width,20);
 ctx.fillStyle='#d1b58a';ctx.fillRect(x-width/2+2,y-8,width-4,16);
 ctx.fillStyle='#302c26';ctx.fillText(h.label,x,y,width-8);ctx.restore();
}
function drawServiceExterior(b,ox,oy){
 const x=b.x*S-ox,y=b.y*S-oy,w=b.w*S,h=(b.h+2)*S,gym=b.label==='GRASS GYM';
 ctx.fillStyle=palette[T.grass];ctx.fillRect(x,y,w,h);
 queueSolarShadow(x+w/2,y+h,w,h,'building');
 sceneryLayer(s.area+':service:'+b.x+','+b.y,x,y,w,h,y+h,()=>{
  const rect=(a,c,d,e,color)=>{ctx.fillStyle=color;ctx.fillRect(x+a*w,y+c*h,d*w,e*h)};
  rect(.035,.23,.93,.77,gym?'#b9c49a':'#e9e1cf');
  rect(.035,.23,.93,.08,gym?'#456c40':'#b96457');
  rect(.035,.91,.93,.09,'#7a8173');
  ctx.fillStyle=gym?'#355c3e':'#a64f48';ctx.beginPath();ctx.moveTo(x,y+h*.28);ctx.lineTo(x+w*.13,y+h*.04);ctx.lineTo(x+w*.87,y+h*.04);ctx.lineTo(x+w,y+h*.28);ctx.closePath();ctx.fill();
  for(let i=0;i<11;i++)rect(.12+i*.07,.10,.013,.14,gym?'#69885c':'#c77a6a');
  for(const a of [.13,.72]){rect(a,.43,.15,.27,'#514c43');rect(a+.012,.45,.126,.22,gym?'#9cbf8e':'#8ec0cc');rect(a+.07,.45,.012,.22,'#e4e2cc')}
  const door=gym?24:(b.x+Math.floor(b.w/2)),d=(door-b.x+.5)/b.w;
  rect(d-.065,.68,.13,.32,'#4b5149');rect(d-.049,.70,.098,.30,gym?'#789468':'#8ab8ba');
  rect(.42,.35,.16,.14,gym?'#638d4e':'#b54b45');
  if(gym){ctx.fillStyle='#e4e9bd';ctx.beginPath();ctx.ellipse(x+w*.5,y+h*.42,w*.04,h*.035,-.6,0,Math.PI*2);ctx.fill()}
  else{rect(.486,.365,.028,.11,'#fff2dd');rect(.455,.398,.09,.035,'#fff2dd')}
 });
}
function drawTownExteriors(ox,oy,w,h){
 for(const b of editorTownBuildings(s.area)){
  if(b.x*S-ox>w+S||(b.x+b.w)*S-ox<-S||b.y*S-oy>h+S*4||(b.y+b.h+2)*S-oy<0)continue;
  const room=Object.values(TOWN_ROOMS).find(d=>d.parent===s.area&&d.door[0]>=b.x&&d.door[0]<b.x+b.w&&d.door[1]===b.y+b.h+1);
  const gym=b.label==='GRASS GYM',base=gym?'grass-gym':room?roomDoorBase(room):null;
  if(editorDrawBuildingReplacement(s.area,b,ox,oy))continue;
  if(b.kind==='gym'){drawSettlementGym(b,ox,oy);continue;}
  const dx=gym?24:room?.door[0],dy=gym?10:room?.door[1];
  // Never draw a legacy building under a ready full-size replacement.
  if(base&&drawAnimatedBuilding(base,b,dx,dy,ox,oy))continue;
  if(b.art)drawBuildingExterior(b.art,b,ox,oy,true);
  else if(s.area==='canyonTown'&&b.kind==='home'&&drawBuildingExterior('house-slate',b,ox,oy,true))continue;
  else if(b.label)drawServiceExterior(b,ox,oy);
 }
}
function drawHomesteadBuildingExteriors(ox,oy){
 // Leave purchased siding/porch combinations and unfinished construction intact.
 if(homesteadConstructionStage()>=4&&s.homestead?.owned&&!activeCosmetic('house')&&!activeCosmetic('porch')){
  const home={x:6,y:5,w:6,h:3,door:9};
  if(exteriorFootprintIntact(home))drawBuildingExterior(activeCosmetic('roof')?.id==='style-18'?'house-slate':'house-terracotta',home,ox,oy,true);
 }
 if(farmStage()>=2){
  const barn={x:24,y:5,w:8,h:5,door:28};
  if(exteriorFootprintIntact(barn))drawBuildingExterior(activeCosmetic('barn')?.id==='style-31'?'barn-blue':'barn-red',barn,ox,oy,true);
 }
}
function drawVillageDetails(ox,oy,viewW,viewH){
 if(s.area!=='village')return;
 const pos=(x,y)=>[x*S-ox,y*S-oy];
 const segment=(x1,y1,x2,y2,width,color)=>{
  const a=pos(x1,y1),b=pos(x2,y2);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
 };
 // The buildings are dedicated, single-layer sprites, not canvas tile drawings.
 if(editorLayerVisible('buildings'))for(const h of VILLAGE_HOUSES){
  const [px,py]=pos(h.x,h.y),w=h.w*S,height=(h.h+2)*S;
  if(!editorDrawBuildingReplacement('village',h,ox,oy)&&!drawAnimatedBuilding(villageDoorBase(h),h,h.door,h.y+h.h+1,ox,oy)){
   drawBuildingExterior(VILLAGE_EXTERIOR_ART[h.kind],h,ox,oy,true);
  }
  // A restrained entrance cue, seen only while standing in front of the door.
  if(Math.abs(s.x-h.door)<=1&&s.y===h.y+h.h+2){
   const [cx,cy]=pos(h.door+.52,h.y+h.h+1.2);
   ctx.fillStyle='#fae9adcc';ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.fill();
  }
 }
 // Fences are drawn in the *same cells* blocked by the collision map.
 if(!editorLayerVisible('scenery'))return;
 for(const [x1,y1,x2,y2] of VILLAGE_FENCES){
  if(uploadedArt('outdoor-fence-1-082')){
   for(let x=x1;x<x2;x++){if(editorVillageChange('fence',x,y1)||buildingSceneryReserved(s.area,x,y1))continue;queueSolarShadow((x+.5)*S-ox,(y1+1)*S-oy,S,22);drawUploadedArt('outdoor-fence-1-082',x*S-ox,y1*S-oy,S,S);}
   continue;
  }
  for(let x=x1;x<x2;x++){
   if(editorVillageChange('fence',x,y1)||buildingSceneryReserved(s.area,x,y1))continue;
   const yy=y1+.52;segment(x+.05,yy,x+.95,yy,4,'#4c3d32');
   segment(x+.05,yy-.19,x+.95,yy-.19,3,'#b18b61');
   const [px,py]=pos(x+.48,y1+.16);
   ctx.fillStyle='#4e382c';ctx.fillRect(px-3,py,6,26);
  }
 }
 for(const [x,y] of VILLAGE_STONES){
  if(editorVillageChange('stone',x,y)||tiles[y]?.[x]===T.path||buildingSceneryReserved(s.area,x,y))continue;
  queueSolarShadow((x+.5)*S-ox,(y+1)*S-oy,26,14);
  if(drawUploadedFit(OUTDOOR_SCENERY.rocks[naturalSeed(x,y)%3],x*S-ox,y*S-oy,S,S))continue;
  const [px,py]=pos(x+.5,y+.55);
  ctx.fillStyle='#77756c';ctx.beginPath();ctx.ellipse(px,py,11,8,-.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#b9b29b';ctx.fillRect(px-6,py-6,8,3);
 }
 // Warm lantern lighting without mobile-unfriendly filters.
 for(const [x,y] of VILLAGE_LANTERNS){
  if(editorVillageChange('lantern',x,y)||buildingSceneryReserved(s.area,x,y))continue;
  queueSolarShadow((x+.5)*S-ox,(y+1)*S-oy,18,35);
  const [px,py]=pos(x+.5,y+.55);
  ctx.fillStyle='#ffce7750';ctx.beginPath();ctx.arc(px,py-12,22,0,Math.PI*2);ctx.fill();
  const lanternFrames=['stone-lantern-idle','stone-lantern-flicker-1','stone-lantern-idle-2','stone-lantern-flicker-2'];
  warmFrames(lanternFrames);if(drawUploadedFit(loopArt(lanternFrames,310,x*71+y*37),x*S-ox,y*S-oy-12,S,S+12))continue;
  if(drawUploadedFit('lantern-stone',x*S-ox,y*S-oy-12,S,S+12))continue;
  ctx.fillStyle='#56554b';ctx.fillRect(px-3,py-12,6,21);
  ctx.fillStyle='#c6b298';ctx.fillRect(px-9,py-17,18,5);
  ctx.fillStyle='#f7d89b';ctx.fillRect(px-6,py-30,12,14);
  ctx.fillStyle='#524b43';ctx.fillRect(px-10,py-33,20,5);
  ctx.fillStyle='#453e37';ctx.fillRect(px-7,py-16,14,4);
 }
 drawEditorVillageOverrides(ox,oy,viewW,viewH);
 // Warm afternoon color-grading, mild enough to preserve readable gameplay.
 ctx.fillStyle='#f1c88509';ctx.fillRect(0,0,viewW,viewH);
}

// Seamless indoor art pass: architectural walls, shoji windows, tatami, wood
// flooring, and furniture. Uses the exact same object footprints as collision.

// Route 1's continuous Japanese countryside art: all decoration is based
// on the route tile map and ROuTE1_SITES solid/interactable locations.
function drawRoute1Details(ox,oy,viewW,viewH){
 if(s.area!=='route1')return;
 const px=x=>x*S-ox,py=y=>y*S-oy;
 const block=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(px(x),py(y),w*S,h*S)};
 const stroke=(x,y,x2,y2,width,color)=>{
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(px(x),py(y));ctx.lineTo(px(x2),py(y2));ctx.stroke();
 };
 // Rice fields: horizontal irrigation ridges, water glints, stalk clusters.
 // Lines only run through rice cells, never across paths or road.
 if(editorLayerVisible('terrain')&&editorLayerVisible('scenery'))for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
  const type=tiles[y][x],bx=px(x),by=py(y);
  if(type===T.rice){
   if(naturalTileReady(type,x,y))continue;
   ctx.fillStyle='#7e9e56a8';ctx.fillRect(bx,by+S-4,S,4);
   ctx.fillStyle='#c1c782a8';ctx.fillRect(bx+2,by+8,Math.max(5,S-5),2);
   for(let i=0;i<4;i++){
    const sx=bx+5+i*7+(x*3+y)%3,sy=by+10+(i%2)*3;
    ctx.strokeStyle='#5e854d';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(sx,sy+12);ctx.lineTo(sx-3,sy);ctx.stroke();
    ctx.strokeStyle='#c8ba72';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(sx-4,sy+1);ctx.lineTo(sx,sy+5);ctx.stroke();
   }
  }else if(type===T.tall){
   if(naturalTileReady(type,x,y))continue;
   ctx.fillStyle='#416d4290';
   for(let i=0;i<3;i++){
    const sx=bx+4+i*10+(y%3),sy=by+22-(i%2)*4;
    ctx.fillRect(sx,sy-9,2,10);ctx.fillRect(sx+2,sy-12,2,10);
   }
  }else if(type===T.water){
   continue;
  }
 }
 // Raised wooden footbridges are decorative and align to safe path tiles.
 if(editorLayerVisible('scenery')){
 for(const [x,y,w] of [[11,9,3],[22,19,3]]){
  if(drawBridgeDeck(x,y,w,ox,oy))continue;
  if(!Array.from({length:w},(_,i)=>tiles[y]?.[x+i]===T.path).every(Boolean))continue;
  block(x,y,w,1,'#7d6548');
  for(let k=0;k<w*3;k++)block(x+k/3,y+.09,.025,.82,'#453c33aa');
  stroke(x,y+.14,x+w,y+.14,3,'#c8a375');
  stroke(x,y+.85,x+w,y+.85,3,'#433931');
 }
 // Post-and-rail farm fencing stays beside trails, not over passages.
 function fence(x1,y1,x2,y2){
  stroke(x1,y1,x2,y2,4,'#5a4631');
  stroke(x1,y1-.22,x2,y2-.22,3,'#c0a172');
  const count=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)*2));
  for(let i=0;i<=count;i++){
   const t=i/count,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t;
   ctx.fillStyle='#77583b';ctx.fillRect(px(x)-2,py(y)-11,4,21);
   ctx.fillStyle='#d1b081';ctx.fillRect(px(x)-2,py(y)-11,4,3);
  }
 }
 for(const args of [[3,11.7,7,11.7],[24.8,10.8,29.6,10.8],[3.4,16.0,10.3,16.0],[25.6,22.4,30.7,22.4]])fence(...args);
 // Orchard flowers, wild reed clusters, and flat stone details.
 for(const [x,y] of [[8,7],[16,5],[25,7],[6,17],[12,22],[27,18],[31,16]]){
  if(tiles[Math.floor(y)]?.[Math.floor(x)]===T.path)continue;
  const bx=px(x),by=py(y);
  ctx.fillStyle='#466f4a';ctx.beginPath();ctx.ellipse(bx,by+7,12,6,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<3;i++){
   ctx.fillStyle=['#dfb6af','#e8d39d','#f1c7a7'][i];
   ctx.fillRect(bx-7+i*6,by-3+(i%2)*2,4,4);
  }
 }
 }
 // Site art uses same coordinates as collision. No visual-only blockers.
 if(!editorLayerVisible('interactables'))return;
 for(const o of ROUTE1_SITES){
  const bx=px(o.x),by=py(o.y);
  const already=!!s.discoveries?.[o.id];
  queueSolarShadow(bx+16,by+S,24,28);
  const art=o.art||(o.kind==='chest'?interactivePropArt(o.id,'supply-crate',already):routeSiteArt(o.kind));
  if(art&&drawUploadedFit(art,bx,by,S,S)){
   // Reward marker below remains governed by existing discovery state.
  }else if(o.kind==='sign'||o.kind==='notice'){
   ctx.fillStyle='#604a35';ctx.fillRect(bx+13,by+7,6,25);
   ctx.fillStyle='#d1ab71';ctx.fillRect(bx+3,by+5,26,14);
   ctx.fillStyle='#533e30';ctx.fillRect(bx+3,by+5,26,3);
   ctx.fillStyle='#675442';ctx.fillRect(bx+6,by+12,18,2);
   ctx.fillRect(bx+8,by+16,13,2);
  }else if(o.kind==='shrine'){
   ctx.fillStyle='#77756e';ctx.fillRect(bx+8,by+18,18,14);
   ctx.fillStyle='#b6b2a3';ctx.fillRect(bx+4,by+11,26,9);
   ctx.fillStyle='#55574f';ctx.fillRect(bx+3,by+8,28,5);
   ctx.fillStyle='#d7c6a8';ctx.fillRect(bx+12,by+17,9,7);
   ctx.fillStyle='#e4d3bb';ctx.fillRect(bx+15,by+20,3,2);
  }else if(o.kind==='satchel'){
   ctx.fillStyle='#6c593d';ctx.fillRect(bx+13,by+6,5,26);
   ctx.fillStyle=already?'#8b806b':'#aa7652';ctx.fillRect(bx+8,by+16,17,14);
   ctx.fillStyle='#5d4739';ctx.fillRect(bx+11,by+14,12,4);
   ctx.fillStyle='#ddbf87';ctx.fillRect(bx+15,by+22,4,3);
  }else if(o.kind==='chest'){
   ctx.fillStyle=already?'#766955':'#987450';ctx.fillRect(bx+4,by+13,25,17);
   ctx.fillStyle='#554333';ctx.fillRect(bx+5,by+13,23,4);
   ctx.fillStyle='#e0bd75';ctx.fillRect(bx+15,by+18,4,8);
  }
  if(!already&&o.reward){
   ctx.fillStyle='#fff2b0';ctx.beginPath();ctx.arc(bx+25,by+7,3,0,Math.PI*2);ctx.fill();
  }
 }
 // A gentle warm haze across the fields keeps the countryside cohesive.
 ctx.fillStyle='#efce8910';ctx.fillRect(0,0,viewW,viewH);
}

function drawInteriorDecor(ox,oy){
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x*S-ox,y*S-oy,w*S,h*S)};
 const rug=activeCosmetic('rug');if(rug&&!estateFit(estateArt(rug.id),12,16,9,4,ox,oy)){box(12,16,9,4,rug.color);box(12.15,16.15,8.7,.12,'#ead9b4');box(12.15,19.7,8.7,.12,'#ead9b4');for(let x=13;x<21;x+=1.5)box(x,17.8,.5,.5,'#ead9b4')}
 if(activeCosmetic('plants'))for(const x of [2,31])if(!estateFit('plant-terracotta',x-.15,3.15,1,1.25,ox,oy)){box(x,3.8,.7,.6,'#a67652');box(x-.15,3.15,1,.8,cosmeticColor('plants','#629461'))}
 if(activeCosmetic('fireplace')){box(1,1,2.5,2,'#8c8980');box(1.45,1.7,1.6,1,'#372f2b');box(1.8,2,.9,.55,'#e9a34f')}
 if(activeCosmetic('kitchen')){
  // Existing cosmetic footprint is intentionally unchanged; no new blocking tiles.
  const kitchen=['prep-counter-front','sink-front','stove-front'];
  if(kitchen.every(n=>uploadedArt(n))){for(let i=0;i<kitchen.length;i++)estateFit(kitchen[i],30,5+i,2,1,ox,oy)}
  else {box(30,5,2,3,'#b88d61');box(30.2,5.3,1.6,.7,'#c6cbc5');box(30.4,6.4,1,.6,'#738a88')}
 }
 if(activeCosmetic('trophy')){box(14,2.5,5,.5,'#70523b');for(let i=0;i<Math.min(8,s.badges||0);i++){box(14.3+i*.55,1.9,.3,.45,'#ddbb66');box(14.2+i*.55,2.35,.5,.12,'#c7a45a')}}
}
// Interior textures and props use existing solid furniture footprints.
// Keep purchased cosmetic colors authoritative rather than replacing them.
const CENTER_INTERIOR_ART=Object.freeze({"reception":"critter-center-reception-counter-002","diagnostics":"critter-center-diagnostic-terminal-015","monitor":"critter-center-treatment-counter-027","shelf":"critter-center-supply-shelf-005","storage":"critter-center-supply-shelf-013","waiting":"critter-center-bench-047"});
const RESIDENTIAL_INTERIOR_ART=Object.freeze({"home-bed":"bed-south","home-desk":"desk-front","home-bookcase":"bookshelf-front","home-tea":"round-tea-table-a","home-storage":"storage-chest","home-keepsake":"dresser-front","home-supplies":"small-chest","neighbor-bed":"futon-south","neighbor-tea":"low-table-seats-b","neighbor-cupboard":"hutch-front","neighbor-bamboo":"bonsai-blue-pot","neighbor-scroll":"wall-landscape","estate-bed":"bed-east","estate-storage":"storage-chest","estate-table":"dining-table-horizontal-a","estate-books":"bookshelf-front","estate-terminal":"desk-front-alt","estate-incubators":"prep-counter-front"});
const TOWN_HOME_ART=Object.freeze({"bed":"futon-east","table":"round-tea-table-b","shelf":"bookshelf-front","cabinet":"wardrobe-front"});
function residentialRoom(area){return ['home','neighbor','homesteadHome'].includes(area)||TOWN_ROOMS[area]?.kind==='home'}
function residentialArtName(area,o){
 if(!residentialRoom(area))return null;
 
 return RESIDENTIAL_INTERIOR_ART[o.id]|| (TOWN_ROOMS[area]?.kind==='home'?TOWN_HOME_ART[o.id.slice(area.length+1)]:null)||null;
}
const LAB_INTERIOR_ART=Object.freeze({
 'lab-left':'lab-chemistry-bench-001','lab-right':'lab-research-bench-137',
 'lab-terminal':'lab-calibration-machine-085','lab-books':'lab-specimen-cabinet-036',
 'lab-tools':'lab-computer-workstation-146','lab-board':'lab-noticeboard-116',
 'lab-starters':'starter-display-station-idle'
});
function clinicalInterior(area){return area==='lab'||TOWN_ROOMS[area]?.kind==='center'}
const SHOP_INTERIOR_ART=Object.freeze({
 checkout:'critter-shop-checkout-counter-001',stock1:'critter-shop-potion-shelf-010',
 stock2:'critter-shop-accessory-rack-021',display:'critter-shop-merchandise-display-003',
 stockroom:'critter-shop-crate-033'
});
function shopInterior(area){return TOWN_ROOMS[area]?.kind==='shop'}
function interiorArtPlan(area,o){
 if(o.art)return [o.art];
 const prop=interactivePropBase(o);if(prop)return [interactivePropArt(o.id,prop,!!s.discoveries?.[o.id])];
 if(shopInterior(area)){
  const art=SHOP_INTERIOR_ART[o.id.slice(area.length+1)];
  return art?[art]:[];
 }
 if(clinicalInterior(area)){
  const art=area==='lab'?LAB_INTERIOR_ART[o.id]:CENTER_INTERIOR_ART[o.id.slice(area.length+1)];
  return art?[art]:[];
 }
 const residential=residentialArtName(area,o);
 return residential?[residential]:[];
}
function interiorTexture(name,x,y,w,h,ox,oy,vw,vh){
 const im=uploadedArt(name);if(!im)return false;
 // Tile in world coordinates, clipped to the actual architectural surface.
 const left=x*S-ox,top=y*S-oy,right=left+w*S,bottom=top+h*S;
 const step=S;ctx.save();ctx.imageSmoothingEnabled=false;ctx.beginPath();
 ctx.rect(left,top,w*S,h*S);ctx.clip();
 for(let yy=top+Math.max(0,Math.floor(-top/step))*step;yy<Math.min(bottom,vh);yy+=step)
  for(let xx=left+Math.max(0,Math.floor(-left/step))*step;xx<Math.min(right,vw);xx+=step)
   ctx.drawImage(im,xx,yy,step,step);
 ctx.restore();return true;
}
function drawInteriorAsset(area,o,px,py,ww,hh){
 if(!editorLayerVisible('scenery'))return true;
 const animated=area==='lab'?labAnimation(o):null;
 const name=animated||interiorArtPlan(area,o)[0],im=name&&uploadedArt(name);
 if(!im)return false;
 const v=interiorVisualBounds(o),ox=o.x*S-px,oy=o.y*S-py;
 const art=cleanSceneryArt(im,name),scale=Math.min(v.w*S/artWidth(art),v.h*S/artHeight(art));
 const w=artWidth(art)*scale,h=artHeight(art)*scale;
 const x=(v.x+v.w/2)*S-ox-w/2,base=(v.y+v.h)*S-oy,y=base-h;
 const draw=()=>{ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(art,x,y,w,h);
 const slot=area==='homesteadHome'?(o.kind==='bed'?'bed':o.kind==='table'?'table':null):null;
 if(slot&&activeCosmetic(slot)){
  ctx.globalAlpha=.14;ctx.globalCompositeOperation='multiply';ctx.fillStyle=cosmeticColor(slot,'#ffffff');ctx.fillRect(x,y,w,h);
 }
 ctx.restore();};
 if(o.kind==='board')draw();else queueWorldActor(base,draw);
 return true;
}
function interiorWallPanels(name,ox,oy){
 const im=uploadedArt(name);if(!im)return;
 const h=3.3*S,w=h*im.naturalWidth/im.naturalHeight;
 ctx.save();ctx.beginPath();ctx.rect(S-ox,-oy,(W-2)*S,h);ctx.clip();
 for(let x=S-ox;x<(W-1)*S-ox;x+=w-.4)ctx.drawImage(im,x,-oy,w,h);
 ctx.restore();
}
function connectedInteriorWalls(ox,oy,color,trim,exitX){
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x*S-ox,y*S-oy,w*S,h*S)};
 // Four joined wall sections with a one-cell doorway matching the exit tile.
 box(0,0,W,3.5,color);box(0,0,1,H,color);box(W-1,0,1,H,color);
 box(0,H-1,exitX,1,color);box(exitX+1,H-1,W-exitX-1,1,color);
 box(0,3.3,W,.2,trim);box(.8,3.5,.2,H-4.5,trim);box(W-1,3.5,.2,H-4.5,trim);
 box(0,H-1,exitX,.15,trim);box(exitX+1,H-1,W-exitX-1,.15,trim);
}
// Dedicated clinical renderer: no legacy image fallback in either room.
function drawClinicalInterior(ox,oy,viewW,viewH){
 const lab=s.area==='lab',theme=expansionInteriorTheme(s.area), X=x=>x*S-ox,Y=y=>y*S-oy;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(X(x),Y(y),w*S,h*S)};
 const fit=(n,x,y,w,h)=>drawUploadedFit(n,X(x),Y(y),w*S,h*S);
 ctx.save();
 ctx.beginPath();ctx.rect(X(0),Y(0),W*S,H*S);ctx.clip();
 box(0,0,W,H,lab?'#b9c9cc':'#d7e3df');
 if(lab||!interiorTexture('critter-center-floor-tile-'+(theme?.centerFloor||'075'),0,0,W,H,ox,oy,viewW,viewH)){
  for(let y=Math.max(0,Math.floor(oy/S));y<Math.min(H,Math.ceil((oy+viewH)/S));y++)for(let x=Math.max(0,Math.floor(ox/S));x<Math.min(W,Math.ceil((ox+viewW)/S));x++){
   if((x+y)%2===0)box(x,y,1,1,lab?'#c3d1d3':'#dfe9e5');
   box(x,y,1,.025,'#829a9d');box(x,y,.025,1,'#829a9d');
  }
 }
 const exitX=lab?17:roomExit(s.area)[0];
 connectedInteriorWalls(ox,oy,lab?'#586b76':theme?.wall||'#a2bbb9',theme?.trim||'#526d75',exitX);
 if(lab){
  for(let x=3;x<W-3;x+=7)fit('lab-laboratory-light-087',x,1.1,2,1.1);
  fit('lab-wall-monitor-112',4,1.1,4,2);
  fit('lab-wall-monitor-112',W-8,1.1,4,2);
  fit('lab-security-door-135',exitX-.4,H-1.15,1.8,1.15);
 }else{
  interiorWallPanels('critter-center-wall-panel-059',ox,oy);
  for(const x of [Math.min(4,W/4),W-11])fit('critter-center-window-wall-061',x,.6,4,2.2);
  for(const x of [1,W-2])fit('critter-center-wall-column-060',x,0,1,3.5);
  fit('critter-center-wall-banner-073',W/2-1,.2,2,2.5);
  fit('critter-center-entrance-wall-064',exitX-.4,H-1.15,1.8,1.15);
 }
 for(const o of interiorObjects)drawInteriorAsset(s.area,o,X(o.x),Y(o.y),o.w*S,o.h*S);
 ctx.restore();
}
// Shop-specific artwork, with neutral drawn placeholders while images load.
function drawShopInterior(ox,oy,viewW,viewH){
 const theme=expansionInteriorTheme(s.area),X=x=>x*S-ox,Y=y=>y*S-oy;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(X(x),Y(y),w*S,h*S)};
 const fit=(n,x,y,w,h)=>drawUploadedFit('critter-shop-'+n,X(x),Y(y),w*S,h*S);
 ctx.save();ctx.beginPath();ctx.rect(X(0),Y(0),W*S,H*S);ctx.clip();
 box(0,0,W,H,'#c5a67f');
 if(!interiorTexture('critter-shop-floor-tile-'+(theme?.shopFloor||'062'),0,0,W,H,ox,oy,viewW,viewH)){
  for(let y=0;y<H;y++){box(0,y,W,.035,'#9a7f60');for(let x=y%2;x<W;x+=2)box(x,y,.035,1,'#9a7f60')}
 }
 const exitX=roomExit(s.area)[0];
 connectedInteriorWalls(ox,oy,theme?.wall||'#705747',theme?.trim||'#b69b77',exitX);
 interiorWallPanels('critter-shop-wall-panel-072',ox,oy);
 for(const x of [1,W-2])fit('wall-column-080',x,0,1,3.5);
 for(const x of [3,W-7])fit('window-076',x,.6,3,2.2);
 fit('banner-048',W/2-1,.2,2,2.8);
 for(const x of [W/3,2*W/3])fit('hanging-lamp-060',x-.5,1.9,1,1.2);
 // Flat rug and wall-side decorative plants never modify collision.
 fit('rug-065',Math.max(1,exitX-1.5),H-4,4,2);
 for(const x of [.8,W-1.8])fit('plant-042',x,1.5,1,1.5);
 for(const o of interiorObjects)drawInteriorAsset(s.area,o,X(o.x),Y(o.y),o.w*S,o.h*S);
 ctx.restore();
}
function drawExpansionGym(ox,oy,viewW,viewH){
 const theme=expansionInteriorTheme(s.area),X=x=>x*S-ox,Y=y=>y*S-oy;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(X(x),Y(y),w*S,h*S)};
 ctx.save();ctx.beginPath();ctx.rect(X(0),Y(0),W*S,H*S);ctx.clip();
 box(0,0,W,H,theme.floor);
 // Continuous practice court with type-neutral markings and an open center aisle.
 box(8,8,14,10,'#a5b2b0');box(8.15,8.15,13.7,9.7,'#c7d0c8');
 ctx.strokeStyle='#f4f1e5';ctx.lineWidth=3;
 ctx.strokeRect(X(9),Y(9),12*S,8*S);
 ctx.beginPath();ctx.arc(X(15),Y(13),2*S,0,Math.PI*2);ctx.stroke();
 ctx.beginPath();ctx.moveTo(X(9),Y(13));ctx.lineTo(X(21),Y(13));ctx.stroke();
 if(s.area==='ancientTownGym'){
  for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){
   const t=tiles[y][x];box(x,y,1,1,t===T.rock?'#55535d':t===T.path?'#b6aa94':'#8d8b83');
   box(x,y+.95,1,.05,'#69675f');box(x+.95,y,.05,1,'#69675f');
   if(t===T.rock){box(x+.09,y+.09,.82,.18,'#a39c93');box(x+.13,y+.76,.74,.13,'#393943');}
   else if(t===T.path&&y===15){box(x+.12,y+.4,.76,.08,'#d4bd91');}
  }
  const seq=ancientGlyphProgress();
  for(const b of ANCIENT_GLYPHS){box(b.x,b.y+.8,1,.13,seq.includes(b.id)?'#d5bbef':'#625b73');}
 }
 if(s.area==='highlandTownGym'){
  for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){
   const t=tiles[y][x];box(x,y,1,1,t===T.rock?'#56685e':t===T.path?'#d2c7a4':'#a8af98');
   box(x,y+.95,1,.05,'#788575');box(x+.95,y,.05,1,'#788575');
   if(t===T.rock){box(x+.08,y+.1,.84,.22,'#829388');box(x+.12,y+.7,.76,.18,'#394e45');}
   if(t===T.path&&y===15){box(x+.13,y+.35,.74,.09,'#f3e8bc');}
  }
  const values=highlandSettings();
  for(let i=0;i<HIGHLAND_CONTROLS.length;i++){const b=HIGHLAND_CONTROLS[i];box(b.x,b.y+.8,1,.12,values[i]===b.target?'#e3cf81':'#657d88');}
 }
 if(s.area==='snowTownGym'){
  for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){
   const t=tiles[y][x];box(x,y,1,1,t===T.tall?'#b4dce5':t===T.rock?'#718b9a':t===T.path?'#d9e2de':'#a5b6bc');
   if(t===T.tall){box(x+.12,y+.18,.58,.025,'#eaf8fb');if(naturalSeed(x,y)%7===0){ctx.strokeStyle='#8cb6c8';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X(x+.2),Y(y+.9));ctx.lineTo(X(x+.5),Y(y+.5));ctx.lineTo(X(x+.8),Y(y+.3));ctx.stroke();}}
   else if(t===T.rock){box(x+.08,y+.08,.84,.3,'#d8edf3');box(x+.15,y+.45,.7,.45,'#8faebd');}
   else{box(x,y+.96,1,.04,'#82999e');box(x+.96,y,.04,1,'#82999e');}
  }
  for(const b of SNOW_BEACONS){const lit=s.gymProgress?.snowBeacons?.[b.id];ctx.fillStyle=lit?'#e7c77a':'#687e8c';ctx.beginPath();ctx.arc(X(b.x+.5),Y(b.y+.5),S*.32,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#edf5f3';ctx.lineWidth=2;ctx.stroke();}
 }
 if(s.area==='volcanicTownGym'){
  const now=reducedWorldMotion()?0:performance.now();
  for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){
   const t=tiles[y][x];box(x,y,1,1,t===T.water?'#9b4d35':t===T.rock?'#383b3c':t===T.path?'#88877e':'#5d605b');
   if(t===T.water){
    box(x+.07,y+.08,.86,.84,'#bc693a');box(x+.2,y+.25,.6,.08,'#e9a75b');
    if(naturalSeed(x,y)%4===0){const p=(now/1600+naturalSeed(x,y)%17/17)%1;ctx.fillStyle='rgba(235,221,192,'+(.34*(1-p))+')';ctx.beginPath();ctx.ellipse(X(x+.5),Y(y+.8-p*.6),S*.18*(1+p),S*.09*(1+p),0,0,Math.PI*2);ctx.fill();}
   }else if(t===T.rock){box(x,y+.08,1,.13,'#77756b');box(x,y+.75,1,.08,'#242b2b');}
   else {box(x,y+.96,1,.04,'#414541');box(x+.96,y,.04,1,'#414541');if(t===T.path){box(x+.07,y+.1,.06,.8,'#d8af55');box(x+.87,y+.1,.06,.8,'#d8af55');}}
  }
 }
 if(s.area==='canyonTownGym'){
  for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){
   const t=tiles[y][x];box(x,y,1,1,t===T.rock?'#78634e':t===T.path?'#d9bd87':'#b9a287');
   if(t===T.rock){box(x,y+.08,1,.15,'#b39b76');box(x,y+.48,1,.05,'#514b43');box(x+.47,y+.48,.05,.52,'#514b43');}
   else{box(x,y+.96,1,.04,'#97836c');box(x+.96,y,.04,1,'#97836c');}
  }
 }
 if(s.area==='harborTownGym'||s.area==='marshTownGym'){
  const marsh=s.area==='marshTownGym';
  for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){
   if(tiles[y][x]===T.water){box(x,y,1,1,marsh?'#547d68':'#367c91');box(x+.12,y+.22,.7,.06,marsh?'#a2bd8b':'#8dc5c8');if(marsh&&naturalSeed(x,y)%5===0){box(x+.2,y+.58,.28,.12,'#78994e');box(x+.24,y+.54,.15,.09,'#b7b89a');}}
   else if(tiles[y][x]===T.path){box(x,y,1,1,marsh?'#a59572':'#b5a17d');for(let k=0;k<4;k++)box(x,y+k*.25,1,.035,'#78664c');}
  }
 }
 connectedInteriorWalls(ox,oy,theme.wall,theme.trim,roomExit(s.area)[0]);
 for(const x of [3,W-7])drawUploadedFit('critter-center-window-wall-061',X(x),Y(.5),4*S,2.4*S);
 for(const x of [9,W-11])drawUploadedFit('wall-banner',X(x),Y(.5),2*S,2*S);
 for(const o of interiorObjects)drawInteriorAsset(s.area,o,X(o.x),Y(o.y),o.w*S,o.h*S);
 ctx.restore();
}
function drawChampionshipHall(ox,oy){
 const X=x=>x*S-ox,Y=y=>y*S-oy,box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(X(x),Y(y),w*S,h*S)};
 ctx.save();ctx.beginPath();ctx.rect(X(0),Y(0),W*S,H*S);ctx.clip();box(0,0,W,H,'#a8a398');
 for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){const t=tiles[y][x];box(x,y,1,1,t===T.wall?'#424e56':t===T.mat?'#717e85':t===T.path?'#d3c9b0':(x+y)%2?'#b3afa2':'#a8a599');if(t===T.wall)box(x,y,1,.12,'#bca67b');else{box(x,y+.96,1,.04,'#89877f');box(x+.96,y,.04,1,'#89877f');}}
 connectedInteriorWalls(ox,oy,'#465660','#c8b17c',roomExit(s.area)[0]);
 const defense=CHAMPIONSHIP_ROOMS[0];
 box(defense.x+1,defense.y+1,defense.w-2,defense.h-2,'#687c80');
 ctx.strokeStyle='#cbbd91';ctx.lineWidth=2;ctx.strokeRect(X(defense.x+1.3),Y(defense.y+1.3),(defense.w-2.6)*S,(defense.h-2.6)*S);
 ctx.strokeRect(X(defense.x+4),Y(defense.y+3),5*S,3*S);
 const offense=CHAMPIONSHIP_ROOMS[1];
 box(offense.x+1,offense.y+1,offense.w-2,offense.h-2,'#795450');
 ctx.strokeStyle='#e6bf86';ctx.lineWidth=2;ctx.strokeRect(X(offense.x+1.3),Y(offense.y+1.3),(offense.w-2.6)*S,(offense.h-2.6)*S);
 for(const x of [offense.x+3,offense.x+8]){ctx.beginPath();ctx.moveTo(X(x),Y(offense.y+3));ctx.lineTo(X(x+1.5),Y(offense.y+4.5));ctx.lineTo(X(x),Y(offense.y+6));ctx.stroke();}
 const control=CHAMPIONSHIP_ROOMS[2];
 box(control.x+1,control.y+1,control.w-2,control.h-2,'#536c68');
 ctx.strokeStyle='#b7d0b6';ctx.lineWidth=2;ctx.strokeRect(X(control.x+1.3),Y(control.y+1.3),(control.w-2.6)*S,(control.h-2.6)*S);
 for(const radius of [1,1.8,2.6]){ctx.beginPath();ctx.arc(X(control.x+control.w/2),Y(control.y+control.h/2),radius*S,0,Math.PI*2);ctx.stroke();}
 const adaptive=CHAMPIONSHIP_ROOMS[3];
 box(adaptive.x+1,adaptive.y+1,adaptive.w-2,adaptive.h-2,'#635970');
 ctx.strokeStyle='#d2c0df';ctx.lineWidth=2;ctx.strokeRect(X(adaptive.x+1.3),Y(adaptive.y+1.3),(adaptive.w-2.6)*S,(adaptive.h-2.6)*S);
 const ax=adaptive.x+adaptive.w/2,ay=adaptive.y+adaptive.h/2;
 for(const r of [1.25,2.5]){ctx.beginPath();ctx.moveTo(X(ax),Y(ay-r));ctx.lineTo(X(ax+r),Y(ay));ctx.lineTo(X(ax),Y(ay+r));ctx.lineTo(X(ax-r),Y(ay));ctx.closePath();ctx.stroke();}
 for(const [i,r] of CHAMPIONSHIP_ROOMS.entries()){ctx.fillStyle='#f0dfb5';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(r.name+(PARAGON_MEMBERS[i].active?' · '+PARAGON_MEMBERS[i].name:''),X(r.x+r.w/2),Y(r.y+.65));}
 box(18.85,11,.1,14,'#ad874b');box(20.05,11,.1,14,'#ad874b');
 ctx.fillStyle='#ead9ad';ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.fillText('CHAMPION',X(19),Y(4.65));
 box(17.1,5.1,3.8,3.8,'#9a8052');box(17.2,5.2,3.6,3.6,'#485361');box(18.1,9,1.8,1,'#485361');
 ctx.strokeStyle='#e5c68b';ctx.strokeRect(X(17.25),Y(5.25),3.5*S,3.5*S);ctx.fillText('CHAMPIONSHIP HALL',X(19),Y(2));
 if(championRecognized(s)){
  box(26.2,27.1,2.6,1.2,'#465660');box(26.35,27.25,2.3,.9,'#c8b17c');
  ctx.fillStyle='#303d44';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('HALL OF FAME',X(27.5),Y(27.85));
 }
 for(const x of [3,10,26,33])drawUploadedFit('wall-banner',X(x),Y(.5),2*S,2*S);
 for(const o of interiorObjects)drawInteriorAsset(s.area,o,X(o.x),Y(o.y),o.w*S,o.h*S);
 ctx.restore();
}
function drawInteriorDetails(ox,oy,viewW,viewH){
 if(s.area==='championshipHall')return drawChampionshipHall(ox,oy);
 if(s.area==='eclipseHQ')return drawEclipseHQ(ox,oy);
 if(!isInterior(s.area))return;
 if(TOWN_ROOMS[s.area]?.kind==='gym')return drawExpansionGym(ox,oy,viewW,viewH);
 if(shopInterior(s.area))return drawShopInterior(ox,oy,viewW,viewH);
 if(clinicalInterior(s.area))return drawClinicalInterior(ox,oy,viewW,viewH);
 const X=x=>x*S-ox,Y=y=>y*S-oy,estate=s.area==='homesteadHome',theme=expansionInteriorTheme(s.area);
 const color=(slot,fallback)=>estate?cosmeticColor(slot,fallback):fallback;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(X(x),Y(y),w*S,h*S)};
 ctx.save();ctx.beginPath();ctx.rect(X(0),Y(0),W*S,H*S);ctx.clip();
 box(0,0,W,H,color('floor',theme?.floor||'#ae9474'));
 for(let y=0;y<H;y+=.75)box(0,y,W,.025,'#795d4333');
 const exitX=TOWN_ROOMS[s.area]?roomExit(s.area)[0]:17;
 connectedInteriorWalls(ox,oy,color('wall',theme?.wall||'#77614e'),theme?.trim||'#493d33',exitX);
 const picture=s.area==='home'?'wall-family-portrait':s.area==='neighbor'?'wall-scroll-a':'wall-floral-picture';
 drawUploadedFit(picture,X(W/2-1),Y(.4),2*S,2*S);
 for(const x of [3,W-5])drawUploadedFit('wall-scroll-b',X(x),Y(.4),2*S,2*S);
 for(const x of [W/3,W*2/3])drawUploadedFit('square-lantern',X(x-.5),Y(2),S,S);
 if(!(estate&&activeCosmetic('rug')))drawUploadedFit(theme?.rug||(s.area==='home'?'round-rug-cream':'round-rug-blue'),X(W/2-2),Y(H-7),4*S,3*S);
 if(estate)drawInteriorDecor(ox,oy);
 for(const o of interiorObjects)drawInteriorAsset(s.area,o,X(o.x),Y(o.y),o.w*S,o.h*S);
 ctx.restore();
}


// Phase 5: Cosmetic local-world day/night clock. One real second advances one
// in-game minute; time is saved on existing save events. No battle/calendar effects.
let atmospherePreviousFrame=0;
const atmosphericIndoor=()=>isInterior(s.area)||['gym','cave','grotto','ruins','cavern','willowHollow'].includes(s.area);
function tickAtmosphere(now=performance.now()){
 if(!s)return;
 if(!atmospherePreviousFrame){atmospherePreviousFrame=now;return}
 const seconds=Math.max(0,Math.min((now-atmospherePreviousFrame)/1000,0.15));
 atmospherePreviousFrame=now;
 if(screen!=='game'||modal||battle||document.hidden||playtestSession?.freezeTime)return;
 const m=(s.worldMinutes||0)+seconds;
 if(m>=1440){s.worldMinutes=m%1440;s.worldDay=(s.worldDay||1)+1}
 else s.worldMinutes=m;
}
function worldHour(){return ((s?.worldMinutes??480)%1440)/60}
// Weather is deterministic from saved world time, independent of encounter RNG.
const WEATHER_PROFILES={
 village:[65,22,5,8,0],town:[65,23,5,7,0],garden:[60,25,5,10,0],
 route1:[60,26,5,9,0],route2:[48,26,8,18,0],forest:[40,27,8,25,0],
 route3:[43,13,8,13,23],route4:[58,27,5,10,0],ridge:[53,17,7,16,7],homestead:[65,22,5,8,0],
 coastRoute:[60,22,5,13,0],harborTown:[60,22,5,13,0],marshRoute:[42,30,8,20,0],marshTown:[42,30,8,20,0],canyonRoute:[78,8,3,11,0],canyonTown:[78,8,3,11,0],volcanicRoute:[78,8,3,11,0],volcanicTown:[78,8,3,11,0],ashPass:[78,8,3,11,0],snowTown:[25,3,2,15,55],snowRoute:[25,3,2,15,55],highlandTown:[60,22,5,13,0],ancientRoute:[60,22,5,13,0],ancientTown:[60,22,5,13,0],victoryRoad:[60,22,5,13,0],leagueGrounds:[60,22,5,13,0],legendaryReserveA:[60,22,5,13,0],legendaryReserveB:[42,30,8,20,0],eclipseSite:[78,8,3,11,0],legendaryReserveC:[78,8,3,11,0]
};
const WEATHER_NAMES=['clear','rain','storm','fog','snow'];
const WEATHER_LABELS={clear:'Clear',rain:'Rain',storm:'Thunderstorm',fog:'Fog',snow:'Snow',sheltered:'Sheltered'};
const weatherCache=new Map();
let weatherCachePeriod='';
function regionalWeather(area=s?.area,day=s?.worldDay||1,minutes=s?.worldMinutes??480){
 const profile=WEATHER_PROFILES[area]||WEATHER_PROFILES[({gardenApproach:'garden',saltmarshTrail:'marshRoute',highlandWood:'forest'})[area]];if(!profile)return 'sheltered';if(playtestSession?.weather)return playtestSession.weather;
 const period=day+':'+Math.floor(minutes/180);if(period!==weatherCachePeriod){weatherCache.clear();weatherCachePeriod=period}
 if(weatherCache.has(area))return weatherCache.get(area);
 const zone=['village','town','route1','homestead'].includes(area)?'valley':area;
 let hash=2166136261;for(const ch of zone+':'+day+':'+Math.floor(minutes/180)){hash=Math.imul(hash^ch.charCodeAt(0),16777619)}
 let roll=(hash>>>0)%100;
 for(let i=0;i<profile.length;i++){roll-=profile[i];if(roll<0){weatherCache.set(area,WEATHER_NAMES[i]);return WEATHER_NAMES[i]}}
 return 'clear';
}
function weatherWind(){const weather=regionalWeather();return weather==='storm'?2.8:weather==='rain'?1.7:weather==='snow'?1.2:1}
function drawWeather(w,h,now=performance.now()){
 const weather=regionalWeather();if(weather==='clear'||weather==='sheltered')return;
 if(reducedWorldMotion())now=0;
 ctx.save();
 if(weather==='fog'){
  ctx.fillStyle='rgba(194,214,215,.14)';ctx.fillRect(0,0,w,h);
  for(let i=0;i<4;i++){const x=((now*.018+i*w*.39)%(w+300))-150;
   const g=ctx.createRadialGradient(x,h*(.25+i*.18),8,x,h*(.25+i*.18),Math.max(90,w*.34));
   g.addColorStop(0,'rgba(220,232,230,.24)');g.addColorStop(1,'rgba(220,232,230,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
 }else{
  const snow=weather==='snow',storm=weather==='storm';
  ctx.fillStyle=snow?'rgba(200,220,238,.13)':'rgba(35,57,83,.12)';ctx.fillRect(0,0,w,h);
  const count=Math.min(150,Math.max(28,Math.floor(w*h/(snow?4200:storm?2300:3400))));
  ctx.strokeStyle=storm?'rgba(185,212,239,.55)':'rgba(180,214,240,.4)';ctx.lineWidth=1;ctx.beginPath();
  for(let i=0;i<count;i++){
   const speed=snow?.035:storm?.65:.42;
   const y=(i*97.13+now*speed)%(h+36)-18;
   const x=((i*173.71+now*(snow?.018:storm?.16:.085)+Math.sin(i+now*.001)*8)%(w+30))-15;
   if(snow){ctx.fillStyle='rgba(245,250,255,.8)';ctx.fillRect(x,y,i%3+1,i%3+1)}
   else{ctx.moveTo(x,y);ctx.lineTo(x-(storm?7:4),y-(storm?20:13))}
  }
  ctx.stroke();
  // Restrained single lightning pulse, rather than rapid strobing.
  if(storm){const pulse=now%17000;if(pulse<180){ctx.fillStyle='rgba(215,230,255,'+(.13*(1-pulse/180))+')';ctx.fillRect(0,0,w,h)}}
 }
 ctx.restore();
}
// Optional synthesized ambience, unlocked by a player gesture on mobile.
let ambientAudio=null,ambientGain=null,ambientFilter=null,ambientLast=0,ambientVolume=.35;
try{const saved=localStorage.getItem('critters-ambient-volume');if(saved!==null&&Number.isFinite(Number(saved)))ambientVolume=Math.max(0,Math.min(1,Number(saved)))}catch{}
function unlockAmbient(){
 if(!ambientVolume)return;
 try{
  if(!ambientAudio){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   ambientAudio=new Audio();
   const buffer=ambientAudio.createBuffer(1,ambientAudio.sampleRate*3,ambientAudio.sampleRate),samples=buffer.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   const source=ambientAudio.createBufferSource();source.buffer=buffer;source.loop=true;
   ambientFilter=ambientAudio.createBiquadFilter();ambientFilter.type='lowpass';
   ambientGain=ambientAudio.createGain();ambientGain.gain.value=0;
   source.connect(ambientFilter);ambientFilter.connect(ambientGain);ambientGain.connect(ambientAudio.destination);source.start();
  }
  if(ambientAudio.state==='suspended')ambientAudio.resume().catch(()=>{});
 }catch{}
}
function tickAmbient(now=performance.now()){
 if(!ambientAudio||!ambientGain||!ambientFilter||now-ambientLast<250)return;ambientLast=now;
 const weather=regionalWeather(),active=screen==='game'&&!modal&&!battle&&!document.hidden&&weather!=='sheltered';
 const gain={clear:.025,rain:.10,storm:.15,fog:.018,snow:.012}[weather]||0;
 const freq={clear:350,rain:2400,storm:1100,fog:240,snow:500}[weather]||300;
 ambientGain.gain.setTargetAtTime(active?gain*ambientVolume:0,ambientAudio.currentTime,.2);
 ambientFilter.frequency.setTargetAtTime(freq,ambientAudio.currentTime,.4);
}
window.addEventListener('pointerdown',unlockAmbient,{passive:true});
window.addEventListener('keydown',unlockAmbient);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ambientGain)ambientGain.gain.setTargetAtTime(0,ambientAudio.currentTime,.05)});
function worldPhase(){
 const h=worldHour();
 return h<5?'Night':h<7?'Dawn':h<17?'Day':h<19?'Dusk':'Night';
}
function skyDarkness(){
 const h=worldHour();
 if(h>=20||h<5)return .52;
 if(h<7)return .52-(h-5)/2*.52;
 if(h<17)return 0;
 if(h<20)return (h-17)/3*.52;
 return .52;
}
function atmosphericLight(x,y,radius,warmth=1){
 const rad=ctx.createRadialGradient?.(x,y,3,x,y,radius);
 if(rad){
  rad.addColorStop(0,'rgba(255,220,150,'+(0.32*warmth).toFixed(3)+')');
  rad.addColorStop(.35,'rgba(255,196,104,'+(0.14*warmth).toFixed(3)+')');
  rad.addColorStop(1,'rgba(255,175,80,0)');
  ctx.fillStyle=rad;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
 }else{
  ctx.fillStyle='rgba(246,210,152,'+(0.09*warmth)+')';
  ctx.beginPath();ctx.arc(x,y,Math.min(radius,30),0,Math.PI*2);ctx.fill();
 }
}
// Decorative wind field shared by rice, grass and trees; all map hitboxes stay fixed.
function windAt(x,y,now){
 const t=now*.001;
 return (.72*Math.sin(t*1.55-x*.33-y*.12)+.40*Math.sin(t*.83-x*.14+y*.22))*weatherWind();
}
function drawRiceClump(sx,sy,x,y,now){
 const gust=windAt(x,y,now);
 for(let k=0;k<5;k++){
  const rootX=sx+4+k*6+(x*7+y*3+k*11)%3,rootY=sy+25+(k+y)%4;
  const length=16+(k*7+x+y)%8,bend=gust*(4.1+length*.13);
  ctx.strokeStyle=k%3===0?'#a7bb59':k%2===0?'#729d48':'#91b953';
  ctx.lineWidth=k%3===0?2:1.55;
  ctx.beginPath();ctx.moveTo(rootX,rootY);
  ctx.quadraticCurveTo(rootX+bend*.24,rootY-length*.53,rootX+bend,rootY-length);ctx.stroke();
  ctx.strokeStyle=k%2?'#c1ca69':'#609348';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(rootX+bend*.3,rootY-length*.55);
  ctx.quadraticCurveTo(rootX+bend*.28-4,rootY-length*.62,rootX+bend*.2-6,rootY-length*.35);ctx.stroke();
  ctx.beginPath();ctx.moveTo(rootX+bend*.45,rootY-length*.66);
  ctx.quadraticCurveTo(rootX+bend*.55+5,rootY-length*.75,rootX+bend*.5+7,rootY-length*.49);ctx.stroke();
  if((k+x*3+y)%3!==0){
   ctx.strokeStyle='#e1c77a';ctx.lineWidth=1.35;
   ctx.beginPath();ctx.moveTo(rootX+bend,rootY-length);
   ctx.quadraticCurveTo(rootX+bend+3,rootY-length-4,rootX+bend+5+gust*2,rootY-length+1);ctx.stroke();
   ctx.fillStyle='#dbc277';
   for(let n=0;n<3;n++)ctx.fillRect(rootX+bend+1+n*1.5,rootY-length-2+n*1.4,2.2,2.6);
  }
 }
}
// Sparse steam plumes anchored to actual pool cells, clipped away from trails.
function drawGeothermalSteam(ox,oy,w,h,now){
 if(!isVolcanicDistrict(s.area)&&s.area!=='legendaryReserveC')return;
 const anchors=s.area==='legendaryReserveC'?[[7,25],[33,25],[6,28],[34,28]]:s.area==='volcanicRoute'?[[8,29],[29,29],[6,31],[31,30]]:[[9,33],[7,34],[10,35]];
 const still=reducedWorldMotion(),wind=weatherWind();
 for(const [a,b] of anchors){
  if(tiles[b]?.[a]!==T.water)continue;
  const x=(a+.5)*S-ox,y=(b+.5)*S-oy;
  if(x< -45||x>w+45||y< -20||y>h+75)continue;
  ctx.save();ctx.beginPath();ctx.rect(x-S*.45,y-S*.48,S*.9,S*.96);ctx.clip();
  for(let k=0;k<3;k++){
   const phase=still?.35+k*.2:((now/2200+k/3+(a+b)*.13)%1);
   const radius=4+phase*8,drift=Math.sin(phase*3+a)*3*wind;
   ctx.fillStyle='rgba(230,239,222,'+(.17*Math.sin(phase*Math.PI)).toFixed(3)+')';
   ctx.beginPath();ctx.ellipse(x+drift,y+11-phase*26,radius,radius*.65,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
}
function drawAshDrift(ox,oy,w,h,now){
 const clock=reducedWorldMotion()?0:now,wind=weatherWind();
 const count=Math.min(40,Math.max(12,Math.ceil(w*h/11000)));
 for(let i=0;i<count;i++){
  const wx=((i*173.13+clock*.035*wind)%(W*S)+W*S)%(W*S),wy=((i*89.7+clock*.012+Math.sin(i+clock*.001)*13)%(H*S)+H*S)%(H*S);
  const x=wx-ox,y=wy-oy;
  if(x<0||y<0||x>w||y>h)continue;
  ctx.fillStyle=i%3?'#c9c2b675':'#e2d8c88c';ctx.fillRect(x,y,i%4===0?3:1.5,1);
 }
}
function drawAtmosphericMotion(ox,oy,w,h,now){
 if(atmosphericIndoor())return;
 const lowX=Math.max(0,Math.floor(ox/S)-1),hiX=Math.min(W,Math.ceil((ox+w)/S)+1);
 const lowY=Math.max(0,Math.floor(oy/S)-1),hiY=Math.min(H,Math.ceil((oy+h)/S)+1);
 for(let y=lowY;y<hiY;y++)for(let x=lowX;x<hiX;x++){
  const t=tiles[y]?.[x];
  if(t!==T.tall&&t!==T.rice&&t!==T.water&&t!==T.tree)continue;
  const sx=x*S-ox,sy=y*S-oy,gust=windAt(x,y,now);
  if(t===T.rice){
   ctx.strokeStyle='rgba(213,239,206,.32)';ctx.lineWidth=1;
   const ripple=(now/400+x*11+y*7)%23;
   ctx.beginPath();ctx.moveTo(sx+2+ripple*.3,sy+29);ctx.lineTo(sx+8+ripple*.3,sy+29);ctx.stroke();
   if(!naturalTileReady(T.rice,x,y))drawRiceClump(sx,sy,x,y,now);
  }else if(t===T.water){
   if(isSnowDistrict(s.area))continue;
   // Synchronized flowing highlights, clipped to the water cell and away from shorelines.
   const east=terrainNeighbor(x,y,1,0)===T.water,west=terrainNeighbor(x,y,-1,0)===T.water;
   const north=terrainNeighbor(x,y,0,-1)===T.water,south=terrainNeighbor(x,y,0,1)===T.water;
   const vertical=(north||south)&&!east&&!west;
   const clock=reducedWorldMotion()?0:now*.014;
   const ripple=((clock+(vertical?y:x)*11)%18+18)%18;
   ctx.save();ctx.beginPath();ctx.rect(sx+(west?0:5),sy+(north?0:5),S-(west?0:5)-(east?0:5),S-(north?0:5)-(south?0:5));ctx.clip();
   ctx.strokeStyle='rgba(207,239,232,.24)';ctx.lineWidth=1;
   for(let k=0;k<2;k++){
    const xx=sx+5+(vertical?k*12:ripple),yy=sy+7+(vertical?ripple:k*12);
    ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(xx+3,yy-1,xx+(vertical?5:9),yy+(vertical?5:0));ctx.stroke();
   }
   if(s.area==='marshRoute'||s.area==='marshTown'||s.area==='legendaryReserveB')drawMarshWaterPlants(sx,sy,x,y,now);
   if((s.area==='coastRoute'||s.area==='harborTown'||s.area==='legendaryReserveA')&&!north){ctx.strokeStyle='rgba(244,248,223,.42)';ctx.beginPath();ctx.moveTo(sx+6,sy+7+Math.sin(clock*.09+x*.7)*2);ctx.lineTo(sx+S-6,sy+7+Math.sin(clock*.09+x*.7)*2);ctx.stroke()}
   ctx.restore();
  }else if(t===T.tall){
   if(isSnowDistrict(s.area)||s.area==='ashPass'||naturalTileReady(T.tall,x,y))continue;
   for(let k=0;k<4;k++){
    const rootX=sx+5+k*7,rootY=sy+26-k%2*3;
    ctx.strokeStyle=k%2?'#9ac76b':'#66994f';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(rootX,rootY);
    ctx.quadraticCurveTo(rootX+gust*2,rootY-8,rootX+gust*5,rootY-15);ctx.stroke();
   }
  }else if(t===T.tree&&!isSnowDistrict(s.area)&&s.area!=='village'&&!treeArtReady()){
   ctx.strokeStyle='rgba(162,206,123,.34)';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(sx+14+gust*1.2,sy+12,11,3.45,5.5);ctx.stroke();
  }
 }
 drawGeothermalSteam(ox,oy,w,h,now);
 if(s.area==='ashPass'){drawAshDrift(ox,oy,w,h,now);return;}
 if(isSnowDistrict(s.area))return; // Weather pass supplies snowfall; no summer motes.
 const motes=Math.min(23,Math.ceil(w*h/23000));
 for(let i=0;i<motes;i++){
  const mx=((i*173.1+Math.sin(i*33)*135+now/160*(i%3+1))%(W*S)+W*S)%(W*S)-ox;
  const my=((i*89.7+Math.cos(i*19)*77-now/380)%(H*S)+H*S)%(H*S)-oy;
  if(mx<0||my<0||mx>w||my>h)continue;
  ctx.fillStyle=worldPhase()==='Night'?'#eddca765':'#f2f4d13b';
  ctx.fillRect(mx,my,i%4===0?2:1,1.5);
 }
}
function drawRegionAtmosphere(ox,oy,w,h,now){
 if(atmosphericIndoor())return;
 const hour=worldHour(),daylight=hour>=6&&hour<19;
 const haze=s.area==='forest'?.075:s.area==='cave'?.10:s.area==='route2'?.05:s.area==='route1'?.035:.025;
 ctx.fillStyle=s.area==='cave'?'rgba(95,118,139,'+haze+')':'rgba(232,245,203,'+haze+')';ctx.fillRect(0,0,w,h);

}
function drawAtmosphereOverlay(ox,oy,w,h){
 const inside=atmosphericIndoor();
 const darkness=skyDarkness();
 if(!inside){
  const phase=worldPhase();
  if(phase==='Dawn'||phase==='Dusk'){
   ctx.fillStyle=phase==='Dawn'?'rgba(236,154,91,.10)':'rgba(220,124,77,.14)';
   ctx.fillRect(0,0,w,h);
  }
  if(darkness){
   ctx.fillStyle='rgba(12,26,53,'+darkness.toFixed(3)+')';
   ctx.fillRect(0,0,w,h);
  }
 }else{
  ctx.fillStyle='rgba(237,174,91,.055)';ctx.fillRect(0,0,w,h);
  if(darkness>.12){
   ctx.fillStyle='rgba(18,24,43,'+(darkness*.24).toFixed(3)+')';ctx.fillRect(0,0,w,h);
  }
 }
 // Only real outdoor lanterns emit light, and only after dark.
 if(!inside&&s.area==='village'&&darkness>.18)for(const [x,y] of VILLAGE_LANTERNS){
  if(buildingSceneryReserved(s.area,x,y))continue;
  const sx=(x+.5)*S-ox,sy=(y+.1)*S-oy;
  if(sx>=-85&&sy>=-85&&sx<=w+85&&sy<=h+85)atmosphericLight(sx,sy,60,Math.min(1,darkness/.52));
 }

}
// Critter Index HUD and permanent cosmetic designs. No gameplay stat effects.
const INDEX_WATCH_DESIGNS=[
 {id:'classic',name:'Standard',price:0},
 {id:'industrial',name:'Industrial',price:600},
 {id:'explorer',name:'Explorer',price:600},
 {id:'jade',name:'Jade',badge:1},
 {id:'slate',name:'Slate',badge:1}
];
function watchDesignOwned(id,state=s){
 const design=INDEX_WATCH_DESIGNS.find(d=>d.id===id);
 if(!design||!state)return false;
 return id==='classic'||(design.badge?((state.badges||0)>=design.badge||state.trainerProgress?.indexStyle===id):Array.isArray(state.trainerProgress?.watchDesigns)&&state.trainerProgress.watchDesigns.includes(id));
}
function activeWatchDesign(state=s){
 const id=state?.trainerProgress?.indexStyle;
 return watchDesignOwned(id,state)?id:'classic';
}
function normalizeWatchDesigns(state=s){
 const p=state.trainerProgress||(state.trainerProgress={});
 p.watchDesigns=Array.isArray(p.watchDesigns)?[...new Set(p.watchDesigns.filter(id=>INDEX_WATCH_DESIGNS.some(d=>d.id===id&&d.price>0)))]:[];
 p.indexStyle=activeWatchDesign(state);
}
function equipWatchDesign(id,state=s){
 if(!watchDesignOwned(id,state))return false;
 normalizeWatchDesigns(state);state.trainerProgress.indexStyle=id;return true;
}
function purchaseWatchDesign(id,state=s){
 const design=INDEX_WATCH_DESIGNS.find(d=>d.id===id);
 if(!design||!(design.price>0)||!state||watchDesignOwned(id,state)||!Number.isFinite(state.money)||state.money<design.price)return false;
 normalizeWatchDesigns(state);state.money-=design.price;state.trainerProgress.watchDesigns.push(id);return true;
}
function watchClockLabel(minutes){
 const n=((Math.floor(Number.isFinite(minutes)?minutes:480)%1440)+1440)%1440,h=Math.floor(n/60);
 return (h%12||12)+':'+String(n%60).padStart(2,'0')+' '+(h>=12?'PM':'AM');
}
function watchWeatherKey(weather,minutes){
 const h=((Number.isFinite(minutes)?minutes:480)%1440+1440)%1440/60;
 return weather==='clear'?(h<6||h>=18?'night':'clear'):['rain','storm','fog','snow','sheltered'].includes(weather)?weather:'clear';
}
function watchWeatherSVG(key){
 const cloud='<path d="M5 13v-4h3V6h4V4h6v3h4v3h3v7H5z" fill="#aabbd4"/><path d="M5 13h20v4H5z" fill="#7187a9"/>';
 const icons={
 clear:'<path fill="#ffd454" d="M13 1h4v4h-4zM13 23h4v4h-4zM1 12h4v4H1zM25 12h4v4h-4zM4 4h4v4H4zM22 4h4v4h-4zM4 20h4v4H4zM22 20h4v4h-4z"/><path fill="#ffba36" d="M10 6h10v3h3v10h-3v3H10v-3H7V9h3z"/><path fill="#ffeb8a" d="M11 9h8v10h-8z"/>',
 night:'<path fill="#e4eafa" d="M12 3h8v3h-5v10h4v3h8v4h-5v3H11v-3H7v-5H4V9h4V5h4z"/><path fill="#8fcff4" d="M24 3h3v3h-3zM21 9h2v2h-2z"/>',
 rain:cloud+'<path stroke="#5ed4ff" stroke-width="3" d="m9 20-3 5m10-5-3 5m10-5-3 5"/>',
 storm:cloud+'<path fill="#ffe06a" d="m15 15-6 7h6l-2 7 10-11h-6l3-3z"/>',
 snow:cloud+'<path stroke="#e5f8ff" stroke-width="2" d="M8 20v8m-4-4h8m11-4v8m-4-4h8"/>',
 fog:'<path stroke="#bacbd7" stroke-width="3" d="M4 6h20M1 12h20M8 18h21M3 24h19"/>',
 sheltered:'<path fill="#b4c8d9" d="M2 13 15 2l13 11h-4v14h-7v-9h-5v9H6V13z"/><path fill="#7594aa" d="M6 13h18v3H6z"/>'
 };
 return '<svg viewBox="0 0 30 30" aria-hidden="true" focusable="false" shape-rendering="crispEdges">'+(icons[key]||icons.clear)+'</svg>';
}
function watchFaceHTML(clock,weather,location){
 return '<span class="indexWatchBezel"><span class="indexWatchFace"><span class="indexWatchClock">'+escapeHtml(clock)+'</span><span class="indexWatchWeather">'+watchWeatherSVG(weather)+'</span><span class="indexWatchLocation">'+escapeHtml(location)+'</span></span><span class="indexWatchCrown" aria-hidden="true"></span></span>';
}
function watchDesignCards(inShop=false){
 return '<div class="indexWatchCards">'+INDEX_WATCH_DESIGNS.filter(d=>!inShop||!d.badge).map(d=>{
  const owned=watchDesignOwned(d.id),equipped=activeWatchDesign()===d.id;
  const label=equipped?'Equipped':owned?'Equip':d.badge?'Earn first badge':inShop?'Purchase — '+d.price:'Visit a Critter Shop';
  return '<div class="watchToolCard indexWatchCard"><div class="indexWatchPreview" data-design="'+d.id+'" aria-hidden="true">'+watchFaceHTML('10:24 AM','clear','Komorebi Town')+'</div><strong>'+itemIconHTML(d.id,'watch-design')+d.name+'</strong><small>'+(owned?'Owned':d.badge?'Badge reward':d.price+' money')+'</small><button type="button" class="btn" '+(inShop&&!owned&&!d.badge?'data-watch-purchase':'data-index-style')+'="'+d.id+'" '+(equipped||(!owned&&(!inShop||!!d.badge||s.money<d.price))?'disabled':'')+'>'+label+'</button></div>';
 }).join('')+'</div>';
}
// Normalized watch placement is saved per adventure and scales with the viewport.
const WATCH_HOLD_MS=450,WATCH_TAP_SLOP=10,WATCH_MOVE_GRACE_MS=180;
let watchGesture=null,watchLastStep=-Infinity,watchLayoutKey='';
function clampWatchUnit(n){return Math.max(0,Math.min(1,n))}
function watchSavedPosition(state=s){
 const p=state?.watchHUDPosition;
 return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:clampWatchUnit(p.x),y:clampWatchUnit(p.y)}:{x:1,y:0};
}
function watchPositionPixels(p,b){
 return {left:b.left+(b.right-b.left)*clampWatchUnit(p.x),top:b.top+(b.bottom-b.top)*clampWatchUnit(p.y)};
}
function watchPositionFromPixels(left,top,b){
 return {x:b.right>b.left?clampWatchUnit((left-b.left)/(b.right-b.left)):1,y:b.bottom>b.top?clampWatchUnit((top-b.top)/(b.bottom-b.top)):0};
}
function watchPlayerMoving(now,lastStep,v,transition=false,repeatActive=false,stepInterval=135){
 // Bridge gaps between successful repeated steps without hiding indefinitely against walls.
 const grace=repeatActive?Math.max(WATCH_MOVE_GRACE_MS,stepInterval+90):WATCH_MOVE_GRACE_MS;
 return !!(transition||(v?.ready&&Math.abs(v.x-v.toX)+Math.abs(v.y-v.toY)>.015)||now-lastStep<grace);
}
function watchBounds(button){
 const host=$('gameFrame'),r=host.getBoundingClientRect(),cs=getComputedStyle(host);
 const safe=k=>Math.max(0,parseFloat(cs.getPropertyValue('--watch-safe-'+k))||0);
 const left=safe('left')+23,top=safe('top')+23,w=button.offsetWidth,h=button.offsetHeight;
 const talk=$('talk')?.getBoundingClientRect(),dialog=$('dialog')?.getBoundingClientRect();
 const controlTop=Math.min(r.bottom,talk?.height>0?talk.top:r.bottom,dialog?.height>0?dialog.top:r.bottom)-r.top;
 return {left,top,right:Math.max(left,r.width-safe('right')-23-w),bottom:Math.max(top,Math.min(r.height-safe('bottom')-23-h,controlTop-h-23)),originX:r.left,originY:r.top};
}
function placeWatch(button,p,b=watchBounds(button)){
 const pos=watchPositionPixels(p,b);
 button.style.left=pos.left+'px';button.style.top=pos.top+'px';button.style.right='auto';
}
function syncWatchHUDPosition(force=false){
 const b=$('index2');if(!s||!b?.classList.contains('indexWatch')||watchGesture?.dragging)return;
 const p=watchSavedPosition(),key=p.x+'|'+p.y;
 if(!force&&key===watchLayoutKey)return;
 watchLayoutKey=key;placeWatch(b,p);
}
function setWatchHUDMoving(moving){
 const b=$('index2');if(!b?.classList.contains('indexWatch'))return;
 // The watch already owns this pointer; a transient interpolation frame must
 // not cancel its tap or drag. Movement is released when the gesture begins.
 if(watchGesture)return;
 b.classList.toggle('watchMoving',!!moving);
}
function finishWatchGesture(commit=false){
 const g=watchGesture;if(!g)return;
 watchGesture=null;clearTimeout(g.timer);
 const b=g.button;b.classList.remove('watchDragging');
 if(b.hasPointerCapture?.(g.id))try{b.releasePointerCapture(g.id)}catch{}
 if(g.dragging&&commit&&s===g.state){s.watchHUDPosition=g.position;save()}
 syncWatchHUDPosition(true);
}
function bindWatchHUD(){
 const b=$('index2');if(!b)return;
 if(!b.classList.contains('indexWatch')){$('index2').onclick=index;return}
 // Native clicks also cover touch browsers that do not deliver a matching
 // pointerup to the watch. Suppress clicks generated by canceled/drag gestures.
 let suppressClickUntil=0,openingPointer=null;
 // A touch pointerup opens the overlay before its compatibility click arrives.
 // Consume that click in capture phase, even if it is retargeted to a modal control.
 // A fresh pointerdown or keyboard activation is never blocked.
 document.addEventListener('pointerdown',()=>{openingPointer=null},{capture:true});
 document.addEventListener('click',e=>{
  const pending=openingPointer;
  if(!pending)return;
  if(performance.now()>pending.until){openingPointer=null;return}
  if(e.detail===0)return;
  openingPointer=null;
  e.preventDefault();e.stopImmediatePropagation();
 },{capture:true});
 const canOpen=()=>!b.disabled&&!watchGesture&&!b.classList.contains('watchMoving')&&stickPointer===null&&screen==='game'&&!modal&&!battle&&!worldTransitionBusy&&!doorTransition&&!narratorBlocking()&&!trainerApproachLocked();
 b.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  if((e.detail===0||performance.now()>=suppressClickUntil)&&canOpen())index();
 });
 b.addEventListener('pointerdown',e=>{
  if((e.pointerType==='mouse'&&e.button!==0)||!canOpen())return;
  suppressClickUntil=0;
  e.preventDefault();e.stopPropagation();releaseMovement();
  const g={id:e.pointerId,button:b,state:s,x:e.clientX,y:e.clientY,dragging:false,canceled:false,position:watchSavedPosition(),timer:null};
  watchGesture=g;
  try{b.setPointerCapture(e.pointerId)}catch{}
  g.timer=setTimeout(()=>{
   if(watchGesture!==g)return;
   if(g.canceled||s!==g.state||screen!=='game'||modal||battle||narratorBlocking()||trainerApproachLocked()){finishWatchGesture(false);return}
   g.dragging=true;g.bounds=watchBounds(b);
   const rect=b.getBoundingClientRect();g.grabX=g.x-rect.left;g.grabY=g.y-rect.top;
   b.classList.add('watchDragging');placeWatch(b,g.position,g.bounds);
  },WATCH_HOLD_MS);
 });
 b.addEventListener('pointermove',e=>{
  const g=watchGesture;if(!g||g.id!==e.pointerId)return;
  e.preventDefault();e.stopPropagation();
  if(!g.dragging){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>WATCH_TAP_SLOP){g.canceled=true;clearTimeout(g.timer)}return}
  g.position=watchPositionFromPixels(e.clientX-g.bounds.originX-g.grabX,e.clientY-g.bounds.originY-g.grabY,g.bounds);
  placeWatch(b,g.position,g.bounds);
 });
 b.addEventListener('pointerup',e=>{
  const g=watchGesture;if(!g||g.id!==e.pointerId)return;
  e.preventDefault();e.stopPropagation();
  const tap=!g.dragging&&!g.canceled&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<=WATCH_TAP_SLOP;
  finishWatchGesture(g.dragging);
  suppressClickUntil=performance.now()+500;
  if(tap&&canOpen()){
   openingPointer={until:performance.now()+750};
   index();
  }
 });
 for(const event of ['pointercancel','lostpointercapture'])b.addEventListener(event,e=>{if(watchGesture?.id===e.pointerId){suppressClickUntil=performance.now()+500;finishWatchGesture(false)}});
 b.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('blur',()=>finishWatchGesture(false));
 window.addEventListener('resize',()=>finishWatchGesture(false));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finishWatchGesture(false)});
}

let lastWatchHUDKey='';
function hoshinoWatchLocation(nav,blueprint){
 const p=nav.position();
 if(p.map!=='region')return nav.mapName();
 const tile=nav.tile(p.x,p.y),ids=tile?.routeIds||[];
 const route=blueprint.region.routes.find(q=>ids.includes(q.id)&&q.name?.trim());
 return route?route.name.trim():nav.mapName();
}
function watchLocationLabel(){if(hoshinoActive())return hoshinoWatchLocation(hoshinoRuntime.nav,hoshinoRuntime.blueprint);return TOWN_ROOMS[s.area]?.name||SECRET_AREAS[s.area]?.name||(s.area==='homestead'&&s.homestead?.owned?'Personal Home':REGION_MAP_PLACES.find(p=>p.id===s.area)?.name)
  ||REGION_MAP_INTERIORS.find(p=>p.id===s.area)?.name||'The Valley'}
function drawAtmosphereHUD(){
 const button=$('index2');if(!button||!s||!button.classList.contains('indexWatch'))return;
 syncWatchHUDPosition();
 setWatchHUDMoving(watchPlayerMoving(performance.now(),watchLastStep,visual,worldTransitionBusy||!!doorTransition,!!(stickActive&&stickDirection)||Object.values(held).some(Boolean)||!!snowSlideDirection,movementStepInterval()));
 const clock=watchClockLabel(s.worldMinutes),weather=watchWeatherKey(regionalWeather(),s.worldMinutes);
 const location=watchLocationLabel();
 const design=activeWatchDesign(),key=[clock,weather,location,design].join('|');
 button.disabled=!!(modal||battle||narratorBlocking()||trainerApproachLocked());
 // Keep the original pointer target alive until the gesture completes.
 if(key===lastWatchHUDKey||watchGesture)return;
 lastWatchHUDKey=key;button.dataset.design=design;
 button.innerHTML=watchFaceHTML(clock,weather,location)+'<span class="watchDragArrows" aria-hidden="true"><span class="watchDragArrow up"></span><span class="watchDragArrow down"></span><span class="watchDragArrow left"></span><span class="watchDragArrow right"></span></span>';
 const weatherName=weather==='night'?'Clear night':WEATHER_LABELS[weather]||weather;
 button.setAttribute('aria-label','Open Critter Index. '+clock+', '+weatherName+', '+location);
}

let canvasSizeDirty=true,lastHoshinoCamera=null;
const worldCamera=window.CRITTERS_WORLD_CAMERA;
function resizeGameCanvas(){
 lastHoshinoCamera=null;
 const width=Math.max(1,Math.round(C.clientWidth||C.getBoundingClientRect().width));
 const height=Math.max(1,Math.round(C.clientHeight||C.getBoundingClientRect().height));
 if(C.width!==width||C.height!==height){C.width=width;C.height=height;ctx.imageSmoothingEnabled=false}canvasSizeDirty=false;syncWatchHUDPosition(true);
}

/* Hoshino production navigation bridge. Legacy rooms retain their own coordinates
   until authored building and story integrations are available. */
let hoshinoRuntime=null,hoshinoOwner=null,hoshinoLoading=null;
const hoshinoActive=()=>!!(s&&hoshinoOwner===s&&hoshinoRuntime&&s.hoshinoPosition);
const hoshinoCapabilities=()=>({badges:Number(s.badges)||0,starterReceived:!!s.starter,rivalBattleCompleted:s.hoshinoRivalCompleted===true,vegetationCutter:!!s.cut,waterCritter:!!waterMount(),saddle:ownsSaddle(),introComplete:!!s.introComplete,storyFlags:s.story?.flags,puzzles:s.puzzles,defeated:s.defeated,paragonCleared:s.paragonProgress?.cleared,paragonRegistered:!!s.paragonProgress?.registered,homesteadOwned:!!s.homestead?.owned});
// Resolve legacy story area aliases against the authored map without mutating
// the saved legacy coordinates or replacing the active Hoshino navigation.
const HOSHINO_STORY_AREAS={'Mizuhama City':'harborTown','Kirisawa Town':'marshTown','Ishimine City':'canyonTown','Akebana City':'volcanicTown','Kazehara Village':'highlandTown','Research laboratory':'lab','Memorial archive':'oldArchive','Forgotten Ruins':'ruins','Veil Directorate survey facility':'eclipseHQ','The Paragon':'championshipHall'};
function storyAreaMatches(area,state=s){
 return state===s&&hoshinoActive()?HOSHINO_STORY_AREAS[hoshinoRuntime.nav.mapName()]===area:state.area===area;
}
// Phase 11.9: bind authored regional legendary markers to the existing capture scripts.
function hoshinoLegendForActor(n){
 switch(n.type){
  case 'legendaryDrakoryn':return {definition:DRAGON_LEGEND,available:dragonEncounterAvailable,dialogue:dragonEncounterDialogue};
  case 'legendaryEonolith':return {definition:PRIMORDIAL_LEGEND,available:primordialEncounterAvailable,dialogue:primordialEncounterDialogue};
  case 'legendaryFeralune':return {definition:BEAST_LEGEND,available:beastEncounterAvailable,dialogue:beastEncounterDialogue};
  default:return null;
 }
}
function legendaryEncounterHere(definition){
 if(!hoshinoActive())return s.area===definition.area;
 const {nav,population}=hoshinoRuntime,p=nav.position();
 return p.map==='region'&&population.actors().some(n=>n.legendarySpeciesId===definition.speciesId&&Math.abs(n.x-p.x)+Math.abs(n.y-p.y)===1);
}
function configureHoshinoStory(blueprint){
 for(const n of blueprint.region.npcs||[]){
  const legend=hoshinoLegendForActor(n);
  if(legend)n.legendarySpeciesId=legend.definition.speciesId;
 }
 const maps=Object.values(blueprint.details).flatMap(m=>[m,...(m.places||[]).filter(p=>p.interior).map(p=>p.interior)]);
 for(const m of maps){
  for(const n of m.npcs||[]){
   if(ECLIPSE_OPERATIONS.some(q=>q.id===n.quest)||ECLIPSE_HQ_OPPONENTS.some(q=>q.id===n.quest)){n.sourceId=n.id;n.id=n.quest;}
   const match=/Preserve runtime (paragon-[1-4])\b/.exec(n.notes||'');if(match){n.sourceId=n.id;n.id=match[1];}
  }
  for(const o of [...(m.interactive||[])]){
   const ruins=o.name==='Ruins mechanism',archive=o.name==='Archive mechanism';
   if(!ruins&&!archive)continue;
   o.interaction=ruins?'Read the runes: Sun, Water, Stone.':'Read the archive: Water, Stone, Sun.';
   o.type='sign';
   const labels=['sun','water','stone'],used=new Set([...m.npcs,...m.interactive].map(p=>p.x+','+p.y));
   for(let i=0;i<labels.length;i++){
    const candidates=[[o.x+2+i*2,o.y],[o.x+2+i*2,o.y+1],[o.x+2+i*2,o.y+2],[o.x-2-i,o.y],[o.x+2+i*2,o.y+3]];
    const p=candidates.find(([x,y])=>x>0&&x<m.w-1&&y>0&&y<m.h-1&&m.terrain[y*m.w+x]==='floor'&&!m.restrictions[x+','+y]&&!used.has(x+','+y));
    if(!p)throw Error('Missing rune tile '+o.name);
    const [x,y]=p;used.add(x+','+y);m.interactive.push({id:o.id+'-'+labels[i],type:'switch',name:labels[i]+' rune',x,y,requirement:'Badge 1',storyRune:labels[i],storyRuneKind:ruins?'rune':'archive-rune',interaction:labels[i]+' rune'});
   }
  }
 }
 const paragon=blueprint.region.places.find(p=>p.type==='league'),m=blueprint.details[paragon?.id];
 if(m&&!m.gates.some(g=>g.requirement==='Paragon registered'))m.gates.push({id:'hoshino-paragon-registration',name:'Registration seal',x:23,y:74,requirement:'Paragon registered'});
 const lab=blueprint.details[blueprint.region.places.find(p=>p.name==='Village')?.id]?.places.find(p=>p.name==='Research laboratory')?.interior;
 if(lab){const used=new Set([...lab.npcs,...lab.interactive].map(o=>o.x+','+o.y));let tile;for(let y=2;y<lab.h-2&&!tile;y++)for(let x=2;x<lab.w-2&&!tile;x++)if(lab.terrain[y*lab.w+x]==='floor'&&!lab.restrictions[x+','+y]&&!used.has(x+','+y)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>lab.terrain[(y+dy)*lab.w+x+dx]==='floor'&&!used.has((x+dx)+','+(y+dy))))tile={x,y};if(tile)lab.npcs.push({id:'hoshino-veteran-rival',type:'rival',name:'Veteran rival',...tile,routine:'stationary',facing:'S',patrol:[],dialogue:'Come back after the championship and the sanctuary restoration.',quest:'postgame-rival',requirement:'',sight:0});}
}
function hoshinoStoryNpc(n){
 const q=n.quest||'';
 const legend=hoshinoLegendForActor(n);
 if(legend){legend.dialogue();return true;}
 if(ECLIPSE_INTRO_SITES.some(p=>p.id===q)){eclipseContactDialogue(q);return true;}
 if(ECLIPSE_OPERATIONS.some(p=>p.id===q)){eclipseOperationDialogue(q);return true;}
 if(ECLIPSE_HQ_OPPONENTS.some(p=>p.id===q)){eclipseHQOpponentDialogue(q);return true;}
 if(n.name==='Survey facility attendant'){eclipseHQEntranceDialogue();return true;}
 if(n.name==='Paragon registrar'){championshipReception();return true;}
 if(PARAGON_MEMBERS.some(p=>p.id===n.id)){if(s.paragonProgress?.cleared?.includes(n.id))say(['You have already cleared this trial.']);else startParagonBattle(n.id);return true;}
 if(n.name==='Champion rival'){championDialogue();return true;}
 if(q==='postgame-rival'){if(postgameRivalAvailable(s))postgameRivalDialogue();else say([n.dialogue]);return true;}
 if(n.name==='Researcher'){researcherStoryDialogue();return true;}
 if(n.name==='Family member'&&hoshinoRuntime.nav.mapKind()==='start'&&s.badges>=4){talkMomProperty();return true;}
 if(n.quest==='Existing homestead purchase and fast travel system.'){talkPropertyAgent();return true;}
 if(q==='Introductory rival battle'){
  if(!s.starter)say(['Choose your starter at the research laboratory first.']);
  else if(!s.hoshinoRivalCompleted)say(['Rival: Ready for our first friendly battle?'],()=>startTrainer('tutorial'));
  else say(['We have completed our first challenge. See you on the road!']);
  return true;
 }
 if(n.type==='rival'){
  const rival=RIVAL_JOURNEY.find(p=>(n.notes||'').includes(p.id));
  if(rival&&rivalEncounterAvailable(rival.id)&&!s.defeated?.[rival.id]){
   // These meetings are optional; dialogue alone cannot force a battle.
   open('Childhood Rival','<p>'+escapeHtml(n.dialogue||rival.lines[0])+'</p><button class="btn primary" id="hoshinoRivalFight">Challenge rival</button> <button class="btn" id="hoshinoRivalLeave">Not now</button>');
   $('hoshinoRivalFight').onclick=()=>{close();rivalEncounterDialogue(rival.id);};$('hoshinoRivalLeave').onclick=close;
  }else say([n.dialogue||'See you on the road.']);
  return true;
 }
 if(q==='Vegetation cutter learned'){say(['Your first badge unlocks the vegetation cutter. Use it to reach the forest clearing.']);return true;}
 const survey=POSTGAME_SANCTUARIES.find(p=>({'Summit observer':'postgameVolcanicSurvey','Wetland observer':'postgameMarshSurvey','Island observer':'postgameCoastSurvey'}[n.name])===p.flag);
 if(survey){if(storyFlag('storyResolved')){if(storyFlag(survey.flag))say(['The sanctuary remains healthy.']);else storyScene(survey.flag,survey.lines,()=>{normalizeStoryState(s);if(storyFlag('postgameSanctuariesComplete'))say(['All three restoration surveys are recorded. Return to the researcher.']);});}else say([n.dialogue]);return true;}
 if(q.startsWith('rp8-forest-report')||q.startsWith('rp8-western-shore-report')){
  const forest=q.startsWith('rp8-forest-report'),flag=forest?'rp8-forest-report':'rp8-western-shore-report',reward=forest?'Potion':'Bloom Berry',qty=forest?2:1;
  if(storyFlag(flag+'-reward'))say(['Thank you for your report.']);
  else if(storyFlag(forest?'history-ruins-tablet':flag)){if(setStoryFlag(flag+'-reward',s)){s.inventory[reward]=(s.inventory[reward]||0)+qty;save();notifyWorld('Report complete. Received '+qty+' '+reward+'.');}}
  else say([n.dialogue]);
  return true;
 }
 if(q.startsWith('Repeatable training')){hoshinoTrainerDialogue({...n,quest:'',notes:'first-win award: 0',practice:true});return true;}
 return false;
}
function hoshinoStoryObject(o){
 if(o.storyRune){inspectExplorationObject({kind:o.storyRuneKind,rune:o.storyRune});return true;}
 if(o.name==='Founders Tablet'||o.name==='Keepers Tablet'){regionalHistoryDialogue(o.name==='Founders Tablet'?'history-ruins-tablet':'history-archive-tablet');return true;}
 if(o.name==='Resonance device terminal'){eclipseShutdownDialogue();return true;}
 if(o.name==='Western shore survey marker'){if(markStory('rp8-western-shore-report'))notifyWorld('Shoreline survey recorded. Return to Inaho Village.');else notifyWorld('The shoreline survey is already recorded.');return true;}
 if(o.name==='Storage terminal'){if(atHomesteadHome())homesteadStorage();return true;}
 if(o.name==='Home customization'){if(atHomesteadHome())homesteadTerminal();return true;}
 if(o.name==='Service counter'){
  const kind=hoshinoRuntime.nav.mapKind();
  if(kind==='center'){openHoshinoCenter();return true;}
  if(kind==='shop'){shop();return true;}
 }
 if(o.name==='Critter storage access'){open('Home Storage','<p>Stored Critters: '+s.storage.length+'</p>'+s.storage.map(p=>'<div class="centerPartyRow">'+escapeHtml(p.name||p.type)+' · Lv '+p.level+'</div>').join('')+'<p>Visit a Critter Center to change your active party.</p>');return true;}
 if(['hidden','container','resource'].includes(o.type)&&o.item&&Number.isInteger(o.quantity)&&o.quantity>0&&!o.repeatable){
  s.discoveries=s.discoveries||{};if(s.discoveries[o.id])notifyWorld('You already collected this cache.');else{s.discoveries[o.id]=true;if(o.type==='container'&&hoshinoRuntime)hoshinoRuntime.openingChest={id:o.id,start:performance.now()};if(o.name==='Starting home container')s.discoveries['starting-home-bloom-berry-chest']=true;s.inventory[o.item]=(s.inventory[o.item]||0)+o.quantity;save();notifyWorld('Found '+o.quantity+' '+o.item+'.');}return true;
 }
 return false;
}
// Runtime modifications are indexed by map and stable authored ID.
// 11.22.5: shape the canonical Route 4 cave with original rock partitions.
// Only unoccupied, non-encounter floor corners may become solid rock.
function configureHoshinoOpeningCave(blueprint){
 const cave=blueprint.details?.['9fcb15a5-8bc7-4ad8-98db-bfdec6d89161'];if(!cave)return;
 for(const [x,y] of [[4,11],[8,13],[10,4],[21,4],[28,7],[28,13],[13,18],[13,21],[21,21]]){
  const k=x+','+y,i=y*cave.w+x;
  if(cave.terrain[i]!=='cavefloor'||cave.encounters?.[k]||cave.encounterConfig?.[k]||cave.restrictions?.[k]||cave.elevation?.[k]||[...(cave.interactive||[]),...(cave.npcs||[]),...(cave.gates||[])].some(p=>p.x===x&&p.y===y))continue;
  cave.terrain[i]='rock';
 }
}
function configureHoshinoMountainCaves(blueprint){
 // Original mine and ridge tunnel alcoves inside existing map boundaries.
 // Never remove walkable tiles, encounters, portals, actors or elevation.
 const designs=[
  ['6fd3c61d-6659-4909-9f42-4fd8a9f1fd2a',[[14,7],[14,6],[15,7],[27,11],[28,11],[27,12],[11,18],[12,18]],[[13,4],[15,5],[28,4],[42,8],[16,16],[30,22]]],
  ['e8563eb6-01cf-491d-b53d-8d1b0ebc4d49',[[15,9],[16,9],[15,10],[29,10],[30,10],[30,9],[12,21],[13,21],[13,20]],[[3,3],[16,4],[41,8],[46,10],[16,17],[31,24],[44,28]]]
 ];
 for(const [id,alcoves,rocks] of designs){
  const cave=blueprint.details?.[id];if(!cave)continue;
  const reserved=new Set([...(cave.interactive||[]),...(cave.npcs||[]),...(cave.gates||[]),...(cave.npcs||[]).flatMap(n=>n.patrol||[])].map(p=>p.x+','+p.y));
  for(const [points,material] of [[alcoves,'cavefloor'],[rocks,'rock']])for(const [x,y] of points){
   const k=x+','+y,i=y*cave.w+x;
   if(x<=0||y<=0||x>=cave.w-1||y>=cave.h-1||cave.terrain[i]!=='cavewall'||reserved.has(k)||cave.encounters?.[k]||cave.encounterConfig?.[k]||cave.restrictions?.[k]||cave.elevation?.[k])continue;
   if(material==='cavefloor'&&![i-1,i+1,i-cave.w,i+cave.w].some(j=>cave.terrain[j]==='cavefloor'))continue;
   cave.terrain[i]=material;
  }
 }
}
function configureHoshinoAshCave(blueprint){
 const cave=blueprint.details?.['d57232e4-24e8-4b92-9558-5d0166c148dc'];if(!cave)return;
 const reserved=new Set([...(cave.interactive||[]),...(cave.npcs||[]),...(cave.gates||[]),...(cave.npcs||[]).flatMap(n=>n.patrol||[])].map(p=>p.x+','+p.y));
 // Small connected side passages and original rock accents within the walls.
 // Never remove any former walkable floor or change an encounter or exit.
 for(const [points,material] of [
  [[[16,10],[17,10],[17,9],[18,9],[22,14],[23,14],[23,15],[23,16],[15,22],[14,22],[14,21],[28,22],[29,22],[29,21]],'cavefloor'],
  [[[4,3],[16,4],[35,7],[39,9],[15,19],[26,20],[42,27]],'rock']
 ])for(const [x,y] of points){
  const i=y*cave.w+x,k=x+','+y;
  if(x<=0||y<=0||x>=cave.w-1||y>=cave.h-1||cave.terrain[i]!=='cavewall'||reserved.has(k)||cave.encounters?.[k]||cave.encounterConfig?.[k]||cave.restrictions?.[k]||cave.elevation?.[k])continue;
  if(material==='cavefloor'&&![i-1,i+1,i-cave.w,i+cave.w].some(j=>cave.terrain[j]==='cavefloor'))continue;
  cave.terrain[i]=material;
 }
}
function configureHoshinoGlacierCave(blueprint){
 const cave=blueprint.details?.['b275abc7-4b95-4c59-9573-4707245ff48a'];if(!cave)return;
 const reserved=new Set([...(cave.interactive||[]),...(cave.npcs||[]),...(cave.gates||[]),...(cave.npcs||[]).flatMap(n=>n.patrol||[])].map(p=>p.x+','+p.y));
 // Connected wall alcoves; preserve every authored floor, actor and portal.
 for(const [points,material] of [
  [[[17,12],[18,12],[18,11],[19,11],[25,17],[26,17],[26,18],[26,19],[17,23],[16,23],[16,22],[31,24],[32,24],[32,25]],'cavefloor'],
  [[[4,4],[17,5],[44,8],[49,10],[17,20],[30,21],[47,30]],'rock']
 ])for(const [x,y] of points){
  const i=y*cave.w+x,k=x+','+y;
  if(x<=0||y<=0||x>=cave.w-1||y>=cave.h-1||cave.terrain[i]!=='cavewall'||reserved.has(k)||cave.encounters?.[k]||cave.encounterConfig?.[k]||cave.restrictions?.[k]||cave.elevation?.[k])continue;
  if(material==='cavefloor'&&![i-1,i+1,i-cave.w,i+cave.w].some(j=>cave.terrain[j]==='cavefloor'))continue;
  cave.terrain[i]=material;
 }
}
function configureHoshinoWindCave(blueprint){
 const cave=blueprint.details?.['b0cb12dd-9c65-48f2-9cbe-726b4089efef'];if(!cave)return;
 const reserved=new Set([...(cave.interactive||[]),...(cave.npcs||[]),...(cave.gates||[]),...(cave.npcs||[]).flatMap(n=>n.patrol||[])].map(p=>p.x+','+p.y));
 for(const [points,material] of [
  [[[14,4],[15,4],[15,5],[15,6],[17,10],[16,10],[16,11],[21,12],[22,12],[22,11],[14,15],[13,15],[13,16],[25,20],[24,20],[24,21],[8,23],[9,23]],'cavefloor'],
  [[[3,5],[16,3],[29,4],[12,10],[23,14],[12,21],[35,23]],'rock']
 ])for(const [x,y] of points){
  const i=y*cave.w+x,k=x+','+y;
  if(x<=0||y<=0||x>=cave.w-1||y>=cave.h-1||cave.terrain[i]!=='cavewall'||reserved.has(k)||cave.encounters?.[k]||cave.encounterConfig?.[k]||cave.restrictions?.[k]||cave.elevation?.[k])continue;
  if(material==='cavefloor'&&![i-1,i+1,i-cave.w,i+cave.w].some(j=>cave.terrain[j]==='cavefloor'))continue;
  cave.terrain[i]=material;
 }
}
// Phase 11.22.13: mineral alcoves in the island cave; preserve both portals.
function configureHoshinoIslandCave(blueprint){
 const cave=blueprint.details?.['0fafa04f-0760-4d05-ab72-7b86e132c57a'];if(!cave)return;
 const reserved=new Set([...(cave.interactive||[]),...(cave.npcs||[]),...(cave.gates||[]),...(cave.npcs||[]).flatMap(n=>n.patrol||[])].map(p=>p.x+','+p.y));
 for(const [points,material] of [
  [[[12,8],[13,8],[13,9],[14,9],[20,13],[19,13],[19,12],[38,6],[39,6],[39,7],[45,10],[44,10],[44,9],[30,20],[31,20],[31,21],[40,23],[40,22],[11,23],[11,24],[12,24],[6,26],[7,26],[7,25]],'cavefloor'],
  [[[15,5],[12,15],[20,7],[38,11],[45,4],[30,17],[41,24],[6,23],[17,27]],'rock']
 ])for(const [x,y] of points){
  const i=y*cave.w+x,k=x+','+y;
  if(x<=0||y<=0||x>=cave.w-1||y>=cave.h-1||cave.terrain[i]!=='cavewall'||reserved.has(k)||cave.encounters?.[k]||cave.encounterConfig?.[k]||cave.restrictions?.[k]||cave.elevation?.[k])continue;
  if(material==='cavefloor'&&![i-1,i+1,i-cave.w,i+cave.w].some(j=>cave.terrain[j]==='cavefloor'))continue;
  cave.terrain[i]=material;
 }
}
function configureHoshinoRuntime(source){
 const blueprint=JSON.parse(JSON.stringify(source));
 configureHoshinoGyms(blueprint);configureHoshinoStory(blueprint);configureHoshinoOpeningCave(blueprint);configureHoshinoMountainCaves(blueprint);configureHoshinoAshCave(blueprint);configureHoshinoGlacierCave(blueprint);configureHoshinoWindCave(blueprint);configureHoshinoIslandCave(blueprint);
 const maps=b=>new Map([['region',b.region],...Object.entries(b.details).flatMap(([id,m])=>[[id,m],...(m.places||[]).filter(p=>p.interior).map(p=>['interior:'+p.id,p.interior])])]);
 const before=maps(source),after=maps(blueprint),overlay={};
 for(const [id,m] of after){
  const original=before.get(id),changes={};
  for(const group of ['npcs','interactive','gates']){
   const byId=new Map((original[group]||[]).map(o=>[o.id,o]));
   for(const o of m[group]||[]){
    const sourceId=o.sourceId||o.id,old=byId.get(sourceId);
    if(!old||JSON.stringify(old)!==JSON.stringify(o))changes[group+':'+sourceId]={group,sourceId:old?sourceId:null,record:{...o}};
   }
  }
  if(m.hoshinoGym)changes.gym={...m.hoshinoGym};
  if(Object.keys(changes).length)overlay[id]=changes;
 }
 return {blueprint,overlay};
}
async function loadHoshino(){
 if(!hoshinoLoading)hoshinoLoading=(async()=>{
  const response=await fetch('data/hoshino-world-design-09.critters.json');
  if(!response.ok)throw Error('Hoshino map unavailable');
  const {blueprint,overlay}=configureHoshinoRuntime(await response.json());window.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(blueprint);window.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(blueprint);const terrain=window.CRITTERS_HOSHINO_TERRAIN.create(blueprint),settlements=window.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain);
  const connectorResponse=await fetch('data/hoshino-world-connectors.json');
  if(!connectorResponse.ok)throw Error('Hoshino connector data unavailable');
  const layout=window.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,terrain,settlements),surface=window.CRITTERS_HOSHINO_WORLD_SURFACE.create(terrain,layout,await connectorResponse.json());
  window.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.refineBoundaries(blueprint,layout.connections());
  return {blueprint,terrain,settlements,overlay,layout,surface};
 })().catch(e=>{hoshinoLoading=null;throw e});
 return hoshinoLoading;
}
// Phase 11.13: Hoshino is the production world; legacy coordinates are compatibility metadata.
function backUpHoshinoSave(storage=localStorage){
 try{
  const raw=storage.getItem('critters-v1');if(!raw)return true;
  if(JSON.parse(raw)?.hoshinoWorldVersion===1)return true;
  const key='critters-v1-before-hoshino-migration';
  if(storage.getItem(key)===null)storage.setItem(key,raw);
  return storage.getItem(key)!==null;
 }catch(error){console.warn('Hoshino save backup failed',error);return false;}
}
function prepareHoshinoOpening(state){
 if(state.hoshinoWorldVersion===1)return;
 // The former laboratory tutorial was a completed rival match even on defeat.
 state.hoshinoRivalCompleted=!!(state.introComplete||state.defeated?.rival||state.badges>0);
 if(state.hoshinoRivalCompleted)state.introComplete=true;
 state.discoveries=state.discoveries||{};
 if(state.discoveries['starting-home-bloom-berry-chest'])state.discoveries['hoshino-711d6e81edfc5e0e93c9']=true;
}
function completeHoshinoOpening(state){
 state.introComplete=true;state.hoshinoRivalCompleted=true;state.rivalPassed=true;
}
function hoshinoArrival(blueprint,nav,cap,state,fresh=false){
 const home=blueprint.region.places.find(p=>p.type==='start'),village=blueprint.region.places.find(p=>p.name==='Village');
 if(!home||!village)throw Error('Missing authored opening maps');
 const initial={map:home.id,x:8,y:6};
 if(!nav.valid(initial,cap))throw Error('Invalid authored home spawn');
 if(fresh)return initial;
 if(state.hoshinoPosition&&nav.restore(state.hoshinoPosition,cap))return nav.position();
 const relocated=window.CRITTERS_HOSHINO_OPENING_DESIGN.recover(nav,state.hoshinoPosition,cap);
 if(relocated&&nav.restore(relocated,cap))return nav.position();
 // A pre-border save can occupy a newly blocked corner. Recover within the
 // same planner cell, at the same elevation and only when the old tile was legal.
 if(state.hoshinoPosition?.map==='region'&&nav.recoverNaturalBorder?.(state.hoshinoPosition,cap))return nav.position();
 const links=nav.buildingLinks();
 const lab=links.find(l=>l.a.map===village.id&&l.name==='Research laboratory');
 const cottage=links.find(l=>l.a.map===village.id&&l.name==='Neighbor cottage');
 const near=(p)=>[[0,-1],[0,1],[1,0],[-1,0],[0,0]].map(([dx,dy])=>({map:p.map,x:p.x+dx,y:p.y+dy})).find(q=>nav.valid(q,cap));
 if(!cap.rivalBattleCompleted){
  if(state.area==='lab'&&lab){const p=near(lab.b);if(p)return p;}
  if(state.area==='neighbor'&&cottage){const p=near(cottage.b);if(p)return p;}
  if(state.area==='village'&&state.starter)return {map:village.id,x:23,y:20};
  return initial;
 }
 // Old route geography has no exact counterpart; migrate to a safe authored
 // settlement of equivalent progression instead of inventing regional coordinates.
 const legacy={
  home:['Starting home',0],neighbor:['Village',0],lab:['Village',0],village:['Village',0],
  town:['Town',0],garden:['Town',0],gym:['Town',0],route1:['Village',0],route2:['Town',0],forest:['Town',0],route3:['Town',0],cave:['Town',0],
  harborTown:['Mizuhama City',1],coastRoute:['Mizuhama City',1],
  marshTown:['Kirisawa Town',2],marshRoute:['Kirisawa Town',2],
  canyonTown:['Ishimine City',3],canyonRoute:['Ishimine City',3],
  volcanicTown:['Akebana City',4],volcanicRoute:['Akebana City',4],
  snowTown:['Yukimine City',5],snowRoute:['Yukimine City',5],
  highlandTown:['Kazehara Village',6],ancientTown:['Kagehara Town',7],
  victoryRoad:['Takamine City',8],leagueGrounds:['Takamine City',8],championshipHall:['Takamine City',8]
 };
 const parent=TOWN_ROOMS[state.area]?.parent||SECRET_AREAS[state.area]?.parent||state.area;
 const entry=legacy[parent]||['Village',0],place=blueprint.region.places.find(p=>p.name===entry[0]&&cap.badges>=entry[1])||village;
 if(place.id===home.id)return initial;
 if(state.area==='lab'&&lab){const p=near(lab.b);if(p)return p;}
 const kind=TOWN_ROOMS[state.area]?.kind;
 if(kind==='center'||kind==='shop'||kind==='gym'){
  const link=links.find(l=>l.a.map===place.id&&l.buildingType===kind);
  if(link){const p=near(link.b);if(p)return p;}
 }
 const portal=nav.links().find(l=>l.kind==='settlement'&&l.detailId===place.id);
 const destination=portal&&near({map:place.id,...portal.local});
 return destination||{map:village.id,x:23,y:20};
}
async function enterHoshino(restore=false,fresh=false){
 const owner=s;if(worldTransitionBusy)return false;worldTransitionBusy=true;releaseMovement();
 try{
  const data=await loadHoshino();if(s!==owner)return false;
  prepareHoshinoOpening(s);
  const cap=hoshinoCapabilities(),home=data.blueprint.region.places.find(p=>p.type==='start');
  const initial={map:home.id,x:8,y:6};
  const nav=window.CRITTERS_HOSHINO_NAVIGATION.create(data.blueprint,data.terrain,data.settlements,initial,{surface:data.surface});
  const population=window.CRITTERS_HOSHINO_POPULATION.create(data.blueprint,nav,data.terrain,n=>hoshinoLegendForActor(n)?.available(owner)===true);
  const destination=hoshinoArrival(data.blueprint,nav,cap,s,fresh);
  if(!nav.restore(destination,cap))throw Error('Invalid Hoshino arrival');
  const atlas=window.CRITTERS_HOSHINO_ATLAS.create(data.blueprint,data.terrain,nav,data.settlements);
   hoshinoRuntime={...data,nav,population,atlas,initial,approach:null,trainerCooldown:0};hoshinoOwner=s;s.hoshinoPosition=nav.position();s.hoshinoWorldVersion=1;
  worldInteractionHits=[];canvasSizeDirty=true;lastWorldRender=-Infinity;
  if(!save())throw Error('Hoshino adventure could not be saved');
  return true;
 }catch(e){hoshinoOwner=null;hoshinoRuntime=null;console.error('Hoshino navigation initialization failed',e);return false}
 finally{worldTransitionBusy=false;}
}
// Phase 11.7 — canonical Gym battle IDs and original puzzle state machines.
function configureHoshinoGyms(blueprint){
 for(const place of blueprint.region.places.filter(p=>p.type==='gym')){
  const g=GYM_CHALLENGES.find(q=>q.number===place.gymOrder),m=blueprint.details[place.id];
  if(!g||!m)throw Error('Missing Gym '+place.name);
  const actors=new Map();
  for(const n of m.npcs.filter(n=>['gymtrainer','leader'].includes(n.type))){
   const id=/Runtime (?:leader )?ID ([\w-]+)\./.exec(n.notes||'')?.[1];
   if(!id||!(id===g.leaderId||g.trainerIds.includes(id))||actors.has(id))throw Error('Invalid Gym actor '+n.name);
   n.sourceId=n.id;n.id=id;actors.set(id,n);
  }
  if(![...g.trainerIds,g.leaderId].every(id=>actors.has(id)))throw Error('Missing Gym roster '+place.name);
  const leader=actors.get(g.leaderId),seal=m.interactive.find(o=>o.type==='switch'&&/challenge mechanism/i.test(o.name));
  if(!seal)throw Error('Missing Gym mechanism '+place.name);
  m.hoshinoGym={id:g.id,number:g.number,sealY:leader.y+1};
  seal.gymAction='seal';
  const used=new Set([...m.npcs,...m.interactive].map(o=>o.x+','+o.y));
  const pass=(x,y)=>x>0&&y>m.hoshinoGym.sealY&&x<m.w-1&&y<m.h-1&&['floor','yard','plaza','stone','wood'].includes(m.terrain[y*m.w+x])&&!m.restrictions[x+','+y]&&m.elevation[x+','+y]?.kind!=='cliff';
  function control(trainerIndex,action,name,type='switch'){
   const n=actors.get(g.trainerIds[trainerIndex]);
   const offsets=[[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,1],[1,-1],[-1,-1]];
   const p=offsets.map(([dx,dy])=>({x:n.x+dx,y:n.y+dy})).find(q=>pass(q.x,q.y)&&!used.has(q.x+','+q.y)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>pass(q.x+dx,q.y+dy)&&!used.has((q.x+dx)+','+(q.y+dy))));
   if(!p)throw Error('No Gym control tile '+name);
   used.add(p.x+','+p.y);m.interactive.push({id:'hoshino-gym-'+g.number+'-'+action,type,name,...p,gymAction:action,requirement:'',interaction:name,repeatable:true});
  }
  let instructions='';
  switch(g.number){
   case 1: instructions='Defeat all three trainers, then release the greenhouse gate.';break;
   case 2: control(0,'west','West tide valve');control(1,'east','East tide valve');instructions='Defeat all three trainers, then activate west, east and central valves in that order.';break;
   case 3: control(0,'west','West boardwalk control');control(1,'east','East boardwalk control');instructions='Defeat the trainers and lower the west, east and north boardwalks in order.';break;
   case 4: control(0,'west','West counterweight');control(1,'east','East counterweight');instructions='Defeat the lower trainers, engage both counterweights, defeat the upper trainers and release the summit seal.';break;
   case 5: ['A','B','C','D'].forEach((id,i)=>control(i,id,'Pressure regulator '+id));instructions='Defeat each trainer and set regulator A to Warm, B to Hot, C to Cool and D to Warm. Use the balance console.';break;
   case 6: ['west','east','north'].forEach((id,i)=>control(i,id,'Ice beacon — '+id,'beacon'));instructions='Walk over all three floor beacons, defeat four trainers, then activate the glacier seal.';break;
   case 7: control(0,'west','West wind vane');control(1,'east','East wind vane');control(3,'summit','Summit wind vane');instructions='Align west to East, east to West and summit to East after defeating their trainers. Defeat all four trainers and activate the summit seal.';break;
   case 8: ['dawn','echo','memory','twilight'].forEach((id,i)=>control(i,id,'Inscription — '+id));instructions='Defeat each guardian, then activate Dawn, Echo, Memory and Twilight in order. Release the sanctum seal.';break;
  }
  seal.interaction=instructions;
  for(const o of m.interactive.filter(o=>o.type==='sign'))o.interaction=instructions;
  if(!m.interactive.some(o=>o.type==='sign')){
   const exit=m.interactive.find(o=>o.type==='door');
   const p={x:exit.x+1,y:exit.y-2};
   if(pass(p.x,p.y)&&!used.has(p.x+','+p.y))m.interactive.push({id:'hoshino-gym-guide-'+g.number,type:'sign',name:'Gym instructions',...p,interaction:instructions,requirement:''});
  }
 }
}
function currentHoshinoGym(){
 return hoshinoActive()?gymChallenge(hoshinoRuntime.nav.detail()?.hoshinoGym?.id):null;
}
function hoshinoGymOpen(g,state=s){
 return gymEarned(g,state)||(g.number===1?!!state.puzzles?.gate:!!state.gymProgress?.puzzles?.[g.id]);
}
function hoshinoGymOrderAllowed(g){return !GYM_CHALLENGES.some(q=>q.number<g.number&&!gymEarned(q));}
function hoshinoGymControl(o){
 const g=currentHoshinoGym();if(!g)return;
 if(!hoshinoGymOrderAllowed(g))return notifyWorld('Earn the previous regional badges first.');
 if(hoshinoGymOpen(g))return notifyWorld('The Gym challenge mechanism is complete.');
 const id=o.gymAction;
 if(id==='seal'&&g.trainerIds.some(t=>!s.defeated?.[t]))return notifyWorld('Defeat all Gym trainers first.');
 switch(g.number){
  case 1: if(id==='seal'&&completeGymPuzzle(g)){save();notifyWorld('The greenhouse gate opens. Challenge the Gym Leader!');}return;
  case 2: return operateHarborValve(id==='seal'?'central':id);
  case 3: return operateMarshBridge(id==='seal'?'north':id);
  case 4: return operateCanyonWeight(id);
  case 5: return operateThermalControl(id==='seal'?'balance':id);
  case 6: if(id==='seal')return operateSnowSeal();return notifyWorld('Walk onto this floor beacon to light it.');
  case 7: return id==='seal'?operateHighlandSeal():operateHighlandWind(id);
  case 8: return id==='seal'?operateAncientSeal():operateAncientGlyph(id);
 }
}
function visitHoshinoGymBeacon(){
 const g=currentHoshinoGym();if(g?.number!==6||!hoshinoGymOrderAllowed(g)||hoshinoGymOpen(g))return;
 const p=hoshinoRuntime.nav.position(),b=hoshinoRuntime.population.props().find(o=>o.type==='beacon'&&o.x===p.x&&o.y===p.y);
 if(!b)return;
 normalizeGymProgress(s);const lights=s.gymProgress.snowBeacons||(s.gymProgress.snowBeacons={});
 if(!lights[b.gymAction]){lights[b.gymAction]=true;save();notifyWorld('Ice beacon illuminated. '+SNOW_BEACONS.filter(q=>lights[q.id]).length+'/3.');}
}
function hoshinoGymDialogue(n){
 const g=currentHoshinoGym();
 if(!g||!(g.trainerIds.includes(n.id)||g.leaderId===n.id))return;
 if(!hoshinoGymOrderAllowed(g))return notifyWorld('Earn the previous regional badges first.');
 if(gymEarned(g))return say([n.id===g.leaderId?'You have already earned this badge.':'Congratulations on completing our Gym!']);
 if(n.id===g.leaderId){const check=gymRequirements(g);if(!check.ready)return notifyWorld(check.reason);}
 else if(s.defeated?.[n.id])return say(['You have already defeated this Gym trainer.']);
 if(!speciesDataReady||!moveDataReady)return notifyWorld('Critter data is loading. Try again shortly.');
 return say([n.name+': '+(n.dialogue||'Ready for your Gym challenge?')],()=>startTrainer(n.id));
}
function hoshinoTrainerDialogue(n){
 if(!hoshinoActive())return;
 if(['gymtrainer','leader'].includes(n.type))return hoshinoGymDialogue(n);
 if(!n.team)return;
 const defeated=!!s.defeated?.[n.id]&&!n.practice;
 const team=n.team.split(';').map(t=>{const m=/^(.+) Lv\. (\d+)$/.exec(t.trim());if(!m)return null;const sp=[...speciesRegistry.values()].find(q=>q.name.toLowerCase()===m[1].toLowerCase()||q.legacyDisplayName?.toLowerCase()===m[1].toLowerCase());return sp?{id:sp.speciesId,level:Math.min(100,+m[2]+(defeated?2:0))}:null;});
 if(!team.length||team.some(t=>!t))return notifyWorld('Trainer roster is unavailable.');
 const amount=Number(/first-win award: (\d+)/i.exec(n.notes||'')?.[1]||35+Math.floor(team[0].level/10)*15);
 const fight=()=>startBattle({kind:'trainer',id:n.id,name:n.name,enemies:team.map(t=>critter(t.id,t.level)),award:n.practice?0:defeated?Math.floor(amount/2):amount},n.name+' challenges you!');
 if(defeated){
  open('Trainer Rematch','<p>Challenge this trainer again?</p><button class="btn primary" id="hoshinoRematch">Battle</button> <button class="btn" id="hoshinoRematchNo">Not now</button>');
  $('hoshinoRematch').onclick=()=>{close();fight()};$('hoshinoRematchNo').onclick=close;
 }else say([n.name+': '+(n.dialogue||'Ready for a match?')],fight);
}
function tickHoshinoPopulation(now){
 if(!hoshinoActive()||modal||battle||narratorBlocking()||worldTransitionBusy)return;
 const r=hoshinoRuntime,p=r.nav.position(),cap=hoshinoCapabilities();
 if(r.walkEntrance){if(now>=r.walkEntrance.end){const target=r.walkEntrance.target;r.walkEntrance=null;hoshinoEnterTarget(r,target,cap);}return;}
 if(r.ledgeLanding){if(now>=r.ledgeLanding.end){r.ledgeLanding=null;finishHoshinoWalkingStep(r,cap);}return;}
 r.population.tick(now,cap,r.approach?.actor.id);
 if(r.approach){
  const a=r.approach.actor;
  if(r.approach.map!==p.map){r.approach=null;return;}
  if(now<r.approach.next||a.walking&&now-a.walkStart<a.walkDuration)return;
  if(Math.abs(a.x-p.x)+Math.abs(a.y-p.y)<=1||!r.population.walk(a,p.map,p.x,p.y,cap,now)){
   r.approach=null;r.trainerCooldown=now+3500;hoshinoTrainerDialogue(a);return;
  }
  r.approach.next=now+220;return;
 }
 if(now<r.trainerCooldown||!s.introComplete||firstAlive()<0)return;
 const actor=r.population.actors().find(a=>!s.defeated?.[a.id]&&(!a.requirement||r.terrain.meets(a.requirement,cap))&&r.population.sight(a,p,cap));
 if(actor){releaseMovement();r.approach={actor,map:p.map,next:now+500};}
}
// Phase 11.15: authored habitat rates are percentages, levels/weights are per species.
// One habitat classification drives encounters and their visible tall-grass cue.
function hoshinoHabitatRule(tile,detail,x,y){
 if(!tile)return null;
 const regional=typeof tile==='object',kind=regional?tile.terrain:tile;
 const rule=regional?tile.encounter:detail?.encounters?.[x+','+y];
 if(rule!=='land'&&rule!=='water')return null;
 if(regional&&(tile.overlay||tile.naturalBorder||tile.ledgeDirection||tile.restriction||tile.connectorIds?.length)||['road','path','bridge','door','wall','cavewall','counter','floor','wood','plaza'].includes(kind))return null;
 if((kind==='water')!==(rule==='water'))return null;
 // The same regional mask controls the visible blades and encounter rolls.
 // Local cave encounter floors are intentionally not part of the outdoor mask.
 if(rule==='land'){
  if(regional&&(tile.landGrass===false||tile.naturalBorder||tile.ledgeDirection||tile.connectorIds?.length||tile.restriction||tile.cutter&&!tile.routeDesign||['stairs','cliff'].includes(tile.elevationKind)))return null;
  if(!regional&&detail?.kind!=='cave'&&detail?.kind!=='interior'){
   const k=x+','+y;
   if(detail?.restrictions?.[k]||['stairs','cliff'].includes(detail?.elevation?.[k]?.kind)||['forest','rock'].includes(kind))return null;
   if(detail?.places?.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h))return null;
  }
 }
 return rule;
}
function hoshinoTallGrassTile(tile,detail,x,y){
 if(detail?.kind==='interior'||detail?.kind==='cave')return false;
 if(hoshinoHabitatRule(tile,detail,x,y)!=='land')return false;
 const kind=typeof tile==='object'?tile.terrain:tile;
 return !['cavefloor','cavewall'].includes(kind);
}
// Original native-pixel foliage: no opaque backing or individually framed tile.
function hoshinoGrassBlades(x,y,foreground=false){
 const seed=naturalSeed(x,y),blades=[];
 const count=foreground?5:7;
 for(let i=0;i<count;i++){
  const h=(Math.imul(seed^(i+1+(foreground?11:0)),2654435761)>>>0);
  const px=3+Math.floor(i*26/count)+(h%3),base=foreground?22+((h>>>12)%11):12+((h>>>10)%15);
  const height=Math.min(base,10+((h>>>19)%4)*2);
  blades.push({x:Math.min(28,px),base,height,bend:(h&8)?2:-2});
 }
 return blades;
}
// Grass is a visual-only response to the rendered feet, not the logical target
// tile. Only nearby grass actually drawn by the habitat mask is remembered.
// The short-lived trail uses projected world coordinates, so outdoor seams do
// not pop the animation; a teleport/interior or reduced-motion clears it.
function hoshinoGrassMotion(r,v,now,still){
 const life=280;
 let state=r.grassMotion;
 if(still||v.map.startsWith('interior:')){r.grassMotion=null;return ()=>null;}
 const travelled=state?Math.hypot(v.x-state.x,v.y-state.y):0,elapsed=state?now-state.last:Infinity;
 const bothDistances=Number.isFinite(v.distance)&&Number.isFinite(state?.distance);
 const snapped=bothDistances&&v.distance+1e-6<state.distance;
 // A slow frame can skip the moving portion of a real step. Press the arrival
 // cell once when continuous motion distance increased, but do not replay an
 // old footprint after a paused tab resumes. Expired residue is still cleared.
 const arrived=state?.map===v.map&&elapsed>=0&&elapsed<=1000&&travelled>1e-6&&travelled<=2&&(!bothDistances||v.distance>state.distance+1e-6);
 if(!state||state.map!==v.map||elapsed>life||elapsed<0||travelled>2||snapped){
  state=r.grassMotion={map:v.map,touched:new Map()};
 }
 state.x=v.x;state.y=v.y;state.last=now;state.distance=v.distance;
 for(const [k,e] of state.touched)if(now-e.at>=life)state.touched.delete(k);
 return (x,y)=>{
  const k=x+','+y,distance=Math.hypot(v.x-x,v.y-y);
  if((v.moving||arrived)&&!v.hop&&distance<.9){
   const e={at:now,strength:Math.min(1,(.9-distance)*2),footX:16+(v.x-x)*S};
   state.touched.set(k,e);return e;
  }
  const previous=state.touched.get(k);if(!previous)return null;
  const remaining=Math.max(0,1-(now-previous.at)/life);
  return remaining?{strength:previous.strength*remaining,footX:previous.footX}:null;
 };
}
function drawHoshinoTallGrass(x,y,sx,sy,foreground=false,cold=false,dry=false,effect=null,sway=0){
 for(const blade of hoshinoGrassBlades(x,y,foreground)){
  const {x:px,base}=blade,bend=Math.max(-px,Math.min(30-px,blade.bend+sway));
  const strength=effect?.strength||0;
  const pressure=Math.round(strength*6),height=Math.max(6,blade.height-pressure);
  const direction=px+2<effect?.footX?-1:1;
  const by=sy+base,bx=sx+px;
  const shadow=dry?(foreground?'#70633a':'#8a7945'):cold?(foreground?'#355e60':'#497975'):(foreground?'#345d39':'#4a743d');
  const light=dry?(foreground?'#ab9a55':'#c2ae62'):cold?(foreground?'#71998c':'#8db7ab'):(foreground?'#68964c':'#79a953');
  const tip=dry?'#e1ca86':cold?'#d2e7df':'#a0bd68';
  if(!pressure){
   ctx.fillStyle=shadow;ctx.fillRect(bx,by-blade.height+4,4,blade.height-4);ctx.fillRect(bx+bend,by-blade.height,2,4);
   ctx.fillStyle=light;ctx.fillRect(bx,by-blade.height+4,2,blade.height-6);
   ctx.fillStyle=tip;ctx.fillRect(bx+bend,by-blade.height,2,2);continue;
  }
  // Keep the bottom stem attached to its original root; step the upper stem
  // and tip sideways away from the feet. All marks remain on this tile.
  const mid=sx+Math.max(0,Math.min(28,px+direction*Math.ceil(pressure/2)));
  const end=sx+Math.max(0,Math.min(30,mid-sx+(direction>0?Math.min(3,pressure):Math.max(-2,-pressure))));
  const root=Math.ceil(height/3),upper=height-root-2;
  ctx.fillStyle=shadow;ctx.fillRect(bx,by-root,4,root);ctx.fillRect(mid,by-height+2,4,upper);ctx.fillRect(end,by-height,2,4);
  ctx.fillStyle=light;ctx.fillRect(mid,by-height+2,2,upper);ctx.fillRect(bx,by-root,2,root);
  ctx.fillStyle=tip;ctx.fillRect(end,by-height,2,2);
 }
}
// Decorative tufts remain visibly shorter than encounter grass and have no backing.
function drawHoshinoGroundTuft(sx,sy,seed,flower=false){
 const x=sx+8+(seed%5),y=sy+24;
 ctx.fillStyle='#5b8549';ctx.fillRect(x,y-6,2,6);ctx.fillRect(x+4,y-10,2,10);ctx.fillRect(x+8,y-5,2,5);
 ctx.fillStyle='#88ad64';ctx.fillRect(x-2,y-8,2,4);ctx.fillRect(x+6,y-12,2,4);ctx.fillRect(x+10,y-7,2,3);
 if(flower){ctx.fillStyle='#e6d5a0';ctx.fillRect(x+3,y-13,4,4);ctx.fillStyle='#d5a35b';ctx.fillRect(x+4,y-12,2,2);}
}
function hoshinoEncounterZone(){
 const {nav}=hoshinoRuntime,p=nav.position(),t=nav.tile(p.x,p.y),detail=nav.detail(),cap=hoshinoCapabilities();
 if(!t||nav.options().length||!nav.valid(p,cap))return null;
 const regional=p.map==='region',kind=typeof t==='string'?t:t.terrain,key=p.x+','+p.y;
 const rule=hoshinoHabitatRule(t,detail,p.x,p.y);
 if(!rule)return null;
 const aquatic=rule==='water';
 if(aquatic&&!canSwim())return null;
 if(hoshinoRuntime.population.props().some(o=>o.x===p.x&&o.y===p.y))return null;
 const config=regional?t.encounterConfig:detail?.encounterConfig?.[key];
 return addApprovedHoshinoEncounters(resolveHoshinoHabitat(config,speciesRegistry,aquatic),speciesRegistry);
}
function resolveHoshinoHabitat(config,registry,aquatic){
 if(!config||!Number.isFinite(config.rate)||config.rate<=0||config.rate>100||!Array.isArray(config.entries)||!config.entries.length)return null;
 const byName=new Map([...registry.values()].map(sp=>[sp.name,sp])),entries=[];
 for(const sp of registry.values())if(sp.legacyDisplayName&&!byName.has(sp.legacyDisplayName))byName.set(sp.legacyDisplayName,sp);
 for(const e of config.entries){
  const sp=byName.get(e.species);
  if(!sp||sp.starterFamily||breedingLegendary(sp)||aquatic&&!sp.types?.includes('Water')||!Number.isInteger(e.min)||!Number.isInteger(e.max)||e.min<1||e.max>100||e.min>e.max||!Number.isFinite(e.weight)||e.weight<=0)return null;
  entries.push({speciesId:sp.speciesId,min:e.min,max:e.max,weight:e.weight,rarity:e.rarity});
 }
 return {hoshino:true,aquatic,rate:config.rate/100,entries,name:config.name};
}
// Small supplemental pools leave the authored Hoshino blueprint, encounter rates and existing entries intact.
function addApprovedHoshinoEncounters(zone,registry){
 if(!zone)return zone;
 const min=Math.min(...zone.entries.map(e=>e.min)),max=Math.max(...zone.entries.map(e=>e.max));
 const additions=[...registry.values()].filter(sp=>sp.hoshinoHabitats?.includes(zone.name)&&(!zone.aquatic||sp.types.includes('Water'))&&!zone.entries.some(e=>e.speciesId===sp.speciesId));
 return additions.length?{...zone,entries:[...zone.entries,...additions.map(sp=>({speciesId:sp.speciesId,min,max,weight:6,rarity:'uncommon'}))]}:zone;
}
function chooseHoshinoEntry(zone,registry,roll,preferredType=''){
 let entries=zone.entries;
 const preferred=preferredType?entries.filter(e=>registry.get(e.speciesId)?.types?.includes(preferredType)):[];
 if(preferred.length)entries=preferred;
 let target=Math.max(0,Math.min(.999999999,roll))*entries.reduce((n,e)=>n+e.weight,0);
 for(const e of entries){target-=e.weight;if(target<0)return e;}
 return entries.at(-1)||null;
}
function hoshinoEncounterLocation(){
 const {nav,blueprint}=hoshinoRuntime,p=nav.position();
 if(p.map!=='region')return nav.mapName();
 const t=nav.tile(p.x,p.y),route=blueprint.region.routes.find(q=>t?.routeIds.includes(q.id));
 return route?'Hoshino — '+route.name.trim():'Hoshino Region';
}
// Hoshino presentation motion: logical navigation and save coordinates remain integer tiles.
// Linear segments preserve speed while held input repeats; camera follows the interpolated
// player, not the next logical destination. Teleports and map changes snap deliberately.
function hoshinoMotionSample(m,now){
 const t=Math.max(0,Math.min(1,(now-m.start)/m.duration));
 return {map:m.map,...actorVisuals.motionSample(m.fromX,m.fromY,m.toX,m.toY,m.start,m.duration,now,m.distance),...(m.hop?{lift:Math.sin(Math.PI*t)*18,hop:t<1}:{})};
}
function hoshinoMotionReset(p,now){
 return {map:p.map,fromX:p.x,fromY:p.y,toX:p.x,toY:p.y,start:now,duration:1,distance:0};
}
function hoshinoMotionStart(m,from,to,now,interval){
 if(!m||m.map!==from.map||m.toX!==from.x||m.toY!==from.y)m=hoshinoMotionReset(from,now);
 const v=hoshinoMotionSample(m,now);
 return {map:to.map,fromX:v.x,fromY:v.y,toX:to.x,toY:to.y,start:now,duration:Math.max(1,interval),distance:v.distance};
}
function hoshinoMotionPoint(r,p){const q=r.surface?.project(p);return q?{map:'outdoor',...q}:p;}
function hoshinoVisualPosition(r,p,now=performance.now()){
 p=hoshinoMotionPoint(r,p);
 if(!r.motion||r.motion.map!==p.map||r.motion.toX!==p.x||r.motion.toY!==p.y)r.motion=hoshinoMotionReset(p,now);
 return hoshinoMotionSample(r.motion,now);
}
function hoshinoMove(d){
 if(hoshinoRuntime.approach||hoshinoRuntime.ledgeLanding||hoshinoRuntime.walkEntrance)return;
 const v=dirs[d];if(!v)return;s.face=d;
 const r=hoshinoRuntime,nav=r.nav,cap=hoshinoCapabilities(),p=nav.position(),next=nav.tile(p.x+v[0],p.y+v[1]);
 const entry=nav.endpoints(p.map).find(e=>e.kind==='building'&&e.x===p.x+v[0]&&e.y===p.y+v[1]);
 if(entry&&!hoshinoEntranceAllowed(r,entry,cap))return;
 const gym=currentHoshinoGym(),sealY=nav.detail()?.hoshinoGym?.sealY;
 if(gym&&!hoshinoGymOpen(gym)&&p.y>sealY&&p.y+v[1]<=sealY)return;
 if((next==='water'||next?.terrain==='water'&&!next.overlay)&&!canSwim()){
  if(!ownsSaddle())notifyWorld('You need a Saddle from a Critter Shop to cross water.');
  else if(!waterMount())notifyWorld('You need a Water-type Critter in your active party to cross water.');
  return;
 }
 if(!nav.step(v[0],v[1],cap,q=>r.population.props(q.map).some(o=>o.x===q.x&&o.y===q.y)))return;
 s.hoshinoPosition=nav.position();watchLastStep=performance.now();
 const hop=p.map===s.hoshinoPosition.map&&Math.abs(p.x-s.hoshinoPosition.x)+Math.abs(p.y-s.hoshinoPosition.y)===2;
 r.motion=hoshinoMotionStart(r.motion,hoshinoMotionPoint(r,p),hoshinoMotionPoint(r,s.hoshinoPosition),watchLastStep,hop?Math.max(260,movementStepInterval()):movementStepInterval());
 if(hop){r.motion.hop=true;r.ledgeLanding={end:watchLastStep+r.motion.duration};}
 if(p.map!==s.hoshinoPosition.map){r.atlas.record(s,s.hoshinoPosition,p);worldInteractionHits=[];}
 setWatchHUDMoving(true);
 if(hop){save();return;}
 if(entry&&nav.options().some(e=>e.id===entry.id)){recordWalkingStep();r.walkEntrance={target:entry,end:watchLastStep+r.motion.duration};releaseMovement();save();return;}
 finishHoshinoWalkingStep(r,cap);
}
function finishHoshinoWalkingStep(r,cap){
 recordWalkingStep();visitHoshinoGymBeacon();
 // A trainer sightline takes priority over a random encounter.
 const now=performance.now();
 if(now>=r.trainerCooldown&&s.introComplete&&firstAlive()>=0&&r.population.actors().some(a=>!s.defeated?.[a.id]&&(!a.requirement||r.terrain.meets(a.requirement,cap))&&r.population.sight(a,s.hoshinoPosition,cap))){
  tickHoshinoPopulation(now);save();return;
 }
 const zone=hoshinoEncounterZone();
 if(zone&&s.introComplete&&speciesDataReady&&moveDataReady&&playtestSession?.encounters!=='off'&&!battle&&!modal&&!narratorBlocking()){
  s.wildStepsSinceEncounter=(s.wildStepsSinceEncounter||0)+1;
  if(playtestSession?.encounters==='force'||shouldStartWildEncounter(s.wildStepsSinceEncounter,zone.rate))startWild(zone);
 }
 save();
}
function hoshinoInteraction(){
 if(hoshinoRuntime.ledgeLanding||hoshinoRuntime.walkEntrance)return null;
 const nav=hoshinoRuntime.nav,p=nav.position(),v=dirs[s.face]||[0,0],detail=nav.detail();
 const x=p.x+v[0],y=p.y+v[1];
 const npc=hoshinoRuntime.population.actors().find(n=>n.x===x&&n.y===y||(['healer','shopkeeper'].includes(n.type)||n.name==='Researcher'&&nav.mapName()==='Research laboratory')&&n.x===x+v[0]&&n.y===y+v[1]&&nav.tile(x,y)==='counter');
 if(npc)return {kind:'npc',npc};
 const object=hoshinoRuntime.population.props().find(o=>o.x===x&&o.y===y&&o.type!=='door'&&(o.type!=='furniture'||o.name==='Critter storage access'));
 if(object)return {kind:'object',object};
 const adjacent=nav.endpoints().find(l=>l.kind!=='settlement'&&l.x===x&&l.y===y);
 if(adjacent)return {id:adjacent.id,step:true};
 const current=nav.options().find(l=>l.kind!=='settlement');
 if(current)return {id:current.id,step:false};
 return null;
}
function openHoshinoCenter(){const {nav}=hoshinoRuntime;s.hoshinoLastCenter=nav.position();hoshinoRuntime.atlas.unlockCenter(s);return center();}
function hoshinoDoorBase(b){
 return b.type==='home'?(b.name==='Player home'||b.name==='Personal Home'?'family-home':'neighbor-house'):
  b.type==='lab'?'research-laboratory':b.type==='center'?'critter-center':b.type==='shop'?'critter-shop':b.name==='Grass Gym'?'grass-gym':null;
}
function hoshinoDoorArt(base,map,x,y){
 const frames=doorArtFrames(base);warmFrames(frames);
 const opening=doorTransition?.hoshinoMap===map&&doorTransition.x===x&&doorTransition.y===y;
 const closing=hoshinoRuntime?.closingDoor,elapsed=closing?performance.now()-closing.start:Infinity;
 const frame=opening?Math.min(3,Math.floor((performance.now()-doorTransition.start)/90)):closing?.map===map&&closing.x===x&&closing.y===y&&elapsed<360?Math.max(0,3-Math.floor(elapsed/90)):0;
 return uploadedArt(frames[frame])?frames[frame]:frames[0];
}
function hoshinoCompleteEntrance(r,target,cap){
 const nav=r.nav,from=nav.position();
 if(!nav.transition(target.id,cap)){s.hoshinoPosition=nav.position();save();return notifyWorld('This entrance is not accessible yet.');}
 s.hoshinoPosition=nav.position();r.motion=hoshinoMotionReset(s.hoshinoPosition,performance.now());r.groundLayer=null;
 const exit=nav.buildingLinks().find(l=>l.exitId===target.id&&l.a.map===s.hoshinoPosition.map);
 r.closingDoor=exit?{map:exit.a.map,x:exit.a.x,y:exit.a.y,start:performance.now()}:null;
 r.atlas.record(s,s.hoshinoPosition,from);worldInteractionHits=[];save();
}
function hoshinoInteract(){
 if(hoshinoRuntime.approach||hoshinoRuntime.ledgeLanding||hoshinoRuntime.walkEntrance)return;
 const nav=hoshinoRuntime.nav,cap=hoshinoCapabilities(),target=hoshinoInteraction();
 if(!target)return;
 markPlayerInteraction();
 if(target.kind==='npc'){
  const n=target.npc;if(n.requirement&&!hoshinoRuntime.terrain.meets(n.requirement,cap))return notifyWorld('This interaction is not available yet.');
  if(hoshinoStoryNpc(n))return;
  if(['gymtrainer','leader'].includes(n.type)||n.type==='trainer'&&!n.quest)return hoshinoTrainerDialogue(n);
  if(n.type==='healer')return openHoshinoCenter();
  if(n.type==='shopkeeper')return shop();
  if(n.name==='Researcher'&&nav.mapName()==='Research laboratory')return researcherStoryDialogue();
  return say([n.dialogue||n.name]);
 }
 if(target.kind==='object'){
  const o=target.object;
  if(o.requirement&&!hoshinoRuntime.terrain.meets(o.requirement,cap))return notifyWorld('This interaction is not available yet.');
  if(o.gymAction)return hoshinoGymControl(o);
  if(hoshinoStoryObject(o))return;
  if(o.name==='Starter selection station')return researcherStoryDialogue();
  return notifyWorld(o.interaction||o.name);
 }
 return hoshinoEnterTarget(hoshinoRuntime,target,cap);
}
function hoshinoEntranceAllowed(r,target,cap){
 const nav=r.nav,link=nav.buildingLinks().find(l=>l.id===target.id||l.exitId===target.id);
 if(!link)return true;
 const entering=link.id===target.id;
 if(entering){
  const gym=gymChallenge(nav.mapDetail(link.b.map)?.hoshinoGym?.id);
  if(gym&&!hoshinoGymOrderAllowed(gym)){notifyWorld('Earn the previous regional badges before entering this Gym.');return false;}
  if(link.name==='Veil Directorate survey facility'&&!eclipseHQAvailable(s)){notifyWorld('Complete the three field operations and all three legendary chapters before entering headquarters.');return false;}
  if(!r.terrain.meets(link.requirement,cap)){notifyWorld('This entrance is not accessible yet.');return false;}
 }
 if(!nav.valid(entering?link.b:link.a,cap)){notifyWorld('This entrance is not accessible yet.');return false;}
 return true;
}
function hoshinoEnterTarget(r,target,cap){
 const nav=r.nav;
 if(!hoshinoEntranceAllowed(r,target,cap))return;
 const link=nav.buildingLinks().find(l=>l.id===target.id);
 if(target.step){const v=dirs[s.face];if(!nav.step(v[0],v[1],cap))return notifyWorld('This entrance is not accessible yet.');}
 const p=nav.position();
 const building=link&&nav.detail()?.places.find(b=>b.name===link.name&&link.a.x>=b.x&&link.a.x<b.x+b.w&&link.a.y>=b.y&&link.a.y<=b.y+b.h);
 const base=building&&(hoshinoFacadeDoorBase(building)||'hoshino-public');
 if(base&&link.a.map===p.map){
  s.hoshinoPosition=p;r.motion=hoshinoMotionReset(hoshinoMotionPoint(r,p),performance.now());save();
  beginDoorAnimation(base,link.a.x,link.a.y,()=>{if(hoshinoRuntime===r&&hoshinoActive())hoshinoCompleteEntrance(r,target,hoshinoCapabilities());},true);
  if(doorTransition)doorTransition.hoshinoMap=p.map;
  return;
 }
 return hoshinoCompleteEntrance(r,target,cap);
}
// Phase 11.20: original Hoshino native-pixel objects. Source illustrations remain
// intact for the editor/archive; production geometry and interactions are unchanged.
function hoshinoPixelBox(x,y,w,h,color){
 if(w<=0||h<=0)return;
 ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}
function hoshinoFacadeDoorBase(b){
 return hoshinoDoorBase(b)||(b.type==='gym'?'hoshino-gym':b.type==='public'?'hoshino-public':null);
}
function hoshinoFacadeDoorFrame(map,x,y,now=performance.now()){
 const opening=doorTransition?.hoshinoMap===map&&doorTransition.x===x&&doorTransition.y===y;
 const closing=hoshinoRuntime?.closingDoor,elapsed=closing?now-closing.start:Infinity;
 if(opening)return Math.max(0,Math.min(3,Math.floor((now-doorTransition.start)/90)));
 return closing?.map===map&&closing.x===x&&closing.y===y&&elapsed>=0&&elapsed<360?Math.max(0,3-Math.floor(elapsed/90)):0;
}
// Original opening-town facade palettes, kept separate from gameplay lots.
const HOSHINO_OPENING_FACADES=Object.freeze({
 'orchard-home':['#a06b45','#704c38','#c99b64','#e9d5af',.46,'gable'],
 cedar:['#98604b','#664333','#c18564','#dbc3a0',.48,'gable'],
 sage:['#668065','#465c49','#9ab08a','#e0cfaa',.45,'gable'],
 river:['#587d85','#36575f','#8eb0b1','#e6d8bb',.43,'hip'],
 reed:['#9b8755','#675d3b','#c3ae73','#ddc9a4',.51,'thatch'],
 timber:['#805b42','#523d30','#b48a5e','#cfb18b',.49,'gable'],
 research:['#557988','#365761','#99bdc3','#e5e5ce',.34,'flat'],
 'garden-gym':['#547952','#364f37','#9ab984','#dfd8b5',.40,'hip'],
 clinic:['#b56d68','#7b4848','#e2a697','#f1e7d4',.35,'flat'],
 'market-shop':['#527b92','#365569','#89b3c1','#e5d6b3',.36,'awning'],
 'market-house':['#a47650','#6d4c39','#d3a978','#e6c8a3',.43,'awning'],
 townhouse:['#74617e','#4e415b','#a696b3','#e5d7c6',.41,'hip'],
 'trail-shop':['#65754f','#425037','#9ea87a','#ddc6a1',.45,'awning']
});

// Phase 11.23.4: original visual direction for the fourteen approved layouts.
// Rendering only: do not change terrain, collision, actors, exits or interactions.
const HOSHINO_APPROVED_ART=Object.freeze({
 orchard:['#a95c47','#703f35','#e29a72','#f2d8ab',.48,'gable','#e3a64e'],
 'garden-market':['#9a6857','#644538','#ca9578','#e9d9b5',.43,'hip','#82a74d'],
 harbor:['#4b8798','#315867','#8ac2c8','#ebd6a9',.38,'hip','#5cbfcd'],
 memorial:['#bc9264','#76553f','#e2bc83','#e6cca1',.31,'flat','#ac8ebd'],
 wetland:['#657c50','#3d563e','#aac28a','#d8c79c',.51,'thatch','#9cbe71'],
 'wind-garden':['#749ca3','#445e67','#b3d5d4','#f0dfb9',.44,'gable','#8ebdd6'],
 woodland:['#896048','#533b31','#c39a6b','#dbc59a',.51,'gable','#8ca95c'],
 quarry:['#817b72','#4e5152','#b4b1a0','#c7bb9d',.34,'flat','#b9a0d5'],
 alpine:['#718eaa','#3e5c77','#dfeef0','#e5d4b8',.54,'gable','#a6dbe7'],
 'rice-basin':['#b5a15f','#71623d','#e1c880','#dec79a',.52,'thatch','#c4c45f'],
 canal:['#538b91','#355b66','#9dc6c4','#ead4a6',.44,'hip','#70c7bf'],
 thermal:['#b66a49','#713c36','#e5a368','#e9c59a',.45,'hip','#eb9b61'],
 championship:['#8d8b9e','#545362','#c9c5c9','#e2d9c3',.35,'hip','#d6b76c'],
 lakeside:['#73956d','#425e4e','#acd09e','#e8d9b5',.44,'gable','#e9a1b1']
});
function hoshinoApprovedFacade(b,theme){
 const art=HOSHINO_APPROVED_ART[theme];if(!art)return null;
 const n=b.name.toLowerCase(),type=b.type,accent=art[6];
 let palette=b.facadeStyle?null:art,feature=theme;
 if(type==='center'){palette=['#b96360','#784340','#e5a197','#f0e4c7',theme==='alpine'?.45:.34,theme==='alpine'?'gable':'flat'];feature='clinic';}
 else if(type==='shop'){palette=['#4c7d9d','#35566c','#8fb9d3','#eee0bc',.36,'awning'];feature='shop';}
 else if(type==='gym'){palette=null;feature='gym-'+theme;}
 else if(/observatory/.test(n)){palette=['#648d9e','#354f63','#bad8e3','#e0e0cd',.44,'dome'];feature='observatory';}
 else if(/kiln|glassworker/.test(n)){palette=['#af6447','#6e3d30','#e8ab6e','#d9b48a',.45,'gable'];feature='kiln';}
 else if(/mill/.test(n)){palette=['#b09a62','#6e5a3e','#dcc28b','#ddc99d',.48,'thatch'];feature='mill';}
 else if(/boatwright/.test(n)){palette=['#497e90','#34515e','#91c1ca','#e1c49b',.48,'gable'];feature='boat';}
 else if(/championship information/.test(n)){palette=['#827e9a','#4c4d68','#d4c9ca','#e8dfca',.37,'pediment'];feature='champion';}
 else if(/training pavilion/.test(n)){palette=['#537e9a','#35546a','#9dbad4','#e7dfc4',.43,'dome'];feature='pavilion';}
 else if(/archive|excavation/.test(n)){palette=['#b28b62','#76523e','#e2b98a','#edcf9e',.32,'pediment'];feature='ruins';}
 else if(/survey|station|laboratory|research/.test(n)){palette=['#59818e','#365864','#a4c2cb','#e4e4cc',.34,'flat'];feature='research';}
 else if(/lapidary/.test(n)){palette=['#776b9c','#514566','#c1aad9','#ded0b7',.40,'hip'];feature='mineral';}
 return {palette,feature,accent};
}
function drawHoshinoApprovedArchitecture(b,art,x,y,w,h,eave,roof,shadow,light){
 if(!art)return;
 const p=(u,v,a,c,color)=>hoshinoPixelBox(x+u*w,y+v*h,a*w,c*h,color),f=art.feature,accent=art.accent,ridge=eave/h;
 if(f==='observatory'||f==='research'){
  const r=Math.min(w*.2,h*.25),cx=x+w*.52,yy=y+h*.04;
  for(let i=2;i<r;i+=2){const half=Math.sqrt(Math.max(0,r*r-(r-i)*(r-i)));hoshinoPixelBox(cx-half,yy+i,half*2,2,'#8eb7c6');hoshinoPixelBox(cx-half+3,yy+i,Math.max(0,half*.65),2,'#d1e5e5');}
  hoshinoPixelBox(cx-r,yy+r,r*2,4,shadow);hoshinoPixelBox(cx-2,yy+2,4,r-2,'#537987');
 }else if(f==='kiln'){
  for(const u of [.22,.73]){p(u,.02,.09,.22,shadow);p(u+.015,.035,.055,.17,'#b8785a');p(u-.01,.015,.11,.025,'#dfae86');}
 }else if(f==='mill'||f==='boat'){
  p(.12,.12,.76,.035,light);for(let i=0;i<4;i++)p(.22+i*.14,.17,.025,.13,shadow);
 }else if(f==='alpine'){
  for(let i=0;i<5;i++){const u=.10+i*.16;p(u,.10,.13,.035,'#f0f6f3');p(u+.02,.135,.09,.02,'#bfd6e1');}
 }else if(['ruins','champion','pavilion'].includes(f)){
  p(.16,ridge*.60,.68,.075,shadow);p(.19,ridge*.62,.62,.035,light);
  for(let i=0;i<4;i++){p(.19+i*.19,ridge*.72,.045,.10,'#f0dec0');p(.18+i*.19,ridge*.71,.065,.025,shadow);}
 }else if(f.startsWith('gym-')){
  const cx=x+w/2,yy=y+eave*.3,sz=Math.min(28,w*.14,eave*.32);
  const box=(u,v,a,b,col)=>hoshinoPixelBox(cx+u*sz,yy+v*sz,a*sz,b*sz,col);
  box(-.65,-.35,1.3,.7,shadow);box(-.55,-.28,1.1,.56,accent);
  const key=f.slice(4);
  if(key==='harbor'){box(-.12,-.25,.24,.5,'#eef5e8');box(-.30,-.02,.60,.25,'#eef5e8');}
  else if(key==='alpine'){box(-.08,-.25,.16,.5,'#eff9fa');box(-.37,-.06,.74,.12,'#eff9fa');box(-.24,-.17,.12,.34,'#eff9fa');box(.12,-.17,.12,.34,'#eff9fa');}
  else if(key==='thermal'){box(-.11,-.25,.22,.51,'#fff0a6');box(-.31,-.02,.62,.25,'#fff0a6');}
  else if(key==='wind-garden'){box(-.39,-.16,.32,.13,'#f3f5dd');box(.07,-.16,.32,.13,'#f3f5dd');box(-.21,-.03,.42,.14,'#f3f5dd');}
  else if(key==='memorial'){box(-.2,-.2,.4,.3,'#f2e6c9');box(-.3,.1,.12,.12,'#f2e6c9');box(.18,.1,.12,.12,'#f2e6c9');}
  else if(key==='wetland'){box(-.30,-.12,.6,.24,'#f2e6c9');box(-.06,-.24,.12,.48,'#f2e6c9');}
  else if(key==='quarry'){box(-.24,-.17,.48,.34,'#f2e6c9');box(-.12,-.25,.24,.5,'#f2e6c9');}
  else {box(-.2,-.18,.4,.36,'#f2e6c9');box(-.32,-.04,.64,.08,'#f2e6c9');}
 }else{
  p(.23,ridge*.30,.54,.022,light);p(.29,ridge*.30+.025,.42,.02,shadow);
 }
}
function hoshinoApprovedGroundMark(theme,kind,x,y){
 const edge=(a,b,c,d)=>x>=a&&x<=c&&y>=b&&y<=d;
 if(theme==='championship'&&['plaza','stone'].includes(kind)){
  for(const [a,b,c,d] of [[26,29,36,40],[42,29,52,40]])if(edge(a,b,c,d))return x===a?'court-west':x===c?'court-east':y===b?'court-north':y===d?'court-south':x===Math.floor((a+c)/2)&&y===Math.floor((b+d)/2)?'court-center':null;
 }
 if(theme==='alpine'&&kind==='plaza'&&edge(22,25,53,38)&&(x===22||x===53||y===25||y===38))return 'snow-border';
 if(theme==='wind-garden'&&kind==='yard'&&edge(23,20,39,33)&&(x===23||x===39||y===20||y===33))return 'wind-inlay';
 if(theme==='memorial'&&kind==='plaza'&&edge(25,23,37,30)&&(x+y)%5===0)return 'memorial-inlay';
 if(theme==='thermal'&&kind==='plaza'&&edge(14,24,50,43)&&(x+y)%6===0)return 'kiln-inlay';
 if(theme==='garden-market'&&kind==='plaza'&&edge(17,15,40,24)&&(x+y)%6===0)return 'market-inlay';
 if(['harbor','wetland','canal'].includes(theme)&&kind==='wood')return 'boardwalk';
 if(theme==='quarry'&&kind==='stone'&&(x+y)%9===0)return 'quarry-inlay';
 if(theme==='orchard'&&kind==='yard'&&((x%4+4)%4===1)&&y%3===0)return 'orchard-blossom';
 if(theme==='woodland'&&kind==='yard'&&(x+y)%5===0)return 'woodland-flowers';
 if(theme==='lakeside'&&kind==='yard'&&(x+y)%4===0)return 'lakeside-flowers';
 if(theme==='rice-basin'&&kind==='rice')return 'rice-rows';
 return null;
}
function drawHoshinoApprovedGround(theme,kind,x,y,sx,sy,neighbor){
 const mark=hoshinoApprovedGroundMark(theme,kind,x,y),p=(a,b,w,h,c)=>hoshinoPixelBox(sx+a,sy+b,w,h,c),accent=HOSHINO_APPROVED_ART[theme]?.[6];
 if(!mark)return false;
 if(mark.startsWith('court')){
  if(mark==='court-center'){p(7,7,18,2,'#e9dbc1');p(7,23,18,2,'#e9dbc1');p(7,9,2,14,'#e9dbc1');p(23,9,2,14,'#e9dbc1');p(14,14,4,4,'#e9dbc1');}
  else{const v=mark==='court-west'||mark==='court-east';p(v?(mark==='court-west'?3:27):0,v?0:(mark==='court-north'?3:27),v?2:32,v?32:2,'#e9dbc1');}
 }else if(mark==='boardwalk'){
  let drawn=false;
  for(const [i,dx,dy] of [[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]])if(neighbor(dx,dy)==='water'){
   drawn=true;
   if(i===0||i===2){p(0,i===0?1:28,32,3,'#805b40');p(0,i===0?1:28,32,1,'#e3bd80');}
   else{p(i===1?28:1,0,3,32,'#805b40');p(i===1?28:1,0,1,32,'#e3bd80');}
  }
  return drawn;
 }else if(mark==='orchard-blossom'||mark==='woodland-flowers'||mark==='lakeside-flowers'){
  // Low ground-cover, not a solid tree or obstacle.
  for(const [u,v] of [[7,9],[23,19],[12,25]]){p(u-3,v+2,6,2,'#58834c');p(u,v-2,2,6,'#648b50');p(u-2,v-2,6,4,mark==='orchard-blossom'?'#edb181':mark==='lakeside-flowers'?'#e9adc7':'#f3dfae');p(u,v-1,2,2,'#f5e0a6');}
 }else if(mark==='rice-rows'){
  for(const v of [9,23]){p(2,v+4,28,1,'#75997c');for(const u of [6,16,26]){p(u,v-5,2,8,'#496e3d');p(u-2,v-3,2,5,'#a8bb66');p(u+2,v-2,2,4,'#b9ca77');}}
 }else if(mark==='snow-border'){p(4,14,24,2,'#b6d1db');p(12,8,8,14,'#dcebf1');}
 else if(mark==='wind-inlay'){p(4,14,24,2,'#b1c88d');p(13,11,6,8,'#d3dfaf');}
 else {p(12,11,8,2,accent);p(10,13,12,6,accent);p(12,19,8,2,accent);p(14,14,4,4,'#f0e1bd');}
 return true;
}
// Reuse established base scenery assets, never select pending swipe variants.
function hoshinoApprovedSceneryAsset(theme,kind,h){
 if(h%19!==0)return null;
 if(kind==='forest'&&theme==='woodland')return 'assets/fallen-log.png';
 if(kind==='forest'&&theme==='orchard')return 'assets/flowerbed-pink.png';
 if(kind==='forest'&&theme==='lakeside')return 'assets/flowerbed-pink.png';
 if(kind==='rock'&&theme==='rice-basin')return 'assets/hay-bale.png';
 if(kind==='rock'&&theme==='memorial')return 'assets/lantern-stone.png';
 if(kind==='rock'&&['harbor','canal'].includes(theme))return 'assets/rope-coil.png';
 return null;
}
function drawHoshinoApprovedSolid(theme,sx,sy){
 const p=(a,b,w,h,c)=>hoshinoPixelBox(sx+a,sy+b,w,h,c),a=HOSHINO_APPROVED_ART[theme]?.[6];
 if(theme==='quarry'){
  for(const [x,y,w] of [[4,15,9],[15,9,12],[23,19,6]]){p(x,y,w,12,'#5e6273');p(x+2,y+1,w-3,8,a);p(x+3,y,w-5,5,'#e0d2ef');}
 }else if(theme==='thermal'){
  p(5,19,22,8,'#60443c');p(8,15,16,8,'#9f6451');p(11,13,10,3,'#e0a36c');p(14,6,4,7,'#c3c4b3');p(17,2,7,4,'#e1d8c5');
 }else if(theme==='memorial'){
  p(5,24,22,5,'#806449');p(10,8,12,17,'#c0ab88');p(12,5,8,4,'#ddc69f');p(12,12,8,2,'#94795d');p(12,17,8,2,'#94795d');
 }else if(theme==='alpine'){
  p(4,24,24,4,'#a6c1c5');p(8,15,18,11,'#8ba1a7');p(9,12,15,5,'#e8f2f2');p(13,16,11,3,'#c6dfe2');
 }else return false;
 return true;
}

function drawHoshinoFacade(b,x,y,w,h,door){
 const theme=hoshinoRuntime?.nav?.mapDetail?.(b.sourceMap)?.settlementTheme;
 const townArt=typeof window!=='undefined'?window.CRITTERS_TOWN_ART:null;
 const hasTownArt=!!townArt&&townArt.drawFacade(ctx,uploadedArt,theme,b,x,y,w,h,door);
 const doorX=door?door.x:x+w/2-16,doorY=door?door.y:y+h-32;
 if(!hasTownArt){
 const p=hoshinoPixelBox,style=HOSHINO_GYM_STYLES[b.name],type=b.type;
 const colors={home:['#975e4b','#74483d','#c18468','#e1c49b'],lab:['#507c8a','#36565f','#83aab0','#d9dfcf'],shop:['#577e94','#38566d','#85acb7','#e4d5b4'],center:['#b46c67','#854c4c','#d99a8a','#e8dfc5'],gym:['#647b62','#415748','#8fa389','#d5d2b6'],public:['#88785f','#62543f','#b5a27c','#d8c5a4']};
 let [roof,shadow,light,wall]=colors[type]||colors.public;
 if(style){roof=style[0];wall=style[1];light=style[2];}
 const approved=hoshinoApprovedFacade(b,theme);
 const variant=approved?.palette||HOSHINO_OPENING_FACADES[b.facadeStyle];
 if(variant)[roof,shadow,light,wall]=variant;
 const profile=variant?.[5]||'hip';
 const eave=Math.round(h*(variant?.[4]||.42)),inset=Math.max(4,Math.round(w*.04)),bottom=y+h,top=y+eave;
 p(x+inset,top,w-inset*2,h-eave,'#544b40');
 p(x+inset+2,top+2,w-inset*2-4,h-eave-6,wall);
 p(x+inset+2,bottom-8,w-inset*2-4,4,'#a59478');
 // Tiered roof rows with square stepped silhouette and world-pixel tile detail.
 for(let row=0;row<eave;row+=2){
  const slope=profile==='flat'?.035:profile==='gable'?.24:profile==='thatch'?.20:profile==='dome'?.30:profile==='pediment'?.21:.15;
  const margin=Math.round((1-row/Math.max(1,eave))*w*slope/2)*2;
  p(x+margin,y+row,w-2*margin,2,row<3||row>=eave-4?shadow:roof);
  if(row>=4&&row<eave-4&&row%10===4){
   p(x+margin+3,y+row,w-2*margin-6,2,light);
   for(let i=12+(row%20===4?0:6);i<w-2*margin-6;i+=16)p(x+margin+i,y+row+2,2,5,shadow);
  }
 }
 p(x,top-3,w,5,shadow);p(x+2,top-4,w-4,2,light);
 if(profile==='flat'){p(x+inset,y+4,w-inset*2,4,shadow);p(x+inset+2,y+5,w-inset*2-4,2,light);}
 if(profile==='thatch')for(let i=12;i<w-12;i+=12)p(x+i,top-9,3,6,light);
 if(profile==='awning'){for(let i=4;i<w-4;i+=12)p(x+i,top+2,Math.min(8,w-4-i),5,i%24===4?light:'#e2cfad');}
 const winY=top+Math.max(6,Math.round((h-eave-36)*.28));
 const slots=Math.max(2,Math.floor(w/45));
 for(let i=0;i<slots;i++){
  const wx=Math.round(x+w*(i+.5)/slots-10);
  if(Math.abs(wx+10-(doorX+16))<26)continue;
  p(wx,winY,20,22,'#57564f');p(wx+2,winY+2,16,16,'#83a7ac');p(wx+3,winY+3,6,5,'#c8dcce');
  p(wx+9,winY+2,2,16,'#57564f');p(wx+2,winY+10,16,2,'#57564f');p(wx-2,winY+19,24,3,'#a79377');
 }
 if(type==='home'){
  p(x+w*.77,y+4,12,18,shadow);p(x+w*.77-2,y+3,16,4,light);
  if(variant){
   const beamY=bottom-14;p(x+inset+3,beamY,w-inset*2-6,3,shadow);
   if(b.facadeStyle==='timber'||b.facadeStyle==='reed')for(let i=14;i<w-14;i+=28){if(Math.abs(x+i-(doorX+16))>22)p(x+i,top+5,3,Math.max(4,beamY-top-5),shadow);}
  }
 }else{
  const ex=Math.round(x+w/2),ey=top+4,emblem=style?.[2]||light;
  p(ex-14,ey-4,28,16,shadow);p(ex-12,ey-2,24,12,'#e2d8b9');
  // Distinct, original service silhouettes rather than a capture-ball emblem.
  if(type==='center'){p(ex-2,ey,4,8,roof);p(ex-6,ey+2,12,4,roof);}
  else if(type==='shop'){p(ex-7,ey+2,14,6,roof);p(ex-4,ey,8,2,roof);}
  else if(type==='lab'){p(ex-2,ey-1,4,4,roof);p(ex-5,ey+3,10,5,roof);}
  else if(type==='gym'){p(ex-6,ey+4,12,4,roof);p(ex-4,ey+2,8,2,emblem);p(ex-2,ey,4,2,roof);}
  else {p(ex-6,ey+1,12,2,roof);p(ex-6,ey+5,12,2,roof);}
 }
 drawHoshinoApprovedArchitecture(b,approved,x,y,w,h,eave,roof,shadow,light);
 }
 if(!door)return;
 if(hasTownArt&&townArt.drawDoor(ctx,uploadedArt,theme,door))return;
 const p=hoshinoPixelBox;
 if(hasTownArt&&door.artRect){
  const r=door.artRect,leaf=Math.round(r.w*(3-door.frame)/3);
  p(r.x,r.y,r.w,r.h,'#302c29');if(leaf>0){p(r.x,r.y,leaf,r.h,'#987653');if(leaf>4&&r.h>4)p(r.x+2,r.y+2,leaf-4,r.h-4,'#b68e62');}return;
 }
 // Door always shares the actual authored one-tile threshold, regardless of lot shape.
 const frame=door.frame,dx=doorX+3,dy=doorY-18,openWidth=Math.round(frame*26/3);
 p(dx-2,dy-3,30,51,'#544638');p(dx,dy,26,48,'#2c3030');
 const leaf=26-openWidth;
 if(leaf>0){p(dx,dy,leaf,46,'#987653');p(dx+2,dy+2,Math.max(0,leaf-4),41,'#b68e62');if(leaf>8)p(dx+leaf-5,dy+27,2,3,'#f0d392');}
 p(dx-2,dy+46,30,3,'#8a7860');p(dx,dy+46,26,1,'#d8c7a3');
}
function drawHoshinoTree(x,y,seed){
 const base=y+32,wide=seed%2===0,p=(a,b,w,h,c)=>hoshinoPixelBox(x+24+(a-x-24)*1.8,base+(b-base)*1.8,w*1.8,h*1.8,c);
 p(x+12,base-3,20,3,'#526c48');p(x+20,base-17,8,17,'#624b39');p(x+21,base-15,3,13,'#97704c');
 const greens=wide?['#315b40','#477d4a','#649759','#88b36c']:['#365b43','#4c8055','#70a164','#94b879'];
 const rows=wide?[[14,6,20],[8,12,32],[4,18,40],[2,24,44],[6,32,36],[12,38,24]]:[[18,2,12],[12,8,24],[8,14,32],[4,22,40],[6,30,36],[12,38,24]];
 const top=base-49;
 for(const [dx,dy,w] of rows){p(x+dx,top+dy,w,8,greens[0]);p(x+dx+2,top+dy+1,w-4,6,greens[1]);}
 for(const [dx,dy,w] of [[14,9,10],[8,19,13],[25,15,12],[18,27,16],[30,25,7]]){p(x+dx,top+dy,w,5,greens[2]);p(x+dx+2,top+dy-2,w-4,3,greens[3]);}
}
// Original snow-covered conifer, grounded at the existing tree foot anchor.
function drawHoshinoSnowPine(x,y,seed){
 const base=y+32,top=base-49,p=(a,b,w,h,c)=>hoshinoPixelBox(x+24+(a-x-24)*1.8,base+(b-base)*1.8,w*1.8,h*1.8,c);
 p(x+12,base-3,22,3,'#b2c8cb');p(x+21,base-15,6,15,'#665c51');
 for(const [dx,dy,w] of [[19,2,10],[14,8,20],[9,15,30],[6,23,36],[3,32,42]]){
  p(x+dx,top+dy,w,10,'#315655');p(x+dx+2,top+dy+1,w-4,6,'#527976');
  p(x+dx+3,top+dy,w-6,3,'#e3efec');p(x+dx+5,top+dy+3,w-10,2,'#b5d0d1');
 }
 p(x+14+(seed%3),top+30,8,2,'#eff5f0');
}
// Solid rock masses share their ground material; only exposed faces are drawn.
function drawHoshinoNaturalCliff(x,y,neighbors,biome,seed,wx=0,wy=0){
 const p=hoshinoPixelBox,[base,mid,light,shadow,rim]=hoshinoElevationPalette(biome);
 // Exposed faces only. Continuous world-space strata and irregular upper lips.
 for(let side=0;side<4;side++){
  if(neighbors[side])continue;
  const horizontal=side%2===0,line=horizontal?(wy+(side===2?1:0))*32:(wx+(side===1?1:0))*32;
  for(let u=0;u<32;u+=2){
   const along=(horizontal?wx:wy)*32+u,depth=hoshinoRockProfile(along,line)+(side===2?10:3);
   const mark=(v,w,c)=>{if(side===0)p(x+u,y+v,2,w,c);else if(side===2)p(x+u,y+32-v-w,2,w,c);else if(side===1)p(x+32-v-w,y+u,w,2,c);else p(x+v,y+u,w,2,c);};
   mark(0,depth,base);mark(0,2,side===2||side===1?shadow:mid);
   mark(depth-2,2,light);if(depth>6)mark(depth-5,2,mid);
   if(side===2&&hoshinoElevationHash(Math.floor(along/6),line)%4===0)mark(2,depth-5,shadow);
   if(side!==2&&hoshinoElevationHash(along,line)%7===0)mark(depth-1,1,rim);
  }
 }
}
// Low one-way drop, direction is downhill; rock face never extends beyond its authored tile.
function drawHoshinoLedge(x,y,direction,seed,wx=0,wy=0,biome='grass'){
 const p=hoshinoPixelBox,vertical=direction==='N'||direction==='S',reverse=direction==='N'||direction==='W';
 const [base,mid,light,shadow,rim]=hoshinoElevationPalette(biome);
 const mark=(u,v,w,h,color)=>vertical?p(x+u,y+(reverse?32-v-h:v),w,h,color):p(x+(reverse?32-v-h:v),y+u,h,w,color);
 const line=vertical?wy:wx;
 for(let u=0;u<32;u+=2){
  const along=(vertical?wx:wy)*32+u,top=7+hoshinoRockProfile(along,line);
  mark(u,top-2,2,3,rim);mark(u,top+1,2,2,light);mark(u,top+3,2,10,base);
  mark(u,top+4,2,3,mid);mark(u,top+13,2,2,shadow);
  if(hoshinoElevationHash(Math.floor(along/5),line)%4===0)mark(u,top+8,2,5,shadow);
 }
}
function drawHoshinoRock(x,y,seed){
 const p=hoshinoPixelBox,a=seed%2;
 p(x+4,y+27,24,3,'#575e55');p(x+6,y+14,20,13,'#565b58');p(x+10,y+10,12,4,'#565b58');
 p(x+8,y+15,16,10,'#858a81');p(x+11,y+11,10,5,'#b0b1a2');p(x+8,y+17,5,4,'#a3a599');p(x+20,y+19,4,6,'#70746e');if(a)p(x+15,y+21,3,4,'#666d65');
}
function drawHoshinoSign(x,y){
 const p=hoshinoPixelBox;
 p(x+14,y+14,4,17,'#654b37');p(x+15,y+15,1,14,'#b18a5e');p(x+4,y+5,24,13,'#65513c');
 p(x+6,y+7,20,9,'#d6bc87');p(x+9,y+9,14,1,'#8b7253');p(x+9,y+12,10,1,'#8b7253');
}
function hoshinoChestFrame(o,now=performance.now()){
 if(!s.discoveries?.[o.id])return 0;
 const a=hoshinoRuntime?.openingChest;
 return a?.id===o.id?Math.min(3,Math.max(0,Math.floor((now-a.start)/90))):3;
}
function drawHoshinoChest(x,y,frame){
 const p=hoshinoPixelBox;
 p(x+3,y+15,26,15,'#554331');p(x+5,y+17,22,11,'#9b7149');p(x+6,y+18,20,3,'#bd905c');
 for(const dx of [8,22])p(x+dx,y+17,2,11,'#69563f');
 if(frame){const rise=Math.round(frame*5/3);p(x+4,y+10-rise,24,9,'#604a37');p(x+6,y+11-rise,20,6,'#ae8855');p(x+6,y+19-rise,20,rise,'#333437');}
 else{p(x+4,y+10,24,9,'#614a34');p(x+6,y+11,20,6,'#bd905c');p(x+8,y+11,2,6,'#786344');p(x+22,y+11,2,6,'#786344');}
 p(x+14,y+18,4,5,'#e2c17a');
}
function drawHoshinoCaveMouth(x,y){
 const p=hoshinoPixelBox;
 p(x-4,y-9,40,41,'#595b54');p(x+1,y-19,30,10,'#595b54');p(x+7,y-24,18,5,'#777970');
 p(x+3,y-8,26,40,'#363b3c');p(x+7,y-15,18,10,'#363b3c');p(x+6,y+2,20,30,'#242a2c');
 p(x-2,y-5,3,20,'#969387');p(x+29,y-11,3,8,'#969387');p(x+1,y+28,3,4,'#7c8077');p(x+29,y+26,4,6,'#777970');
}
// Neighbor-aware native elevation art. The authored stair direction is uphill.
function hoshinoElevationPalette(biome){
 const palettes={
  grass:['#6d795c','#8c9873','#b7bc91','#535e4a','#a2ad80'],
  forest:['#5b7056','#7e8c67','#a4b080','#405640','#93a875'],
  snow:['#7e959d','#a8bec4','#e0e9e6','#5b747e','#c6d9d8'],
  volcanic:['#795246','#a66c55','#ce9973','#513c38','#bc8764'],
  desert:['#a68258','#c39c6b','#e4c38c','#795b41','#d5b27a'],
  rice:['#827a50','#a49b63','#c6c18a','#5e6040','#acb778'],
  swamp:['#657867','#87977a','#b3bd94','#435b50','#9ba77c'],
  rock:['#777b75','#94998b','#b8b9a6','#555d57','#a2a694'],
  mountain:['#777b75','#94998b','#b8b9a6','#555d57','#a2a694'],
  default:['#817664','#a49780','#c7b89a','#625b50','#b4a68d']
 };return palettes[biome]||palettes.default;
}
function hoshinoElevationHash(x,y){let v=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);v=Math.imul(v^(v>>>13),1274126177);return (v^(v>>>16))>>>0;}
function hoshinoRockProfile(along,line){
 const k=Math.floor(along/8),a=hoshinoElevationHash(k,line)%4,b=hoshinoElevationHash(k+1,line)%4;
 return 2+Math.round(a+(b-a)*(((along%8)+8)%8)/8);
}
function hoshinoElevationKind(e){return e?.elevationKind||e?.kind||null;}
function hoshinoElevationJoins(e,neighbors=[]){
 const kind=hoshinoElevationKind(e);
 return [0,1,2,3].map(i=>{const n=neighbors[i];return hoshinoElevationKind(n)===kind&&(kind==='cliff'||(n.direction||'N')===(e.direction||'N')&&(n.level||0)===(e.level||0));});
}
function drawHoshinoElevationArt(kind,direction,x,y,joins=[false,false,false,false],wx=0,wy=0,biome='default'){
 const p=hoshinoPixelBox,d=direction||'N',vertical=d==='N'||d==='S';
 const [base,mid,light,shadow,rim]=hoshinoElevationPalette(biome);
 if(kind==='stairs'){
  // Full-width joined treads: the lip is identical across a shared lateral edge.
  const lo=vertical?joins[3]:joins[0],hi=vertical?joins[1]:joins[2],a=lo?0:3,b=hi?32:29;
  const mark=(u,v,w,h,c)=>vertical?p(x+u,y+v,w,h,c):p(x+v,y+u,h,w,c);
  if(!lo)mark(0,0,3,32,shadow);if(!hi)mark(29,0,3,32,shadow);
  for(let i=0;i<4;i++){
   const t=i*8,up=d==='N'||d==='W'?i:3-i,lip=d==='N'||d==='W'?0:6;
   mark(a,t,b-a,8,[light,rim,mid,base][up]);mark(a,t+lip,b-a,2,light);
   mark(a,t+(lip===0?7:0),b-a,1,shadow);
   // Stone grain stays away from joined edges, so adjacent treads align exactly.
   for(let u=a+5;u+3<b-3;u+=9){const salt=hoshinoElevationHash((vertical?wx:wy)*32+u,(vertical?wy:wx)*32+t);if(salt%3===0)mark(u,t+3,3,1,mid);}
  }
  if(!lo)mark(1,0,1,32,mid);if(!hi)mark(30,0,1,32,base);
 }else{
  // Natural solid stone: uninterrupted base, staggered strata rather than masonry boxes.
  p(x,y,32,32,base);
  for(let j=0;j<32;j+=2){
   const row=wy*32+j;
   for(let i=0;i<32;i+=4){
    const col=wx*32+i,phase=((row+hoshinoRockProfile(col,Math.floor(row/8)))%10+10)%10;
    if(phase<2)p(x+i,y+j,4,2,shadow);
    else if(phase<4)p(x+i,y+j,4,2,light);
    else if(phase<7)p(x+i,y+j,4,2,mid);
   }
  }
  // Only exposed edges get highlights or downhill shadow; shared faces merge.
  for(let side=0;side<4;side++){
   if(joins[side])continue;
   const horizontal=side%2===0,line=horizontal?(wy+(side===2?1:0))*32:(wx+(side===1?1:0))*32;
   for(let u=0;u<32;u+=2){
    const depth=hoshinoRockProfile((horizontal?wx:wy)*32+u,line);
    const mark=(v,w,c)=>{if(side===0)p(x+u,y+v,2,w,c);else if(side===2)p(x+u,y+32-v-w,2,w,c);else if(side===1)p(x+32-v-w,y+u,w,2,c);else p(x+v,y+u,w,2,c);};
    mark(0,depth,side===0||side===3?light:shadow);mark(depth,1,side===0||side===3?rim:mid);
   }
  }
 }
}

function drawHoshinoGenericNpc(n,x,y){
 actorVisuals.shadow(ctx,x,y);
 return window.CRITTERS_NPC_STYLES_HD.draw(ctx,n,x,y,n.sourceMap||'region',performance.now());
}
// Interior and settlement furniture shares the same two-pixel motif scale.
// The name mapping is presentation-only and does not change object IDs.
function hoshinoPropKind(name){
 const n=name.toLowerCase();
 if(/starter selection/.test(n))return 'starter';
 if(/storage access|console|terminal|research|customization/.test(n))return 'console';
 if(/bed/.test(n))return 'bed';
 if(/couch|sofa/.test(n))return 'sofa';
 if(/desk|table/.test(n))return 'table';
 if(/book|shelf/.test(n))return 'shelf';
 if(/wardrobe|cabinet/.test(n))return 'cabinet';
 if(/counter/.test(n))return 'counter';
 if(/bench/.test(n))return 'bench';
 if(/planter|potted plant|community garden/.test(n))return 'plant';
 if(/basket/.test(n))return 'basket';
 if(/lantern/.test(n))return 'lantern';
 if(/tablet|altar|dais/.test(n))return 'tablet';
 if(/display|sculpture/.test(n))return 'display';
 if(/mooring post/.test(n))return 'post';
 if(/board/.test(n))return 'sign';
 if(/wind vane/.test(n))return 'vane';
 return null;
}
function drawHoshinoProp(name,x,y,lightFrame=0){
 const kind=hoshinoPropKind(name),p=(a,b,w,h,c)=>hoshinoPixelBox(x+a,y+b,w,h,c),dark='#665443',wood='#a27b54',light='#d0aa73',stone='#747a73';
 if(!kind)return false;
 if(kind==='sign'){drawHoshinoSign(x,y);return true;}
 if(kind==='bed'){
  p(2,-13,28,44,dark);p(4,-11,24,39,'#dbcfad');p(7,-9,18,10,'#f2e9cf');p(4,3,24,24,'#69928c');p(4,3,24,2,'#a5c2b0');p(4,28,24,2,wood);
 }else if(kind==='sofa'||kind==='bench'){
  p(3,9,26,20,dark);p(5,10,22,7,kind==='sofa'?'#7f9b88':light);p(5,19,22,7,kind==='sofa'?'#a9bda0':wood);p(3,17,4,11,wood);p(25,17,4,11,wood);p(5,29,3,2,dark);p(24,29,3,2,dark);
 }else if(kind==='table'||kind==='counter'){
  p(4,10,24,15,dark);p(5,9,22,11,light);p(6,11,20,2,'#ead1a0');p(7,24,3,6,dark);p(22,24,3,6,dark);
  if(kind==='counter'){p(5,20,22,8,wood);p(8,21,6,5,light);p(17,21,7,5,light);}
 }else if(kind==='shelf'||kind==='cabinet'){
  p(5,-15,22,46,dark);p(7,-13,18,42,wood);
  if(kind==='shelf')for(let row=0;row<4;row++){p(8,-11+row*10,16,8,'#514a40');for(let col=0;col<4;col++)p(9+col*4,-10+row*10,3,7,['#b48a65','#789b87','#d7c391','#7f8297'][(row+col)%4]);}
  else{p(8,-12,7,39,light);p(17,-12,7,39,light);p(13,10,2,3,dark);p(17,10,2,3,dark);}
 }else if(kind==='console'||kind==='starter'||kind==='display'){
  p(4,9,24,21,'#53666a');p(6,10,20,18,'#a3b8ac');p(8,5,16,14,'#43565e');p(10,7,12,10,'#91bdba');p(11,8,6,2,'#cce2ca');p(9,22,14,4,'#667b7c');
  p(10,23,2,2,'#e3c36e');p(14,23,2,2,'#7eae91');if(kind==='starter'){p(10,11,12,3,'#d4bc70');}
 }else if(kind==='plant'){
  p(9,19,14,11,'#98694d');p(7,18,18,4,'#c08a61');p(14,9,4,12,'#436846');p(8,8,8,7,'#709757');p(17,4,7,10,'#84ac6a');p(13,2,6,7,'#5e9256');
 }else if(kind==='basket'){
  p(5,14,22,16,dark);p(7,16,18,12,light);for(let i=0;i<3;i++)p(7,18+i*4,18,1,wood);
  p(9,11,14,5,wood);p(12,8,8,4,dark);
 }else if(kind==='lantern'){
  p(8,25,16,5,stone);p(14,14,4,13,'#535c58');p(9,7,14,9,stone);p(12,9,8,5,'#d7b477');p(7,5,18,4,'#59635b');p(11,2,10,4,stone);
  // Only the light inside the fixed stone housing changes.
  p(13,10,6,3,['#e7ca87','#efd69a','#e9c67d','#efd69a'][lightFrame&3]);p(15,10,2,3,lightFrame===2?'#f6dc9e':'#f7e5b4');
 }else if(kind==='tablet'){
  p(5,26,22,5,'#515950');p(8,6,16,22,stone);p(10,4,12,4,'#a1a497');p(10,9,12,16,'#a5a697');for(let i=0;i<3;i++)p(12,12+i*4,8,1,'#626e64');
 }else if(kind==='post'||kind==='vane'){
  p(8,26,16,4,wood);p(13,6,6,22,dark);p(14,7,2,19,light);p(9,5,14,5,wood);
  if(kind==='vane'){p(4,5,24,2,'#52696c');p(24,2,4,8,'#52696c');}
 }
 return true;
}
// Visible world-space ripple fragments. The cached bank and ground surface never moves.
function hoshinoWaterRipples(x,y,now,still=false){
 const step=still?0:Math.floor(now/180)%24,ox=x*32,oy=y*32,marks=[];
 for(let row=Math.floor(oy/12);row<=Math.floor((oy+31)/12);row++){
  const py=row*12+4;if(py<oy||py>=oy+32)continue;
  const offset=((row%2+2)%2)*12+step;
  for(let col=Math.floor((ox-offset-7)/24);col<=Math.floor((ox+31-offset)/24);col++){
   const start=col*24+offset,end=start+7,a=Math.max(ox,start),b=Math.min(ox+32,end);
   if(a<b)marks.push([a-ox,py-oy,b-a,1]);
  }
 }
 return marks;
}
function drawHoshinoWaterRipples(x,y,sx,sy,now,still=false,target=ctx){
 const shimmer=still?0:Math.floor(now/360)%4;
 target.fillStyle=['rgba(171,221,220,.28)','rgba(171,221,220,.32)','rgba(171,221,220,.35)','rgba(171,221,220,.32)'][shimmer];
 for(const [a,b,w,h] of hoshinoWaterRipples(x,y,now,still))target.fillRect(sx+a,sy+b,w,h);
}
function hoshinoLanternFrame(x,y,now,still=false){
 return still?0:Math.floor((now+(((x*83+y*47)%800)+800)%800)/200)%4;
}
function drawHoshinoElevation(e,restriction,blockedCutter,x,y,neighbors=[],wx=0,wy=0,biome='default'){
 const kind=e?.elevationKind||e?.kind,level=e?.level||0;
 if(level&&kind==='high'){ctx.fillStyle='rgba(240,226,184,'+Math.min(.18,level*.025)+')';ctx.fillRect(x,y,S,S);}
 if(kind==='cliff'||kind==='stairs')drawHoshinoElevationArt(kind,e.direction,x,y,hoshinoElevationJoins(e,neighbors),wx,wy,biome);
 if(restriction==='water'||restriction==='land'||restriction==='boundary'||blockedCutter){
  ctx.fillStyle=blockedCutter?'#375d43':restriction==='water'?'#264d62':'#4a5249';ctx.fillRect(x,y+S*.78,S,S*.22);
 }
}
// Phase 11.17: presentation-only terrain art; authored navigation remains authoritative.
const HOSHINO_GROUND_ART=Object.freeze({
 grass:['grass-plain'],yard:['grass-plain'],forest:['grass-plain'],
 water:['water-01'],beach:['sand-full'],sand:['sand-full'],desert:['sand-full'],
 rice:['rice-gold-01','rice-gold-02'],path:['dirt-path'],road:['cobblestone'],
 bridge:['wood-floor-01'],floor:['floor-1'],stone:['stone-path-full'],
 wood:['wood-floor-01'],plaza:['ceramic-floor-01'],wall:['wall-1'],
 rock:['cliff-high-01','cliff-high-02'],mountain:['cliff-high-01','cliff-high-02'],
 volcanic:['cliff-high-02'],snow:['grass-plain'],swamp:['grass-plain'],
 cavewall:['cliff-high-01'],cavefloor:['ruin-floor-01'],counter:['counter-straight'],door:['wood-floor-01']
});
const HOSHINO_TINT=Object.freeze({forest:'rgba(23,66,38,.43)',mountain:'rgba(78,77,77,.26)',volcanic:'rgba(90,44,38,.53)',snow:'rgba(235,246,250,.86)',swamp:'rgba(47,75,67,.47)',cavewall:'rgba(24,27,39,.44)',cavefloor:'rgba(42,40,43,.26)',desert:'rgba(174,122,62,.22)'});
const HOSHINO_GYM_STYLES=Object.freeze({
 'Grass Gym':['#456e4d','#b9c7a0','#a9d578','gym-floor-moss-stone-01'],
 'Water Gym':['#315c78','#a4c5ce','#65bcdb','gym-floor-stone-01'],
 'Venom Gym':['#635375','#c0b3ca','#a48bc7','gym-floor-moss-stone-01'],
 'Rock Gym':['#806549','#c7af8c','#d3ae6d','gym-floor-stone-01'],
 'Fire Gym':['#713d37','#ba9a83','#ed9862','gym-floor-brick-01'],
 'Ice Gym':['#64859c','#d4e5e7','#b9e5f5','gym-floor-stone-01'],
 'Flying Gym':['#536e70','#c6c7b2','#add6dc','gym-floor-wood-01'],
 'Ghost Gym':['#49495f','#a7a7b3','#a99ecb','gym-floor-stone-01']
});
function hoshinoElevationAsset(e){
 const kind=e?.elevationKind||e?.kind,dir={N:'north',E:'east',S:'south',W:'west'}[e?.direction]||'north';
 return ['cliff','stairs'].includes(kind)?'assets/editor-terrain/'+kind+'-'+dir+'.svg':null;
}
function hoshinoFurnitureAsset(name,inside){
 const n=name.toLowerCase();
 if(/waiting bench/.test(n))return 'assets2/critter-center/critter-center-bench-047.png';
 if(/bench/.test(n))return 'assets/outdoor-scenery/outdoor-bench-2-148.png';
 if(/supply shelf/.test(n))return 'assets2/critter-center/critter-center-supply-shelf-005.png';
 const rules=[
 [/bed/,'assets/residential-furniture/bed-south.png'],[/desk/,'assets/residential-furniture/desk-front.png'],
 [/couch/,'assets/residential-furniture/sofa-front.png'],[/dining table/,'assets/residential-furniture/dining-table-horizontal-a.png'],
 [/map table|table/,'assets/residential-furniture/round-tea-table-a.png'],[/book|storage shelf/,'assets/residential-furniture/bookshelf-front.png'],
 [/wardrobe/,'assets/residential-furniture/wardrobe-front.png'],[/kitchen counter/,'assets/residential-furniture/prep-counter-front.png'],
 [/cabinet|critter storage access/,'assets/low-cabinet.png'],[/research|console|storage terminal|home customization/,'assets/monitor-dna.png'],
 [/starter selection/,'assets2/interactive-animated/laboratory-animated/starter-display-station-idle.png'],
 [/planter|potted plant|community garden/,'assets/plant-terracotta.png'],[/basket/,'assets/residential-furniture/woven-basket.png'],
 [/lantern/,'assets/lantern-stone.png'],[/tablet|altar|dais/,'assets/ruin-inscription.png'],
 [/display|sculpture/,'assets/glass-display.png'],[/mooring post/,'assets/rope-coil.png'],
 [/notice board|survey board/,'assets/direction-sign.png'],[/service counter/,'assets/counter-straight.png']
 ];
 for(const [pattern,asset] of rules)if(pattern.test(n))return asset;
 return null;
}
// Interior assets are bottom anchored to their authored interaction cell.
function drawHoshinoInteriorFurniture(asset,name,x,y){
 const kind=hoshinoPropKind(name),tall=['shelf','cabinet','bed'].includes(kind),height=tall?48:32;
 const im=uploadedArt(asset);if(!im)return false;
 const art=cleanSceneryArt(im,asset),aw=artWidth(art),ah=artHeight(art);if(!(aw>0&&ah>0))return false;
 const scale=Math.min(30/aw,height/ah),w=Math.max(1,Math.round(aw*scale)),h=Math.max(1,Math.round(ah*scale));
 ctx.fillStyle='rgba(49,42,34,.16)';ctx.fillRect(x+4,y+29,24,2);
 ctx.drawImage(art,x+Math.round((32-w)/2),y+30-h,w,h);return true;
}
function hoshinoVisualKind(tile){return typeof tile==='string'?tile:tile?.overlay||(tile?.naturalBorder==='forest'?(tile.terrain==='snow'?'snow':'forest'):tile?.naturalBorder==='cliff'?(['volcanic','snow','rice','desert'].includes(tile.terrain)?tile.terrain:'rock'):tile?.naturalBorder==='pond'?'water':tile?.terrain)||null;}
function hoshinoGroundAsset(kind,x,y){
 const options=HOSHINO_GROUND_ART[kind];if(!options)return null;
 return 'assets/'+options[((Math.imul(x,73856093)^Math.imul(y,19349663))>>>0)%options.length]+'.png';
}
// World-space ground materials. A cached 240px repeating surface uses a lattice
// deliberately independent of the 32px gameplay grid. Never stamp bordered sprites
// on individual ground cells. The texture cache is small and independent of map size.
const HOSHINO_SURFACE_SIZE=240;
// Fallback mirrors the shared environment palette for isolated render tests.
const HOSHINO_SURFACE_COLORS=Object.freeze({
 "grass": [
  "#80ad65",
  "#699651",
  "#a1c77c"
 ],
 "forest": [
  "#426d46",
  "#34563a",
  "#729653"
 ],
 "path": [
  "#d0b487",
  "#b49a70",
  "#e5cca0"
 ],
 "road": [
  "#aaa69a",
  "#89877d",
  "#cbc4b4"
 ],
 "plaza": [
  "#beb8a5",
  "#9d998b",
  "#ddd2ba"
 ],
 "sand": [
  "#dec68d",
  "#c7aa70",
  "#f0d9a4"
 ],
 "desert": [
  "#cba36a",
  "#a98653",
  "#e1bd7b"
 ],
 "snow": [
  "#dce9e8",
  "#b9d2d7",
  "#f4f8f4"
 ],
 "swamp": [
  "#63866b",
  "#496c58",
  "#8ca27b"
 ],
 "rice": [
  "#9bb36b",
  "#78964d",
  "#c4ca83"
 ],
 "rock": [
  "#7c8278",
  "#626c65",
  "#a2a69a"
 ],
 "mountain": [
  "#847f77",
  "#6a6864",
  "#aaa093"
 ],
 "volcanic": [
  "#815548",
  "#593d37",
  "#ad795b"
 ],
 "water": [
  "#468fb2",
  "#347b9d",
  "#88c0cc"
 ],
 "floor": [
  "#b4a58d",
  "#968571",
  "#d6c3a4"
 ],
 "wood": [
  "#b38b60",
  "#8b6847",
  "#d2ac7e"
 ],
 "wall": [
  "#9c9280",
  "#796f60",
  "#b9ad95"
 ],
 "cavefloor": [
  "#827d70",
  "#69665c",
  "#a69b85"
 ],
 "cavewall": [
  "#565650",
  "#3e4442",
  "#78786b"
 ],
 "yard": [
  "#80ad65",
  "#699651",
  "#a1c77c"
 ],
 "stone": [
  "#aaa69a",
  "#89877d",
  "#cbc4b4"
 ],
 "beach": [
  "#dec68d",
  "#c7aa70",
  "#f0d9a4"
 ],
 "bridge": [
  "#b38b60",
  "#8b6847",
  "#d2ac7e"
 ],
 "door": [
  "#b38b60",
  "#8b6847",
  "#d2ac7e"
 ]
});
function hoshinoMaterialPalette(kind){return (typeof window!=='undefined'&&window.CRITTERS_ENVIRONMENT_ART?.materialPalette?.(kind))||HOSHINO_SURFACE_COLORS[hoshinoSurfaceKey(kind)];}
const hoshinoSurfaceCache=new Map();
function hoshinoSurfaceKey(kind){return ({yard:'grass',stone:'road',beach:'sand',bridge:'wood',door:'wood'})[kind]||kind;}
function hoshinoGroundSurface(kind){
 const key=hoshinoSurfaceKey(kind),colors=hoshinoMaterialPalette(key);if(!colors)return null;
 if(hoshinoSurfaceCache.has(key))return hoshinoSurfaceCache.get(key);
 const size=HOSHINO_SURFACE_SIZE,c=document.createElement('canvas');c.width=c.height=size;
 const g=c.getContext('2d');if(!g)return null;
 g.fillStyle=colors[0];g.fillRect(0,0,size,size);
 let seed=1729;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 // Draw each mark across the texture wrap as needed so the repeated surface has no borders.
 const mark=(x,y,w,h,color)=>{g.fillStyle=color;for(const dx of [0,-size])for(const dy of [0,-size]){if(x+dx+w>0&&y+dy+h>0)g.fillRect(x+dx,y+dy,w,h);}};
 if(key==='cavewall'){
  // Irregular mineral faces, not indoor masonry. Wrap every mark so the
  // texture remains seamless across the game grid and cache boundaries.
  for(let row=0;row<12;row++){
   const y=row*20;
   for(let x=0;x<size;){
    const w=Math.min(size-x,16+Math.floor(rand()*25)),offset=row%2?11:0,left=(x+offset)%size;
    const top=(y+Math.floor(rand()*4))%size;
    mark(left,top,w,3,colors[1]);
    mark((left+2)%size,(top+3)%size,Math.max(1,w-5),2,colors[2]);
    mark(left,(top+3)%size,2,11+Math.floor(rand()*5),colors[1]);
    if(w>12){mark((left+5)%size,(top+9)%size,Math.floor(w/3),2,colors[2]);mark((left+w-5)%size,(top+14)%size,3,2,colors[1]);}
    x+=w;
   }
  }
 }else if(['road','plaza','floor','wood','wall'].includes(key)){
  const wood=key==='wood',bw=wood?48:20,bh=wood?8:12;
  // Staggered joints cross game-cell boundaries; no outline surrounds a 32px tile.
  for(let row=0;row<size/bh;row++){
   const offset=row%2?bw/2:0;
   for(let x=0;x<size;x+=bw){
    const left=(x+offset)%size,y=row*bh;
    mark(left,y,bw,bh,colors[0]);mark(left,y,bw,1,colors[1]);mark(left,y,1,bh,colors[1]);
    mark((left+1)%size,y+1,bw-1,1,colors[2]);
    if(rand()>.55)mark((left+3+Math.floor(rand()*(bw-6)))%size,y+3,2,1,colors[2]);
   }
  }
 }else{
  const count=key==='water'?95:key==='grass'?440:key==='forest'?550:key==='path'?380:720;
  for(let i=0;i<count;i++){
   const x=Math.floor(rand()*size),y=Math.floor(rand()*size);
   const w=key==='water'?6+Math.floor(rand()*12):1+Math.floor(rand()*3);
   const h=key==='water'?1:1+Math.floor(rand()*2);
   g.globalAlpha=key==='water'?.23:.26+rand()*.22;
   mark(x,y,w,h,colors[i%2+1]);
  }
  g.globalAlpha=1;
  if(['grass','forest','path'].includes(key)){
   // Sparse clustered material accents on the existing seamless 240px surface.
   for(let i=0;i<95;i++){
    const x=Math.floor(rand()*size),y=Math.floor(rand()*size);g.globalAlpha=.20+rand()*.18;
    if(key==='path'){mark(x,y,3,1,colors[1]);mark((x+1)%size,(y+1)%size,2,1,colors[2]);}
    else{mark(x,y,3,1,colors[1]);mark((x+1)%size,(y+size-2)%size,1,3,colors[2]);mark((x+3)%size,(y+size-1)%size,1,2,colors[2]);}
   }g.globalAlpha=1;
  }
 }
 hoshinoSurfaceCache.set(key,c);return c;
}
function hoshinoSurfaceOffset(x){return ((x%HOSHINO_SURFACE_SIZE)+HOSHINO_SURFACE_SIZE)%HOSHINO_SURFACE_SIZE;}
function drawHoshinoSurface(surface,x,y,sx,sy,target=ctx){
 // Use world coordinates for source sampling, including cells straddling a wrap.
 const a=hoshinoSurfaceOffset(x*S),b=hoshinoSurfaceOffset(y*S),w=Math.min(S,HOSHINO_SURFACE_SIZE-a),h=Math.min(S,HOSHINO_SURFACE_SIZE-b);
 for(const [u,sw,dx] of [[a,w,0],[0,S-w,w]])for(const [v,sh,dy] of [[b,h,0],[0,S-h,h]])if(sw&&sh)target.drawImage(surface,u,v,sw,sh,sx+dx,sy+dy,sw,sh);
}
const HOSHINO_CARDINALS=Object.freeze([[0,-1],[1,0],[0,1],[-1,0]]);
function hoshinoGroundEdges(nav,kind,x,y){
 const key=hoshinoSurfaceKey(kind);
 return HOSHINO_CARDINALS.map(([dx,dy])=>{
  const adjacent=hoshinoVisualKind(nav.tile(x+dx,y+dy));
  return !!adjacent&&hoshinoSurfaceKey(adjacent)!==key&&!(kind==='water'&&['bridge','road','path'].includes(adjacent));
 });
}
// Stepped native-pixel material transitions use the world coordinate along the edge.
// No gradients, rounded tile borders or independently restarted edge stamps.
function hoshinoEdgeBand(target,side,x,y,sx,sy,colors){
 for(let t=0;t<32;t+=4){
  const along=(side===0||side===2?x:y)*32+t;
  const phase=((Math.floor(along/4)%8)+8)%8,depth=[2,2,3,3,4,3,3,2][phase];
  for(let j=0;j<depth;j++){
   target.fillStyle=colors[Math.min(j,colors.length-1)];
   if(side===0)target.fillRect(sx+t,sy+j,4,1);
   else if(side===1)target.fillRect(sx+31-j,sy+t,1,4);
   else if(side===2)target.fillRect(sx+t,sy+31-j,4,1);
   else target.fillRect(sx+j,sy+t,1,4);
  }
 }
}
function hoshinoWaterBankPalette(kind){
 if(['sand','beach','desert'].includes(kind))return ['#e2d1a1','#a8d2c9','#71b7bf','#559ab4'];
 if(['rock','mountain','volcanic','cavewall'].includes(kind))return ['#748b8b','#9abebc','#579aaf','#3e83a5'];
 if(['wood','plaza','stone','wall'].includes(kind))return ['#6b858a','#a3c9c7','#67a9b9','#468cab'];
 if(kind==='snow')return ['#e4eeee','#b3d7d9','#7cb9cc','#539ab8'];
 return ['#809e79','#a1c8ae','#6daeb2','#4c91b0'];
}
function drawHoshinoWaterfall(target,sx,sy,wx,wy,side,now,still=false){
 const phase=still?0:Math.floor(now/120)%8;
 const mark=(u,v,w,h,c)=>{target.fillStyle=c;if(side===0)target.fillRect(sx+u,sy+v,w,h);else if(side===2)target.fillRect(sx+u,sy+32-v-h,w,h);else if(side===1)target.fillRect(sx+32-v-h,sy+u,h,w);else target.fillRect(sx+v,sy+u,h,w);};
 mark(8,0,16,14,'#659fb8');mark(10,0,12,13,'#9fd1d9');
 for(let u=10;u<22;u+=4){const v=((phase+u+wx+wy)%8+8)%8;mark(u,v,2,6,'#e1efeb');}
 mark(5,13,22,2,'#8fc5cc');mark(8,15,16,2,'#d2e7e4');mark(12,18,8,1,'#a4d5d9');
}
function drawHoshinoPathVerge(nav,x,y,sx,sy,target,kind='path'){
 const art=window.CRITTERS_ENVIRONMENT_ART;
 art.drawVerge(target,kind,x,y,sx,sy,(dx,dy)=>hoshinoVisualKind(nav.tile(x+dx,y+dy)));
}
function drawHoshinoBridgeEdges(nav,x,y,sx,sy,target){
 // Low deck edging, not a rail or a new collision boundary. Approaches and
 // junctions remain open; only edges directly adjacent to water are dressed.
 for(let i=0;i<4;i++){
  const [dx,dy]=HOSHINO_CARDINALS[i];if(hoshinoVisualKind(nav.tile(x+dx,y+dy))!=='water')continue;
  const horizontal=i===0||i===2,px=sx+(i===1?29:0),py=sy+(i===2?29:0);
  target.fillStyle='#72543c';target.fillRect(px,py,horizontal?32:3,horizontal?3:32);
  target.fillStyle='#d0ac79';target.fillRect(px+(i===1?0:i===3?2:0),py+(i===2?0:i===0?2:0),horizontal?32:1,horizontal?1:32);
 }
}
function drawHoshinoGround(nav,kind,x,y,sx,sy,colors,gymName='',target=ctx){
 const gym=HOSHINO_GYM_STYLES[gymName],surface=hoshinoGroundSurface(kind);let pending=false;
 target.fillStyle=hoshinoMaterialPalette(kind)?.[0]||colors[kind]||'#87977b';target.fillRect(sx,sy,S,S);
 if(surface)drawHoshinoSurface(surface,x,y,sx,sy,target);
 else{
  const asset=hoshinoGroundAsset(kind,x,y),im=asset&&uploadedArt(asset);
  if(im)target.drawImage(im,sx,sy,S,S);else if(asset&&!failedUploadedArt.has(asset))pending=true;
 }
 if(gym&&kind==='floor'){target.fillStyle=gym[0]+'18';target.fillRect(sx,sy,S,S);}
 if(gymName&&['floor','wood','plaza','stone'].includes(kind))for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const adjacent=hoshinoVisualKind(nav.tile(x+dx,y+dy));if(adjacent!=='wall')continue;target.fillStyle='rgba(65,53,43,.16)';target.fillRect(sx+(dx===1?29:0),sy+(dy===1?29:0),dx?3:32,dy?3:32);}
 if(gym&&kind==='wall'){target.fillStyle=gym[0];target.fillRect(sx,sy,S,S*.16);target.fillStyle=gym[2];target.fillRect(sx,sy+S*.16,S,2);}
 // Shared surface keys never receive internal borders.
 if(kind==='water'){
  const edges=hoshinoGroundEdges(nav,kind,x,y);
  for(let i=0;i<4;i++)if(edges[i]){const [dx,dy]=HOSHINO_CARDINALS[i];hoshinoEdgeBand(target,i,x,y,sx,sy,hoshinoWaterBankPalette(hoshinoVisualKind(nav.tile(x+dx,y+dy))));}
 }
 if(['path','road','stone','plaza'].includes(kind))drawHoshinoPathVerge(nav,x,y,sx,sy,target,kind);
 if(kind==='bridge')drawHoshinoBridgeEdges(nav,x,y,sx,sy,target);
 return pending;
}
// Rasterize at native world-pixel resolution, then scale the entire terrain as
// one image. Independent scaled tile edges cannot leave fractional-pixel gaps.
// Approved settlement collision boundaries need natural visual materials,
// not a repeated debugging stripe on each restricted tile. Navigation is unchanged.
function hoshinoSettlementRestrictionKind(detail,tile,x,y){
 const kind=hoshinoVisualKind(tile);
 if(!detail?.approvedLayout||kind==='bridge'||!kind)return kind;
 const restriction=detail.restrictions?.[x+','+y];
 if(!['land','water','boundary'].includes(restriction))return kind;
 if(['forest','rock','mountain','volcanic','wall','cavewall','water'].includes(kind))return kind;
 if(restriction==='water')return 'water';
 return detail.settlementTheme==='alpine'||detail.settlementTheme==='quarry'||detail.settlementTheme==='championship'||detail.settlementTheme==='memorial'||detail.settlementTheme==='thermal'?'rock':'forest';
}
function hoshinoProjectedVisualTile(r,sample){
 if(!sample?.tile)return null;
 const q=sample.position;if(!q||q.map==='region')return sample.tile;
 const detail=r.nav.mapDetail(q.map),townArt=typeof window!=='undefined'?window.CRITTERS_TOWN_ART:null;
 return townArt?.groundMaterial(detail,q.x,q.y)||hoshinoSettlementRestrictionKind(detail,sample.tile,q.x,q.y);
}
function hoshinoOutdoorTile(r,p,x,y){
 return p.map==='outdoor'?r.surface.sample(x,y)?.tile||null:r.nav.tile(x,y);
}
// Convert only visible charts to render coordinates; logic, patrols and saves
// retain their original chart-local coordinate system.
function hoshinoRenderView(r,p,ox,oy,vw,vh){
 const {nav,surface,population}=r,outdoor=!!surface?.project(p);
 const maps=outdoor?['region',...surface.visible(Math.floor(ox/S)-4,Math.floor(oy/S)-4,Math.ceil(vw/S)+9,Math.ceil(vh/S)+9).map(c=>c.id)]:[p.map];
 const project=(map,o)=>{
  const q=outdoor?surface.project({map,x:o.x,y:o.y}):o;
  return {...o,x:q.x,y:q.y,sourceMap:map,localX:o.x,localY:o.y,source:o};
 };
 const sample=(x,y)=>outdoor?surface.sample(x,y):{position:{map:p.map,x,y},tile:nav.tile(x,y)};
 const gather=fn=>maps.flatMap(map=>fn(map).map(o=>project(map,o)));
 return {outdoor,sample,
  endpoints:gather(map=>nav.endpoints(map)).filter(e=>e.kind!=='settlement'),
  places:gather(map=>nav.mapDetail(map)?.places||[]),
  furniture:gather(map=>(nav.mapDetail(map)?.interactive||[]).filter(o=>o.type==='furniture')),
  props:gather(map=>population.props(map)),
  actors:gather(map=>population.actors(map))};
}
function drawHoshinoGroundLayer(r,p,ox,oy,vw,vh,colors,gymName){
 const left=Math.floor(ox/S),top=Math.floor(oy/S),right=Math.ceil((ox+vw)/S),bottom=Math.ceil((oy+vh)/S);
 let layer=r.groundLayer;
 if(!layer||layer.map!==p.map||layer.gymName!==gymName||left<layer.left||top<layer.top||right>layer.right||bottom>layer.bottom||layer.pending){
  const canvas=layer?.canvas||document.createElement('canvas'),margin=2;
  layer={canvas,map:p.map,gymName,left:left-margin,top:top-margin,right:right+margin,bottom:bottom+margin,pending:false};
  canvas.width=(layer.right-layer.left)*S;canvas.height=(layer.bottom-layer.top)*S;
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
  g.fillStyle='#263d3c';g.fillRect(0,0,canvas.width,canvas.height);
  const visualNav={tile:(a,b)=>{
   const sample=p.map==='outdoor'?r.surface.sample(a,b):null;
   if(!sample)return hoshinoOutdoorTile(r,p,a,b);
   return hoshinoProjectedVisualTile(r,sample);
  }};
  for(let y=layer.top;y<layer.bottom;y++)for(let x=layer.left;x<layer.right;x++){
   const tile=visualNav.tile(x,y),kind=hoshinoVisualKind(tile);if(!kind)continue;
   layer.pending=drawHoshinoGround(visualNav,kind,x,y,(x-layer.left)*S,(y-layer.top)*S,colors,gymName,g)||layer.pending;
  }
  r.groundLayer=layer;
 }
 ctx.drawImage(layer.canvas,layer.left*S-ox,layer.top*S-oy);
}
function drawHoshinoLight(inside,w,h){
 const p=window.CRITTERS_ENVIRONMENT_ART.lightPalette(worldPhase(),inside,skyDarkness());
 for(const color of [p.warm,p.shade])if(color){ctx.fillStyle=color;ctx.fillRect(0,0,w,h);}
}
// A planner stair represents a 25x25-tile elevation transition. Only its
// actual legal height-change edges receive treads; the plateau stays ground.
function hoshinoRegionalStairArt(tile,neighbors,terrain,cap){
 if(tile?.elevationKind!=='stairs')return tile;
 const dirs=['N','E','S','W'];
 for(let i=0;i<4;i++){
  const other=neighbors[i],[dx,dy]=HOSHINO_CARDINALS[i];
  if(!other||!Number.isInteger(other.cellX)||Math.abs((other.level||0)-(tile.level||0))!==1)continue;
  if(!terrain.passable(tile,cap)||!terrain.passable(other,cap)||!terrain.elevationStep(tile,other,dx,dy))continue;
  return {...tile,direction:other.level>tile.level?dirs[i]:dirs[(i+2)%4]};
 }
 return {...tile,elevationKind:'high'};
}
// Original settlement landscaping; never encounter grass or new collision.
function drawHoshinoSettlementDetail(theme,kind,sx,sy,h){
 const p=hoshinoPixelBox;
 if(kind==='rice'&&['rice-basin','wind-garden'].includes(theme)){
  for(const y of [9,23]){p(sx+2,sy+y+4,28,1,'#6d927b');for(const x of [6,16,26]){p(sx+x,sy+y-5,2,8,'#496e3d');p(sx+x-2,sy+y-3,2,5,'#9cb96a');p(sx+x+2,sy+y-2,2,4,'#b9ca77');}}return true;
 }
 if(kind==='yard'&&h%3===0){
  const flowers=window.CRITTERS_ENVIRONMENT_ART.themeAccent(theme);
  for(const [x,y] of [[7,10],[20,22]]){p(sx+x,sy+y,2,6,'#527b42');p(sx+x-2,sy+y+3,5,2,'#789650');p(sx+x-2,sy+y-2,6,4,flowers);p(sx+x,sy+y-1,2,2,'#e4cf88');}return true;
 }
 if(kind==='swamp'&&theme==='wetland'&&h%3===0){for(const [x,y] of [[6,15],[18,25],[25,10]]){p(sx+x,sy+y-7,2,7,'#769359');p(sx+x-2,sy+y-5,2,4,'#a5b16f');p(sx+x,sy+y-9,2,3,'#695640');}return true;}
 if(kind==='snow'&&theme==='alpine'&&h%5===0){p(sx+7,sy+20,15,3,'#c0d3d3');p(sx+9,sy+18,12,2,'#f3f7f5');return true;}
 if(kind==='plaza'&&['quarry','memorial','championship','harbor','garden-market'].includes(theme)&&h%7===0){p(sx+12,sy+13,8,2,'#a59a84');p(sx+15,sy+10,2,8,'#cfc3ab');return true;}
 return false;
}
function drawHoshino(){
 const {nav,blueprint,terrain}=hoshinoRuntime,p=nav.position(),detail=nav.detail(),cap=hoshinoCapabilities();
 const inside=detail?.kind==='interior'||p.map.startsWith('interior:'),gymName=inside?nav.mapName():'';
 const v=hoshinoVisualPosition(hoshinoRuntime,p);
 // Use the same rendered transform for input hit testing; retain fractional world movement.
 const camera=worldCamera.centered(C.width,C.height,v.x,v.y),{zoom,vw,vh,ox,oy}=camera;
 lastHoshinoCamera={...camera,owner:hoshinoRuntime,map:p.map};
 const colors={grass:'#78a568',forest:'#375d43',water:'#438db5',beach:'#d7c18c',mountain:'#827d75',rock:'#777b75',volcanic:'#79564a',desert:'#c8a76e',snow:'#e1eaf0',rice:'#8ba76a',swamp:'#617c69',path:'#bdab83',bridge:'#a88b61',wall:'#555b59',cavewall:'#474b50',floor:'#89857a',stone:'#96978c',wood:'#ae875f',road:'#c7b69a',yard:'#85a96b',plaza:'#c4c4af',sand:'#d7c18c',cavefloor:'#827e70',counter:'#795d43',door:'#b69565'};
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#263d3c';ctx.fillRect(0,0,C.width,C.height);ctx.setTransform(zoom,0,0,zoom,0,0);ctx.imageSmoothingEnabled=false;
 const view=hoshinoRenderView(hoshinoRuntime,p,ox,oy,vw,vh);
 drawHoshinoGroundLayer(hoshinoRuntime,hoshinoMotionPoint(hoshinoRuntime,p),ox,oy,vw,vh,colors,gymName);
 const ambientNow=performance.now(),ambientStill=reducedWorldMotion(),ambientArt=window.CRITTERS_ENVIRONMENT_ART,ambientDark=skyDarkness()>.25;
 const grassContact=hoshinoGrassMotion(hoshinoRuntime,v,ambientNow,ambientStill);
 for(let y=Math.floor(oy/S);y<Math.ceil((oy+vh)/S);y++)for(let x=Math.floor(ox/S);x<Math.ceil((ox+vw)/S);x++){
  const sample=view.sample(x,y),t=sample?.tile;if(!t)continue;const kind=typeof t==='string'?t:t.overlay||t.terrain;
  if(hoshinoVisualKind(hoshinoProjectedVisualTile(hoshinoRuntime,sample))==='water'){
   drawHoshinoWaterRipples(x,y,x*S-ox,y*S-oy,ambientNow,ambientStill);
   // Only existing explicitly authored waterfall tiles receive cascading art.
   if(t.waterfall===true||t.waterfallDirection){const side=['N','E','S','W'].indexOf(t.waterfallDirection||'N');if(side>=0)drawHoshinoWaterfall(ctx,x*S-ox,y*S-oy,x,y,side,ambientNow,ambientStill);}
  }
  const q=sample.position,local=nav.mapDetail(q.map),regional=typeof t==='object',k=q.x+','+q.y,e=regional?t:local?.elevation?.[k],restriction=regional?(t.bridge?null:t.restriction):t==='bridge'?null:local?.restrictions?.[k];
  if(!inside&&!ambientStill&&!restriction&&!t.overlay&&!t.naturalBorder&&!t.elevationKind&&!local?.elevation?.[k])ambientArt.drawAmbient(ctx,x*S-ox,y*S-oy,kind,x,y,ambientNow,ambientStill,ambientDark);
  const elevationKind=hoshinoElevationKind(e);
  if(elevationKind==='stairs'||elevationKind==='cliff'||((e?.level||restriction||t.cutter)&&!t.overlay)){
   const neighbors=elevationKind==='stairs'||elevationKind==='cliff'?HOSHINO_CARDINALS.map(([dx,dy])=>{
    const adjacent=view.sample(x+dx,y+dy);if(!adjacent?.tile)return null;
    if(typeof adjacent.tile==='object')return adjacent.tile;
    const a=adjacent.position;return nav.mapDetail(a.map)?.elevation?.[a.x+','+a.y]||null;
   }):[];
   const art=regional&&elevationKind==='stairs'?hoshinoRegionalStairArt(t,neighbors,terrain,cap):e;
   const artNeighbors=regional&&elevationKind==='stairs'?neighbors.map((n,i)=>{
    if(n?.elevationKind!=='stairs')return n;
    const [dx,dy]=HOSHINO_CARDINALS[i],around=HOSHINO_CARDINALS.map(([ax,ay])=>view.sample(x+dx+ax,y+dy+ay)?.tile);
    return hoshinoRegionalStairArt(n,around,terrain,cap);
   }):neighbors;
   const naturalRestriction=local?.approvedLayout&&['land','water','boundary'].includes(restriction)&&!['stairs','cliff'].includes(elevationKind);
   drawHoshinoElevation(art,naturalRestriction||t.overlay&&elevationKind!=='cliff'?null:restriction,!!t.cutter&&!t.overlay&&!terrain.meets('Vegetation cutter learned',cap),x*S-ox,y*S-oy,artNeighbors,x,y,typeof t==='object'?t.terrain:local?.settlementTheme==='alpine'?'snow':local?.settlementTheme==='thermal'?'volcanic':local?.settlementTheme==='quarry'?'rock':kind);
   // Restricted water keeps a visible boundary only along the exposed edge,
   // never across the interior of a contiguous blocked canal or pool.
   if(naturalRestriction&&hoshinoSettlementRestrictionKind(local,t,q.x,q.y)==='water'){
    for(let side=0;side<4;side++){
     const [dx,dy]=HOSHINO_CARDINALS[side],neighbor=view.sample(x+dx,y+dy);
     const np=neighbor?.position,nd=np&&nav.mapDetail(np.map),nr=np&&nd?.restrictions?.[np.x+','+np.y];
     if(np?.map===q.map&&['land','water','boundary'].includes(nr)&&hoshinoSettlementRestrictionKind(nd,neighbor.tile,np.x,np.y)==='water')continue;
     hoshinoEdgeBand(ctx,side,x,y,x*S-ox,y*S-oy,['#264d62','#36758e','#4c91b0']);
    }
   }
  }
  if(local?.gates.some(g=>g.x===q.x&&g.y===q.y&&!hoshinoRuntime.terrain.meets(g.requirement,cap))){ctx.fillStyle='#6c777d';ctx.fillRect(x*S-ox,y*S-oy+S*.35,S,S*.3);ctx.fillStyle='#d0ac62';ctx.fillRect(x*S-ox+S*.4,y*S-oy+S*.24,S*.2,S*.5);}
  const gym=currentHoshinoGym();if(gym&&!hoshinoGymOpen(gym)&&y===detail.hoshinoGym.sealY&&['floor','yard','plaza','stone','wood'].includes(kind)&&!detail.restrictions[x+','+y]){ctx.fillStyle='#5d6664';ctx.fillRect(x*S-ox,y*S-oy+S*.45,S+1,S*.2);ctx.fillStyle='#c5a56b';ctx.fillRect(x*S-ox+S*.44,y*S-oy+S*.28,S*.12,S*.54);}
 }
 const {endpoints,props,places}=view,depth=[],propTiles=new Set([...props,...view.furniture].map(o=>o.x+','+o.y)),actorTiles=new Map(view.actors.map(o=>[o.x+','+o.y,o.id]));
 const entranceBuffer=new Set();for(const e of endpoints){entranceBuffer.add(e.x+','+e.y);for(const [dx,dy] of HOSHINO_CARDINALS)entranceBuffer.add((e.x+dx)+','+(e.y+dy));}
 const occupiedLots=new Set();for(const b of places)for(let ly=b.y;ly<b.y+b.h;ly++)for(let lx=b.x;lx<b.x+b.w;lx++)occupiedLots.add(lx+','+ly);
 // Stable, sparse biome decoration; tall objects only on obstructed terrain.
 // Render the visible area only and preserve the authored walkable network.
 const seed=window.CRITTERS_HOSHINO_POPULATION.hash(view.outdoor?'outdoor':p.map);
 const decoration=(x,y)=>{let h=Math.imul(x+seed,374761393)^Math.imul(y+17,668265263);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;};
 for(let y=Math.floor(oy/S)-1;y<Math.ceil((oy+vh)/S)+4;y++)for(let x=Math.floor(ox/S)-1;x<Math.ceil((ox+vw)/S)+1;x++){
  const sample=view.sample(x,y),t=sample?.tile;if(!t||typeof t==='object'&&t.overlay)continue;
  const q=sample.position,local=nav.mapDetail(q.map),k=q.x+','+q.y;
  const kind=local?.approvedLayout?hoshinoSettlementRestrictionKind(local,t,q.x,q.y):typeof t==='string'?t:t.terrain,h=decoration(x,y);
  if(t.ledgeDirection){drawHoshinoLedge(x*S-ox,y*S-oy,t.ledgeDirection,h,x,y,kind);continue;}
  if(t.naturalBorder==='forest'){
   if(!nav.valid(q,cap)&&!propTiles.has(x+','+y)&&!actorTiles.has(x+','+y)&&!endpoints.some(e=>e.x===x&&e.y===y)){
    const art=window.CRITTERS_ENVIRONMENT_ART,neighbors=HOSHINO_CARDINALS.map(([dx,dy])=>view.sample(x+dx,y+dy)?.tile?.naturalBorder==='forest'),plan=art.forestPlan(x,y,neighbors,local?.settlementTheme,t.terrain);
    if(plan.understory)art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,t.terrain);
    if(plan.tree)depth.push({y:y+1,draw:()=>{if(art.drawTree(ctx,uploadedArt,plan,x*S-ox,y*S-oy,window.CRITTERS_TOWN_ART))return;return t.terrain==='snow'?drawHoshinoSnowPine(x*S-ox-8,y*S-oy,h):drawHoshinoTree(x*S-ox-8,y*S-oy,h);}});
   }continue;
  }
  if(t.naturalBorder==='pond'){
   // Render reeds along exposed wetland edges; water material is drawn by
   // the shared ground layer. Pools stay blocked, not swim encounter habitat.
   const sx=x*S-ox,sy=y*S-oy;
   for(const [dx,dy] of HOSHINO_CARDINALS){
    if(view.sample(x+dx,y+dy)?.tile?.naturalBorder==='pond')continue;
    const px=sx+(dx<0?3:dx>0?S-4:8+h%16),py=sy+(dy<0?8:dy>0?S-4:8+(h>>>4)%16);
    ctx.fillStyle='#77905b';ctx.fillRect(px-1,py-6,2,7);
    ctx.fillStyle='#a3ad72';ctx.fillRect(px+1,py-4,1,5);
    ctx.fillStyle='#67563b';ctx.fillRect(px-1,py-8,2,3);
   }
   continue;
  }
  if(t.naturalBorder==='reef'){
   const sx=x*S-ox,sy=y*S-oy,p=hoshinoPixelBox;
   const neighbors=HOSHINO_CARDINALS.map(([dx,dy])=>view.sample(x+dx,y+dy)?.tile?.naturalBorder==='reef');
   // Shallow submerged shelves have a continuous silhouette and exposed
   // pale foam edges. Their solid collision covers the same tile footprint.
   p(sx,sy,32,32,'#397a86');p(sx+2,sy+2,28,28,'#588e8a');
   for(let i=0;i<4;i++)if(!neighbors[i]){
    const [dx,dy]=HOSHINO_CARDINALS[i],horizontal=dy!==0;
    const px=sx+(dx>0?27:0),py=sy+(dy>0?27:0);
    p(px,py,horizontal?32:5,horizontal?5:32,'#a6cebc');
    p(px+(dx<0?1:0),py+(dy<0?1:0),horizontal?32:2,horizontal?2:32,'#d1e1cd');
   }
   for(let j=0;j<3;j++){const u=4+((h>>>(j*5))%19),v=5+((h>>>(j*7+3))%19);p(sx+u,sy+v,7,4,'#416e70');p(sx+u+1,sy+v,5,2,'#83aaa0');}
   continue;
  }
  if(t.naturalBorder==='cliff'){
   const neighbors=HOSHINO_CARDINALS.map(([dx,dy])=>view.sample(x+dx,y+dy)?.tile?.naturalBorder==='cliff');
   drawHoshinoNaturalCliff(x*S-ox,y*S-oy,neighbors,kind,h,x,y);continue;
  }
  if(hoshinoTallGrassTile(t,local,q.x,q.y)&&!endpoints.some(e=>e.x===x&&e.y===y)&&!propTiles.has(x+','+y)&&!places.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)){
   const restriction=typeof t==='object'?t.restriction:local?.restrictions?.[k],e=typeof t==='object'?t:local?.elevation?.[k];
   if(!restriction&&!(typeof t==='object'?t.elevationKind==='cliff':e?.kind==='cliff')&&nav.valid(q,cap,actorTiles.get(x+','+y))){
    const sx=x*S-ox,sy=y*S-oy;
    const cold=t.terrain==='snow'||t.alpineTrail===true,dry=/^ancient/.test(t.routeDesign||'');
    const grassEffect=grassContact(x,y),sway=ambientArt.windFrame(x,y,ambientNow,ambientStill);
    drawHoshinoTallGrass(x,y,sx,sy,false,cold,dry,grassEffect,sway);
    // The foreground sits just after the player/actor depth at this tile.
    depth.push({y:y+1.01,draw:()=>drawHoshinoTallGrass(x,y,sx,sy,true,cold,dry,grassEffect,sway)});continue;
   }
  }
  if(entranceBuffer.has(x+','+y))continue;
  if(places.some(b=>(b.interior||b.type==='gym'||b.name==='Player home')&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h))continue;
  if(propTiles.has(x+','+y))continue;
  // Original wind-shaped sand ripples; cosmetic only, no added habitat.
  if(kind==='desert'&&typeof t==='object'&&/^(desert|summit|ancient)/.test(t.routeDesign||'')&&h%4===0){
   const sx=x*S-ox,sy=y*S-oy,p=hoshinoPixelBox;
   const u=3+h%6,v=9+(h>>>5)%9;
   p(sx+u,sy+v,17,2,'#b79765');p(sx+u+3,sy+v-2,11,2,'#e0bd82');
   p(sx+u+1,sy+v+2,15,1,'#c2a06b');
   continue;
  }
  // Low reeds and dune ripple accents on the optional sanctuary routes.
  // These are cosmetic only; encounter grass is drawn by the shared mask above.
  if(typeof t==='object'&&!t.naturalBorder&&!t.overlay&&kind==='swamp'&&/^sanctuary/.test(t.routeDesign||'')&&h%5===0){
   const sx=x*S-ox,sy=y*S-oy,p=hoshinoPixelBox;
   for(const [dx,dy] of [[6,17],[17,23],[24,12]]){
    p(sx+dx,sy+dy-6,2,7,'#547657');p(sx+dx-2,sy+dy-4,2,4,'#87965b');p(sx+dx+2,sy+dy-2,2,3,'#a7ae74');
   }
   continue;
  }
  if(typeof t==='object'&&!t.naturalBorder&&!t.overlay&&kind==='beach'&&/^(island|western)/.test(t.routeDesign||'')&&h%5===0){
   const sx=x*S-ox,sy=y*S-oy,p=hoshinoPixelBox,u=4+h%7,v=10+(h>>>5)%10;
   p(sx+u,sy+v,14,2,'#c4a97c');p(sx+u+3,sy+v-2,10,1,'#f1d8a5');
   continue;
  }
  // Original planted rows inside the basin fields, not encounter grass.
  if(kind==='rice'&&typeof t==='object'&&/^(paddy|field|kazehara)/.test(t.routeDesign||'')){
   const sx=x*S-ox,sy=y*S-oy,p=hoshinoPixelBox;
   for(const dy of [8,22]){
    p(sx+2,sy+dy+4,28,2,'#74967a');
    for(const dx of [5,15,25]){
     const lean=(h+dx+dy)%2?1:-1;
     p(sx+dx-2,sy+dy,5,3,'#67824a');
     p(sx+dx,sy+dy-5,2,8,'#4c7942');
     p(sx+dx+lean*2,sy+dy-4,2,5,'#a3bb64');
    }
   }
   continue;
  }
  const theme=local?.settlementTheme;
  // Use existing authored garden/market landmark footprints as low, walkable
  // artwork. Do not place a stall, hedge or greenhouse across a live path.
  if(local?.approvedLayout&&theme==='garden-market'&&!actorTiles.has(x+','+y)&&!local.restrictions?.[k]&&!local.elevation?.[k]){
   const landmark=local.places.find(b=>b.type==='landmark'&&q.x>=b.x&&q.x<b.x+b.w&&q.y>=b.y&&q.y<b.y+b.h);
   if(landmark){
    const sx=x*S-ox,sy=y*S-oy,p=hoshinoPixelBox;
    if(landmark.name==='Botanical garden'){
     if((q.x-landmark.x)%2===0){p(sx+3,sy+5,26,22,'#759052');for(const v of [8,18])for(const u of [6,14,22]){p(sx+u,sy+v,4,5,'#507a45');p(sx+u-1,sy+v-2,6,3,((u+v)%3===0?'#e9d6a1':'#dba4bb'));}}
     else p(sx+3,sy+14,26,2,'#a6b581');
    }else if(landmark.name==='Open-air market'){
     p(sx+2,sy+2,28,2,'#b8a385');p(sx+2,sy+28,28,2,'#b8a385');p(sx+12,sy+12,8,8,'#d7bf93');
    }
    continue;
   }
  }
  if(local?.approvedLayout&&theme&&!local.restrictions?.[k]&&!local.elevation?.[k]&&!actorTiles.has(x+','+y)){
   const neighbor=(dx,dy)=>{const a=view.sample(x+dx,y+dy)?.tile;return typeof a==='string'?a:a?.overlay||a?.terrain;};
   if(drawHoshinoApprovedGround(theme,kind,q.x,q.y,x*S-ox,y*S-oy,neighbor))continue;
  }
  if(local?.approvedLayout&&theme&&!local.elevation?.[k]&&!actorTiles.has(x+','+y)&&['forest','rock'].includes(kind)&&!nav.valid(q,cap)){
   const asset=hoshinoApprovedSceneryAsset(theme,kind,h);
   if(asset&&drawUploadedFit(asset,x*S-ox,y*S-oy,S,S))continue;
  }
  if(local?.approvedLayout&&theme&&['rock','mountain','volcanic'].includes(kind)&&h%13===0&&!nav.valid(q,cap)&&!local.elevation?.[k]&&drawHoshinoApprovedSolid(theme,x*S-ox,y*S-oy))continue;
  if(theme&&drawHoshinoSettlementDetail(theme,kind,x*S-ox,y*S-oy,h))continue;
  // Low cosmetic details never replace authored encounters, scenery or interaction cells.
  if(!inside&&!actorTiles.has(x+','+y)&&!occupiedLots.has(x+','+y)){
   const art=window.CRITTERS_ENVIRONMENT_ART;
   const plan=art.detailPlan(x,y,kind,theme,{
    reserved:!!local?.gates?.some(g=>g.x===q.x&&g.y===q.y)||propTiles.has(x+','+y),
    encounter:hoshinoTallGrassTile(t,local,q.x,q.y)||!!t.encounter,
    elevation:!!(t.elevationKind||t.level||local?.elevation?.[k]),
    restricted:!!(t.restriction||local?.restrictions?.[k]||t.cutter),
    overlay:!!t.overlay,
    verge:HOSHINO_CARDINALS.some(([dx,dy])=>['path','road','stone','plaza'].includes(hoshinoVisualKind(view.sample(x+dx,y+dy)?.tile)))
   });
   if(art.drawDetail(ctx,x*S-ox,y*S-oy,plan,art.windFrame(x,y,ambientNow,ambientStill)))continue;
  }
  if(kind==='rock'&&local?.settlementBoundaryCells?.includes(k)){
   const neighbors=HOSHINO_CARDINALS.map(([dx,dy])=>{const a=view.sample(x+dx,y+dy);return !!a&&hoshinoVisualKind(a.tile)==='rock';});
   drawHoshinoNaturalCliff(x*S-ox,y*S-oy,neighbors,local.settlementTheme==='alpine'?'snow':local.settlementTheme==='thermal'?'volcanic':'rock',h,x,y);continue;
  }
  if(kind==='forest'&&!actorTiles.has(x+','+y)&&!nav.valid(q,cap)){
   const art=window.CRITTERS_ENVIRONMENT_ART,neighbors=HOSHINO_CARDINALS.map(([dx,dy])=>{const adj=view.sample(x+dx,y+dy);if(!adj?.tile)return false;const ap=adj.position,ad=nav.mapDetail(ap.map);return hoshinoSettlementRestrictionKind(ad,adj.tile,ap.x,ap.y)==='forest';}),biome=typeof t==='object'?t.terrain:theme==='alpine'?'snow':'grass',plan=art.forestPlan(x,y,neighbors,theme,biome);
   if(plan.understory)art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,biome);
   if(plan.tree)depth.push({y:y+1,draw:()=>{if(art.drawTree(ctx,uploadedArt,plan,x*S-ox,y*S-oy,window.CRITTERS_TOWN_ART))return;return biome==='snow'?drawHoshinoSnowPine(x*S-ox-8,y*S-oy,h):drawHoshinoTree(x*S-ox-8,y*S-oy,h);}});
  }
  else if(['rock','mountain','volcanic'].includes(kind)&&(kind==='rock'&&local?.kind==='interior'||h%17===0)&&!nav.valid(q,cap))depth.push({y:y+1,draw:()=>drawHoshinoRock(x*S-ox,y*S-oy,h)});
  else if(['grass','yard','rice','swamp'].includes(kind)&&h%23===0)drawHoshinoGroundTuft(x*S-ox,y*S-oy,h,h%3===0);
 }
 const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 const visible=(x,y,w,h)=>x+w>=0&&y+h>=0&&x<=vw&&y<=vh;
 for(const b of places){
  if(!(b.interior||b.type==='gym'||b.name==='Player home'))continue;
  const x=b.x*S-ox,y=b.y*S-oy,w=b.w*S,h=b.h*S;if(!visible(x,y-24,w,h+56))continue;
  const entrance=endpoints.find(q=>q.kind==='building'&&q.name===b.name&&q.x>=b.x&&q.x<b.x+b.w&&q.y>=b.y&&q.y<=b.y+b.h);
  const door=entrance?{x:entrance.x*S-ox,y:entrance.y*S-oy,frame:hoshinoFacadeDoorFrame(entrance.sourceMap,entrance.localX,entrance.localY)}:null;
  depth.push({y:Math.max(b.y+b.h,entrance?entrance.y+1:0),draw:()=>drawHoshinoFacade(b,x,y,w,h,door)});
 }
 for(const o of view.furniture){
  if(o.type!=='furniture')continue;const x=o.x*S-ox,y=o.y*S-oy;if(!visible(x,y-24,S,S+24))continue;
  const asset=hoshinoFurnitureAsset(o.name,inside);
  depth.push({y:o.y+1,draw:()=>{if(!(inside&&asset&&drawHoshinoInteriorFurniture(asset,o.name,x,y))&&!drawHoshinoProp(o.name,x,y,hoshinoLanternFrame(o.x,o.y,ambientNow,ambientStill))&&(!asset||!drawUploadedFit(asset,x,y,S,S))){box(x+3,y+4,S-6,S-6,'#816a51');box(x+5,y+6,S-10,5,'#c0a17b');}}});
 }
 for(const q of endpoints){
  if(q.kind==='settlement')continue;
  const x=q.x*S-ox,y=q.y*S-oy;if(!visible(x-4,y-24,S+8,S+24))continue;
  // Exterior door is part of the facade, not a second detached sprite.
  const facade=places.some(b=>q.kind==='building'&&q.name===b.name&&q.x>=b.x&&q.x<b.x+b.w&&q.y>=b.y&&q.y<=b.y+b.h);
  if(facade)continue;
  depth.push({y:q.y+1,draw:()=>{
   if(q.kind==='cave'&&q.sourceMap==='region')drawHoshinoCaveMouth(x,y);
   else if(inside){box(x+3,y+21,26,10,'#655846');box(x+5,y+22,22,7,'#a48c69');box(x+5,y+22,22,2,'#e1c99d');box(x+8,y+26,16,2,'#c3a982');}
   else{box(x+5,y+2,S-10,S-4,'#534334');box(x+S-10,y+S/2,3,3,'#edce88');}
  }});
 }
 for(const o of props){
  if(o.type==='furniture'||o.type==='hidden')continue;
  const x=o.x*S-ox,y=o.y*S-oy;if(!visible(x,y-24,S,S+24))continue;
  depth.push({y:o.y+1,draw:()=>{
  if(o.type==='sign')drawHoshinoSign(x,y);
  else if(o.type==='container')drawHoshinoChest(x,y,hoshinoChestFrame(o));
  else if(o.type==='switch'){box(x+7,y+12,S-14,S-14,'#627f78');box(x+12,y+15,S-24,5,'#f1ca65');}
  else if(o.type==='resource'){if(o.item&&!s.discoveries?.[o.id])drawHoshinoGroundTuft(x,y,naturalSeed(o.x,o.y),true);}
  else if(o.type==='other'){const art=hoshinoFurnitureAsset(o.name,inside);if(!drawHoshinoProp(o.name,x,y,hoshinoLanternFrame(o.x,o.y,ambientNow,ambientStill))&&(!art||!drawUploadedFit(art,x,y,S,S))){box(x+7,y+9,S-14,S-12,'#6d7475');box(x+10,y+12,S-20,6,'#d4c6a1');}}
  else if(o.type==='beacon'){box(x+4,y+4,S-8,S-8,'#668a9a');box(x+9,y+9,S-18,S-18,s.gymProgress?.snowBeacons?.[o.gymAction]?'#c6f5ff':'#456879');}
  }});
 }
 const actors=view.actors.map(n=>{const m=actorVisuals.npcMotion(n.source||n,ambientNow);return {...n,x:n.x+m.x-n.localX,y:n.y+m.y-n.localY,walking:m.moving,gaitPhase:actorVisuals.gaitPhase(m.distance,m.moving,'walk')};}).filter(n=>visible(n.x*S-ox,n.y*S-oy-48,S,S+48)).sort((a,b)=>a.y-b.y);
 const drawActor=n=>{const x=n.x*S-ox,y=n.y*S-oy;if(n.legendarySpeciesId||n.editorArt||uploadedNpcName(n,n.sourceMap))drawNpc(n,x+16,y+32,n.sourceMap);else drawHoshinoGenericNpc(n,x+16,y+32);if(hoshinoRuntime.approach?.actor===n.source)actorVisuals.marker(ctx,x+16,y+32,'alert');};
 for(const n of actors)depth.push({y:n.y+1,draw:()=>drawActor(n)});
 const gait=actorVisuals.gaitPhase(v.distance,v.moving,s.movementMode);
 depth.push({y:v.y+1,draw:()=>{const x=v.x*S+16-ox,y=v.y*S+32-oy,lift=ambientStill?0:v.lift||0;drawPlayerTravel(x,y-lift,gait,v.moving,!!v.hop,lift);}});
 depth.sort((a,b)=>a.y-b.y);for(const item of depth)item.draw();
 drawHoshinoLight(inside,vw,vh);
 const prompt=hoshinoInteraction();
 if(prompt&&worldInteractionAllowed()&&!v.moving&&!v.hop&&!hoshinoRuntime.approach)actorVisuals.marker(ctx,v.x*S+16-ox,v.y*S+32-oy);
 worldInteractionHits=[];
 drawAtmosphereHUD();
}

function draw(){
 if(screen!=='game'||!s)return;
 if(hoshinoActive()){if(canvasSizeDirty)resizeGameCanvas();tickAtmosphere();updateInteractVisibility();return drawHoshino();}
 if(canvasSizeDirty)resizeGameCanvas();
 tickAtmosphere();
 updateVisual();
 updateInteractVisibility();
 if(OUTDOOR_GRID[s.area])return drawOutdoorWorld();
 resetTerrainFrame();
 const {zoom,vw:viewportWidth,vh:viewportHeight,ox,oy}=worldCamera.centered(C.width,C.height,visual.x,visual.y);
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#6b9e60';ctx.fillRect(0,0,C.width,C.height);ctx.setTransform(zoom,0,0,zoom,0,0);
 if(!isInterior(s.area))for(let y=Math.max(0,Math.floor(oy/S));y<Math.min(H,Math.ceil((oy+viewportHeight)/S));y++)for(let x=Math.max(0,Math.floor(ox/S));x<Math.min(W,Math.ceil((ox+viewportWidth)/S));x++)drawTile(tiles[y][x],x*S-ox,y*S-oy,x,y);
 startSceneryLayer(visual.x*S+16-ox,visual.y*S+32-oy);
 if(s.area==='village')drawVillageDetails(ox,oy,viewportWidth,viewportHeight);
 if(isInterior(s.area)){drawInteriorDetails(ox,oy,viewportWidth,viewportHeight);drawEditorInteriorTiles(ox,oy,viewportWidth,viewportHeight);}
 if(s.area==='gym')drawGymDecor(ox,oy);
 if(s.area==='route1')drawRoute1Details(ox,oy,viewportWidth,viewportHeight);
 drawCinematicTrees(ox,oy,viewportWidth,viewportHeight,performance.now());
 drawEnvironmentalDetails(ox,oy,viewportWidth,viewportHeight);
 drawExplorationSites(ox,oy);
 drawEditorPlaced(ox,oy,viewportWidth,viewportHeight);
 drawAtmosphericMotion(ox,oy,viewportWidth,viewportHeight,performance.now());
 drawRegionAtmosphere(ox,oy,viewportWidth,viewportHeight,performance.now());
 for(const p of npcs){
 if((p.kind==='gymtrainer'||p.kind==='routetrainer')&&s.defeated[p.id]){ /* Trainer remains visible for rematches. */ }
 if(p.indoors)continue;
 const pos=npcVisualPosition(p),x=pos.x*S+16-ox,y=pos.y*S+32-oy;
 if(x< -40||x>viewportWidth+40||y< -70||y>viewportHeight+40)continue;
 queueWorldActor(y,()=>{drawNpc(p,x,y);drawNpcActivity(p,x,y);});

}
 const isMoving=(stickActive&&!!stickDirection)||Object.values(held).some(Boolean)||Math.abs(visual.x-s.x)+Math.abs(visual.y-s.y)>.015;
 const walkFrame=playerGaitFrame();
 queueWorldActor(visual.y*S+32-oy,()=>drawPlayerTravel(visual.x*S+16-ox,visual.y*S+32-oy-terrainHopHeight(),walkFrame,Math.abs(visual.x-visual.toX)+Math.abs(visual.y-visual.toY)>.001,terrainHopHeight()>0,terrainHopHeight()));
 finishSceneryLayer();
 drawAtmosphereOverlay(ox,oy,viewportWidth,viewportHeight);
 drawWeather(viewportWidth,viewportHeight);
 drawWorldInteractions(ox,oy,zoom);
 drawAtmosphereHUD()
}

/* Two interconnected loops: forest/rice/town/bamboo and town/bamboo/foothills/garden.
   Outdoor maps are separate simulation chunks but share one continuous camera. */
// Phase 1 expansion: geographical placeholders only; Gym types and story gates remain undecided.
const REGIONAL_EXPANSION=Object.freeze({
  "coastRoute": {
    "name": "Route 5 · Coastal Trail",
    "col": 8,
    "row": 3,
    "biome": "coast",
    "kind": "route"
  },
  "harborTown": {
    "name": "Harbor Settlement",
    "col": 6,
    "row": 3,
    "biome": "coast",
    "kind": "town",
    "gym": 2
  },
  "marshRoute": {
    "name": "Route 6 · Wetlands",
    "col": 5,
    "row": 3,
    "biome": "marsh",
    "kind": "route"
  },
  "marshTown": {
    "name": "Wetland Settlement",
    "col": 4,
    "row": 3,
    "biome": "marsh",
    "kind": "town",
    "gym": 3
  },
  "canyonRoute": {
    "name": "Route 7 · Canyon Pass",
    "col": 3,
    "row": 3,
    "biome": "canyon",
    "kind": "route"
  },
  "canyonTown": {
    "name": "Canyon Settlement",
    "col": 2,
    "row": 3,
    "biome": "canyon",
    "kind": "town",
    "gym": 4
  },
  "volcanicRoute": {
    "name": "Route 8 · Volcanic Trail",
    "col": 1,
    "row": 3,
    "biome": "volcanic",
    "kind": "route"
  },
  "volcanicTown": {
    "name": "Volcanic Settlement",
    "col": 1,
    "row": 2,
    "biome": "volcanic",
    "kind": "town",
    "gym": 5
  },
  "ashPass": {
    "name": "Route 9 · Ashen Pass",
    "col": 1,
    "row": 1,
    "biome": "volcanic",
    "kind": "route"
  },
  "snowTown": {
    "name": "Snowfield Settlement",
    "col": 1,
    "row": 0,
    "biome": "snow",
    "kind": "town",
    "gym": 6
  },
  "snowRoute": {
    "name": "Route 10 · Snowfields",
    "col": 2,
    "row": 0,
    "biome": "snow",
    "kind": "route"
  },
  "highlandTown": {
    "name": "Highland Settlement",
    "col": 3,
    "row": 0,
    "biome": "highland",
    "kind": "town",
    "gym": 7
  },
  "ancientRoute": {
    "name": "Route 11 · Ancient Trail",
    "col": 4,
    "row": 0,
    "biome": "ancient",
    "kind": "route"
  },
  "ancientTown": {
    "name": "Ruins Settlement",
    "col": 5,
    "row": 0,
    "biome": "ancient",
    "kind": "town",
    "gym": 8
  },
  "victoryRoad": {
    "name": "Ascension Pass",
    "col": 6,
    "row": 0,
    "biome": "highland",
    "kind": "route"
  },
  "leagueGrounds": {
    "name": "Championship Grounds",
    "col": 7,
    "row": 0,
    "biome": "highland",
    "kind": "landmark"
  },
  "legendaryReserveA": {
    "name": "Remote Coastal Sanctuary",
    "col": 6,
    "row": 4,
    "biome": "coast",
    "kind": "reserve"
  },
  "legendaryReserveB": {
    "name": "Secluded Wetland Sanctuary",
    "col": 4,
    "row": 4,
    "biome": "marsh",
    "kind": "reserve"
  },
  "eclipseSite": {
    "name": "Secluded Facility Grounds",
    "col": 3,
    "row": 4,
    "biome": "canyon",
    "kind": "landmark"
  },
  "legendaryReserveC": {
    "name": "Remote Volcanic Sanctuary",
    "col": 0,
    "row": 2,
    "biome": "volcanic",
    "kind": "reserve"
  },
  "gardenApproach": {
    "name": "Garden Meadow",
    "col": 7,
    "row": 2,
    "biome": "meadow",
    "kind": "route",
    "pool": "route2"
  },
  "saltmarshTrail": {
    "name": "Saltmarsh Trail",
    "col": 7,
    "row": 3,
    "biome": "marsh",
    "kind": "route",
    "pool": "coastRoute"
  },
  "highlandWood": {
    "name": "Highland Woodland",
    "col": 3,
    "row": 1,
    "biome": "forest",
    "kind": "route",
    "pool": "ancientRoute"
  }
});
// Compact town-first regional plan; coordinates are shared by movement and atlas.
const AUTHORED_OUTDOOR_GRID=Object.freeze({
  "homestead": [
    2,
    2
  ],
  "village": [
    3,
    2
  ],
  "route1": [
    4,
    2
  ],
  "town": [
    5,
    2
  ],
  "route4": [
    6,
    2
  ],
  "garden": [
    8,
    2
  ],
  "forest": [
    4,
    1
  ],
  "route2": [
    5,
    1
  ],
  "ridge": [
    6,
    1
  ],
  "route3": [
    7,
    1
  ],
  "coastRoute": [
    8,
    3
  ],
  "harborTown": [
    6,
    3
  ],
  "marshRoute": [
    5,
    3
  ],
  "marshTown": [
    4,
    3
  ],
  "canyonRoute": [
    3,
    3
  ],
  "canyonTown": [
    2,
    3
  ],
  "volcanicRoute": [
    1,
    3
  ],
  "volcanicTown": [
    1,
    2
  ],
  "ashPass": [
    1,
    1
  ],
  "snowTown": [
    1,
    0
  ],
  "snowRoute": [
    2,
    0
  ],
  "highlandTown": [
    3,
    0
  ],
  "ancientRoute": [
    4,
    0
  ],
  "ancientTown": [
    5,
    0
  ],
  "victoryRoad": [
    6,
    0
  ],
  "leagueGrounds": [
    7,
    0
  ],
  "legendaryReserveA": [
    6,
    4
  ],
  "legendaryReserveB": [
    4,
    4
  ],
  "eclipseSite": [
    3,
    4
  ],
  "legendaryReserveC": [
    0,
    2
  ],
  "gardenApproach": [
    7,
    2
  ],
  "saltmarshTrail": [
    7,
    3
  ],
  "highlandWood": [
    3,
    1
  ]
});
const OUTDOOR_GRID={...AUTHORED_OUTDOOR_GRID};
const INTERIOR_REGION_IDS=new Set(['home','neighbor','lab','gym','cave','homesteadHome','grotto','ruins','cavern','willowHollow',...Object.keys(TOWN_ROOMS)]);

/* Per-column widths and per-row heights keep outdoor sections edge-aligned
   while giving the seven areas substantially different playable footprints. */
// Preserve local authored building, trainer and story coordinates while folding the world.
const LEGACY_AREA_SIZES=Object.freeze({
  "homestead": {
    "w": 36,
    "h": 40
  },
  "village": {
    "w": 40,
    "h": 40
  },
  "route1": {
    "w": 44,
    "h": 40
  },
  "town": {
    "w": 51,
    "h": 40
  },
  "route4": {
    "w": 44,
    "h": 40
  },
  "garden": {
    "w": 46,
    "h": 40
  },
  "forest": {
    "w": 44,
    "h": 34
  },
  "route2": {
    "w": 51,
    "h": 34
  },
  "route3": {
    "w": 46,
    "h": 34
  },
  "ridge": {
    "w": 44,
    "h": 34
  },
  "coastRoute": {
    "w": 42,
    "h": 40
  },
  "harborTown": {
    "w": 44,
    "h": 40
  },
  "marshRoute": {
    "w": 42,
    "h": 40
  },
  "marshTown": {
    "w": 44,
    "h": 40
  },
  "canyonRoute": {
    "w": 42,
    "h": 40
  },
  "canyonTown": {
    "w": 44,
    "h": 40
  },
  "volcanicRoute": {
    "w": 42,
    "h": 40
  },
  "volcanicTown": {
    "w": 44,
    "h": 40
  },
  "ashPass": {
    "w": 44,
    "h": 34
  },
  "snowTown": {
    "w": 42,
    "h": 34
  },
  "snowRoute": {
    "w": 44,
    "h": 34
  },
  "highlandTown": {
    "w": 42,
    "h": 34
  },
  "ancientRoute": {
    "w": 44,
    "h": 34
  },
  "ancientTown": {
    "w": 42,
    "h": 34
  },
  "victoryRoad": {
    "w": 44,
    "h": 34
  },
  "leagueGrounds": {
    "w": 42,
    "h": 34
  },
  "legendaryReserveA": {
    "w": 44,
    "h": 38
  },
  "legendaryReserveB": {
    "w": 44,
    "h": 38
  },
  "eclipseSite": {
    "w": 42,
    "h": 38
  },
  "legendaryReserveC": {
    "w": 44,
    "h": 38
  },
  "gardenApproach": {
    "w": 42,
    "h": 38
  },
  "saltmarshTrail": {
    "w": 42,
    "h": 38
  },
  "highlandWood": {
    "w": 42,
    "h": 38
  }
});
const OUTDOOR_COL_WIDTHS=[48,64,64,68,72,72,72,72,60],OUTDOOR_ROW_HEIGHTS=[52,52,56,56,48];

// Empty cells in the regional layout can be developed without shifting existing coordinates.
const EDITOR_LAND_SLOTS=Object.freeze(Object.fromEntries(OUTDOOR_ROW_HEIGHTS.flatMap((_,row)=>OUTDOOR_COL_WIDTHS.flatMap((_,col)=>{
 if(Object.values(AUTHORED_OUTDOOR_GRID).some(g=>g[0]===col&&g[1]===row))return [];
 return [['editor-land-'+col+'-'+row,[col,row]]];
}))));
function editorLandSlot(area){return Object.hasOwn(EDITOR_LAND_SLOTS,area)}
function editorLandAnchor(area){
 const a=EDITOR_LAND_SLOTS[area];if(!a)return area;
 return Object.entries(AUTHORED_OUTDOOR_GRID).map(([id,g])=>({id,d:Math.abs(g[0]-a[0])+Math.abs(g[1]-a[1])})).sort((x,y)=>x.d-y.d||x.id.localeCompare(y.id))[0]?.id;
}
function editorLandName(area){const g=EDITOR_LAND_SLOTS[area];return g?'New land · '+(g[0]+1)+','+(g[1]+1):area}

function legacyOutdoorSize(area){
 return LEGACY_AREA_SIZES[area]||roomSize(area);
}
function editorBaseLayout(){return {cols:[...OUTDOOR_COL_WIDTHS],rows:[...OUTDOOR_ROW_HEIGHTS]}}
function editorGridPosition(area){return AUTHORED_OUTDOOR_GRID[area]||EDITOR_LAND_SLOTS[area]||null}
function editorLayoutBand(area,axis){
 const g=editorGridPosition(area);if(!g)return null;const i=axis==='x'?0:1,index=g[i];
 return {index,areas:[...Object.keys(AUTHORED_OUTDOOR_GRID),...Object.keys(EDITOR_LAND_SLOTS)].filter(id=>editorGridPosition(id)[i]===index)};
}
function editorSizeForLayout(area,layout){
 const cols=layout?.cols||OUTDOOR_COL_WIDTHS,rows=layout?.rows||OUTDOOR_ROW_HEIGHTS;
 if(area==='@world')return {w:cols.reduce((a,b)=>a+b,0),h:rows.reduce((a,b)=>a+b,0)};
 const grid=editorGridPosition(area);return grid?{w:cols[grid[0]],h:rows[grid[1]]}:roomSize(area);
}
function baseOutdoorSize(area){return editorSizeForLayout(area,null)}
function outdoorSize(area){return editorSizeForLayout(area,mapEditor?.layout)}
function outdoorOrigin(area){
 const grid=OUTDOOR_GRID[area]||EDITOR_LAND_SLOTS[area];
 if(!grid)return {x:0,y:0};
 const cols=mapEditor?.layout?.cols||OUTDOOR_COL_WIDTHS,rows=mapEditor?.layout?.rows||OUTDOOR_ROW_HEIGHTS;
 return {x:cols.slice(0,grid[0]).reduce((a,b)=>a+b,0),y:rows.slice(0,grid[1]).reduce((a,b)=>a+b,0)};
}
function outdoorWorldBounds(){
 const b=editorSizeForLayout('@world',mapEditor?.layout);return {width:b.w,height:b.h};
}
function applyAreaSize(area){
 const size=legacyOutdoorSize(area);W=size.w;H=size.h;
}
/* Authored interior and classic 34x26 area content remains in place.
   Irregular coastlines, forest fringes, and winding paths fill new space. */
function decorateExpandedOutdoor(){
 if(!OUTDOOR_GRID[s.area])return;
 const area=s.area;
 if(area==='homestead'||REGIONAL_EXPANSION[area])return;
 const forest=area==='forest'||area==='route2';
 const rocky=area==='route3';
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  if(x<34&&y<26)continue;
  const seed=(x*67+y*113+x*y*17+(area.length*31))%131;
  // Undulating, asymmetric natural edges, not identical rectangular tree walls.
  const rightIndent=1+((Math.floor(y/4)+area.length)%4);
  const lowerIndent=1+((Math.floor(x/7)+area.length)%3);
  if(x>=W-rightIndent||y>=H-lowerIndent){
   tiles[y][x]=rocky?T.rock:forest?T.tree:seed%3===0?T.rock:T.tree;
  }else if(seed<12){tiles[y][x]=rocky?T.rock:forest?T.tree:T.tall}
  else if(seed>=12&&seed<22){tiles[y][x]=forest?T.tall:rocky?T.stone:T.flower}
  else if(area==='route1'&&seed%5===0)tiles[y][x]=T.rice;
 }
 // Meandering access to expanded corners and alternate routes.
 const paving=(x,y)=>{if(x>0&&x<W-1&&y>0&&y<H-1){tiles[y][x]=T.path;villageObstacles.delete(key(x,y));route1Blocked.delete(key(x,y))}};
 for(let x=32;x<W-1;x++)for(let y=12;y<=14;y++)paving(x,y);
 for(let y=24;y<H-1;y++)for(let x=16;x<=18;x++)paving(x,y);
 if(area==='route1'||area==='forest'||area==='route2'||area==='route3'){
  for(let x=7;x<W-4;x++)for(let y=H-9;y<=H-7;y++)paving(x,y);
  for(let y=14;y<H-8;y++)for(let x=10;x<=12;x++)paving(x,y);
  for(let y=14;y<H-8;y++)for(let x=W-10;x<=W-8;x++)paving(x,y);
 }
}

// Different street/plaza plans for each town, with the original services intact.
const WORLD_TOWN_LAYOUTS=Object.freeze({
 town:{bend:.38,plaza:.64,east:[[.15,.30],[.60,.49],[.15,.78]],south:[[.18,.25],[.72,.65]],style:'market'},
 garden:{bend:.66,plaza:.45,east:[[.13,.26],[.65,.30],[.42,.71],[.79,.79]],south:[[.20,.60],[.63,.24],[.80,.69]],style:'garden'},
 harborTown:{bend:.25,plaza:.56,east:[[.12,.25],[.43,.25],[.75,.25],[.64,.65]],south:[[.20,.32],[.45,.32]],style:'harbor'},
 marshTown:{bend:.75,plaza:.68,east:[[.12,.32],[.66,.57]],south:[[.28,.28],[.68,.75]],style:'marsh'},
 canyonTown:{bend:.42,plaza:.42,east:[[.18,.24],[.65,.41],[.32,.68],[.75,.84]],south:[[.20,.30],[.53,.60],[.80,.35]],style:'canyon'},
 volcanicTown:{bend:.60,plaza:.55,east:[[.15,.28],[.70,.44],[.28,.76]],south:[[.35,.25],[.76,.65]],style:'volcanic'},
 snowTown:{bend:.32,plaza:.50,east:[[.13,.31],[.43,.45],[.73,.58]],south:[[.22,.50],[.65,.50]],style:'snow'},
 highlandTown:{bend:.70,plaza:.40,east:[[.10,.23],[.42,.38],[.70,.55],[.20,.81],[.74,.84]],south:[[.17,.26],[.53,.65],[.83,.27]],style:'highland'},
 ancientTown:{bend:.48,plaza:.60,east:[[.12,.22],[.74,.22],[.12,.74],[.74,.74]],south:[[.20,.35],[.75,.35],[.48,.78]],style:'ancient'}
});

 // Early settlements keep their story-critical doors and gain bespoke outer districts.
 const EARLY_NEIGHBORHOODS=Object.freeze({
  village:{streets:[[[39,13],[45,13],[45,32],[58,32]],[[45,32],[45,44],[16,44]]],greens:[[46,18,16,11],[7,41,9,9]],water:[[50,40,10,8]],lots:[]},
  town:{streets:[[[50,13],[59,13],[59,32],[66,32]],[[59,32],[59,46],[8,46]]],greens:[[53,34,11,8]],stone:[[53,18,14,9],[21,43,13,8]],lots:[[54,4,7,4],[63,4,6,4],[8,40,7,4],[39,43,7,4]]},
  garden:{streets:[[[45,13],[52,13],[52,36]],[[52,36],[52,49],[10,49]],[[26,41],[26,49]]],greens:[[47,17,9,13],[7,42,12,6],[31,43,12,7]],water:[[46,40,10,7]],stone:[[21,42,10,5]],lots:[[47,4,8,5],[5,40,6,3]]}
 });
 function shapeEarlyNeighborhood(area){
  const p=EARLY_NEIGHBORHOODS[area];if(!p)return;
  const base=legacyOutdoorSize(area),fresh=(x,y)=>x>0&&y>0&&x<W-1&&y<H-1&&(x>=base.w-1||y>=base.h-1);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(fresh(x,y))put(x,y,T.grass);
  for(const [x,y,w,h] of p.greens||[])for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(fresh(xx,yy)){const n=naturalSeed(xx,yy);put(xx,yy,n%7===0?T.tree:n%3===0?T.flower:T.grass)}
  for(const [x,y,w,h] of p.water||[])for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(fresh(xx,yy)&&((xx-x-w/2)/(w/2))**2+((yy-y-h/2)/(h/2))**2<1)put(xx,yy,T.water);
  for(const [x,y,w,h] of p.stone||[])for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(fresh(xx,yy))put(xx,yy,T.stone);
  for(const street of p.streets)for(let i=1;i<street.length;i++){const [ax,ay]=street[i-1],[bx,by]=street[i],n=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);for(let j=0;j<=n;j++){const x=Math.round(ax+(bx-ax)*j/n),y=Math.round(ay+(by-ay)*j/n);for(const [dx,dy] of [[0,0],[1,0],[0,1]])if(fresh(x+dx,y+dy))put(x+dx,y+dy,T.path)}}
  for(const b of extendedTownLots(area)){
   if(b.x+b.w>=W-1||b.y+b.h+2>=H-1)continue;
   for(let y=b.y;y<b.y+b.h+2;y++)for(let x=b.x;x<b.x+b.w;x++)if(fresh(x,y))put(x,y,y<b.y+b.h?T.roof:T.wall);
   for(let x=b.x+1;x<b.x+b.w-1;x++)if(fresh(x,b.y+b.h+2))put(x,b.y+b.h+2,T.path);
  }
 }

function extendedTownLots(area){
 const early=EARLY_NEIGHBORHOODS[area];if(early)return early.lots.map(([x,y,w,h],i)=>({x,y,w,h,art:['house-terracotta','house-slate','house-sage-porch'][i%3]}));
 const p=WORLD_TOWN_LAYOUTS[area];if(!p||SETTLEMENT_PLANS[area])return [];
 const a=legacyOutdoorSize(area),b=baseOutdoorSize(area),lots=[];
 function add(x,y,i){
  const w=5+i%3,h=3+i%2;x=Math.round(x);y=Math.round(y);
  if(x<3||y<3||x+w>=b.w-3||y+h+2>=b.h-3)return;
  if(lots.some(q=>x<q.x+q.w+2&&x+w+2>q.x&&y<q.y+q.h+4&&y+h+4>q.y))return;
  lots.push({x,y,w,h,art:['house-terracotta','house-slate','house-sage-porch'][i%3]});
 }
 p.east.forEach(([u,v],i)=>add(a.w+3+u*Math.max(0,b.w-a.w-13),20+v*Math.max(0,b.h-32),i));
 p.south.forEach(([u,v],i)=>add(4+u*(a.w-14),a.h+3+v*Math.max(0,b.h-a.h-13),i+p.east.length));
 return lots;
}

 // Town-first regional trails. Preserve local buildings, quest coordinates and
 // authored biome landmarks; the enlarged wilderness is no longer an empty strip.
 const REGIONAL_TRAIL_PROFILES=Object.freeze({
  route1:{hub:[.53,.53],bend:[.72,.32],fields:[[.64,.23,.24,.20],[.78,.64,.19,.23],[.31,.75,.23,.17]],plant:'rice'},
  route2:{hub:[.57,.55],bend:[.73,.72],fields:[[.71,.29,.22,.20],[.47,.73,.27,.19],[.18,.49,.14,.25]],plant:'tall'},
  forest:{hub:[.55,.49],bend:[.36,.73],fields:[[.29,.26,.19,.20],[.75,.64,.20,.27],[.49,.75,.18,.15]],plant:'tall'},
  route3:{hub:[.56,.53],bend:[.76,.31],fields:[[.71,.52,.23,.18],[.35,.73,.20,.18],[.65,.20,.16,.13]],plant:'stone'},
  route4:{hub:[.52,.58],bend:[.70,.76],fields:[[.73,.29,.22,.20],[.49,.75,.27,.19]],plant:'tall'},
  gardenApproach:{hub:[.52,.60],bend:[.74,.28],fields:[[.50,.40,.43,.30],[.65,.76,.30,.21]],plant:'tall'},
  saltmarshTrail:{hub:[.45,.45],bend:[.70,.62],fields:[[.36,.29,.30,.26],[.66,.61,.32,.23]],plant:'tall'},
  highlandWood:{hub:[.48,.53],bend:[.73,.31],fields:[[.50,.38,.37,.29],[.59,.72,.33,.23]],plant:'tall'},
  ridge:{hub:[.49,.48],bend:[.69,.26],fields:[[.70,.65,.22,.21],[.29,.76,.19,.14]],plant:'tall'},
  coastRoute:{hub:[.60,.35],bend:[.74,.48],fields:[[.68,.23,.26,.18],[.39,.40,.24,.20],[.85,.48,.12,.17]],plant:'tall'},
  marshRoute:{hub:[.52,.55],bend:[.75,.72],fields:[[.32,.25,.21,.20],[.70,.30,.23,.19],[.65,.72,.22,.19]],plant:'tall'},
  canyonRoute:{hub:[.62,.45],bend:[.37,.69],fields:[[.68,.26,.22,.14],[.73,.66,.21,.17],[.42,.67,.17,.19]],plant:'tall'},
  volcanicRoute:{hub:[.48,.58],bend:[.70,.35],fields:[[.64,.24,.18,.15],[.76,.68,.21,.22],[.32,.68,.16,.16]],plant:'tall'},
  ashPass:{hub:[.61,.51],bend:[.37,.34],fields:[[.63,.25,.22,.13],[.76,.70,.20,.19],[.29,.64,.15,.16]],plant:'tall'},
  snowRoute:{hub:[.58,.35],bend:[.68,.66],fields:[[.74,.20,.22,.15],[.43,.68,.24,.18],[.83,.61,.13,.21]],plant:'tall'},
  ancientRoute:{hub:[.48,.59],bend:[.75,.30],fields:[[.67,.20,.24,.15],[.72,.70,.19,.22],[.30,.66,.16,.19]],plant:'tall'},
  victoryRoad:{hub:[.57,.46],bend:[.72,.68],fields:[[.67,.28,.20,.17],[.35,.73,.21,.15],[.82,.63,.13,.18]],plant:'tall'}
 });

 // Pathless wilderness still has a continuous walkable floor, but not a
 // guaranteed encounter-free road. Bands span the whole crossing axis so
 // swimmers and walkers cannot simply skirt the habitat at the map edge.
 const WILDERNESS_CROSSINGS=Object.freeze({
  forest:{axis:'y',center:.42,width:7,ground:'tall'},
  route2:{axis:'x',center:.55,width:7,ground:'tall'},
  gardenApproach:{axis:'x',center:.47,width:10,ground:'tall'},
  coastRoute:{axis:'x',center:.39,width:8,ground:'tall'},
  saltmarshTrail:{axis:'x',center:.50,width:10,ground:'tall'},
  marshRoute:{axis:'x',center:.50,width:8,ground:'tall'},
  canyonRoute:{axis:'x',center:.51,width:7,ground:'tall'},
  volcanicRoute:{axis:'x',center:.50,width:8,ground:'tall'},
  route4:{axis:'x',center:.51,width:7,ground:'tall'},
  ridge:{axis:'x',center:.49,width:7,ground:'tall'},
  ashPass:{axis:'y',center:.49,width:9,ground:'tall'},
  snowRoute:{axis:'x',center:.48,width:8,ground:'tall'},
  highlandWood:{axis:'x',center:.49,width:10,ground:'tall'},
  ancientRoute:{axis:'x',center:.50,width:8,ground:'tall'},
  victoryRoad:{axis:'x',center:.49,width:9,ground:'tall'}
 });
 function finishWildernessTerrain(area,reserved){
  const rule=WILDERNESS_CROSSINGS[area];if(!rule)return;
  const seed=[...area].reduce((n,c)=>n+c.charCodeAt(0),0);
  // The exposed meadows and old woodland have no engineered through-road.
  const unpaved=new Set(['gardenApproach','saltmarshTrail','highlandWood','forest','route2','ashPass','ancientRoute','snowRoute']);
  const bridge=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>tiles[y+dy]?.[x+dx]===T.water);
  for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
   if(reserved.has(key(x,y)))continue;
   const t=tiles[y][x],n=naturalSeed(x+seed,y+seed);
   if(unpaved.has(area)&&t===T.path&&!bridge(x,y))put(x,y,n%5===0?T.grass:T.tall);
  }
  const length=rule.axis==='x'?W:H;
  // Every interior cell along an irregular, connected transverse belt is
  // either an encounter tile or a solid natural obstacle.
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const cross=rule.axis==='x'?x:y,other=rule.axis==='x'?y:x;
   const center=Math.floor(length*rule.center+2*Math.sin(other*.19));
   if(Math.abs(cross-center)>rule.width/2||reserved.has(key(x,y)))continue;
   const t=tiles[y][x];if(terrainSolid(t)||t===T.door)continue;
   put(x,y,T[rule.ground]);
  }
 }

 function shapeRegionalWorld(area){
  if(!AUTHORED_OUTDOOR_GRID[area])return;
  const profile=REGIONAL_TRAIL_PROFILES[area],base=legacyOutdoorSize(area),biome=REGIONAL_EXPANSION[area]?.biome||area;
  const seed=[...area].reduce((n,c)=>n+c.charCodeAt(0),0);
  const hard=new Set([T.roof,T.wall,T.door,T.desk,T.gate,T.fence,T.hedge,T.void]);
  const reserved=new Set(),reserve=(x,y,w=1,h=1)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)reserved.add(key(xx,yy))};
  for(const b of area==='village'?VILLAGE_HOUSES:TOWN_EXTERIORS[area]||[])reserve(b.x,b.y,b.w,b.h+2);
  for(const o of settlementPublicProps(area))reserve(o.x,o.y,o.w,o.h);
  for(const o of EXPLORATION_OBJECTS)if(o.area===area)reserve(o.x,o.y);
  for(const o of EXPLORATION_SITES)if(o.area===area)reserve(o.x,o.y);
  for(const d of Object.values(SECRET_AREAS))if(d.parent===area)reserve(...d.entrance);
  for(const p of npcs)reserve(p.x,p.y);
  for(const k of villageObstacles)reserved.add(k);for(const k of route1Blocked)reserved.add(k);
  // Rebuild only the former generic extension, not the original local map.
  if(profile){
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(x<base.w-1&&y<base.h-1||reserved.has(key(x,y))||hard.has(tiles[y][x]))continue;
    const u=x/W,v=y/H,n=Math.sin(x*.21+seed)*.50+Math.cos(y*.28-seed)*.30+Math.sin((x+y)*.14)*.20;
    let t=T.grass;
    if(biome==='coast'&&v>.72+.055*Math.sin(x*.22))t=T.water;
    else if((biome==='marsh'||area==='route4')&&Math.min(((u-.30)/.18)**2+((v-.78)/.18)**2,((u-.79)/.12)**2+((v-.62)/.20)**2)<1+.10*n)t=T.water;
    else if(['canyon','volcanic','highland','snow','ancient','ridge','route3'].includes(biome)&&n>.49)t=T.rock;
    else if(['forest','route2','route1','route4','marsh','snow'].includes(biome)&&n>.46)t=T.tree;
    else if(n<-.55)t=T.flower;
    put(x,y,t);
   }
   // Broad connected habitat patches, with irregular boundaries and occasional
   // clear grass. Preserve water, structures, and roads for each regional pool.
   for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
    const t=tiles[y][x];if(reserved.has(key(x,y))||![T.grass,T.flower].includes(t))continue;
    const u=x/W,v=y/H,edge=.20*Math.sin(x*.41+y*.29)+.10*Math.cos(y*.65-x*.17);
    const inField=profile.fields.some(([cx,cy,rx,ry])=>((u-cx)/rx)**2+((v-cy)/ry)**2<1+edge);
    if(!inField)continue;
    const n=naturalSeed(x+seed,y+seed);
    if(profile.plant==='scenery')put(x,y,n%9===0?T.tree:n%4===0?T.flower:T.grass);
    else if(n%11!==0)put(x,y,profile.plant==='rice'?(n%4?T.rice:T.tall):profile.plant==='stone'?(n%3?T.stone:T.tall):T.tall);
   }
  }
  const pass=(x,y,edge=false)=>x>=0&&y>=0&&x<W&&y<H&&(edge||x>0&&y>0&&x<W-1&&y<H-1)&&!reserved.has(key(x,y))&&!hard.has(tiles[y][x]);
  // Weighted tile routing avoids buildings, props and fixed story actors. It
  // prefers existing streets/bridges and land, cutting rock only if needed.
  function trace(from,to){
   const count=W*H,dist=new Int32Array(count),prev=new Int32Array(count);dist.fill(2147483647);prev.fill(-1);
   const a=from[1]*W+from[0],b=to[1]*W+to[0];dist[a]=0;const buckets=[[a]];let at=0;
   while(at<buckets.length){const q=buckets[at];if(!q?.length){at++;continue}const i=q.pop();if(dist[i]!==at)continue;if(i===b)break;
    const x=i%W,y=Math.floor(i/W);
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
     const nx=x+dx,ny=y+dy,j=ny*W+nx;
     if(!pass(nx,ny))continue;const t=tiles[ny][nx],cost=t===T.path?1:t===T.grass||t===T.stone?3:t===T.tall||t===T.rice||t===T.flower?4:t===T.water?28:12;
     const nd=at+cost;if(nd>=dist[j])continue;dist[j]=nd;prev[j]=i;(buckets[nd]||(buckets[nd]=[])).push(j);
    }
   }
   if(a!==b&&prev[b]===-1)return null;
   const path=[];for(let i=b;i!==-1;i=prev[i]){path.push([i%W,Math.floor(i/W)]);if(i===a)break}return path.reverse();
  }
  const nearest=(x,y)=>{let best=null,score=Infinity;for(let yy=2;yy<H-2;yy++)for(let xx=2;xx<W-2;xx++){
   if(!pass(xx,yy)||terrainSolid(tiles[yy][xx]))continue;
   const d=Math.abs(xx-x)+Math.abs(yy-y)+(tiles[yy][xx]===T.path?0:2);if(d<score){score=d;best=[xx,yy]}
  }return best};
  const paved=(path,width=0)=>{if(!path)return;for(const [x,y] of path){put(x,y,T.path);if(width)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(pass(x+dx,y+dy)&&![T.water,T.rock,T.tree].includes(tiles[y+dy][x+dx]))put(x+dx,y+dy,T.path)}};
  const hub=nearest(...(profile?[Math.round(W*profile.hub[0]),Math.round(H*profile.hub[1])]:[18,13]));
  if(!hub)return;
  // Existing street junction remains connected to the new, region-specific trail.
  const original=nearest(18,13);if(original)paved(trace(hub,original),0);
  const bend=profile?nearest(Math.round(W*profile.bend[0]),Math.round(H*profile.bend[1])):null;
  if(bend)paved(trace(hub,bend),0);
  if(SETTLEMENT_PLANS[area])for(const b of settlementLots(area)){const apron=[b.door,b.y+b.h+2];paved(trace(apron,hub),0)}
  if(EARLY_NEIGHBORHOODS[area])for(const b of extendedTownLots(area)){const apron=nearest(b.x+Math.floor(b.w/2),b.y+b.h+2);if(apron)paved(trace(apron,hub),0)}
  let n=0;
  for(const [side,[dest,lo,hi]] of Object.entries(OUTDOOR_LINKS[area]||{})){
   const mid=Math.floor((lo+hi)/2),x=side==='left'?2:side==='right'?W-3:mid,y=side==='up'?2:side==='down'?H-3:mid;
   carveOutdoorPortal(side,lo,hi);
   const start=[x,y],target=bend&&n++%2===1?bend:hub;
   const path=trace(start,target)||trace(start,hub);paved(path,profile?0:1);
  }
  // Connect each optional discovery to the existing trail without changing its reward or ID.
  for(const site of EXPLORATION_SITES)if(site.area===area&&site.id.startsWith('longtrail-')){
   const {x,y}=site;if(x<2||y<2||x>=W-2||y>=H-2)continue;
   if(hard.has(tiles[y][x]))continue;
   reserved.delete(key(x,y));
   const path=trace(hub,[x,y]);if(path)paved(path,0);
   reserved.add(key(x,y));
  }
  finishWildernessTerrain(area,reserved);
  // Close obsolete legacy edge strips; the only walkable boundary cells are
  // the explicit current region links. Avoid decorative paths ending in void.
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(x===0||y===0||x===W-1||y===H-1){
   const side=x===0?'left':x===W-1?'right':y===0?'up':'down',link=OUTDOOR_LINKS[area]?.[side],cross=side==='left'||side==='right'?y:x;
   if(!link||cross<link[1]||cross>link[2])put(x,y,['volcanic','canyon','highland','snow','ancient','ridge','route3'].includes(biome)?T.rock:T.tree);
  }
 }

function expandPlayableOutdoor(area){
 if(!OUTDOOR_GRID[area])return;
 const oldW=W,oldH=H,{w,h}=baseOutdoorSize(area),old=tiles,links=OUTDOOR_LINKS[area]||{};
 if(w===oldW&&h===oldH)return;
 const town=WORLD_TOWN_LAYOUTS[area],biome=REGIONAL_EXPANSION[area]?.biome||area;
 const ridge=['canyon','volcanic','snow','highland','ancient','route3','ridge'].includes(biome);
 const wet=['marsh','coast','route4'].includes(biome),edge=ridge?T.rock:T.tree;
 const seed=[...area].reduce((n,c)=>n+c.charCodeAt(0),0);
 W=w;H=h;tiles=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>{
  if(x<oldW&&y<oldH)return old[y][x];
  if(x===0||y===0||x===w-1||y===h-1)return edge;
  const noise=Math.sin(x*.19+y*.12+seed)*3+Math.cos(y*.27-x*.09+seed)*2;
  const inset=3+Math.abs(noise)*1.6;
  if(x>w-inset||y>h-inset)return wet&&y>h-inset?T.water:edge;
  if(!town)return edge;
  return Math.sin(x*.36+y*.31+seed)>.91?T.flower:T.grass;
 }));
 const fresh=(x,y)=>x>=oldW-1||y>=oldH-1;
 const paint=(x,y,t)=>{if(x<0||y<0||x>=w||y>=h||!fresh(x,y))return;tiles[y][x]=t;};
 function line(points,width=1,ground=T.path,shoulder=0){
  for(let k=1;k<points.length;k++){
   const [ax,ay]=points[k-1],[bx,by]=points[k],steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);
   for(let i=0;i<=steps;i++){
    const x=Math.round(ax+(bx-ax)*i/steps),y=Math.round(ay+(by-ay)*i/steps);
    if(shoulder)for(let dy=-shoulder;dy<=shoulder;dy++)for(let dx=-shoulder;dx<=shoulder;dx++){
     if(dx*dx+dy*dy>shoulder*shoulder||x+dx<=0||x+dx>=w-1||y+dy<=0||y+dy>=h-1)continue;
     const t=tiles[y+dy]?.[x+dx];
     if(t===edge||t===T.water)paint(x+dx,y+dy,(Math.abs(dx)+Math.abs(dy)+x+y+seed)%5===0?T.tall:biome==='route1'?T.rice:T.grass);
    }
    for(let dy=-width;dy<=width;dy++)for(let dx=-width;dx<=width;dx++){
     if(x+dx<1||x+dx>=w-1||y+dy<1||y+dy>=h-1)continue;
     paint(x+dx,y+dy,ground);
    }
   }
  }
 }
 const east=links.right?Math.floor((links.right[1]+links.right[2])/2):13;
 const south=links.down?Math.floor((links.down[1]+links.down[2])/2):17;
 if(w>oldW){
  for(let y=0;y<oldH;y++)tiles[y][oldW-1]=edge;
  const x0=oldW-1,span=w-oldW,turn=Math.min(h-8,Math.max(23,Math.round(h*(town?town.bend:.49+(seed%3)*.09))));
  const end=links.right?w-2:w-8;
  const pts=[[x0,east],[x0+4,east],[x0+Math.round(span*.24),turn],[x0+Math.round(span*.52),turn+(seed%2?5:-4)],[x0+Math.round(span*.78),east+9],[end,east]];
  line(pts,1,T.path,town?0:5);
  // Route-specific clearings and optional detours, linked to the main trail.
  if(!town&&span>=24&&area!=='village'){
   const [ax,ay]=pts[2],[bx,by]=pts[3],cy=Math.min(h-9,Math.max(ay,by)+12);
   line([[ax,ay],[ax+3,cy],[bx+3,cy-3],[bx,by]],1,T.path,4);
   for(const [cx,yy,rx,ry] of [[ax+3,cy-3,7,5],[bx+2,by-7,8,5]]){
    for(let y=yy-ry;y<=yy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++){
     if(x<=oldW||x>=w-3||y<3||y>=h-3||tiles[y]?.[x]===T.path)continue;
     const d=((x-cx)/rx)**2+((y-yy)/ry)**2;
     if(d>1+.13*Math.sin(x*.7+y*.4))continue;
     const n=(x*17+y*23+seed)%11;
     paint(x,y,wet&&d<.44?T.water:ridge&&n<3?T.rock:biome==='route1'&&n<7?T.rice:n<5?T.tall:n===10?T.flower:T.grass);
    }
   }
  }
  if(town){
   const junction=x0+Math.round(span*.52),py=Math.round(h*town.plaza);
   line([[junction,turn],[junction,py],[w-8,py],[w-8,h-8],[x0+6,h-8],[x0+6,turn]],1);
   for(let y=py-3;y<=py+3;y++)for(let x=junction-3;x<=junction+4;x++)if(tiles[y]?.[x]!==T.path)paint(x,y,town.style==='garden'?T.flower:T.stone);
  }
  if(links.right)for(let n=links.right[1];n<=links.right[2];n++){tiles[n][w-1]=T.path;tiles[n][oldW-1]=T.path;}
 }
 if(h>oldH){
  for(let x=0;x<oldW;x++)tiles[oldH-1][x]=edge;
  const y0=oldH-1,span=h-oldH,shift=town?Math.min(oldW-6,Math.round(oldW*town.bend)):Math.min(oldW-6,south+9+seed%5);
  if(links.down){
   line([[south,y0],[south,y0+3],[shift,y0+Math.round(span*.35)],[shift,y0+Math.round(span*.66)],[south,h-3],[south,h-2]],1,T.path,town?0:5);
   for(let n=links.down[1];n<=links.down[2];n++){tiles[h-1][n]=T.path;tiles[oldH-1][n]=T.path;}
  }
  if(town&&w>oldW){
   const y=h-8,x=oldW+5;
   line([[x,oldH],[x,y],[8,y],[8,oldH+4]],1);
   line([[x,y],[w-8,y]],1);
  }
 }
 // Added houses are non-enterable neighborhood scenery, never placed on paths.
 if(town){
  for(const b of extendedTownLots(area)){
   let clear=true;
   for(let y=b.y;y<b.y+b.h+2;y++)for(let x=b.x;x<b.x+b.w;x++)if(!fresh(x,y)||![T.grass,T.flower,T.stone].includes(tiles[y][x]))clear=false;
   if(!clear)continue;
   for(let y=b.y;y<b.y+b.h+2;y++)for(let x=b.x;x<b.x+b.w;x++)tiles[y][x]=y<b.y+b.h?T.roof:T.wall;
   const xx=b.x+Math.floor(b.w/2),yy=b.y+b.h+2;
   if(yy<h-2)for(let x=xx-1;x<=xx+1;x++)paint(x,yy,T.path);
  }
  const cx=Math.round((oldW+w)/2),cy=h-15;
  if(['garden','marsh','harbor','volcanic'].includes(town.style)){
   for(let y=cy-5;y<=cy+5;y++)for(let x=cx-7;x<=cx+7;x++)if(((x-cx)/7)**2+((y-cy)/5)**2<1&&tiles[y]?.[x]===T.grass)paint(x,y,T.water);
  }else if(['ancient','canyon','highland'].includes(town.style)){
   for(let x=oldW+3;x<w-4;x++)if(tiles[cy]?.[x]===T.grass&&x%6<3)paint(x,cy,T.rock);
  }
 }
}

const OUTDOOR_LINKS=Object.freeze({
  "homestead": {
    "right": [
      "village",
      12,
      14
    ],
    "left": [
      "volcanicTown",
      26,
      28
    ]
  },
  "village": {
    "left": [
      "homestead",
      12,
      14
    ],
    "right": [
      "route1",
      12,
      14
    ]
  },
  "route1": {
    "left": [
      "village",
      12,
      14
    ],
    "right": [
      "town",
      12,
      14
    ],
    "up": [
      "forest",
      15,
      18
    ]
  },
  "town": {
    "left": [
      "route1",
      12,
      14
    ],
    "right": [
      "route4",
      12,
      14
    ],
    "up": [
      "route2",
      16,
      18
    ],
    "down": [
      "marshRoute",
      31,
      33
    ]
  },
  "route4": {
    "left": [
      "town",
      12,
      14
    ],
    "right": [
      "gardenApproach",
      12,
      14
    ]
  },
  "garden": {
    "down": [
      "coastRoute",
      25,
      27
    ],
    "left": [
      "gardenApproach",
      22,
      24
    ]
  },
  "forest": {
    "down": [
      "route1",
      15,
      18
    ],
    "right": [
      "route2",
      12,
      14
    ],
    "up": [
      "ancientRoute",
      27,
      29
    ],
    "left": [
      "highlandWood",
      23,
      25
    ]
  },
  "route2": {
    "left": [
      "forest",
      12,
      14
    ],
    "down": [
      "town",
      16,
      18
    ],
    "right": [
      "ridge",
      12,
      14
    ]
  },
  "ridge": {
    "left": [
      "route2",
      12,
      14
    ],
    "right": [
      "route3",
      12,
      14
    ],
    "up": [
      "victoryRoad",
      25,
      27
    ]
  },
  "route3": {
    "left": [
      "ridge",
      12,
      14
    ],
    "right": [
      "cave",
      19,
      21
    ],
    "down": [
      "gardenApproach",
      17,
      19
    ]
  },
  "coastRoute": {
    "up": [
      "garden",
      25,
      27
    ],
    "left": [
      "saltmarshTrail",
      20,
      22
    ]
  },
  "harborTown": {
    "left": [
      "marshRoute",
      12,
      14
    ],
    "down": [
      "legendaryReserveA",
      17,
      19
    ],
    "right": [
      "saltmarshTrail",
      30,
      32
    ]
  },
  "marshRoute": {
    "right": [
      "harborTown",
      12,
      14
    ],
    "left": [
      "marshTown",
      24,
      26
    ],
    "up": [
      "town",
      31,
      33
    ]
  },
  "marshTown": {
    "right": [
      "marshRoute",
      24,
      26
    ],
    "left": [
      "canyonRoute",
      12,
      14
    ],
    "down": [
      "legendaryReserveB",
      17,
      19
    ]
  },
  "canyonRoute": {
    "right": [
      "marshTown",
      12,
      14
    ],
    "left": [
      "canyonTown",
      21,
      23
    ],
    "down": [
      "eclipseSite",
      17,
      19
    ]
  },
  "canyonTown": {
    "right": [
      "canyonRoute",
      21,
      23
    ],
    "left": [
      "volcanicRoute",
      12,
      14
    ]
  },
  "volcanicRoute": {
    "right": [
      "canyonTown",
      12,
      14
    ],
    "up": [
      "volcanicTown",
      24,
      26
    ]
  },
  "volcanicTown": {
    "down": [
      "volcanicRoute",
      24,
      26
    ],
    "up": [
      "ashPass",
      17,
      19
    ],
    "left": [
      "legendaryReserveC",
      23,
      25
    ],
    "right": [
      "homestead",
      26,
      28
    ]
  },
  "ashPass": {
    "down": [
      "volcanicTown",
      17,
      19
    ],
    "up": [
      "snowTown",
      27,
      29
    ]
  },
  "snowTown": {
    "down": [
      "ashPass",
      27,
      29
    ],
    "right": [
      "snowRoute",
      19,
      21
    ]
  },
  "snowRoute": {
    "left": [
      "snowTown",
      19,
      21
    ],
    "right": [
      "highlandTown",
      12,
      14
    ]
  },
  "highlandTown": {
    "left": [
      "snowRoute",
      12,
      14
    ],
    "down": [
      "highlandWood",
      25,
      27
    ]
  },
  "ancientRoute": {
    "right": [
      "ancientTown",
      12,
      14
    ],
    "down": [
      "forest",
      27,
      29
    ]
  },
  "ancientTown": {
    "left": [
      "ancientRoute",
      12,
      14
    ],
    "right": [
      "victoryRoad",
      21,
      23
    ]
  },
  "victoryRoad": {
    "left": [
      "ancientTown",
      21,
      23
    ],
    "right": [
      "leagueGrounds",
      12,
      14
    ],
    "down": [
      "ridge",
      25,
      27
    ]
  },
  "leagueGrounds": {
    "left": [
      "victoryRoad",
      12,
      14
    ]
  },
  "legendaryReserveA": {
    "up": [
      "harborTown",
      17,
      19
    ]
  },
  "legendaryReserveB": {
    "up": [
      "marshTown",
      17,
      19
    ]
  },
  "eclipseSite": {
    "up": [
      "canyonRoute",
      17,
      19
    ]
  },
  "legendaryReserveC": {
    "right": [
      "volcanicTown",
      23,
      25
    ]
  },
  "gardenApproach": {
    "left": [
      "route4",
      12,
      14
    ],
    "right": [
      "garden",
      22,
      24
    ],
    "up": [
      "route3",
      17,
      19
    ]
  },
  "saltmarshTrail": {
    "right": [
      "coastRoute",
      20,
      22
    ],
    "left": [
      "harborTown",
      30,
      32
    ]
  },
  "highlandWood": {
    "up": [
      "highlandTown",
      25,
      27
    ],
    "right": [
      "forest",
      23,
      25
    ]
  }
});
// Both directions share the same unlock, so shortcuts cannot bypass story order.
const REGION_SHORTCUTS=Object.freeze([
 {a:'town',b:'marshRoute',badges:2,name:'Wetland road'},
 {a:'homestead',b:'volcanicTown',badges:5,name:'Western mountain road'},
 {a:'forest',b:'ancientRoute',badges:7,name:'Ancient woodland passage'},
 {a:'forest',b:'highlandWood',badges:7,name:'Highland woodland passage'},
 {a:'highlandTown',b:'highlandWood',badges:7,name:'Highland woodland descent'},
 {a:'ridge',b:'victoryRoad',badges:8,name:'Ascension ridge shortcut'}
]);
function regionalShortcutGate(from,to,state=s){const q=REGION_SHORTCUTS.find(r=>r.a===from&&r.b===to||r.b===from&&r.a===to);return q&&(state.badges||0)<q.badges?q.name+' opens after '+q.badges+' Gym badges.':''}
const outdoorChunks=new Map();
const OUTDOOR_CHUNK_LIMIT=8;
function rememberOutdoorChunk(area,chunk,activeArea=s?.area){outdoorChunks.delete(area);outdoorChunks.set(area,chunk);while(outdoorChunks.size>OUTDOOR_CHUNK_LIMIT){const victim=[...outdoorChunks.keys()].find(id=>id!==activeArea&&id!==area);if(!victim)break;outdoorChunks.delete(victim);}return chunk;}
let worldTransitionBusy=false,worldFadeTimer=null;
function fadeWorldChange(effect){
 if(worldTransitionBusy)return;
 worldTransitionBusy=true;releaseMovement();
 const curtain=document.getElementById('worldFade');
 if(!curtain){try{effect()}finally{worldTransitionBusy=false}return}
 curtain.classList.add('active');
 worldFadeTimer=setTimeout(()=>{
  try{effect()}finally{
   worldFadeTimer=setTimeout(()=>{
    curtain.classList.remove('active');
    worldFadeTimer=setTimeout(()=>{worldTransitionBusy=false;worldFadeTimer=null},770);
   },35);
  }
 },770);
}
function carveOutdoorPortal(side,a,b){
 for(let n=a;n<=b;n++)for(let t=0;t<3;t++){
  const x=side==='left'?t:side==='right'?W-1-t:n;
  const y=side==='up'?t:side==='down'?H-1-t:n;
  if(x<0||y<0||x>=W||y>=H)continue;
  tiles[y][x]=T.path;
  villageObstacles.delete(key(x,y));route1Blocked.delete(key(x,y));
 }
}
function prepareOutdoorPortals(){
 if(!OUTDOOR_GRID[s.area])return;
 const links=OUTDOOR_LINKS[s.area]||{};
 for(const [side,[dest,a,b]] of Object.entries(links))carveOutdoorPortal(side,a,b);
 // Cut authored, walkable corridors to their edge openings. Do not create
 // disconnected portals into thick trees, hedges or decorative rock.
 const vertical=(x1,x2,y1,y2)=>{for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
  tiles[y][x]=T.path;villageObstacles.delete(key(x,y));route1Blocked.delete(key(x,y));
 }};
 const horizontal=(x1,x2,y1,y2)=>{for(let x=x1;x<=x2;x++)for(let y=y1;y<=y2;y++){
  tiles[y][x]=T.path;villageObstacles.delete(key(x,y));route1Blocked.delete(key(x,y));
 }};
 if(s.area==='route1')vertical(15,18,0,14);
 if(s.area==='forest'){vertical(15,18,10,H-1);horizontal(15,W-1,12,14);}
 if(s.area==='town')vertical(16,18,0,14);
 if(s.area==='route2')vertical(16,18,12,H-1);
 if(s.area==='route3')vertical(17,19,12,H-1);
 if(s.area==='garden'){vertical(17,19,0,14);horizontal(25,W-1,12,14);}
 if(s.area==='route4'||s.area==='ridge')horizontal(0,W-1,12,14);
}
function buildExpansionArea(area){
 const d=REGIONAL_EXPANSION[area],biome=d.biome,urban=d.kind==='town'||area==='leagueGrounds'||area==='eclipseSite';
 const cx=18,cy=13;
 borders(['canyon','volcanic','snow','highland','ancient'].includes(biome)?T.rock:T.tree);
 // Coast, wetland pools, rocky escarpments and vegetation occupy coherent bands,
 // not randomly stamped sprites. Settlement plots are kept clear for phase 2.
 if(!urban){
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const seed=naturalSeed(x+d.col*101,y+d.row*103);
   const edge=Math.sin(x*.31+d.col)*2+Math.cos(y*.28)*2;
   if(biome==='coast'&&y>H-10+edge)put(x,y,T.water);
   else if(biome==='marsh'&&((x-8)**2/32+(y-24)**2/65<1||(x-W+9)**2/45+(y-25)**2/60<1))put(x,y,T.water);
   else if(['canyon','volcanic','snow','highland','ancient'].includes(biome)&&(y<5+edge||y>H-6+edge||x<4+edge||x>W-5+edge))put(x,y,T.rock);
   else if((biome==='marsh'||biome==='coast')&&seed%31<4)put(x,y,T.tall);
   else if((biome==='highland'||biome==='snow')&&seed%39<3)put(x,y,T.tree);
   else if((biome==='canyon'||biome==='volcanic'||biome==='ancient')&&seed%47<3)put(x,y,T.rock);
   else if(seed%53<3)put(x,y,T.flower);
  }
 }else{
  // Two facing street blocks, a central plaza and open future building lots.
  rect(5,4,W-10,6,T.grass);rect(5,18,W-10,8,T.grass);
  rect(12,10,13,8,T.stone);
  rect(5,11,W-10,5,T.path);rect(17,3,3,H-6,T.path);
  for(let x=6;x<W-5;x+=9){rect(x,9,3,3,T.path);rect(x,16,3,3,T.path)}
  for(let x=4;x<W-3;x+=5)for(const y of [3,H-4])if(tiles[y]?.[x]===T.grass)put(x,y,biome==='volcanic'||biome==='canyon'?T.rock:T.tree);
 }
 // Each route has an optional scenic spur; reserve sites have a distinct open clearing.
 if(!urban&&d.kind!=='route'){rect(8,cy,3,Math.min(12,H-cy-3),T.path);rect(8,cy+8,13,3,T.path);rect(18,cy,3,11,T.path)}
 if(d.kind==='reserve'){rect(11,18,15,10,T.grass);rect(16,13,5,13,T.path)}
 if(area==='victoryRoad'){rect(7,18,3,9,T.stone);rect(7,24,24,3,T.stone);rect(28,16,3,11,T.stone)}
 // Main junction for settled areas; wilderness uses biome trails and final routed approaches.
 rect(cx-1,cy-1,3,3,T.path);
 if(d.kind!=='route')for(const [side,[dest,a,b]] of Object.entries(OUTDOOR_LINKS[area]||{})){
  if(side==='left')rect(0,a,cx+2,b-a+1,T.path);
  if(side==='right')rect(cx-1,a,W-cx+1,b-a+1,T.path);
  if(side==='up')rect(a,0,b-a+1,cy+2,T.path);
  if(side==='down')rect(a,cy-1,b-a+1,H-cy+1,T.path);
 }
 if(SETTLEMENT_PLANS[area])return; // final settlement uses its full authored dimensions
 if(area==='coastRoute'||area==='harborTown')buildCoastalLandscape(area);
 if(area==='marshRoute'||area==='marshTown')buildMarshLandscape(area);
 if(area==='canyonRoute'||area==='canyonTown')buildCanyonLandscape(area);
 if(isVolcanicDistrict(area))buildVolcanicLandscape(area);
 if(area==='ashPass')buildAshPassLandscape();
 if(isSnowDistrict(area))buildSnowLandscape(area);
 if(area==='highlandTown')buildHighlandLandscape();
 if(area==='ancientRoute'||area==='ancientTown')buildAncientLandscape(area);
 if(area==='victoryRoad')buildVictoryLandscape();
 if(typeof populateExpansionArea==='function')populateExpansionArea(area);
}
// Authored population is built before scenery so yards avoid NPC home cells.
// Phase 5: special-site geography and neutral, non-battling attendants.
// No story progression, legendary species assignment or capture rules are authored here.
// Phase 9.1: authored shoreline geography, preserving the original street network.
function coastalShoreline(x){return 29+Math.round(Math.sin(x*.29)*1.5+Math.cos(x*.15)*1.2)}
function coastalDeckCell(area,x,y){
 if(area==='harborTown')return (x>=8&&x<=10&&y>=30&&y<=37)||(x>=5&&x<=15&&y>=32&&y<=33);
 return area==='coastRoute'&&x>=18&&x<=20&&y>=29&&y<=34;
}
function buildCoastalLandscape(area){
 if(area==='coastRoute'){
  // Sandy dunes, inland meadow and a continuous ocean edge.
  for(let x=1;x<W-1;x++)for(let y=25;y<H-1;y++){
   if(y>=coastalShoreline(x)+2)put(x,y,T.water);
   else if(y>=coastalShoreline(x)-2)put(x,y,T.grass);
  }
  for(const [x,y,w,h] of [[5,5,7,5],[23,6,9,4],[30,19,7,5],[4,20,4,4]]){
   for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass&&naturalSeed(xx,yy)%5!==0)put(xx,yy,T.tall);
  }
  // Short scenic promenade from the existing coastal trail.
  rect(18,22,3,13,T.path);rect(8,22,13,3,T.path);
  for(const [x,y] of [[3,27],[4,28],[13,29],[14,30],[27,28],[28,29],[36,30]])if(tiles[y]?.[x]===T.grass)put(x,y,T.rock);
 }else{
  // A sheltered harbor basin and two connected wooden quays, separate from the sanctuary road.
  rect(3,31,13,7,T.water);rect(8,27,3,11,T.path);rect(5,32,11,2,T.path);
  rect(3,29,13,2,T.stone);rect(8,29,3,2,T.path);
  rect(3,27,4,2,T.grass);rect(12,27,4,2,T.grass);
 }
}
// Phase 9.2: interconnected pools, raised walkways and reed-covered islands.
// Geometry is authored before NPC population, and never touches building lots.
function marshDeckCell(area,x,y){
 if(area==='marshRoute')return (x>=8&&x<=10&&y>=16&&y<=29)||(x>=8&&x<=32&&y>=27&&y<=29)||(x>=30&&x<=32&&y>=16&&y<=29)||(x>=17&&x<=19&&y>=16&&y<=29);
 if(area==='marshTown')return (x>=8&&x<=10&&y>=28&&y<=36)||(x>=5&&x<=14&&y>=33&&y<=35);
 return false;
}
function buildMarshLandscape(area){
 if(area==='marshRoute'){
  // Irregular shallow basins separated by walkable wet meadows.
  for(let y=17;y<H-2;y++)for(let x=2;x<W-2;x++){
   const wobble=.13*Math.sin(x*.74+y*.35);
   const west=(x-8)**2/39+(y-26)**2/92;
   const east=(x-31)**2/52+(y-26)**2/91;
   const south=(x-20)**2/36+(y-34)**2/18;
   if(Math.min(west,east,south)<1+wobble)put(x,y,T.water);
   else if(tiles[y]?.[x]===T.grass&&Math.min(west,east,south)<1.75&&naturalSeed(x,y)%4!==0)put(x,y,T.tall);
  }
  // Three approaches from the main east-west trail and a connecting loop.
  rect(8,14,3,16,T.path);rect(17,14,3,16,T.path);rect(30,14,3,16,T.path);rect(8,27,25,3,T.path);
  // Dry islands and habitat patches stay away from the bridge deck.
  for(const [x,y,w,h] of [[4,5,7,5],[25,5,8,5],[13,20,3,5],[23,20,4,5]]){
   for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass&&naturalSeed(xx,yy)%5!==0)put(xx,yy,T.tall);
  }
 }else if(area==='marshTown'){
  // Public wetland garden, entirely south of the Gym and west of the sanctuary road.
  for(let y=30;y<=37;y++)for(let x=3;x<=15;x++){
   const r=(x-9)**2/45+(y-34)**2/16;
   put(x,y,r<1.1?T.water:r<1.5?T.tall:T.grass);
  }
  rect(8,26,3,11,T.path);rect(5,33,10,3,T.path);
  // Approach from the existing street; all residences and services retain their doors.
  rect(4,28,4,2,T.grass);rect(11,28,5,2,T.grass);
 }
}
// Phase 9.3: coherent sandstone ridges and protected scenic trails.
function canyonCliffCell(area,x,y,w,h){
 if(area==='canyonRoute'){
  const north=5+Math.round(2*Math.sin(x*.26)+Math.cos(x*.51));
  const south=h-6+Math.round(Math.sin(x*.32)*2);
  if(y<=north||y>=south)return true;
  const ridge=(cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<1+.12*Math.sin(x*.7+y*.4);
  return ridge(10,8,5,4)||ridge(30,8,7,4)||ridge(5,24,4,7)||ridge(35,25,5,8)||ridge(14,31,5,3)||ridge(27,31,5,3);
 }
 if(area==='canyonTown')return y>=h-4&&x>=3&&x<w-3&&Math.abs(x-18)>2;
 return false;
}
function buildCanyonLandscape(area){
 if(area==='canyonRoute'){
  // The existing three-wide east-west road and southward facility connection
  // remain open. Cliff bands are placed only outside authored roads.
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   if(tiles[y][x]===T.path)continue;
   if(canyonCliffCell(area,x,y,W,H))put(x,y,T.rock);
   else if(tiles[y][x]===T.rock)put(x,y,T.grass);
  }
  // A winding side trail connects the two overlooks to the main road.
  rect(9,14,3,9,T.path);rect(9,20,8,3,T.path);
  rect(14,20,3,7,T.path);rect(14,24,16,3,T.path);
  rect(27,18,3,9,T.path);rect(27,18,7,3,T.path);rect(31,14,3,7,T.path);
  for(const [x,y,w,h] of [[5,8,4,3],[21,8,5,3],[20,18,5,5],[7,28,4,3],[30,28,4,3]]){
   for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass&&naturalSeed(xx,yy)%4!==0)put(xx,yy,T.tall);
  }
 }else if(area==='canyonTown'){
  // A stone terrace and public overlook south of the service street.
  // Do not move lots, doors, or the original public square.
  rect(5,29,10,5,T.stone);rect(9,26,3,4,T.path);rect(14,30,5,3,T.path);
  for(const o of settlementPublicProps(area))if(o.x<16&&o.y>=29)rect(o.x,o.y,o.w,o.h,T.grass);
  for(let y=H-4;y<H-1;y++)for(let x=3;x<W-3;x++)if(tiles[y][x]===T.grass&&canyonCliffCell(area,x,y,W,H))put(x,y,T.rock);
  for(const [x,y] of [[3,30],[4,32],[15,33],[21,34],[35,33],[37,30]])if(tiles[y]?.[x]===T.grass)put(x,y,T.rock);
 }
}
// Phase 9.4: geothermal landscape, distinct from the later Ash Pass overhaul.
function isVolcanicDistrict(area){return area==='volcanicRoute'||area==='volcanicTown'}
function volcanicRidgeCell(area,x,y,w,h){
 if(area==='volcanicRoute'){
  const ridge=(cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<1+.14*Math.sin(x*.6+y*.9);
  return y<=4+Math.round(2*Math.sin(x*.33))||y>=h-4+Math.round(Math.cos(x*.4))||ridge(7,8,4,3)||ridge(29,7,7,4)||ridge(4,26,3,8)||ridge(35,27,4,8);
 }
 return area==='volcanicTown'&&y>=h-4&&x>=3&&x<w-3&&Math.abs(x-18)>2;
}
function geothermalPoolCell(area,x,y){
 if(area==='volcanicRoute')return ((x-8)/4.5)**2+((y-29)/5)**2<1+.12*Math.sin(x+y)||((x-29)/5.5)**2+((y-29)/4.5)**2<1+.1*Math.cos(x-y);
 return area==='volcanicTown'&&((x-9)/5)**2+((y-33)/4)**2<1+.1*Math.sin(x+y);
}
function buildVolcanicLandscape(area){
 if(area==='volcanicRoute'){
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   if(tiles[y][x]===T.path)continue;
   if(geothermalPoolCell(area,x,y))put(x,y,T.water);
   else if(volcanicRidgeCell(area,x,y,W,H))put(x,y,T.rock);
   else if(tiles[y][x]===T.rock)put(x,y,T.grass);
  }
  // Linked mineral-spring overlooks with a broad central approach.
  rect(12,14,3,13,T.path);rect(12,24,16,3,T.path);
  rect(25,14,3,13,T.path);
  rect(10,24,2,3,T.stone);rect(28,24,3,2,T.stone);
  for(const [x,y,w,h] of [[5,6,5,4],[21,8,5,3],[16,18,5,4],[19,30,5,4]]){
   for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass&&naturalSeed(xx,yy)%4!==0)put(xx,yy,T.tall);
  }
 }else{
  // Public hot spring garden beyond the residential street, outside every lot.
  for(let y=29;y<=37;y++)for(let x=3;x<=15;x++){
   if(geothermalPoolCell(area,x,y))put(x,y,T.water);
   else if(tiles[y]?.[x]===T.grass)put(x,y,T.stone);
  }
  rect(8,26,3,3,T.path);rect(5,28,9,1,T.path);
  rect(13,28,3,7,T.path);
  for(const o of settlementPublicProps(area))if(o.x<16&&o.y>=29)rect(o.x,o.y,o.w,o.h,T.grass);
  for(let y=H-4;y<H-1;y++)for(let x=3;x<W-3;x++)if(tiles[y][x]===T.grass&&volcanicRidgeCell(area,x,y,W,H))put(x,y,T.rock);
 }
}
// Phase 9.5: Ashen Pass, a dry eroded saddle distinct from the mineral springs.
function ashRidgeCell(x,y,w,h){
 const ridge=(cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<1+.14*Math.sin(x*.53+y*.77);
 return y<=4+Math.round(1.8*Math.sin(x*.33))||x>=w-4+Math.round(Math.sin(y*.3))||
 ridge(8,7,5,4)||ridge(24,7,8,4)||ridge(34,17,6,9)||ridge(6,25,4,6)||ridge(28,28,5,4);
}
function buildAshPassLandscape(){
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  if(tiles[y][x]===T.path)continue;
  put(x,y,ashRidgeCell(x,y,W,H)?T.rock:T.grass);
 }
 // Keep west and south portals at their established positions.
 // A secondary loop climbs around the eastern escarpment and rejoins the main trail.
 rect(17,12,3,H-12,T.path);
 rect(19,12,11,3,T.path);rect(27,14,3,9,T.path);
 rect(19,21,11,3,T.path);
 rect(8,14,3,9,T.path);rect(8,20,10,3,T.path);
 // Dry scrub habitat pockets, with no additional encounter rules.
 for(const [x,y,w,h] of [[12,6,5,5],[21,16,5,4],[11,26,5,4],[31,25,5,4]]){
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass&&naturalSeed(xx,yy)%4!==0)put(xx,yy,T.tall);
 }
}
// Phase 9.6: frozen alpine lakes, evergreen stands and cleared winter roads.
function isSnowDistrict(area){return area==='snowRoute'||area==='snowTown'}
function snowLakeCell(area,x,y){
 if(area==='snowRoute')return ((x-27)/7)**2+((y-25)/5)**2<1+.09*Math.sin(x+y);
 return area==='snowTown'&&((x-9)/5)**2+((y-30)/3)**2<1+.08*Math.cos(x-y);
}
function buildSnowLandscape(area){
 if(area==='snowRoute'){
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   if(tiles[y][x]===T.path)continue;
   const seed=naturalSeed(x,y),north=4+Math.round(Math.sin(x*.31)*2),south=H-4+Math.round(Math.cos(x*.4));
   const grove=((x-8)/6)**2+((y-7)/4)**2<1||((x-30)/7)**2+((y-7)/4)**2<1||((x-6)/4)**2+((y-24)/6)**2<1;
   if(snowLakeCell(area,x,y))put(x,y,T.water);
   else if(y<=north||y>=south)put(x,y,T.rock);
   else if(grove&&seed%5<3)put(x,y,T.tree);
   else put(x,y,T.grass);
  }
  // Lake overlook loop, with no walking on frozen water.
  rect(18,14,3,14,T.path);rect(18,17,18,3,T.path);rect(34,14,3,10,T.path);
  rect(18,27,3,2,T.stone);
  for(const [x,y,w,h] of [[11,6,5,4],[22,7,5,4],[12,25,5,4],[31,29,5,3]]){
   for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass&&naturalSeed(xx,yy)%4!==0)put(xx,yy,T.tall);
  }
 }else{
  // South garden sits beyond the house frontage and outside all building lots.
  for(let y=28;y<H-1;y++)for(let x=3;x<=15;x++)if(snowLakeCell(area,x,y)&&tiles[y]?.[x]!==T.path)put(x,y,T.water);
  rect(14,26,3,6,T.path);rect(12,27,3,1,T.stone);
  for(const [x,y] of [[3,29],[4,32],[16,30],[21,31],[37,28],[40,30]])if(tiles[y]?.[x]===T.grass)put(x,y,T.tree);
  for(const o of settlementPublicProps(area))if(o.x<17&&o.y>=28)rect(o.x,o.y,o.w,o.h,T.grass);
 }
}
// Phase 9.7: terraced hillside gardens, connected by broad stone steps.
// Elevation is visual only; solid retaining walls use the existing rock collision.
function highlandWallCell(x,y){
 return (y===32&&((x>=3&&x<=7)||(x>=11&&x<=15)||(x>=22&&x<=25)||(x>=31&&x<=38)))||
 (y===28&&((x>=3&&x<=5)||(x>=12&&x<=15)));
}
function highlandStepCell(x,y){return (x>=8&&x<=10&&y>=28&&y<=32)||(x>=17&&x<=19&&y>=28&&y<=32);}
function buildHighlandLandscape(){
 // All new construction is below the southern building frontage.
 rect(3,28,13,5,T.grass);rect(6,29,6,2,T.stone);
 rect(8,26,3,7,T.path);rect(17,27,3,6,T.path);
 rect(11,30,6,2,T.stone);rect(20,31,2,2,T.stone);
 rect(6,28,2,1,T.stone);rect(11,28,1,1,T.stone);
 for(let y=28;y<H-1;y++)for(let x=2;x<W-2;x++){
  if(highlandWallCell(x,y)&&tiles[y][x]===T.grass)put(x,y,T.rock);
 }
 for(const [x,y] of [[4,29],[5,30],[12,29],[13,29],[14,30],[3,31],[15,31],[36,28],[37,29]])if(tiles[y]?.[x]===T.grass)put(x,y,T.flower);
 // Public furniture remains on reserved pockets, not stairways or retaining walls.
 for(const o of settlementPublicProps('highlandTown'))if(o.x<17&&o.y>=28)rect(o.x,o.y,o.w,o.h,T.grass);
}
// Phase 9.8: preserved ruins, without assigning their builders or history.
function ancientRuinKind(area,x,y){
 if(area==='ancientRoute'){
  if((y===5&&x>=5&&x<=13)||(y===8&&x>=25&&x<=35)||(x===5&&y>=6&&y<=10)||(x===35&&y>=9&&y<=10)||(y===30&&x>=5&&x<=15)||(y===29&&x>=25&&x<=34))return 'wall';
  if([[7,9],[12,9],[27,10],[33,10],[6,27],[14,27],[25,26],[34,26]].some(([a,b])=>a===x&&b===y))return 'pillar';
 }
 if(area==='ancientTown'){
  if(y===32&&((x>=3&&x<=7)||(x>=12&&x<=15)))return 'wall';
  if(y===29&&(x===4||x===14))return 'pillar';
 }
 return null;
}
function buildAncientLandscape(area){
 if(area==='ancientRoute'){
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   if(tiles[y][x]===T.path)continue;
   const ruin=ancientRuinKind(area,x,y);
   if(ruin)put(x,y,T.rock);
   else if(tiles[y][x]===T.rock&&x>3&&x<W-4&&y>4&&y<H-4)put(x,y,T.grass);
  }
  // Three clear approaches, a linked southern courtyard, and northern viewing paths.
  rect(9,14,3,13,T.path);rect(18,14,3,13,T.path);rect(29,14,3,13,T.path);
  rect(9,24,23,3,T.stone);rect(8,10,3,3,T.path);rect(29,10,3,3,T.path);
  for(const [x,y,w,h] of [[5,16,3,6],[13,17,4,5],[23,17,4,5],[33,19,5,5]]){
   for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass&&naturalSeed(xx,yy)%4!==0)put(xx,yy,T.tall);
  }
 }else{
  rect(3,28,13,5,T.grass);rect(8,26,3,7,T.path);rect(5,30,9,2,T.stone);
  rect(8,30,3,3,T.path);rect(11,30,6,2,T.stone);
  for(let y=28;y<H-1;y++)for(let x=3;x<=15;x++)if(ancientRuinKind(area,x,y)&&tiles[y][x]===T.grass)put(x,y,T.rock);
  for(const o of settlementPublicProps(area))if(o.x<17&&o.y>=28)rect(o.x,o.y,o.w,o.h,T.grass);
 }
}
// Phase 9.9: landscape only; legendary identities and capture rules remain untouched.
function sanctuaryKind(area){return ({legendaryReserveA:'coast',legendaryReserveB:'marsh',legendaryReserveC:'volcanic'})[area]||null}
function sanctuaryMonumentCell(area,x,y){
 return !!sanctuaryKind(area)&&((y===29&&(x===13||x===25))||(y===32&&x>=16&&x<=22)||(y===31&&(x===16||x===22)));
}
function sanctuaryDeckCell(area,x,y){
 return area==='legendaryReserveB'&&((x>=8&&x<=10&&y>=13&&y<=29)||(x>=28&&x<=30&&y>=13&&y<=29)||(y>=27&&y<=29&&x>=8&&x<=30));
}
function buildSanctuaryLandscape(area){
 const kind=sanctuaryKind(area);if(!kind)return;
 for(let y=2;y<H-1;y++)for(let x=2;x<W-2;x++){
  if(tiles[y][x]===T.path&&y<=14)continue;
  let t=T.grass;
  if(kind==='coast'){
   const shore=H-6+Math.round(Math.sin(x*.29)*2);
   if(y>=shore)t=T.water;
   else if((x<8||x>W-9)&&y>16&&naturalSeed(x,y)%5<2)t=T.rock;
   else if(y<11&&Math.abs(x-18)>6&&naturalSeed(x,y)%5<2)t=T.tree;
  }else if(kind==='marsh'){
   const basin=Math.min(((x-8)/6)**2+((y-23)/9)**2,((x-32)/7)**2+((y-23)/9)**2);
   if(basin<1+.1*Math.sin(x+y))t=T.water;
   else if(basin<1.5)t=T.tall;
   else if(y<11&&Math.abs(x-18)>6&&naturalSeed(x,y)%5<2)t=T.tree;
  }else{
   const basin=Math.min(((x-7)/4)**2+((y-25)/6)**2,((x-33)/5)**2+((y-25)/6)**2);
   if(basin<1)t=T.water;
   else if(x<5||x>W-6||y>H-4||((x-31)/7)**2+((y-8)/4)**2<1)t=T.rock;
  }
  put(x,y,t);
 }
 rect(17,0,3,32,T.path);rect(13,19,13,9,T.stone);rect(17,19,3,13,T.path);rect(15,28,9,3,T.stone);rect(17,28,3,4,T.path);
 if(kind==='coast'){
  rect(8,15,3,15,T.path);rect(8,15,25,3,T.path);rect(8,27,9,3,T.path);rect(30,15,3,15,T.path);rect(24,27,9,3,T.path);
  for(const [x,y] of [[11,21],[12,24],[26,21],[27,24],[10,31],[28,31]])if(tiles[y]?.[x]===T.grass)put(x,y,T.flower);
 }else if(kind==='marsh'){
  rect(8,13,3,17,T.path);rect(8,13,23,2,T.path);rect(28,13,3,17,T.path);rect(8,27,23,3,T.path);
  rect(15,21,2,4,T.water);rect(22,21,2,4,T.water);
 }else{
  rect(9,15,9,3,T.path);rect(9,15,3,12,T.path);rect(9,24,5,3,T.stone);
  rect(19,15,11,3,T.path);rect(27,15,3,12,T.path);rect(25,24,5,3,T.stone);
 }
 for(let y=28;y<=32;y++)for(let x=12;x<=26;x++)if(sanctuaryMonumentCell(area,x,y))put(x,y,T.rock);
 rect(11,17,3,2,T.grass);
}
// Phase 9.10: closed research compound, environmental only.
function eclipseGroundKind(x,y){
 if((y===3||y===11)&&x>=5&&x<=36)return 'fenceH';
 if((x===5||x===36)&&y>=4&&y<=10)return 'fenceV';
 if(x>=8&&x<=16&&y>=5&&y<=9)return 'lab';
 if(x>=22&&x<=32&&y>=5&&y<=9)return 'warehouse';
 if(y===21&&x>=7&&x<=10)return 'cargo';
 if(y===24&&x>=27&&x<=30)return 'equipment';
 if((x===14||x===23)&&y===16)return 'sign';
 return null;
}
function buildEclipseLandscape(){
 // North entrance remains open through the center of the secured perimeter.
 for(let y=2;y<H-1;y++)for(let x=2;x<W-2;x++){
  if(tiles[y][x]===T.path)continue;
  put(x,y,T.grass);
 }
 rect(7,4,28,7,T.stone);rect(7,12,28,5,T.stone);
 rect(7,19,9,7,T.stone);rect(22,19,12,8,T.stone);
 rect(17,0,3,32,T.path);rect(9,13,25,3,T.path);
 rect(14,19,3,10,T.path);rect(19,27,11,3,T.path);
 for(let y=3;y<=24;y++)for(let x=5;x<=36;x++){
  const kind=eclipseGroundKind(x,y);if(!kind)continue;
  if((kind==='fenceH'||kind==='fenceV')&&x>=17&&x<=19)continue;
  put(x,y,kind==='lab'||kind==='warehouse'?T.roof:T.rock);
 }
 // Public access stops at closed building facades; no doors or story triggers.
 rect(11,17,3,2,T.grass);
}
// Phase 9.11: the final mountain approach and closed regional League.
function victoryRidgeCell(x,y,w,h){
 const ridge=(cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<1+.12*Math.sin(x*.7+y*.4);
 return y<=4+Math.round(2*Math.sin(x*.3))||y>=h-4+Math.round(Math.cos(x*.4))||ridge(8,8,5,4)||ridge(29,7,8,4)||ridge(5,23,4,7)||ridge(35,24,5,7);
}
function buildVictoryLandscape(){
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  if(tiles[y][x]===T.path||tiles[y][x]===T.stone)continue;
  if(victoryRidgeCell(x,y,W,H))put(x,y,T.rock);
  else if(tiles[y][x]===T.rock)put(x,y,T.grass);
 }
 rect(8,14,3,13,T.path);rect(18,14,3,13,T.path);rect(28,14,3,13,T.path);
 rect(8,24,23,3,T.stone);rect(12,27,5,2,T.stone);rect(23,27,5,2,T.stone);
 for(const [x,y] of [[12,8],[14,9],[23,9],[33,10],[12,29],[31,29]])if(tiles[y]?.[x]===T.grass)put(x,y,T.tree);
}
function leagueFeature(x,y){
 if(x>=8&&x<=33&&y>=3&&y<=10)return 'palace';
 if(y===17&&(x===8||x===33))return 'pillar';
 if(y===25&&(x===10||x===31))return 'pillar';
 if(y===26&&((x>=6&&x<=9)||(x>=32&&x<=35)))return 'wall';
 if((x===7||x===34)&&y>=20&&y<=23)return 'wall';
 return null;
}
function leagueStairCell(x,y){return x>=16&&x<=25&&y>=11&&y<=14}
function buildLeagueLandscape(){
 // Leave the original east portal connected to the entire grand court.
 for(let y=2;y<H-1;y++)for(let x=2;x<W-2;x++)if(tiles[y][x]!==T.path)put(x,y,T.grass);
 rect(8,3,26,8,T.roof);
 put(20,10,T.door);
 rect(14,11,14,5,T.stone);rect(16,11,10,4,T.path);
 rect(12,15,18,14,T.stone);rect(18,15,6,15,T.path);
 rect(18,12,W-18,3,T.path);rect(9,19,24,3,T.path);
 rect(9,24,24,2,T.stone);
 for(let y=16;y<=26;y++)for(let x=6;x<=35;x++)if(leagueFeature(x,y))put(x,y,T.rock);
 for(const [x,y] of [[5,17],[36,17],[5,28],[36,28],[9,29],[32,29]])if(tiles[y]?.[x]===T.grass)put(x,y,T.tree);
 for(const [x,y] of [[10,16],[30,16],[10,22],[30,22],[13,30],[28,30]])if(tiles[y]?.[x]===T.grass)rect(x,y,2,1,T.flower);
}
// Phase 13.1: public championship venue; battle systems arrive in later phases.
const CHAMPIONSHIP_ROOMS=[{x:3,y:5,w:13,h:9,name:'Paragon Chamber I'},{x:22,y:5,w:13,h:9,name:'Paragon Chamber II'},{x:3,y:16,w:13,h:8,name:'Paragon Chamber III'},{x:22,y:16,w:13,h:8,name:'Paragon Chamber IV'}];
// Phase 13.2: checkpoint-based challenge. Individual teams are authored in later phases.
const PARAGON_MEMBERS=Object.freeze([
 {id:'paragon-1',slot:0,active:true,name:'Warden Veyra',strategy:'Defensive Strategist',award:1100,dialogue:['A strong defense is not hesitation. It is preparation.','Show me how you break a carefully built defense.'],team:[{speciesId:'cr-046-flitwing',level:63,moves:['steel-iron-guard','metal-clang','gear-grind','restore-spark']},{speciesId:'cr-073-petaloor',level:63,moves:['bark-shelter','septic-sting','sunpetal','corrode-claw']},{speciesId:'cr-072-miasmoth',level:64,moves:['antidote-skin','drench-mark','breaker-fang','miasma-lance']},{speciesId:'cr-085-veiloo',level:65,moves:['graveglass-ward','moonlit-echo','veil-ripper','restore-spark']},{speciesId:'cr-017-barkwarden',level:65,moves:['battle-breath','breaker-kick','force-palm','feint-stare']},{speciesId:'cr-144-gemhorn',level:66,moves:['bedrock-brace','geode-burst','boulderfall','second-breath']}]},
 {id:'paragon-2',slot:1,active:true,name:'Marshal Kael',strategy:'Offensive Strategist',award:1250,dialogue:['Momentum wins battles. Every opening is an opportunity.','Show me whether your team can withstand relentless pressure.'],team:[{speciesId:'cr-012-falgrath',level:67,moves:['feather-jab','gale-whisper','updraft-poise','wingline-cut']},{speciesId:'cr-105-ignifawn',level:67,moves:['pyre-talon','flare-torrent','kindle-heart','cyclone-sweep']},{speciesId:'cr-184-zappet',level:68,moves:['thunderhook','skywire-flash','cyclone-sweep','tempest-conduit']},{speciesId:'cr-206-kickquill',level:68,moves:['comet-uppercut','focused-impact','hollow-star','victory-burst']},{speciesId:'cr-161-torchmink',level:69,moves:['pyre-talon','flare-torrent','breaker-fang','volcanic-rend']},{speciesId:'cr-174-psychelet',level:70,moves:['cerebral-crash','infinite-focus','volcanic-rend','kindle-heart']}]},
 {id:'paragon-3',slot:2,active:true,name:'Sage Nyra',strategy:'Battlefield Control Strategist',award:1400,dialogue:['Power alone cannot decide the outcome of every battle.','Control the field, read the conditions, and make every turn count.'],team:[{speciesId:'cr-202-vialisk',level:71,moves:['septic-sting','corrode-claw','sporegas','poison-marsh']},{speciesId:'cr-112-chargill',level:71,moves:['nerve-jolt','ion-rush','plasma-needle','storm-net']},{speciesId:'cr-195-veilwhisk',level:72,moves:['dread-whisper','eclipse-slice','magma-whorl','long-shadow']},{speciesId:'cr-146-flurryfin',level:72,moves:['chillbind','sleet-slash','magma-whorl','whiteout']},{speciesId:'cr-158-dewfin',level:73,moves:['drench-mark','undertow-grip','rainneedle','floodplain']},{speciesId:'cr-061-synapip',level:74,moves:['confound','mindscythe','starlit-idea','dreamfield']}]},
 {id:'paragon-4',slot:3,active:true,name:'Arbiter Soren',strategy:'Adaptive Strategist',award:1600,dialogue:['Every strategy has a weakness. Every weakness has an answer.','Show me that you can adapt when your first plan fails.'],team:[{speciesId:'cr-137-strikeling',level:75,moves:['spiral-elbow','magma-whorl','coalguard','pressure-lock']},{speciesId:'cr-190-hailhorn',level:75,moves:['prism-flurry','avalanche-rush','steel-iron-guard','restore-spark']},{speciesId:'cr-197-spectrill',level:76,moves:['soulhook','crystal-fault','spirit-focus','haunt-mark']},{speciesId:'cr-093-prismew',level:76,moves:['thought-needle','snowmelt-ray','confound','dreamfield']},{speciesId:'cr-029-venomwake',level:77,moves:['ripple-jab','mire-spray','tidal-calm','second-breath']},{speciesId:'cr-191-polarip',level:78,moves:['frozen-arc','hollow-star','graveglass-ward','second-breath']}]}
]);
function normalizeParagonProgress(state){
 const old=state.paragonProgress&&typeof state.paragonProgress==='object'&&!Array.isArray(state.paragonProgress)?state.paragonProgress:{};
 const cleared=[];
 if(old.registered===true&&Array.isArray(old.cleared))for(const m of PARAGON_MEMBERS){if(old.cleared[cleared.length]!==m.id)break;cleared.push(m.id);}
 const championDefeated=cleared.length===PARAGON_MEMBERS.length&&old.championDefeated===true;
 state.paragonProgress={...old,registered:old.registered===true,cleared,championDefeated,ceremonyComplete:championDefeated&&old.ceremonyComplete===true,losses:Number.isSafeInteger(old.losses)&&old.losses>=0?old.losses:0};
 if(!championDefeated)delete state.paragonProgress.hallOfFame;
 return state.paragonProgress;
}
function paragonStatus(state){
 const p=normalizeParagonProgress(state),eligible=leagueEligible(state);
 return {registered:p.registered,cleared:p.cleared.length,next:eligible&&p.registered?PARAGON_MEMBERS[p.cleared.length]||null:null,championEligible:eligible&&p.registered&&p.cleared.length===PARAGON_MEMBERS.length};
}
function registerParagon(state){
 if(!leagueEligible(state))return false;
 normalizeParagonProgress(state).registered=true;return true;
}
function paragonChamberOpen(slot,state){
 const status=paragonStatus(state);
 return leagueEligible(state)&&status.registered&&Number.isInteger(slot)&&slot>=0&&slot<PARAGON_MEMBERS.length&&slot<=status.cleared;
}
function paragonBattleReady(id,state){
 const status=paragonStatus(state),m=status.next;
 return !!m&&m.id===id&&m.active===true&&Array.isArray(m.team)&&m.team.length>0;
}
function recordParagonWin(id,state){
 if(!paragonBattleReady(id,state))return false;
 state.paragonProgress.cleared.push(id);return true;
}
function recordParagonLoss(state){
 const p=normalizeParagonProgress(state);p.losses++;return p.losses;
}
// Phase 13.7: the childhood rival's final team retains the original partner.
const CHAMPION_ID='champion-rival';
const CHAMPION_PARTNERS={
 Water:{speciesId:'cr-003-starter-water-3',level:85,moves:['starter-water-tidal-heart','undertow-grip','rainneedle','foam-burst']},
 Rock:{speciesId:'cr-006-starter-rock-3',level:85,moves:['starter-rock-bedrock-vow','flint-hammer','geode-burst','shardbeam']},
 Electric:{speciesId:'cr-009-starter-electric-3',level:85,moves:['starter-electric-storm-promise','ion-rush','plasma-needle','voltstream']}
};
function championRoster(state){
 const rival=['Water','Rock','Electric'].includes(state.rival)?state.rival:({Rock:'Water',Water:'Electric',Electric:'Rock'}[state.starter]);
 if(!rival)return [];
 const coverage={
 Water:{speciesId:'cr-184-zappet',level:82,moves:['thunderhook','skywire-flash','cyclone-sweep','nerve-jolt']},
 Rock:{speciesId:'cr-161-torchmink',level:82,moves:['pyre-talon','flare-torrent','breaker-fang','coalguard']},
 Electric:{speciesId:'cr-197-spectrill',level:82,moves:['soulhook','hollow-star','crystal-fault','haunt-mark']}
 };
 return [
 {speciesId:'cr-012-falgrath',level:80,moves:['feather-jab','gale-whisper','updraft-poise','wingline-cut']},
 {speciesId:'cr-046-flitwing',level:81,moves:['steel-iron-guard','metal-clang','gear-grind','restore-spark']},
 coverage[rival],
 {speciesId:'cr-073-petaloor',level:83,moves:['thornpath','sunpetal','septic-sting','bark-shelter']},
 {speciesId:'cr-062-parryfin',level:84,moves:['kinetic-wave','alloy-rush','final-roundhouse','pressure-lock']},
 CHAMPION_PARTNERS[rival]
 ].map(t=>({...t,moves:t.moves.slice()}));
}
function championBattleReady(state){
 return paragonStatus(state).championEligible&&!state.paragonProgress.championDefeated&&championRoster(state).length===6;
}
function recordChampionWin(state){
 if(!championBattleReady(state))return false;
 state.paragonProgress.championDefeated=true;
 state.paragonProgress.hallOfFame=championshipSnapshot(state,false);
 return true;
}
// Phase 13.8: immutable-by-design historical record, separate from the live party.
function championshipSnapshot(state,legacy=false){
 const party=legacy?[]:(Array.isArray(state.party)?state.party:[]).filter(p=>p&&!(p.isEgg===true&&p.egg)).slice(0,8).map(p=>({
  speciesId:typeof p.speciesId==='string'?p.speciesId:null,
  name:String(p.name||p.type||'Critter'),types:(Array.isArray(p.types)?p.types:[p.type]).filter(t=>typeof t==='string').slice(0,2),
  level:Math.max(1,Math.min(100,Math.floor(Number(p.level)||1)))
 }));
 return {version:1,trainer:String(state.name||'Trainer'),day:legacy?null:Math.max(1,Math.floor(Number(state.worldDay)||1)),starter:state.starter||null,party,legacy};
}
function championRecognized(state){
 return paragonStatus(state).championEligible&&state.paragonProgress.championDefeated===true;
}
function ensureHallOfFame(state){
 if(!championRecognized(state))return null;
 const p=state.paragonProgress;
 if(!p.hallOfFame||!Array.isArray(p.hallOfFame.party))p.hallOfFame=championshipSnapshot(state,true);
 const h=p.hallOfFame;
 if(h.party.some(q=>!q||typeof q.name!=='string'||!Array.isArray(q.types)||!Number.isFinite(q.level)))p.hallOfFame=championshipSnapshot(state,true);
 if(p.ceremonyComplete&&Array.isArray(state.trainerProgress?.outfits)&&!state.trainerProgress.outfits.includes('champion'))state.trainerProgress.outfits.push('champion');
 return p.hallOfFame;
}
function completeChampionCeremony(state){
 if(!ensureHallOfFame(state)||state.paragonProgress.ceremonyComplete===true)return false;
 const trainer=state.trainerProgress||(state.trainerProgress={});
 if(!Array.isArray(trainer.outfits))trainer.outfits=['original'];
 if(!trainer.outfits.includes('champion'))trainer.outfits.push('champion');
 state.paragonProgress.ceremonyComplete=true;return true;
}
function hallOfFamePanel(state=s){
 const h=ensureHallOfFame(state);
 if(!h)return '<div class="watchReadOnly">Defeat the Champion to enter the Hall of Fame.</div>';
 return '<div class="watchSectionTitle">Hall of Fame</div><div class="watchToolCard"><strong>Regional Champion · '+escapeHtml(h.trainer)+'</strong><p>'+(h.day===null?'Victory recorded before the Hall of Fame update.':'Inducted · Day '+Number(h.day))+'</p></div>'+
 (h.party.length?h.party.map((p,i)=>'<div class="watchRow"><span>'+critterSpriteTag(p,'watchCritterMini')+escapeHtml(p.name)+' <small>Lv '+Number(p.level)+' · '+escapeHtml(p.types.join(' / '))+'</small></span><span>Slot '+(i+1)+'</span></div>').join(''):'<div class="watchReadOnly">Original winning party was not recorded in this older save.</div>')+
 '<div class="watchReadOnly">'+(state.paragonProgress.ceremonyComplete?'Champion attire unlocked in Wardrobe.':'Victory ceremony available at Championship Hall.')+'</div>';
}
function openHallOfFame(){
 open('Hall of Fame',hallOfFamePanel(s)+'<button class="btn primary" id="hallFameClose">Continue</button>');
 $('hallFameClose').onclick=close;
}
function championCeremony(){
 if(!championRecognized(s))return notifyWorld('Defeat the Champion first.');
 if(s.paragonProgress.ceremonyComplete)return openHallOfFame();
 return say(['Rival: You earned this victory. I am proud of how far we have both come.','Warden Veyra: Your patience and resolve have carried you here.','Marshal Kael: Your courage held strong under pressure.','Sage Nyra: You learned to read the field and make every turn count.','Arbiter Soren: You adapted when it mattered most.','Championship attendant: Your victory is officially recognized. Welcome to the Hall of Fame, Champion.'],()=>{
  if(completeChampionCeremony(s)){save();build();}
  openHallOfFame();
 });
}
function championshipReception(){
 if(championRecognized(s))return s.paragonProgress.ceremonyComplete?openHallOfFame():championCeremony();
 return openParagonRegistration();
}
function championDialogue(){
 if(championRecognized(s))return s.paragonProgress.ceremonyComplete?say(['Champion, you earned that victory. Our journey is far from over.']):championCeremony();
 if(!championBattleReady(s))return notifyWorld('Defeat all four members of The Paragon first.');
 return say(['Remember our first match at the laboratory? We have both come a long way.','I kept training with my original partner, just as I promised.','The Paragon tested your skill. Now show me everything you have learned.'],()=>startChampionBattle());
}
function startChampionBattle(){
 if(!storyAreaMatches('championshipHall')||!championBattleReady(s))return notifyWorld('The Champion challenge is not available.');
 const roster=championRoster(s);
 if(!speciesDataReady||!moveDataReady||roster.some(t=>!speciesRegistry.has(t.speciesId)||t.moves.some(id=>!validMove(id))))return notifyWorld('Critter data is not ready. Please try again.');
 if(firstAlive()<0)return notifyWorld('Heal your party before challenging the Champion.');
 const enemies=roster.map(t=>{const foe=critter(t.speciesId,t.level);opponentLoadouts.set(foe,t.moves);refillMovePP(foe);return foe;});
 startBattle({kind:'trainer',id:CHAMPION_ID,name:'Champion Rival',award:2500,enemies,paragon:true,champion:true},'Your childhood rival challenges you!');
}
function paragonProgressPanel(state=s){
 const p=paragonStatus(state);
 return '<div class="watchSectionTitle">The Paragon · '+p.cleared+'/4</div><div class="watchReadOnly">'+(!leagueEligible(state)?'Earn eight regional Gym badges.':!p.registered?'Register at Championship Hall.':p.championEligible?(state.paragonProgress.championDefeated?'Champion defeated.':'Champion eligible.'):p.next?.active?'Next: Paragon Chamber '+(p.cleared+1):'Next: Paragon Chamber '+(p.cleared+1)+' — opponent pending.')+'</div>'+PARAGON_MEMBERS.map((m,i)=>'<div class="watchRow"><span>Paragon Chamber '+(i+1)+(m.active?' · '+escapeHtml(m.name)+'<small> · '+escapeHtml(m.strategy||'')+'</small>':'')+'</span><span>'+(i<p.cleared?'Cleared':!p.registered||!leagueEligible(state)||i>p.cleared?'Locked':m.active?'Ready':'Opponent pending')+'</span></div>').join('');
}
function openParagonRegistration(){
 const p=paragonStatus(s);
 open('The Paragon',paragonProgressPanel(s)+'<p>Completed chambers are saved. You may leave to prepare and resume at your next opponent. Defeat returns you to reception with your prior victories intact.</p>'+(!p.registered&&leagueEligible(s)?'<button class="btn primary" id="paragonRegister">Register challenge</button>':'')+'<button class="btn" id="paragonClose">Close</button>');
 if($('paragonRegister'))$('paragonRegister').onclick=()=>{if(!registerParagon(s))return;close();build();save();notifyWorld('Registration complete. Paragon Chamber I is open.');};
 $('paragonClose').onclick=close;
}
function startParagonBattle(id){
 if(!storyAreaMatches('championshipHall')||!paragonBattleReady(id,s))return notifyWorld('This Paragon opponent is not ready to challenge.');
 const m=PARAGON_MEMBERS.find(q=>q.id===id);
 if(!speciesDataReady||!moveDataReady||m.team.some(t=>!speciesRegistry.has(t.speciesId)||t.moves?.some(id=>!validMove(id))))return notifyWorld('Critter data is not ready. Please try again.');
 if(firstAlive()<0)return notifyWorld('Heal your party before challenging The Paragon.');
 const enemies=m.team.map(t=>{const foe=critter(t.speciesId,t.level);if(t.moves?.length){opponentLoadouts.set(foe,t.moves);refillMovePP(foe);}return foe;});
 startBattle({kind:'trainer',id:m.id,name:m.name||'Paragon member',award:m.award||0,enemies,paragon:true},(m.name||'Paragon member')+' challenges you!');
}
function recoverParagonDefeat(){
 recordParagonLoss(s);
 s.party.forEach(p=>{if(!isEgg(p)){p.hp=p.maxHp;cureMajorStatus(p);refillMovePP(p);}});
 if(hoshinoActive()){const nav=hoshinoRuntime.nav,p=nav.position(),exit=nav.endpoints().find(e=>e.kind==='facility');if(exit)nav.restore({map:p.map,x:exit.x,y:exit.y},hoshinoCapabilities());s.hoshinoPosition=nav.position();}else{s.area='championshipHall';s.x=19;s.y=30;}s.face='up';build();resetOutdoorCamera();
}
function championshipHallGeometry(state=s){
 borders(T.wall);rect(1,4,W-2,H-5,T.stone);
 for(const [slot,r] of CHAMPIONSHIP_ROOMS.entries()){
  rect(r.x,r.y,r.w,r.h,T.mat);
  rect(r.x,r.y,r.w,1,T.wall);rect(r.x,r.y+r.h-1,r.w,1,T.wall);
  rect(r.x,r.y,1,r.h,T.wall);rect(r.x+r.w-1,r.y,1,r.h,T.wall);
  if(paragonChamberOpen(slot,state))put(slot%2===0?r.x+r.w-1:r.x,r.y+Math.floor(r.h/2),T.path);
 }
 rect(17,4,4,7,T.wall);rect(16,4,6,5,T.wall);rect(17,5,4,4,T.mat);rect(18,9,2,1,T.mat);
 if(paragonStatus(state).championEligible)rect(18,10,2,1,T.path);
 rect(17,11,4,21,T.path);
 rect(2,25,W-4,7,T.path);put(Math.floor(W/2),H-1,T.door);
}
function eclipseHQGeometry(state=s){
 borders(T.wall);rect(1,4,W-2,H-5,T.stone);
 for(const y of [9,16]){rect(1,y,W-2,1,T.wall);const prev=y===16?'eclipse-hq-guard':'eclipse-hq-research';if(state.defeated?.[prev]===true)rect(16,y,3,1,T.path);}
 rect(16,17,3,H-18,T.path);put(...roomExit('eclipseHQ'),T.door);
}
function buildEclipseHQ(){
 eclipseHQGeometry();
 const prop=(id,x,y,w,h,title,art)=>{const o=addInteriorObject(id,x,y,w,h,'terminal',title,[title]);o.art=art;};
 for(const [i,y] of [6,12,19].entries()){
  prop('eclipse-console-'+i,5,y,2,1,'Research equipment','critter-center-diagnostic-terminal-015');
  prop('eclipse-records-'+i,25,y,2,1,'Research records','critter-center-diagnostic-terminal-015');
 }
 prop('eclipse-shutdown-terminal',20,6,1,1,'Resonance control terminal','critter-center-diagnostic-terminal-015');
 for(const q of ECLIPSE_HQ_OPPONENTS)npc(q.x,q.y,q.lines,'site-attendant',q.id);
}
function drawEclipseHQ(ox,oy){
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x*S-ox,y*S-oy,w*S,h*S);};
 ctx.save();box(0,0,W,H,'#65737a');
 for(let y=4;y<H-1;y++)for(let x=1;x<W-1;x++){const t=tiles[y][x];box(x,y,1,1,t===T.wall?'#343d47':t===T.path?'#819094':(x+y)%2?'#64737b':'#6b7980');}
 connectedInteriorWalls(ox,oy,'#343d47','#9da6a8',roomExit('eclipseHQ')[0]);
 for(const o of interiorObjects)if(!drawInteriorAsset(s.area,o,o.x*S-ox,o.y*S-oy,o.w*S,o.h*S)){box(o.x,o.y,o.w,o.h,'#303f4a');box(o.x+.2,o.y+.1,.6,.4,'#9db3a7');}
 ctx.fillStyle='#e2e4e5';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText(storyFlag('eclipseResolved')?'FACILITY OFFLINE':'VEIL RESEARCH',17*S-ox,2*S-oy);
 ctx.restore();
}
function buildChampionshipHall(){
 championshipHallGeometry();
 const prop=(id,x,y,w,h,kind,title,desc,art)=>{const o=addInteriorObject(id,x,y,w,h,kind,title,[desc]);o.art=art;};
 prop('championship-reception',12,28,3,1,'counter','Registration','Register here to begin The Paragon challenge.','critter-center-reception-counter-002');
 prop('championship-notice',25,28,1,1,'terminal','Championship Directory','Register and clear the four Paragon chambers in order. The Champion arena opens after all four victories.','critter-center-diagnostic-terminal-015');
 if(championRecognized(s))prop('hall-of-fame-terminal',27,29,1,1,'terminal','Hall of Fame','The regional Champion record is preserved here.','critter-center-diagnostic-terminal-015');
 for(const x of [4,30]){prop('championship-bench-'+x,x,28,3,1,'table','Waiting Bench','A place for challengers to rest.','gym-bench-01');prop('championship-planter-'+x,x,31,1,1,'display','Planter','A carefully maintained plant.','gym-potted-plant-01');}
 npc(13,27,[championRecognized(s)?'Welcome back, Champion. Your achievement is recorded in the Hall of Fame.':'Welcome to the Championship Hall. Register here to begin.'],'site-attendant','championship-receptionist');
 for(const m of PARAGON_MEMBERS){if(!paragonChamberOpen(m.slot,s))continue;const r=CHAMPIONSHIP_ROOMS[m.slot],x=r.x+Math.floor(r.w/2),y=r.y+2;const cleared=paragonStatus(s).cleared>m.slot;npc(x,y,[cleared?(championRecognized(s)?'Congratulations, Champion. Your place in the Hall of Fame is earned.':'Your victory is recorded.'):m.active?(m.dialogue?.[0]||'Ready for your challenge?'):'This opponent is not yet available.'],'site-attendant',m.id);}
 if(paragonStatus(s).championEligible)npc(19,6,['The final challenge awaits.'],'site-attendant',CHAMPION_ID);
 npc(24,26,['The four members of The Paragon each master a different battle strategy.'],'site-attendant','championship-guide');
}
function buildSpecialStorySite(area){
 const plans={
  leagueGrounds:{kind:'league',actors:[[12,18,(typeof s!=='undefined'&&s&&championRecognized(s))?'Championship attendant: Welcome back, Champion. Your victory is recorded inside the hall.':'Championship attendant: The hall is open to visitors with all eight badges. Register at reception to begin The Paragon challenge.'],[26,18,'Championship groundskeeper: Follow the central steps to the hall entrance.']]},
  eclipseSite:{kind:'facility',actors:[[12,18,'Survey worker: The facility entrance is closed. Please remain on the public grounds.']]},
  legendaryReserveA:{kind:'coast',actors:[[12,18,'Coastal observer: Please leave the sanctuary undisturbed. The shoreline is open for quiet exploration.']]},
  legendaryReserveB:{kind:'marsh',actors:[[12,18,'Wetland observer: Keep to the raised paths around the pools.']]},
  legendaryReserveC:{kind:'volcanic',actors:[[12,18,'Trail observer: Follow the stone-lined paths around the clearing.']]}
 };
 const plan=plans[area];if(!plan)return false;
 // Keep the main junction, all map portals and their three-wide corridors intact.
 if(plan.kind==='facility'){
  buildEclipseLandscape();
 }else if(plan.kind==='league'){
  buildLeagueLandscape();
 }else{
  buildSanctuaryLandscape(area);
 }
 // Actors are on grass beside walkways, never on portal or main path cells.
 for(const [x,y,line] of plan.actors){
  put(x,y,T.grass);
  npc(x,y,[line],'site-attendant',area+'-attendant-'+x);
 }
 if(area===DRAGON_LEGEND.area&&dragonEncounterAvailable(s)){npc(20,25,['A powerful Critter watches from the clearing.'],'site-attendant','dragon-sanctuary-encounter');npcs[npcs.length-1].legendarySpeciesId=DRAGON_LEGEND.speciesId;}
 if(area===PRIMORDIAL_LEGEND.area&&primordialEncounterAvailable(s)){npc(20,25,['An ancient Critter rests beside the stone platform.'],'site-attendant','primordial-sanctuary-encounter');npcs[npcs.length-1].legendarySpeciesId=PRIMORDIAL_LEGEND.speciesId;}
 if(area===BEAST_LEGEND.area&&beastEncounterAvailable(s)){npc(20,25,['A watchful Critter waits beside the wetland clearing.'],'site-attendant','beast-sanctuary-encounter');npcs[npcs.length-1].legendarySpeciesId=BEAST_LEGEND.speciesId;}
 return true;
}
function populateExpansionArea(area){
 const d=REGIONAL_EXPANSION[area];if(!d)return;
 const open=(x,y)=>x>=2&&y>=2&&x<W-2&&y<H-2&&[T.grass,T.path,T.stone,T.tall,T.flower].includes(tiles[y]?.[x])&&!npcs.some(p=>p.x===x&&p.y===y)&&!settlementPublicProps(area).some(o=>yardContains(o,x,y))&&!settlementLots(area).some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h+2);
 function add(x,y,lines,kind,id,extra={}){
  if(!open(x,y)||npcReservedCell(area,x,y,W,H)||explorationSiteAt(area,x,y)||explorationObjectAt(area,x,y)||secretEntranceAt(area,x,y))return null;
  npc(x,y,lines,kind,id);const p=npcs[npcs.length-1];Object.assign(p,extra);return p;
 }
 if(SETTLEMENT_PLANS[area]){
  const fallback=[];for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++)if(tiles[y]?.[x]===T.grass&&Object.values(dirs).some(([dx,dy])=>tiles[y+dy]?.[x+dx]===T.path))fallback.push([x,y]);
  const contact=ECLIPSE_INTRO_SITES.find(q=>q.area===area&&eclipseIntroAvailable());
  if(contact)for(const [x,y] of [[12,16],[24,16],[15,18],[21,18],[12,18],[24,18],[15,10],[21,10],...fallback])if(add(x,y,contact.lines,contact.kind,contact.id))break;
  const rival=RIVAL_JOURNEY.find(q=>q.area===area&&rivalEncounterAvailable(q.id));
  if(rival)for(const [x,y] of [[15,16],[21,16],[15,10],[21,10],[12,16],[24,16],[15,18],[21,18],...fallback])if(add(x,y,rival.lines,'rival',rival.id))break;
  const operation=ECLIPSE_OPERATIONS.find(q=>q.area===area&&s.introComplete&&s.badges>=q.badges);
  if(operation){
   const candidates=[[12,16],[24,16],[15,18],[21,18],[12,18],[24,18],[15,10],[21,10]];
   for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++)if(tiles[y]?.[x]===T.grass&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>tiles[y+dy]?.[x+dx]===T.path))candidates.push([x,y]);
   for(const [x,y] of candidates)if(add(x,y,operation.lines,'site-attendant',operation.id))break;
  }
  const lots=settlementLots(area);
  for(const [i,b] of lots.filter(b=>b.kind==='home').entries()){
   const home={x:b.door,y:b.y+b.h+2,doorY:b.y+b.h+1,interior:b.id};
   const points=[[b.door-2,home.y+1],[b.door+2,home.y+1],[b.door-2,home.y],[b.door+2,home.y]];
   for(const [x,y] of points)if(add(x,y,['I live nearby. The local paths are lovely in the morning.'],'',area+'-resident-'+i,{residence:home}))break;
  }
  const [px,py]=SETTLEMENT_PLANS[area].public;
  for(const [x,y] of [[px-6,py],[px+6,py],[px-2,py-3]])if(add(x,y,['I help look after the public gardens. Please leave the paths clear.'],'groundskeeper',area+'-keeper',{workTask:({harborTown:'Checking harbor supplies',marshTown:'Maintaining boardwalks',canyonTown:'Inspecting terraces',volcanicTown:'Checking springs',snowTown:'Clearing snow',highlandTown:'Inspecting terraces',ancientTown:'Inspecting ruins'})[area],workPoints:[[x,y],[x,y-1],[x+1,y]]}))break;
  for(const [x,y] of [[15,10],[21,16],[15,23],...fallback])if(add(x,y,['I coordinate optional regional surveys.'],'sidequest','regional-hub-'+area))break;
  for(const [x,y] of [[21,10],[15,18],[21,23]])if(add(x,y,['I am traveling through the region. There is always another route to discover.'],'',area+'-traveler'))break;
  return;
 }
 const trainers=Object.entries(EXPANSION_TRAINERS).filter(([id,p])=>p.area===area);
 if(!trainers.length){buildSpecialStorySite(area);return;}
 // Two deliberately separate encounter positions, away from the central portal junction.
 for(const [i,[id,t]] of trainers.entries()){
  const candidates=i===0?[[8,13],[10,13],[8,21]]:[[23,21],[25,13],[20,21]];
  for(const [x,y] of candidates){
   const p=add(x,y,['I have been training with the local Critters. Ready for a battle?'],'routetrainer',id,{face:i===0?'right':'left'});
   if(!p)continue;
   if(t.patrol){const end=[[x+3,y],[x,y+3],[x-3,y]].find(([xx,yy])=>open(xx,yy)&&[T.path,T.stone].includes(tiles[yy]?.[xx]));if(end)p.patrol=[[x,y],end]}
   break;
  }
 }
 const guide={coast:'Watch the shoreline. Wild Critters gather in the long grass near the coast.',marsh:'The wetland pools are home to many different Critters.',canyon:'Keep to the paths between the cliffs.',volcanic:'The rocky trails can be harsh. Keep your party healthy.',snow:'Snow and cold weather change the landscape.',ancient:'Old trails wind through the ruins. Take care of the surroundings.',highland:'This trail attracts experienced challengers.'}[d.biome]||'Stay on the trail.';
 for(const [x,y] of [[6,16],[12,18],[21,16]])if(add(x,y,[guide],'guide',area+'-guide'))break;
 // Discrete habitat patches off the roads; never overwrite water, stone paths or buildings.
 for(const [bx,by] of [[5,5],[W-12,5],[5,H-13],[W-13,H-14],[23,18]]){
  for(let y=by;y<by+5;y++)for(let x=bx;x<bx+6;x++)
   if(open(x,y)&&tiles[y][x]===T.grass&&naturalSeed(x+by,y+bx)%5!==0)put(x,y,T.tall);
 }
}
function settlementPublicProps(area){const items=baseSettlementPublicProps(area);return mapEditor?mapEditor.patchList(area,items,o=>'public:'+o.x+','+o.y+':'+o.name):items}
function baseSettlementPublicProps(area){
 const p=SETTLEMENT_PLANS[area];if(!p)return [];
 const [x,y]=p.public,center=p.feature==='court'?'outdoor-rock-3-073':'outdoor-fountain-1-141';
 const detail=({harborTown:'outdoor-market-stall-2-167',marshTown:'outdoor-noticeboard-2-143',canyonTown:'outdoor-rock-3-073',volcanicTown:'outdoor-barrel-1-144',snowTown:'outdoor-planter-1-161',highlandTown:'outdoor-planter-2-154',ancientTown:'outdoor-stone-lantern-3-217'})[area];
 const props=[{x,y,w:2,h:2,name:center},{x:x-4,y:y+1,w:2,h:1,name:'outdoor-bench-2-148'},{x:x+4,y:y+1,w:2,h:1,name:'outdoor-bench-2-148'},{x:x-3,y:y-2,w:1,h:1,name:detail},{x:x+4,y:y-2,w:1,h:1,name:'outdoor-planter-2-154'}];
 return props.filter(o=>!settlementLots(area).some(b=>o.x<b.x+b.w&&o.x+o.w>b.x&&o.y<b.y+b.h+3&&o.y+o.h>b.y));
}
function buildSettlement(area){
 const p=SETTLEMENT_PLANS[area],lots=settlementLots(area);
 tiles=Array.from({length:H},()=>Array(W).fill(T.grass));npcs=[];villageObstacles.clear();route1Blocked.clear();
 borders(['canyonTown','volcanicTown','snowTown','highlandTown','ancientTown'].includes(area)?T.rock:T.tree);
 for(const [x,y,w,h] of p.water||[])for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
  if(xx<1||yy<1||xx>=W-1||yy>=H-1)continue;
  if(((xx-x-w/2)/(w/2))**2+((yy-y-h/2)/(h/2))**2<1+.12*Math.sin(xx*.7+yy*.5))put(xx,yy,T.water);
 }
 for(const [x,y,w,h] of p.rocks||[])for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(naturalSeed(xx,yy)%7!==0)put(xx,yy,T.rock);
 for(const [x,y,w,h] of p.greens||[])for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(tiles[yy]?.[xx]===T.grass){const n=naturalSeed(xx,yy);if(n%7===0)put(xx,yy,T.tree);else if(n%3===0)put(xx,yy,T.flower)}
 for(const [x,y,w,h] of p.stone||[])rect(x,y,w,h,T.stone);
 const road=(x,y)=>{if(x>0&&y>0&&x<W-1&&y<H-1)put(x,y,T.path)};
 for(const street of p.streets)for(let i=1;i<street.length;i++){
  const [ax,ay]=street[i-1],[bx,by]=street[i],n=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);
  for(let j=0;j<=n;j++){const x=Math.round(ax+(bx-ax)*j/n),y=Math.round(ay+(by-ay)*j/n);road(x,y);road(x+1,y);road(x,y+1)}
 }
 for(const b of lots){
  rect(b.x,b.y,b.w,b.h,T.roof);rect(b.x,b.y+b.h,b.w,2,T.wall);put(b.door,b.y+b.h+1,T.door);
  rect(b.door-1,b.y+b.h+2,3,2,T.path);
 }
 for(const o of settlementPublicProps(area))rect(o.x,o.y,o.w,o.h,T.grass);
 for(const [side,[,lo,hi]] of Object.entries(OUTDOOR_LINKS[area]||{}))carveOutdoorPortal(side,lo,hi);
}
function drawSettlementPublicSpace(ox,oy,w,h){
 for(const o of settlementPublicProps(s.area)){
  const x=o.x*S-ox,y=o.y*S-oy,ww=o.w*S,hh=o.h*S;
  if(x+ww<0||y+hh<0||x>w||y>h)continue;
  queueSolarShadow(x+ww/2,y+hh,ww*.7,Math.min(hh,40));
  sceneryLayer(s.area+':public:'+o.x+','+o.y,x,y,ww,hh,y+hh,()=>drawUploadedFit(o.name,x+2,y+2,ww-4,hh-4));
 }
}
function drawSettlementGym(b,ox,oy){
 // Neutral architectural placeholder, not a type-specific design.
 const x=b.x*S-ox,y=b.y*S-oy,w=b.w*S,h=(b.h+2)*S,base=y+h;
 queueSolarShadow(x+w/2,base,w,h,'building');
 sceneryLayer(s.area+':gym-site',x,y,w,h,base,()=>{
  const box=(a,c,d,e,col)=>{ctx.fillStyle=col;ctx.fillRect(x+a*w,y+c*h,d*w,e*h)};
  const ancient=s.area==='ancientTown',highland=s.area==='highlandTown',winter=s.area==='snowTown',wetland=s.area==='marshTown',canyon=s.area==='canyonTown',volcanic=s.area==='volcanicTown';
  box(.035,.25,.93,.75,ancient?'#b4b3a2':highland?'#c4c4a3':winter?'#c3d4d6':volcanic?'#9d9185':canyon?'#c9aa87':wetland?'#b5b89a':'#c6c2b7');box(.035,.90,.93,.10,volcanic?'#514d4b':canyon?'#886b55':wetland?'#776c52':'#72797a');
  ctx.fillStyle=ancient?'#646b62':highland?'#526c58':winter?'#edf3ef':volcanic?'#50413e':canyon?'#795848':wetland?'#536b58':'#59666d';ctx.beginPath();ctx.moveTo(x,y+h*.28);ctx.lineTo(x+w*.14,y+h*.06);ctx.lineTo(x+w*.86,y+h*.06);ctx.lineTo(x+w,y+h*.28);ctx.closePath();ctx.fill();
  for(const a of [.13,.72]){box(a,.43,.15,.25,'#515c61');box(a+.015,.45,.12,.20,'#9bb6bd')}
  const door=(b.door-b.x+.5)/b.w;box(door-.07,.67,.14,.33,'#384950');box(door-.055,.69,.11,.31,'#81949b');
  box(.32,.34,.36,.15,'#4e5a60');ctx.fillStyle='#f4ede1';ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillText('GYM',x+w/2,y+h*.45);ctx.textAlign='left';if(winter)drawWinterEaves(x,y,w,h);
 });
}
function expansionGroundColor(area,t){
 const biome=REGIONAL_EXPANSION[area]?.biome;
 if(area==='eclipseSite')return t===T.path?'#a8a69b':'#8d907b';
 if(isSnowDistrict(area))return t===T.path?'#bbc9cd':'#dce7e6';
 if(area==='ashPass')return t===T.path?'#b1a9a1':'#817d7d';
 if(isVolcanicDistrict(area))return t===T.path?'#aca398':'#66635f';
 if(!biome)return null;
 const colors={coast:['#b6b98a','#cdb892'],marsh:['#779b71','#b5a787'],canyon:['#b49a70','#cbb58d'],volcanic:['#777772','#aaa394'],snow:['#d5e1dc','#b8c7c9'],highland:['#8da779','#c4b596'],ancient:['#8a9c75','#b6aa92'],meadow:['#91b477','#c6ae82'],forest:['#668f60','#b6a27c']};
 const c=Object.hasOwn(colors,biome)?colors[biome]:null;return c?(t===T.path?c[1]:c[0]):null;
}
function outdoorChunk(area){
 if(area==='homestead'&&outdoorChunks.get(area)?.constructionKey!==homesteadGeometryKey())outdoorChunks.delete(area);
 if(outdoorChunks.has(area)){const chunk=outdoorChunks.get(area);return rememberOutdoorChunk(area,chunk,s.area);}
 const current={area:s.area,x:s.x,y:s.y,tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H,constructionKey:s.area==='homestead'?homesteadGeometryKey():null};
 try{
  s.area=area;s.x=17;s.y=13;
  build(true); // Preview geometry without migrating, saving or discovering areas.
  const result={tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H,constructionKey:s.area==='homestead'?homesteadGeometryKey():null};
  rememberOutdoorChunk(area,result,current.area);
  return result;
 }finally{
  s.area=current.area;s.x=current.x;s.y=current.y;W=current.w;H=current.h;
  tiles=current.tiles;npcs=current.npcs;villageObstacles=current.villageObstacles;
  route1Blocked=current.route1Blocked;interiorObjects=current.interiorObjects;interiorBlocked=current.interiorBlocked;
 }
}
function tryOutdoorExit(d,x,y){
 if(!OUTDOOR_GRID[s.area]||x>=0&&y>=0&&x<W&&y<H)return false;
 const [dest,start,end]=OUTDOOR_LINKS[s.area]?.[d]||[];
 if(!dest)return tryEditorLandExit(d,x,y);
 const cross=d==='left'||d==='right'?y:x;
 if(cross<start||cross>end)return true;
 const shortcut=regionalShortcutGate(s.area,dest);if(shortcut){notifyWorld(shortcut);return true}
 if((dest==='victoryRoad'||dest==='leagueGrounds')&&s.area!=='leagueGrounds'&&s.area!=='victoryRoad'&&!leagueEligible()){
  notifyWorld('Earn all eight regional Gym badges before entering Ascension Pass.');return true;
 }
 if(dest==='leagueGrounds'&&!leagueEligible()){notifyWorld('Earn all eight regional Gym badges before entering the championship grounds.');return true;}
 if(s.area==='garden'&&dest==='coastRoute'&&!(s.badges>=1)){
  notifyWorld(['Earn the first Gym badge before continuing beyond Garden Town.']);return true;
 }
 if(s.area==='village'&&!s.introComplete){
  say(['Complete the laboratory tutorial before exploring the region.']);return true;
 }
 if(dest==='cave'){
  if(!s.cut){notifyWorld(['Thick vines block the mountain cave. The first badge unlocks the vegetation cutter.']);return true}
  recordWalkingStep();region('cave',17,23,'You enter Mountain Cave.');return true;
 }
 if(s.area==='forest'&&dest==='route2'&&!s.cut){
  notifyWorld(['Overgrown bamboo blocks the woodland shortcut. The first badge will let you clear it.']);return true;
 }
 if(s.area==='route2'&&dest==='forest'&&!s.cut){
  notifyWorld(['The western bamboo path is tangled in vines. Come back after the first badge.']);return true;
 }
 if(!playtestSession){notifyWorld('Continue your adventure in Hoshino.');return true;}
 const destinationSize=outdoorSize(dest);
 const targetX=d==='right'?0:d==='left'?destinationSize.w-1:x;
 const targetY=d==='down'?0:d==='up'?destinationSize.h-1:y;
 recordWalkingStep();region(dest,targetX,targetY);
 return true;
}
// Persist the outdoor camera between chunks; never re-center it when an
// adjoining area becomes current. Damping smooths minor tile-step timing.
const outdoorCamera={x:0,y:0,last:0,ready:false};
function resetOutdoorCamera(){outdoorCamera.ready=false;outdoorCamera.last=0}
function followOutdoorCamera(targetX,targetY,now=performance.now()){
 if(!outdoorCamera.ready){
  outdoorCamera.x=targetX;outdoorCamera.y=targetY;
  outdoorCamera.ready=true;outdoorCamera.last=now;
 }else{
  const dt=Math.max(0,Math.min(70,now-outdoorCamera.last));
  const factor=1-Math.exp(-dt/85);
  outdoorCamera.x+=(targetX-outdoorCamera.x)*factor;
  outdoorCamera.y+=(targetY-outdoorCamera.y)*factor;
  outdoorCamera.last=now;
 }
 return outdoorCamera;
}
function buildFarmGrounds(){
 const cap=farmCapacity();if(!cap.pairs)return;
 rect(16,14,2,24,T.path);rect(2,16,30,2,T.path);rect(2,27,30,2,T.path);
 houses([[24,5,8,5]]);rect(28,12,2,4,T.path);rect(18,14,12,2,T.path);
 for(const [x,y,w,h] of FARM_PASTURES.slice(0,cap.pairs)){
  rect(x,y,w,h,T.hedge);rect(x+1,y+1,w-2,h-2,T.grass);put(x+Math.floor(w/2),y,T.gate);
 }
}
// Pasture animation is strictly visual: no timers, breeding effects, or save writes.
const pastureActors=new Map(),pastureImages=new Map();
function pastureBounds(i){
 const [x,y,w,h]=FARM_PASTURES[i];
 return {left:x+1.65,right:x+w-1.65,top:y+2.35,bottom:y+h-1.35};
}
function pasturePoint(i,j,roll=Math.random){
 const b=pastureBounds(i),mid=(b.left+b.right)/2;
 const left=j===0?b.left:mid+.25,right=j===0?mid-.25:b.right;
 return {x:left+(right-left)*roll(),y:b.top+(b.bottom-b.top)*roll()};
}
function pastureActorState(p,i,j,now){
 const key=i+':'+j;let a=pastureActors.get(key);
 if(!a||a.parent!==p){
  const q=pasturePoint(i,j);
  a={parent:p,i,j,x:q.x,y:q.y,fromX:q.x,fromY:q.y,toX:q.x,toY:q.y,state:'idle',start:now,end:now+800+j*300,face:1,greetUntil:0};
  pastureActors.set(key,a);
 }
 if(now<a.greetUntil){a.state='play';return a}
 if(a.state==='walk'){
  const t=Math.max(0,Math.min(1,(now-a.start)/Math.max(1,a.end-a.start)));
  a.x=a.fromX+(a.toX-a.fromX)*t;a.y=a.fromY+(a.toY-a.fromY)*t;
 }
 if(now>=a.end){
  const night=worldHour()>=20||worldHour()<5,roll=Math.random();
  a.start=now;
  if(night&&roll<.65){a.state='sleep';a.end=now+4500+Math.random()*3500}
  else if(roll<.50){
   const q=pasturePoint(i,j);a.fromX=a.x;a.fromY=a.y;a.toX=q.x;a.toY=q.y;
   a.face=q.x<a.x?-1:1;a.state='walk';a.end=now+Math.max(650,Math.hypot(q.x-a.x,q.y-a.y)*900);
  }else if(roll<.72){a.state='rest';a.end=now+1800+Math.random()*2200}
  else if(roll<.85){a.state='play';a.end=now+900+Math.random()*700}
  else{a.state='idle';a.end=now+1000+Math.random()*1500}
 }
 return a;
}
function livingPastureActors(now){
 const active=[],used=new Set(),pairs=s?.homestead?.pairs||[];
 for(let i=0;i<farmCapacity().pairs;i++)for(let j=0;j<2;j++){
  const p=pairs[i]?.parents?.[j];if(!p)continue;
  used.add(i+':'+j);active.push(pastureActorState(p,i,j,now));
 }
 for(const key of pastureActors.keys())if(!used.has(key))pastureActors.delete(key);
 return active.sort((a,b)=>a.y-b.y);
}
function pastureImage(p){
 const path=critterSpritePath(p);if(!path)return null;
 if(!pastureImages.has(path)){const image=new Image();image.src=path;pastureImages.set(path,image)}
 const im=pastureImages.get(path);return im.complete&&im.naturalWidth>0?im:null;
}
function drawPastureCreature(a,ox,oy,now){
 const x=a.x*S-ox,y=a.y*S-oy,im=pastureImage(a.parent);
 const walking=a.state==='walk',resting=a.state==='sleep'||a.state==='rest';
 const hop=a.state==='play'?Math.abs(Math.sin((now-a.start)/130))*6:walking?Math.abs(Math.sin((now-a.start)/115))*2:0;
 const breathe=Math.sin(now/650+a.j)*.025,scaleY=resting?.73:1+breathe;
 ctx.save();
 ctx.translate(x,y-hop);ctx.scale(a.face,scaleY);ctx.imageSmoothingEnabled=false;
 if(im){const size=36,k=size/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;ctx.drawImage(im,-w/2,-h,w,h)}
 else{
  // Neutral placeholder for species with no approved sprite; no new asset required.
  ctx.fillStyle='#e0c99b';ctx.strokeStyle='#3d5641';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.ellipse(0,-13,12,11,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#36483c';ctx.beginPath();ctx.arc(-4,-15,1.5,0,Math.PI*2);ctx.arc(4,-15,1.5,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 if(a.state==='sleep'||a.state==='play'||now<a.greetUntil){
  ctx.save();ctx.textAlign='center';ctx.font='bold 12px system-ui';ctx.fillStyle=a.state==='sleep'?'#e1efff':'#fff0b5';
  ctx.strokeStyle='#3d5641';ctx.lineWidth=2;const symbol=a.state==='sleep'?'zZ':now<a.greetUntil?'Hi':'♪';ctx.strokeText(symbol,x,y-39-hop);ctx.fillText(symbol,x,y-39-hop);ctx.restore();
 }
}
function drawLivingPastures(ox,oy,vw,vh,now=performance.now()){
 for(const a of livingPastureActors(now)){
  const x=a.x*S-ox,y=a.y*S-oy;if(x<-45||x>vw+45||y<-45||y>vh+45)continue;
  drawPastureCreature(a,ox,oy,now);
 }
}
function pastureGateAt(x,y){
 if(s?.area!=='homestead'||!s.homestead?.owned)return -1;
 return FARM_PASTURES.slice(0,farmCapacity().pairs).findIndex(([px,py,w])=>x===px+Math.floor(w/2)&&y===py);
}
function greetPasture(i){
 if(i<0||i>=farmCapacity().pairs)return;
 const parents=(s.homestead?.pairs?.[i]?.parents||[]).filter(Boolean);
 if(!parents.length)return notifyWorld('This pasture is empty.');
 const now=performance.now();
 for(const a of livingPastureActors(now).filter(a=>a.i===i)){
  a.state='play';a.start=now;a.end=now+1600;a.greetUntil=now+1600;
 }
 return notifyWorld(parents.map(p=>p.name||p.type).join(' and ')+' happily greet you from the pasture.');
}
// Cosmetic sprites are chosen only from the existing purchased/active styles.
function estateArt(id){
 return {'style-22':'flagstone-grass','style-23':'brick-path','style-24':'flowerbed-pink','style-25':'flowerbed-sunflower','style-26':'pond-waterfall','style-27':'fountain-stone','style-28':'lantern-post','style-29':'shrub-white-flowers','style-32':'fence-white-horizontal','style-33':'fence-timber-horizontal','style-34':'hay-shelter','style-35':'stone-water-trough','style-36':'open-shelter','style-37':'windmill','style-38':'flowers-yellow','style-9':'rug-blue','style-10':'rug-red','style-13':'plant-terracotta'}[id]||null;
}
function farmFenceKind(x,y,w,h,xx,yy){
 if(yy===y&&xx===x+Math.floor(w/2))return 'gate';
 if(yy===y||yy===y+h-1)return 'horizontal';
 if(xx===x||xx===x+w-1)return 'vertical';
 return null;
}
function estateFit(name,x,y,w,h,ox,oy){
 return !!name&&drawUploadedFit(name,x*S-ox,y*S-oy,w*S,h*S);
}
function drawEstateExterior(ox,oy){
 if(!s.homestead?.owned)return;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x*S-ox,y*S-oy,w*S,h*S)};
 const fit=(name,x,y,w,h)=>estateFit(name,x,y,w,h,ox,oy);
 const art=slot=>estateArt(activeCosmetic(slot)?.id);
 function styledHouse(x,y,w,h,roof,wall){
  box(x,y,w,Math.max(1,h-1),roof);box(x,y+h-1,w,1,wall);
  for(let yy=y+.2;yy<y+h-1;yy+=.45)box(x,yy,w,.055,'#00000025');
 }
 // Keep independent roof/siding selections visible even when there is no exact combined PNG.
 if(activeCosmetic('roof')||activeCosmetic('house'))styledHouse(6,5,6,3,cosmeticColor('roof','#8d614e'),cosmeticColor('house','#cfb48c'));
 if(activeCosmetic('porch')){box(7.3,8.2,3.4,.6,'#b08b60');for(let i=0;i<5;i++)box(7.4+i*.65,8.3,.06,.45,'#805b37')}
 if(activeCosmetic('path'))for(let x=15;x<W-1;x++)for(let y=12;y<=14;y++)if(tiles[y]?.[x]===T.path){
  if(!drawUploadedArt(art('path'),x*S-ox,y*S-oy,S,S)){box(x,y,1,1,cosmeticColor('path','#c5b38e'));box(x,y+.05,1,.055,'#00000022')}
 }
 const garden=activeCosmetic('garden');if(garden)for(let i=0;i<2;i++){
  if(!fit(art('garden'),4.2+i*2,11.2,1.8,1.3))for(let j=0;j<5;j++){box(4.4+i*2+(j%3)*.5,11.5+Math.floor(j/3)*.4,.22,.28,'#487344');box(4.3+i*2+(j%3)*.5,11.35+Math.floor(j/3)*.4,.4,.25,garden.color)}
 }
 const water=activeCosmetic('water');if(water&&!fit(art('water'),3.5,13,3,2)){box(3.5,13,3,2,'#b2ac91');box(3.7,13.2,2.6,1.6,water.color);if(water.stage===3){box(4.75,13.4,.5,1,'#ddd6c5');box(4.4,13.4,1.2,.18,'#d2edee')}}
 if(activeCosmetic('lantern'))for(const x of [18,23,28,33])if(!fit(art('lantern'),x-.25,10.1,.7,1.7)){box(x,11,.12,.8,'#6e5139');box(x-.15,10.7,.42,.4,'#f6c36d')}
 if(activeCosmetic('landscape'))for(const x of [4,6,8,10,12])if(!fit(art('landscape'),x,2.1,.9,1))box(x,2.4,.75,.65,'#759e6b');
 if(farmStage()>=2&&activeCosmetic('barn'))styledHouse(24,5,8,5,cosmeticColor('barn','#a45246'),'#d0b392');
 if(activeCosmetic('windmill')&&!fit(art('windmill'),32,27,2,4)){
  box(32,29,1.2,3,'#cbbba0');const cx=32.6*S-ox,cy=28.8*S-oy;ctx.save();ctx.translate(cx,cy);ctx.rotate(performance.now()/2400);ctx.fillStyle='#e0d4b8';for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillRect(-3,-30,6,30)}ctx.restore();
 }
 if(activeCosmetic('field'))for(let i=0;i<20;i++){const x=2+(i%5)*.65,y=30+Math.floor(i/5)*.6;if(!fit(art('field'),x,y,.6,.6))box(x,y,.27,.32,'#d2a45c')}
}
function drawFarmGrounds(ox,oy){
 const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x*S-ox,y*S-oy,w*S,h*S)};
 const fit=(name,x,y,w,h)=>estateFit(name,x,y,w,h,ox,oy);
 const fence=estateArt(activeCosmetic('fence')?.id)||'fence-timber-horizontal';
 for(const [x,y,w,h] of FARM_PASTURES.slice(0,farmCapacity().pairs)){
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
   const kind=farmFenceKind(x,y,w,h,xx,yy);if(!kind)continue;
   const actual=tiles[yy]?.[xx];if(actual!==T.hedge&&actual!==T.gate)continue;
   const name=kind==='gate'?'gate-timber-closed':fence;
   const im=uploadedArt(name);
   if(im){
    box(xx,yy,1,1,palette[T.grass]||'#5f8e5f');drawTerrainArt('grass-plain',xx*S-ox,yy*S-oy);
    if(kind==='vertical'){
     // No matching side-view fence uploaded: draw narrow rails rather than rotating a front-view sprite.
     box(xx+.35,yy,.14,1,cosmeticColor('fence','#805b37'));box(xx+.63,yy,.12,1,cosmeticColor('fence','#a98150'));box(xx+.29,yy+.07,.43,.16,cosmeticColor('fence','#c49a64'));
    }else drawUploadedArt(name,xx*S-ox,yy*S-oy,S,S);
   }else{
    box(xx,yy+.32,1,.14,cosmeticColor('fence','#805b37'));box(xx,yy+.66,1,.12,cosmeticColor('fence','#a98150'));box(xx+.08,yy+.12,.16,.78,cosmeticColor('fence','#c49a64'));
   }
  }
  if(!activeCosmetic('trough')||!fit('stone-water-trough',x+1.1,y+1.05,1.6,.85)){box(x+1.3,y+1.3,1.1,.42,'#85653f');box(x+1.4,y+1.4,.88,.22,'#7c9b9d')}
  const hay=activeCosmetic('hay')?'hay-shelter':'hay-bale';
  if(!fit(hay,x+w-2.6,y+1.1,1.3,1.25))box(x+w-2.4,y+1.3,.8,.55,cosmeticColor('hay','#c9ae56'));
  if(activeCosmetic('nest')&&!fit('open-shelter',x+w-2.5,y+h-2.6,1.5,1.4)){box(x+w-2.3,y+h-2.2,1.1,.65,'#947150');box(x+w-2.45,y+h-2.4,1.4,.2,'#674b37')}
 }
}
function drawHomesteadConstruction(ox,oy){
 const stage=homesteadConstructionStage();
 if(stage>=4)return;
 const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x*S-ox,y*S-oy,w*S,h*S)};
 // Materials and scaffold remain inside the fenced, inaccessible lot.
 for(let i=0;i<3;i++)box(4.2,4.3+i*.27,1.3,.18,'#87623e');
 if(stage>=1&&stage<=3){
  for(const x of [5.8,12.1]){box(x,4.5,.12,4.9,'#7b5433');for(let y=5;y<9.3;y+=.7)box(x,y,.55,.09,'#bc925b')}
  box(5.8,4.7,6.8,.12,'#ad8553');
 }
}
const ambientWildlifeCache=new WeakMap();
function ambientWildlife(area){
 if(!wildEncounterChance(area)||!speciesDataReady)return [];
 const period=(s.worldDay||1)+':'+Math.floor((s.worldMinutes||0)/60)+':'+regionalWeather(area);
 const old=ambientWildlifeCache.get(tiles);if(old?.period===period)return old.actors;
 const pool=encounterSpeciesFor(area).filter(sp=>!breedingLegendary(sp)&&critterSpritePath(sp));
 const actors=[];
 if(pool.length){
  for(let y=3;y<H-3&&actors.length<3;y++)for(let x=3;x<W-3&&actors.length<3;x++){
   if(tiles[y][x]!==T.tall||tiles[y][x+1]!==T.tall||naturalSeed(x,y)%23!==0||actors.some(a=>Math.abs(a.x-x)+Math.abs(a.y-y)<8))continue;
   const seed=naturalSeed(x,y),sp=pool[seed%pool.length];actors.push({x,y,seed,path:critterSpritePath(sp)});
  }
 }
 ambientWildlifeCache.set(tiles,{period,actors});return actors;
}
function drawAmbientWildlife(ox,oy,w,h,now){
 for(const a of ambientWildlife(s.area)){
  const phase=reducedWorldMotion()?0:(now/1000+a.seed%13)%12;
  const dx=phase<3?phase/3:phase<7?1:phase<10?1-(phase-7)/3:0;
  const x=(a.x+.5+dx)*S-ox,y=(a.y+.88)*S-oy;
  if(x< -32||x>w+32||y< -32||y>h+32||npcs.some(p=>!p.indoors&&p.y===a.y&&(p.x===a.x||p.x===a.x+1)))continue;
  if(Math.abs(s.x-a.x)<=1&&Math.abs(s.y-a.y)<=1)continue;
  const im=uploadedArt(a.path);if(!im)continue;
  const k=26/Math.max(im.naturalWidth,im.naturalHeight),iw=im.naturalWidth*k,ih=im.naturalHeight*k;
  sceneryLayer(s.area+':wildlife:'+a.x+','+a.y,x-iw/2,y-ih,iw,ih,y,()=>{ctx.drawImage(im,x-iw/2,y-ih,iw,ih)});
 }
}
function drawOutdoorWorld(){
 resetTerrainFrame();
 const {zoom,vw,vh}=worldCamera.viewport(C.width,C.height);
 const position=outdoorOrigin(s.area),worldX=(position.x+visual.x)*S,worldY=(position.y+visual.y)*S;
 const bounds=outdoorWorldBounds();
 const minX=0,maxX=bounds.width*S,minY=0,maxY=bounds.height*S;
 const targetX=worldX+S/2-vw/2;
 const targetY=worldY+S/2-vh/2;
 const camera=followOutdoorCamera(targetX,targetY);
 const ox=Math.round(camera.x*zoom)/zoom,oy=Math.round(camera.y*zoom)/zoom;
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#5f8e5f';ctx.fillRect(0,0,C.width,C.height);
 ctx.setTransform(zoom,0,0,zoom,0,0);
 startSceneryLayer(worldX+16-ox,worldY+32-oy);
 const restore={area:s.area,tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H,constructionKey:s.area==='homestead'?homesteadGeometryKey():null};
 // Nearby chunks are rendered within the same continuous world coordinate system.
 try{for(const [area,grid] of Object.entries(OUTDOOR_GRID)){
  const location=outdoorOrigin(area),size=outdoorSize(area);
  const px=location.x*S,py=location.y*S;
  if(px>ox+vw||py>oy+vh||px+size.w*S<ox||py+size.h*S<oy)continue;
  const chunk=outdoorChunk(area);
  s.area=area;W=chunk.w;H=chunk.h;tiles=chunk.tiles;npcs=chunk.npcs;
  villageObstacles=chunk.villageObstacles;route1Blocked=chunk.route1Blocked;
  const localOX=ox-px,localOY=oy-py;
  const x1=Math.max(0,Math.floor(localOX/S)),x2=Math.min(W,Math.ceil((localOX+vw)/S));
  const y1=Math.max(0,Math.floor(localOY/S)),y2=Math.min(H,Math.ceil((localOY+vh)/S));
  for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++)drawTile(tiles[y][x],x*S-localOX,y*S-localOY,x,y);
  if(area==='village')drawVillageDetails(localOX,localOY,vw,vh);
  if(area==='route1')drawRoute1Details(localOX,localOY,vw,vh);
  if(TOWN_EXTERIORS[area])drawTownExteriors(localOX,localOY,vw,vh);
  if(SETTLEMENT_PLANS[area])drawSettlementPublicSpace(localOX,localOY,vw,vh);
  if(area==='homestead'){drawHomesteadConstruction(localOX,localOY);drawFarmGrounds(localOX,localOY);drawEstateExterior(localOX,localOY);drawHomesteadBuildingExteriors(localOX,localOY)}
  drawBuildingYards(localOX,localOY,vw,vh);
  drawNaturalDetails(localOX,localOY,vw,vh);
  drawAmbientWildlife(localOX,localOY,vw,vh,performance.now());
  drawCinematicTrees(localOX,localOY,vw,vh,performance.now());
  drawEnvironmentalDetails(localOX,localOY,vw,vh);
  drawExplorationSites(localOX,localOY);
  drawEditorPlaced(localOX,localOY,vw,vh);
  drawAtmosphericMotion(localOX,localOY,vw,vh,performance.now());
  if(area==='homestead'&&s.homestead?.owned)drawLivingPastures(localOX,localOY,vw,vh);
  for(const npc of npcs){
   if(npc.indoors)continue;
   const pos=npcVisualPosition(npc),x=pos.x*S+16-localOX,y=pos.y*S+32-localOY;
   if(x< -40||x>vw+40||y< -70||y>vh+40)continue;
   queueWorldActor(y,()=>{drawNpc(npc,x,y,area);drawNpcActivity(npc,x,y,performance.now(),area);});

  }
 }}finally{
 s.area=restore.area;W=restore.w;H=restore.h;tiles=restore.tiles;npcs=restore.npcs;
 villageObstacles=restore.villageObstacles;route1Blocked=restore.route1Blocked;
 interiorObjects=restore.interiorObjects;interiorBlocked=restore.interiorBlocked;
 }
 const moving=(stickActive&&!!stickDirection)||Object.values(held).some(Boolean)||Math.abs(visual.x-s.x)+Math.abs(visual.y-s.y)>.015;
 const step=playerGaitFrame();
 queueWorldActor(worldY+32-oy,()=>drawPlayerTravel(worldX+16-ox,worldY+32-oy-terrainHopHeight(),step,Math.abs(visual.x-visual.toX)+Math.abs(visual.y-visual.toY)>.001,terrainHopHeight()>0,terrainHopHeight()));
 finishSceneryLayer();
 drawAtmosphereOverlay(ox-position.x*S,oy-position.y*S,vw,vh);
 drawWeather(vw,vh);
 drawWorldInteractions(ox-position.x*S,oy-position.y*S,zoom);
 drawAtmosphereHUD();
}

function region(area,x,y,textLine='',forceFade=false){
 if(worldTransitionBusy||hoshinoActive())return;
 const previous=s.area,old=OUTDOOR_GRID[previous],next=OUTDOOR_GRID[area];
 // Capture the exact on-screen position before rebuilding either chunk.
 // A rebuild snaps the normal local animation; the saved WORLD position
 // prevents that snap from showing as a jump at a section boundary.
 if(old&&next&&!forceFade)updateVisual();
 const origin=outdoorOrigin(previous);
 const beginX=old?origin.x+visual.x:null,beginY=old?origin.y+visual.y:null;
 const change=()=>{
  doorTransition=null;s.area=area;s.x=x;s.y=y;if(forceFade)s.face='up';ensureMapDiscovery();build();save();
  if(old&&next&&!forceFade){
   const targetOrigin=outdoorOrigin(area);
   const endX=targetOrigin.x+x,endY=targetOrigin.y+y;
   const tilesToTravel=Math.hypot(endX-beginX,endY-beginY);
   visual.x=beginX-targetOrigin.x;visual.y=beginY-targetOrigin.y;
   visual.fromX=visual.x;visual.fromY=visual.y;
   visual.toX=x;visual.toY=y;visual.start=performance.now();
   visual.duration=Math.max(movementStepDuration(),Math.min(300,tilesToTravel*movementStepDuration()));
   visual.ready=true;
   // Deliberately do not reset outdoorCamera here.
  }else{
   resetOutdoorCamera();
  }
  // Arrival popups remain disabled.
 };
 if(forceFade||!old||!next)return fadeWorldChange(change);
 change();
}

function move(d,sliding=false){
 if(mapEditor?.active)return;
 if(watchGesture)return;
 if(snowSlideDirection&&!sliding)return;
 if(screen!=='game'||modal||doorTransition||worldTransitionBusy||narratorBlocking()||trainerApproachLocked())return;
 if(hoshinoActive())return hoshinoMove(d);
 s.face=d;const v=dirs[d];let x=s.x+v[0],y=s.y+v[1],hop=false;
 if(visual.hop&&performance.now()<visual.start+visual.duration)return;
 const fromTile=tiles[s.y]?.[s.x];if(!stairAllows(fromTile,d))return;
 if(fromTile===T.raisedGrass&&(x<0||y<0||x>=W||y>=H))return;
 if(tryOutdoorExit(d,x,y))return;
 const nextTile=tiles[y]?.[x];if(!stairAllows(nextTile,d))return;
 if(!terrainIsLedge(nextTile)&&!elevationStepAllowed(fromTile,nextTile,d))return;
 if(terrainIsLedge(nextTile)){
  if(!ledgeAllows(nextTile,d))return;
  const lx=x+v[0],ly=y+v[1];
  if(lx<0||ly<0||lx>=W||ly>=H||!elevationHopAllowed(fromTile,tiles[ly]?.[lx])||tiles[ly]?.[lx]===T.door||solidAt(lx,ly)||!stairAllows(tiles[ly]?.[lx],d)||npcs.some(p=>!p.indoors&&(p.x===x&&p.y===y||p.x===lx&&p.y===ly||p.walking&&p.fromX===lx&&p.fromY===ly)))return;
  x=lx;y=ly;hop=true;
 }
 const townRoom=townDoorAt(x,y);if(townRoom)return enterTownRoom(townRoom);
 if(TOWN_ROOMS[s.area]&&x===roomExit(s.area)[0]&&y===roomExit(s.area)[1])return exitTownRoom();
 if(s.area==='homestead'&&x===9&&y===9&&s.homestead?.owned){recordWalkingStep();return region('homesteadHome',17,23)}
 if(s.area==='homesteadHome'&&x===17&&y===25){recordWalkingStep();return region('homestead',9,10)}
 if(s.area==='garden'&&d==='up'&&x===24&&(y===10||y===9))return enterGym();
 if(s.area==='gym'&&d==='down'&&x===17&&y>=25){recordWalkingStep();return region('garden',24,12)}
 if(SECRET_AREAS[s.area]&&x===17&&y===25)return exitSecret();
 if(['lab','home','neighbor'].includes(s.area)&&x===17&&y===25){
  const h=VILLAGE_HOUSES.find(b=>b.kind===s.area);if(h){recordWalkingStep();return region('village',h.door,h.y+h.h+2)}
 }
 if(s.area==='cave'&&d==='down'&&y>=H-2&&x>=15&&x<=18){recordWalkingStep();return region('route3',outdoorSize('route3').w-3,20)}
 if(x<0||y<0||x>=W||y>=H)return;
 const door=villageDoorAt(x,y);
 if(door){recordWalkingStep();openVillageDoor(door);return}
 if(swimmableWater(s.area,tiles[y]?.[x])&&!canSwim()){if(!ownsSaddle())notifyWorld('You need a Saddle from a Critter Shop to cross water.');else if(!waterMount())notifyWorld('You need a Water-type Critter in your active party to cross water.');return;}
 if(npcs.some(p=>(p.x===x&&p.y===y)||(p.walking&&p.fromX===x&&p.fromY===y))||solidAt(x,y,true))return;
 const t=tiles[y][x];
 beginStep(x,y);if(hop){visual.hop=true;visual.duration=Math.max(movementStepInterval(),220)}s.x=x;s.y=y;frame=(frame+1)%4;recordWalkingStep();tickEditorTriggers(performance.now(),true);
 if(s.area==='snowTownGym'){snowSlideDirection=snowIceAt(x,y)?d:null;visitSnowBeacon();}
 if(checkTrainerSight())return;
 if(s.area==='garden'&&!s.rivalPassed&&Math.abs(s.x-24)+Math.abs(s.y-11)<=3)return rivalGardenScene();
 
 const exploration=explorationSiteAt(s.area,s.x,s.y);
 if(exploration&&discoverExplorationSite(exploration))return;
 const zone=wildZoneAt(s.area,s.x,s.y,t);
 if(zone&&s.introComplete&&playtestSession?.encounters!=='off'&&encounterConditionsAllow({times:zone.times},s.area)){ 
 const first=zone.legacy&&!zone.aquatic&&s.area==='route1'&&!s.earlyJourney?.firstEncounter;
 if(first){s.earlyJourney=s.earlyJourney||{};s.earlyJourney.fieldSteps=(s.earlyJourney.fieldSteps||0)+1}
 // Give a short recovery window after a battle and cap long dry spells.
 s.wildStepsSinceEncounter=(s.wildStepsSinceEncounter||0)+1;
 const guaranteed=first&&s.earlyJourney.fieldSteps>=5;
 if(playtestSession?.encounters==='force'||guaranteed||shouldStartWildEncounter(s.wildStepsSinceEncounter,zone.rate??wildEncounterChance(zone.pool)))startWild(zone.legacy&&!zone.aquatic?null:zone);
}
}

// Shared target resolver for keyboard, nearby world prompts and direct taps.
function worldInteractionAt(x,y){
 const editorObject=editorPlacedAt(s.area,x,y,false);if(editorObject&&['sign','chest'].includes(editorObject.type))return {kind:'editor-object',id:editorObject.id,object:editorObject,x,y};
 const pasture=pastureGateAt(x,y);
 if(pasture>=0)return {kind:'pasture',id:pasture,x,y};
 const p=npcs.find(q=>!q.indoors&&q.x===x&&q.y===y);
 if(p)return {kind:'npc',id:p.id||p,p,x,y};
 if(s.area==='homestead'&&s.homestead?.owned&&x===9&&y===9)return {kind:'door',id:'estate',x,y};
 if(s.area==='homesteadHome'&&x===17&&y===25)return {kind:'exit',id:s.area,x,y};
 const townRoom=townDoorAt(x,y);
 if(townRoom)return {kind:'door',id:townRoom,x,y};
 if(TOWN_ROOMS[s.area]&&x===roomExit(s.area)[0]&&y===roomExit(s.area)[1])return {kind:'exit',id:s.area,x,y};
 const door=villageDoorAt(x,y);
 if(door)return {kind:'door',id:door.kind,x,y};
 if(['lab','home','neighbor'].includes(s.area)&&x===17&&y===25)return {kind:'exit',id:s.area,x,y};
 const object=isInterior(s.area)?interiorObjectAt(x,y):null;
 if(object)return {kind:'interior',id:object.id,object,x,y};
 const secret=secretEntranceAt(s.area,x,y);
 if(secret)return {kind:'door',id:secret[0],x,y};
 if(SECRET_AREAS[s.area]&&x===17&&y===25)return {kind:'exit',id:s.area,x,y};
 const extra=explorationObjectAt(s.area,x,y);
 if(extra&&!(extra.id==='quest-lost-critter'&&!(s.sideQuests?.[extra.quest]?.status==='active'&&!s.sideQuests[extra.quest].objectDone)))return {kind:'object',id:extra.id,object:extra,x,y};
 const routeSite=route1SiteAt(x,y);
 if(routeSite)return {kind:'object',id:routeSite.id,object:routeSite,x,y};
 if(s.area==='garden'&&x===24&&y===10)return {kind:'door',id:'grass-gym',x,y};
 if(s.area==='gym'&&x===17&&y===25)return {kind:'exit',id:'gym',x,y};
 return null;
}
function worldInteractionAllowed(){
 return !mapEditor?.active&&!!s&&screen==='game'&&!modal&&!battle&&!doorTransition&&!worldTransitionBusy&&!trainerApproachLocked()&&!snowSlideDirection&&!narratorBlocking()&&!(typeof hoshinoRuntime!=='undefined'&&hoshinoRuntime?.ledgeLanding);
}
function canInteractAhead(){
 if(narratorBlocking()&&!modal)return true;
 if(!worldInteractionAllowed())return false;
 if(hoshinoActive())return !!hoshinoInteraction();
 const offset=dirs[s.face];
 return !!(offset&&worldInteractionAt(s.x+offset[0],s.y+offset[1]));
}
// Historical play pages keep their original controls.
let lastInteractAvailable=null;
function updateInteractVisibility(){
 const button=$('talk');if(!button)return;
 const available=canInteractAhead();
 if(available===lastInteractAvailable)return;
 lastInteractAvailable=available;
 button.classList.toggle('interactable',available);
 button.setAttribute('aria-disabled',String(!available));
}
let worldInteractionHits=[];
function interactionVisualBounds(target){
 if(target.kind==='npc'){
  const p=npcVisualPosition(target.p);
  return actorVisuals.bounds(p.x*S+16,(p.y+1)*S);
 }
 if(target.kind==='interior'){
  const v=interiorVisualBounds(target.object);
  return {x:v.x*S,y:v.y*S,w:v.w*S,h:v.h*S};
 }
 if(target.kind==='door')return {x:target.x*S-8,y:target.y*S-20,w:S+16,h:S+20};
 return {x:target.x*S,y:target.y*S,w:S,h:S};
}
function drawWorldInteractions(ox,oy,zoom){
 worldInteractionHits=[];
 if(!worldInteractionAllowed())return;
 for(const [face,d] of Object.entries(dirs)){
  const target=worldInteractionAt(s.x+d[0],s.y+d[1]);if(!target)continue;
  const b=interactionVisualBounds(target);
  const mx=b.x+b.w/2-ox,my=b.y-oy-8;
  const hit={area:s.area,face,target,left:(b.x-ox-4)*zoom,top:(b.y-oy-4)*zoom,right:(b.x+b.w-ox+4)*zoom,bottom:(b.y+b.h-oy+4)*zoom,mx:mx*zoom,my:my*zoom};
  worldInteractionHits.push(hit);
  if(face!==s.face)continue;
  actorVisuals.marker(ctx,mx,b.y-oy+actorVisuals.HEIGHT);
 }
}
function worldInteractionHitAt(hits,x,y,face){
 const candidates=hits.filter(h=>x>=h.left&&x<=h.right&&y>=h.top&&y<=h.bottom||h.face===face&&Math.abs(x-h.mx)<=12&&Math.abs(y-h.my)<=12);
 return candidates.sort((a,b)=>(a.face===face?-1:0)-(b.face===face?-1:0)||Math.hypot(x-a.mx,y-a.my)-Math.hypot(x-b.mx,y-b.my))[0]||null;
}
function worldTapTarget(clientX,clientY){
 if(!worldInteractionAllowed()||hoshinoActive())return null;
 const r=C.getBoundingClientRect();if(!r.width||!r.height)return null;
 return worldInteractionHitAt(worldInteractionHits,(clientX-r.left)*C.width/r.width,(clientY-r.top)*C.height/r.height,s.face);
}
function tapWorldInteraction(clientX,clientY){
 if(hoshinoActive()&&worldInteractionAllowed()&&!hoshinoRuntime.approach){
  const p=hoshinoRuntime.nav.position(),rect=C.getBoundingClientRect(),camera=lastHoshinoCamera;
  if(!camera||camera.owner!==hoshinoRuntime||camera.map!==p.map||camera.width!==C.width||camera.height!==C.height)return false;
  const hit=worldCamera.tileAt(camera,rect,clientX,clientY);if(!hit)return false;
  const q=hoshinoMotionPoint(hoshinoRuntime,p);
  const face=Object.keys(dirs).find(d=>q.x+dirs[d][0]===hit.x&&q.y+dirs[d][1]===hit.y);
  if(face){const before=s.face;s.face=face;if(hoshinoInteraction()){releaseMovement();hoshinoInteract();return true;}s.face=before;}
  return false;
 }
 const hit=worldTapTarget(clientX,clientY);
 if(!hit||hit.area!==s.area)return false;
 const d=dirs[hit.face],target=worldInteractionAt(s.x+d[0],s.y+d[1]);
 if(!target||target.kind!==hit.target.kind||target.id!==hit.target.id)return false;
 releaseMovement();s.face=hit.face;interact();return true;
}
// Hand-held field items are independent of passive Index modules and the healing bag.
// No fishing rods or other new usable items are registered in this update.
const HAND_ITEM_ACTIONS=new Map();
function equippedHandItem(state=s){
 return typeof state?.equippedHandItem==='string'&&state.equippedHandItem.trim()?state.equippedHandItem.trim():null;
}
function useEquippedHandItem(){
 const item=equippedHandItem();
 if(!item){notifyWorld('You have no item equipped');return 'empty'}
 const action=HAND_ITEM_ACTIONS.get(item);
 if(typeof action!=='function'){notifyWorld('This item cannot be used here.');return 'unavailable'}
 action();return 'used';
}
function handleWorldDoubleTap(){
 if(!worldInteractionAllowed())return false;
 if(canInteractAhead()){releaseMovement();interact();return true}
 releaseMovement();useEquippedHandItem();return true;
}
function interact(){
 if(mapEditor?.active)return;
 if(!s||screen!=='game'||modal||battle||doorTransition||worldTransitionBusy||trainerApproachLocked()||snowSlideDirection)return;if(narratorBlocking())return advance();
 if(hoshinoActive())return hoshinoInteract();
 const v=dirs[s.face];if(!v)return;
 const x=s.x+v[0],y=s.y+v[1],target=worldInteractionAt(x,y);if(!target)return;
 markPlayerInteraction();
 if(target.kind==='editor-object')return inspectEditorPlaced(target.object);
 const p=target.kind==='npc'?target.p:null;
 const pasture=pastureGateAt(x,y);if(pasture>=0)return greetPasture(pasture);
 if(p)pauseNpcForInteraction(p);
 if(p){if(p.id==='postgame-rival')return postgameRivalDialogue();if(storyFlag('storyResolved')&&POSTGAME_SANCTUARIES.some(q=>q.npc===p.id))return postgameSanctuaryDialogue(p.id);if(ECLIPSE_HQ_OPPONENTS.some(q=>q.id===p.id))return eclipseHQOpponentDialogue(p.id);if(p.id==='eclipseSite-attendant-12'&&eclipseHQAvailable(s))return eclipseHQEntranceDialogue();if(p.id==='legendaryReserveB-attendant-12')return beastObserverDialogue();if(p.id==='beast-sanctuary-encounter')return beastEncounterDialogue();if(p.id==='legendaryReserveA-attendant-12')return primordialObserverDialogue();if(p.id==='primordial-sanctuary-encounter')return primordialEncounterDialogue();if(p.id==='legendaryReserveC-attendant-12')return dragonObserverDialogue();if(p.id==='dragon-sanctuary-encounter')return dragonEncounterDialogue();if(ECLIPSE_OPERATIONS.some(q=>q.id===p.id))return eclipseOperationDialogue(p.id);if(ECLIPSE_INTRO_SITES.some(q=>q.id===p.id)&&eclipseIntroAvailable())return eclipseContactDialogue(p.id);if(RIVAL_JOURNEY.some(q=>q.id===p.id))return rivalEncounterDialogue(p.id);if(p.id===CHAMPION_ID)return championDialogue();if(p.id==='championship-receptionist'||p.id==='championship-guide')return championshipReception();if(PARAGON_MEMBERS.some(m=>m.id===p.id)){const m=PARAGON_MEMBERS.find(m=>m.id===p.id);return paragonBattleReady(p.id,s)?say(m.dialogue||p.text,()=>startParagonBattle(p.id)):say(p.text);}if(p.kind==='property-sign')return talkPropertyAgent();if(s.area==='home'&&(p.editorRef==='npc:14,11'||p.homeX===14&&p.homeY===11)&&s.badges>=4)return talkMomProperty();if(p.kind==='sidequest')return questHub(p.id);
 if(p.kind==='researcher')return researcherStoryDialogue();
 if(p.kind==='center')return center();
 if(p.kind==='shop')return shop();
 if(p.kind==='gymtrainer'&&gymTrainerDefinition(p.id)&&s.defeated[p.id])return say(['Well battled! Continue with the Gym challenge.']);
 if(p.kind==='gymtrainer'||p.kind==='routetrainer')return s.defeated[p.id]?say(['Trainer: Good match! Want a rematch?'],()=>rematchMenu(p.id)):say(p.text,()=>startTrainer(p.id));
 if(p.kind==='leader'){const g=gymChallenge(s.area),check=gymRequirements(g);return check.ready?startTrainer(g.leaderId):say([check.reason]);}
 if(p.kind==='switch'){const g=gymChallenge(s.area);if(completeGymPuzzle(g)){build();save();return notifyWorld([g.number===1?'You activate the garden mechanism. The roots withdraw!':'The Gym mechanism is complete.'])}return say([gymEarned(g)?'The challenge is already complete.':'Defeat all Gym trainers and earn any previous badges first.'])}
 return say(npcRoutineDialogue(p))}
 if(s.area==='homestead'&&s.homestead?.owned&&x===9&&y===9)return region('homesteadHome',17,23);
 if(s.area==='homesteadHome'&&x===17&&y===25)return region('homestead',9,10);
 const townRoom=townDoorAt(x,y);if(townRoom)return enterTownRoom(townRoom);
 if(TOWN_ROOMS[s.area]&&x===roomExit(s.area)[0]&&y===roomExit(s.area)[1])return exitTownRoom();
 const door=villageDoorAt(x,y);
 if(door)return openVillageDoor(door);
 if(['lab','home','neighbor'].includes(s.area)&&x===17&&y===25){
  const h=VILLAGE_HOUSES.find(b=>b.kind===s.area);
  return region('village',h.door,h.y+h.h+2);
 }
 const object=interiorObjectAt(x,y);
 if(object&&isInterior(s.area))return inspectInterior(object);
 const secret=secretEntranceAt(s.area,x,y);if(secret)return enterSecret(...secret);
 if(SECRET_AREAS[s.area]&&x===17&&y===25)return exitSecret();
 const extra=explorationObjectAt(s.area,x,y);if(extra)return inspectExplorationObject(extra);
 const routeSite=route1SiteAt(x,y);
 if(routeSite)return inspectRoute1Site(routeSite);
 if(s.area==='garden'&&x===24&&y===10)return beginDoorAnimation('grass-gym',24,10,enterGym);
 if(s.area==='gym'&&x===17&&y===25)return region('garden',24,12);
}
// Homestead ownership is independent of breeding and expansion mechanics.
const HOMESTEAD_PRICE=10000;
const FARM_STAGES=Object.freeze([{name:'Unowned',price:0,pairs:0,incubators:0},{name:'Personal Home',price:10000,pairs:0,incubators:0},{name:'Breeding Farm',price:10000,pairs:1,incubators:2},{name:'Expanded Farm',price:25000,pairs:3,incubators:4},{name:'Advanced Ranch',price:50000,pairs:5,incubators:8}]);
const FARM_PASTURES=[[3,18,8,8],[13,18,8,8],[23,18,8,8],[8,29,8,8],[20,29,8,8]];
function farmStage(){return s?.homestead?.owned?Math.max(1,Math.min(4,Math.floor(Number(s.homestead.stage)||1))):0}
function farmCapacity(){return FARM_STAGES[farmStage()]}
function farmSlots(){
 const home=s.homestead,cap=farmCapacity();
 home.pairs=Array.isArray(home.pairs)?home.pairs:[];home.incubators=Array.isArray(home.incubators)?home.incubators:[];
 while(home.pairs.length<cap.pairs)home.pairs.push(null);
 while(home.incubators.length<cap.incubators)home.incubators.push(null);
 return home;
}
const BREED_STEPS={common:500,uncommon:750,rare:1000,'very rare':1500};
function breedingBase(sp){
 const seen=new Set();while(sp?.evolvesFrom){if(seen.has(sp.speciesId))return null;seen.add(sp.speciesId);sp=speciesRegistry.get(sp.evolvesFrom);if(!sp)return null}return sp;
}
function breedingLegendary(sp){return !!sp&&(sp.types?.some(t=>['Dragon','Primordial','Beast'].includes(t))||sp.habitats?.some(h=>h.rarity==='legendary')||sp.rarity==='legendary')}
function breedingRarity(sp){
 const norm=x=>String(x||'').toLowerCase().replace(/[-_]/g,' ');
 const direct=norm(sp.rarity);if(BREED_STEPS[direct])return direct;
 const known=(sp.habitats||[]).map(h=>norm(h.rarity)).filter(v=>BREED_STEPS[v]);
 return known.sort((a,b)=>BREED_STEPS[a]-BREED_STEPS[b])[0]||'common';
}
function breedingCompatible(a,b){
 if(!a||!b||a===b||!a.speciesId||a.speciesId!==b.speciesId||!['male','female'].includes(a.gender)||!['male','female'].includes(b.gender)||a.gender===b.gender)return false;
 const sp=speciesRegistry.get(a.speciesId),base=breedingBase(sp);
 return !!sp&&!!base&&!breedingLegendary(sp)&&!breedingLegendary(base);
}
function atHomesteadHome(){return typeof hoshinoActive==='function'&&hoshinoActive()?hoshinoRuntime.nav.mapName()==='Personal Home'&&!!s.homestead?.owned:s?.area==='homesteadHome';}
function farmAccess(){return atHomesteadHome()&&!!s.homestead?.owned&&farmCapacity().pairs>0}
function validPasture(i){return Number.isInteger(i)&&i>=0&&i<farmCapacity().pairs}
function assignFarmPair(i,maleIndex,femaleIndex){
 if(!farmAccess()||!validPasture(i)||!Number.isInteger(maleIndex)||!Number.isInteger(femaleIndex)||maleIndex===femaleIndex)return false;
 const home=farmSlots(),old=home.pairs[i];if(old)return false;
 const male=s.storage[maleIndex],female=s.storage[femaleIndex];
 if(male?.gender!=='male'||female?.gender!=='female'||!breedingCompatible(male,female))return false;
 const base=breedingBase(speciesRegistry.get(male.speciesId)),rarity=breedingRarity(base);
 home.pairs[i]={parents:[male,female],progress:0,required:BREED_STEPS[rarity],speciesId:base.speciesId,rarity,egg:null};
 for(const index of [maleIndex,femaleIndex].sort((a,b)=>b-a))s.storage.splice(index,1);
 save();return true;
}
function retrieveFarmParent(i,parentIndex){
 if(!farmAccess()||!validPasture(i)||!Number.isInteger(parentIndex)||parentIndex<0||parentIndex>1)return false;
 const home=farmSlots(),pair=home.pairs[i],p=pair?.parents?.[parentIndex];if(!p)return false;
 s.storage.push(p);pair.parents[parentIndex]=null;pair.progress=0;
 if(!pair.parents.some(Boolean)&&!pair.egg)home.pairs[i]=null;
 save();return true;
}
function replaceFarmParent(i,index){
 if(!farmAccess()||!validPasture(i)||!Number.isInteger(index))return false;
 const pair=farmSlots().pairs[i],p=s.storage[index];if(!pair?.parents||!p)return false;
 const missing=pair.parents.findIndex(x=>!x);if(missing<0||!breedingCompatible(p,pair.parents[1-missing]))return false;
 pair.parents[missing]=s.storage.splice(index,1)[0];pair.progress=0;save();return true;
}
function advanceFarmBreeding(){
 if(!s?.homestead?.owned||!farmCapacity().pairs)return;
 let completed=false;
 for(const pair of farmSlots().pairs.slice(0,farmCapacity().pairs)){
  if(!pair||pair.egg||!breedingCompatible(pair.parents?.[0],pair.parents?.[1]))continue;
  if(!Number.isFinite(pair.required)||pair.required<1)continue;
  pair.progress=Math.min(pair.required,(Number(pair.progress)||0)+1);
  if(pair.progress>=pair.required){
   pair.egg={speciesId:pair.speciesId,rarity:pair.rarity,parents:pair.parents.map(p=>JSON.parse(JSON.stringify(p))),progress:0,nature:inheritedEggNature(pair.parents),individualValues:inheritIndividualValues(pair.parents)};
   normalizeEggGenetics(pair.egg);normalizeEggGender(pair.egg);normalizeEggMove(pair.egg);
   completed=true;notifyWorld('An egg is ready to collect at your farm!');
  }
 }
 if(completed)save();
}
// Incubation uses integer units: walking with an egg adds two, farm adds one.
const HATCH_STEPS={common:5000,uncommon:7500,rare:10000,'very rare':15000};
function isEgg(p){return p?.isEgg===true&&!!p.egg}
function normalizeEggGenetics(e){
 normalizeIndividualValues(e); // Legacy eggs migrate deterministically before any missing legacy bonus is generated.
 if(!e.genetics)e.genetics=inheritGenetics(e.parents);
 e.genetics=Object.fromEntries(COMBAT_STAT_NAMES.map(k=>[k,geneticValue(e.genetics[k])]));return {...e.genetics};
}
function eggRequired(e){return 2*(HATCH_STEPS[e.rarity]||HATCH_STEPS.common)}
function eggUnits(e){return Math.max(0,Math.min(eggRequired(e),Math.floor(Number(e.incubationUnits)||0)))}
function eggReady(e){return !!e&&eggUnits(e)>=eggRequired(e)}
function eggLabel(e){return escapeHtml(e.rarity||'common')+' egg'}
function eggProgress(e,party){const rate=party?2:1;return Math.floor(eggUnits(e)/rate).toLocaleString()+' / '+(eggRequired(e)/rate).toLocaleString()+' incubation steps'+(party&&partyHatchRate()===4?' · 2× hatch speed':'')}
function eggPartyEntry(e){return {isEgg:true,egg:e,name:'Egg',type:'Egg',types:[],hp:-1,maxHp:0,level:0,moves:[],movePP:{},xp:0}}
function validIncubator(i){return Number.isInteger(i)&&i>=0&&i<farmCapacity().incubators}
function collectFarmEgg(i,destination){
 if(!farmAccess()||!validPasture(i))return false;
 const home=farmSlots(),pair=home.pairs[i];if(!pair?.egg)return false;
 if(destination==='party'){if(s.party.length>=PARTY_LIMIT)return false;s.party.push(eggPartyEntry(pair.egg))}
 else{if(!validIncubator(destination)||home.incubators[destination])return false;home.incubators[destination]=pair.egg}
 pair.egg=null;pair.progress=0;if(!pair.parents?.some(Boolean))home.pairs[i]=null;save();return true;
}
function transferEgg(from,index,to){
 if(!farmAccess()||!Number.isInteger(index))return false;
 const home=farmSlots();
 if(from==='party'){
  if(!isEgg(s.party[index])||!validIncubator(to)||home.incubators[to])return false;
  home.incubators[to]=s.party.splice(index,1)[0].egg;
 }else if(from==='farm'){
  if(!validIncubator(index)||!home.incubators[index]||s.party.length>=PARTY_LIMIT)return false;
  s.party.push(eggPartyEntry(home.incubators[index]));home.incubators[index]=null;
 }else return false;
 save();return true;
}
function advanceEggIncubation(){
 if(!s)return;
 let ready=false;
 const step=(e,rate,party)=>{if(!e||eggReady(e))return;e.incubationUnits=Math.min(eggRequired(e),eggUnits(e)+rate);if(eggReady(e)){ready=true;notifyWorld(party?'An egg in your party is ready to hatch!':'An egg at your farm is ready to hatch!')}};
 for(const p of s.party)if(isEgg(p))step(p.egg,partyHatchRate(),true);
 if(s.homestead?.owned)for(const e of farmSlots().incubators.slice(0,farmCapacity().incubators))step(e,1,false);
 if(ready)save();
}
function hatchEgg(from,i){
 if(!Number.isInteger(i)||i<0||battle)return null;
 const party=from==='party';if(!party&&(from!=='farm'||!farmAccess()||!validIncubator(i)))return null;
 const home=farmSlots(),e=party?(isEgg(s.party[i])?s.party[i].egg:null):home.incubators[i];
 if(!eggReady(e)||!speciesRegistry.has(e.speciesId))return null;
 const newborn=critter(e.speciesId,1);
 newborn.gender=normalizeEggGender(e);newborn.genetics=normalizeEggGenetics(e);newborn.nature=normalizeNature(e);newborn.individualValues={...normalizeIndividualValues(e)};newborn.hp=newborn.maxHp=combatStat(newborn,'hp');
 newborn.breedingParents=e.parents||[];
 newborn.inheritedMoveId=normalizeEggMove(e);normalizeMoves(newborn);
 if(party)s.party[i]=newborn;else{home.incubators[i]=null;s.storage.push(newborn)}
 const c=collectionData(),stamp=encounterStamp(),id=newborn.speciesId;
 if(!c.seen[id])c.seen[id]={firstArea:stamp.area,firstDay:stamp.day,encounters:0,discoveredBy:'hatching'};
 if(!c.caught[id])c.caught[id]={firstArea:stamp.area,firstDay:stamp.day,firstLevel:1,captures:0,obtainedBy:'hatching'};
 save();return newborn;
}
function hatchEggUI(from,i){
 if(battle)return;
 const e=from==='party'?s.party[i]?.egg:farmSlots().incubators[i];if(!eggReady(e))return;
 open('Egg Hatching','<div class="eggHatchArt">Egg</div><p>Your egg is ready to hatch!</p><button class="btn primary" id="eggHatchConfirm">Hatch Egg</button>');
 $('eggHatchConfirm').onclick=()=>{const p=hatchEgg(from,i);if(!p)return;open('Egg Hatched','<div class="eggHatchArt eggReveal">'+(critterSpriteTag(p,'eggHatchSprite')||symbols[p.type]||'✦')+'</div><h3>'+escapeHtml(p.name)+' · Level 1</h3><p>'+(from==='farm'?'Sent to home storage.':'Joined your party.')+'</p><button class="btn primary" id="eggDone">Continue</button>');$('eggDone').onclick=()=>{close();indexNotice(p.name+' hatched!')}};
}
function recordWalkingStep(){s.steps=(s.steps||0)+1;advanceFarmBreeding();advanceEggIncubation();if(s.steps%4===0&&applyWalkingPoison(s.party))save();else if(s.steps%10===0)save()}
function canUpgradeFarm(next){return atHomesteadHome()&&!!s.homestead?.owned&&Number.isInteger(next)&&next===farmStage()+1&&next>=2&&next<=4&&s.money>=FARM_STAGES[next].price}
function purchaseFarmUpgrade(next){
 if(!canUpgradeFarm(next))return false;
 s.money-=FARM_STAGES[next].price;s.homestead.stage=next;farmSlots();if(!hoshinoActive()){outdoorChunks.delete('homestead');build();}save();return true;
}
function homesteadConstructionStage(){return Math.max(0,Math.min(4,Math.floor(Number(s?.badges)||0)))}
function homesteadGeometryKey(){return homesteadConstructionStage()+':'+farmStage()}
function migrateHomestead(){
 const old=s.homestead&&typeof s.homestead==='object'?s.homestead:{};
 s.homestead={...old,offered:!!old.offered||!!old.owned,owned:!!old.owned,stage:old.owned?Math.max(1,Math.min(4,Math.floor(Number(old.stage)||1))):0};
 if(s.area==='homesteadHome'&&!s.homestead.owned){s.area='homestead';s.x=17;s.y=13}
 const home=farmSlots();cosmeticState();
 for(const pair of home.pairs){if(pair?.egg){normalizeNature(pair.egg);normalizeEggGenetics(pair.egg);normalizeEggGender(pair.egg);normalizeEggMove(pair.egg)}for(const p of pair?.parents||[])if(p){refreshSpeciesMetadata(p);normalizeMoves(p)}}
 for(const e of home.incubators)if(e){normalizeNature(e);normalizeEggGenetics(e);normalizeEggGender(e);normalizeEggMove(e)}
 for(const p of [...(s.party||[]),...(s.storage||[])])if(isEgg(p)){normalizeNature(p.egg);normalizeEggGenetics(p.egg);normalizeEggGender(p.egg);normalizeEggMove(p.egg)}
}
function talkMomProperty(){
 if(s.homestead.owned)return say(['Mom: I hope you are enjoying your new home!']);
 return say(['Mom: I have some exciting news! The new property west of the village is finished and available to purchase.','Mom: It costs 10,000. Speak with the caretaker there if you would like a place of your own.'],()=>{s.homestead.offered=true;save()});
}
function canBuyHomestead(){return homesteadConstructionStage()===4&&s.homestead?.offered&&!s.homestead.owned&&s.money>=HOMESTEAD_PRICE}
function purchaseHomestead(){
 if(!canBuyHomestead())return false;
 s.money-=HOMESTEAD_PRICE;s.homestead.owned=true;s.homestead.stage=1;
 s.discoveredAreas.homestead=true;if(!hoshinoActive()){outdoorChunks.delete('homestead');build();}save();
 return true;
}
function talkPropertyAgent(){
 if(s.homestead?.owned)return say(['Caretaker: Enjoy your new home!']);
 if(homesteadConstructionStage()<4||!s.homestead?.offered)return say(['Caretaker: The work here is finished. Have a pleasant day.']);
 return say(['Caretaker: Your mother mentioned you might be interested in this property.'],()=>{
  open('Purchase Property','<p>Personal Home — 10,000 money.</p><p>Available funds: '+s.money+'</p><button class="btn primary" id="buyEstate" '+(canBuyHomestead()?'':'disabled')+'>Purchase Home</button> <button class="btn" id="cancelEstate">Not now</button>');
  $('cancelEstate').onclick=close;
  $('buyEstate').onclick=()=>{if(!purchaseHomestead())return;close();indexNotice('Personal Home purchased. Fast Travel unlocked!')};
 });
}
const HOMESTEAD_COSMETICS=[{"id":"style-1","slot":"floor","group":"Interior","name":"Cedar flooring","stage":1,"price":800,"color":"#a67e57"},{"id":"style-2","slot":"floor","group":"Interior","name":"Dark oak flooring","stage":1,"price":1200,"color":"#62493d"},{"id":"style-3","slot":"wall","group":"Interior","name":"Sage wallpaper","stage":1,"price":650,"color":"#83977e"},{"id":"style-4","slot":"wall","group":"Interior","name":"Cream wallpaper","stage":1,"price":900,"color":"#d5c29e"},{"id":"style-5","slot":"bed","group":"Interior","name":"Blue bedding","stage":1,"price":500,"color":"#638cb0"},{"id":"style-6","slot":"bed","group":"Interior","name":"Crimson bedding","stage":1,"price":850,"color":"#a65e61"},{"id":"style-7","slot":"table","group":"Interior","name":"Walnut furniture","stage":1,"price":1000,"color":"#745343"},{"id":"style-8","slot":"table","group":"Interior","name":"Ivory furniture","stage":1,"price":1500,"color":"#d2c2a2"},{"id":"style-9","slot":"rug","group":"Interior","name":"Woven blue rug","stage":1,"price":750,"color":"#647c9d"},{"id":"style-10","slot":"rug","group":"Interior","name":"Floral rug","stage":1,"price":1250,"color":"#a65e79"},{"id":"style-11","slot":"lights","group":"Interior","name":"Amber lamps","stage":1,"price":650,"color":"#ffc47d"},{"id":"style-12","slot":"lights","group":"Interior","name":"Jade lanterns","stage":1,"price":1000,"color":"#a5dec4"},{"id":"style-13","slot":"plants","group":"Interior","name":"Potted greenery","stage":1,"price":500,"color":"#5d925a"},{"id":"style-14","slot":"fireplace","group":"Interior","name":"Stone fireplace","stage":2,"price":2000,"color":"#8b8c87"},{"id":"style-15","slot":"kitchen","group":"Interior","name":"Kitchen display","stage":2,"price":1800,"color":"#b88d61"},{"id":"style-16","slot":"trophy","group":"Interior","name":"Trophy display","stage":3,"price":2500,"color":"#ddbb66"},{"id":"style-17","slot":"roof","group":"Exterior","name":"Terracotta roof","stage":1,"price":900,"color":"#ae6147"},{"id":"style-18","slot":"roof","group":"Exterior","name":"Slate roof","stage":1,"price":1300,"color":"#536579"},{"id":"style-19","slot":"house","group":"Exterior","name":"Cream siding","stage":1,"price":800,"color":"#e5d1a5"},{"id":"style-20","slot":"house","group":"Exterior","name":"Sage siding","stage":1,"price":1200,"color":"#8caa84"},{"id":"style-21","slot":"porch","group":"Exterior","name":"Timber porch","stage":1,"price":1500,"color":"#b08b60"},{"id":"style-22","slot":"path","group":"Exterior","name":"Flagstone paths","stage":1,"price":1000,"color":"#a9a49a"},{"id":"style-23","slot":"path","group":"Exterior","name":"Brick paths","stage":1,"price":1400,"color":"#aa795e"},{"id":"style-24","slot":"garden","group":"Exterior","name":"Flower garden","stage":1,"price":800,"color":"#d489aa"},{"id":"style-25","slot":"garden","group":"Exterior","name":"Sunflower garden","stage":1,"price":1200,"color":"#e2b83d"},{"id":"style-26","slot":"water","group":"Exterior","name":"Garden pond","stage":2,"price":2200,"color":"#578b9c"},{"id":"style-27","slot":"water","group":"Exterior","name":"Stone fountain","stage":3,"price":3500,"color":"#a0bfc9"},{"id":"style-28","slot":"lantern","group":"Exterior","name":"Path lanterns","stage":1,"price":1000,"color":"#f6c36d"},{"id":"style-29","slot":"landscape","group":"Exterior","name":"Ornamental shrubs","stage":2,"price":1500,"color":"#759e6b"},{"id":"style-30","slot":"barn","group":"Farm","name":"Red barn","stage":2,"price":1500,"color":"#a45246"},{"id":"style-31","slot":"barn","group":"Farm","name":"Blue barn","stage":3,"price":2000,"color":"#536d8c"},{"id":"style-32","slot":"fence","group":"Farm","name":"White fences","stage":2,"price":1000,"color":"#e7e1cf"},{"id":"style-33","slot":"fence","group":"Farm","name":"Dark timber fences","stage":2,"price":1200,"color":"#62483c"},{"id":"style-34","slot":"hay","group":"Farm","name":"Covered hay rack","stage":2,"price":750,"color":"#d3ad60"},{"id":"style-35","slot":"trough","group":"Farm","name":"Stone troughs","stage":2,"price":1000,"color":"#929c9b"},{"id":"style-36","slot":"nest","group":"Farm","name":"Nesting shelters","stage":3,"price":2200,"color":"#947150"},{"id":"style-37","slot":"windmill","group":"Farm","name":"Decorative windmill","stage":4,"price":5000,"color":"#cbbba0"},{"id":"style-38","slot":"field","group":"Farm","name":"Decorative flower field","stage":4,"price":3000,"color":"#d2a45c"}];
function cosmeticState(){
 const home=s.homestead;
 if(!home.cosmetics||typeof home.cosmetics!=='object'||Array.isArray(home.cosmetics))home.cosmetics={};
 const c=home.cosmetics;
 if(!Array.isArray(c.owned))c.owned=[];
 if(!c.active||typeof c.active!=='object'||Array.isArray(c.active))c.active={};
 return c;
}
function cosmeticItem(id){return HOMESTEAD_COSMETICS.find(v=>v.id===id)}
function activeCosmetic(slot){
 const c=s?.homestead?.cosmetics;if(!s?.homestead?.owned||!c)return null;
 const item=cosmeticItem(c.active?.[slot]);
 return item&&item.slot===slot&&item.stage<=farmStage()&&c.owned?.includes(item.id)?item:null;
}
function cosmeticColor(slot,fallback){return activeCosmetic(slot)?.color||fallback}
function canDecorate(){return atHomesteadHome()&&!!s.homestead?.owned}
function applyCosmetic(id){
 if(!canDecorate())return false;
 const item=cosmeticItem(id),c=cosmeticState();
 if(!item||item.stage>farmStage())return false;
 if(!c.owned.includes(id)){
  if(s.money<item.price)return false;
  s.money-=item.price;c.owned.push(id);
 }
 c.active[item.slot]=id;save();return true;
}
function resetCosmetic(slot){
 if(!canDecorate()||!HOMESTEAD_COSMETICS.some(i=>i.slot===slot))return false;
 delete cosmeticState().active[slot];save();return true;
}
function homeDecorations(group='Interior'){
 if(!canDecorate()||!['Interior','Exterior','Farm'].includes(group))return;
 const c=cosmeticState(),items=HOMESTEAD_COSMETICS.filter(i=>i.group===group);
 const rows=items.map(i=>{
  const owned=c.owned.includes(i.id),selected=c.active[i.slot]===i.id,locked=i.stage>farmStage();
  return '<div class="centerPartyRow decorRow"><span class="decorSwatch" style="background:'+i.color+'"></span><b>'+itemIconHTML(i.id,'homestead-cosmetic')+i.name+'</b><small>'+ (locked?'Requires '+FARM_STAGES[i.stage].name:selected?'Selected':owned?'Owned · free to switch':i.price.toLocaleString()+' money')+'</small><button class="btn" data-decor="'+i.id+'" '+(locked||selected||(!owned&&s.money<i.price)?'disabled':'')+'>'+(selected?'Equipped':owned?'Apply':'Purchase')+'</button>'+(selected?'<button class="btn" data-decor-reset="'+i.slot+'">Default</button>':'')+'</div>';
 }).join('');
 open('Property Customization','<p>Money: '+s.money.toLocaleString()+' · '+c.owned.length+' / '+HOMESTEAD_COSMETICS.length+' unlocked</p><div class="options">'+['Interior','Exterior','Farm'].map(v=>'<button class="btn '+(v===group?'primary':'')+'" data-decor-group="'+v+'">'+v+'</button>').join('')+'</div>'+rows+'<button class="btn" id="estateBack">Back</button>');
 $('estateBack').onclick=homesteadTerminal;
 document.querySelectorAll('[data-decor-group]').forEach(el=>el.onclick=()=>homeDecorations(el.dataset.decorGroup));
 document.querySelectorAll('[data-decor-reset]').forEach(el=>el.onclick=()=>{if(resetCosmetic(el.dataset.decorReset))homeDecorations(group)});
 document.querySelectorAll('[data-decor]').forEach(el=>el.onclick=()=>{
  const i=cosmeticItem(el.dataset.decor);if(!i||i.stage>farmStage())return;
  if(c.owned.includes(i.id)){if(applyCosmetic(i.id))homeDecorations(group);return}
  open('Confirm Decoration','<h3>'+i.name+'</h3><p>Permanent cosmetic unlock: '+i.price.toLocaleString()+' money. Switching owned styles is free.</p><button class="btn primary" id="decorConfirm">Purchase and Apply</button><button class="btn" id="estateBack">Cancel</button>');
  $('estateBack').onclick=()=>homeDecorations(group);
  $('decorConfirm').onclick=()=>{if(applyCosmetic(i.id)){indexNotice(i.name+' unlocked and applied.');homeDecorations(group)}};
 });
}
function homesteadTerminal(){
 if(!s.homestead?.owned||!atHomesteadHome())return;
 const current=farmStage(),cap=farmCapacity(),next=FARM_STAGES[current+1];farmSlots();
 const rows=FARM_STAGES.slice(1).map((p,i)=>'<div class="centerPartyRow"><b>'+p.name+'</b> · '+p.pairs+' pairs / '+p.incubators+' incubators · '+(i+1<=current?'Owned':p.price.toLocaleString()+' money')+'</div>').join('');
 open('Home Terminal','<h3>'+cap.name+'</h3><p>Money: '+s.money.toLocaleString()+'</p>'+rows+'<div class="options">'+(next?'<button class="btn primary" id="estateExpand">Upgrade to '+next.name+'</button>':'<p>All expansions purchased.</p>')+(cap.pairs?'<button class="btn" id="estatePairs">Breeding Pairs</button><button class="btn" id="estateIncubators">Incubators</button>':'')+'<button class="btn" id="estateDecor">Customize Property</button><button class="btn" id="estateStorage">Home Storage</button><button class="btn" id="estateClose">Close</button></div>');
 if($('estateExpand'))$('estateExpand').onclick=()=>confirmFarmUpgrade(current+1);
 if($('estatePairs'))$('estatePairs').onclick=()=>farmManagement('pairs');
 if($('estateIncubators'))$('estateIncubators').onclick=()=>farmManagement('incubators');
 $('estateDecor').onclick=()=>homeDecorations();$('estateStorage').onclick=homesteadStorage;$('estateClose').onclick=close;
}
function confirmFarmUpgrade(next){
 if(!s.homestead?.owned||!atHomesteadHome()||next!==farmStage()+1||!FARM_STAGES[next])return;
 const p=FARM_STAGES[next];
 open('Confirm Expansion','<h3>'+p.name+'</h3><p>Cost: '+p.price.toLocaleString()+' money</p><p>Available: '+s.money.toLocaleString()+'</p><p>'+p.pairs+' pairs · '+p.incubators+' incubators</p><button class="btn primary" id="estateConfirm" '+(canUpgradeFarm(next)?'':'disabled')+'>Purchase Expansion</button> <button class="btn" id="estateBack">Back</button>');
 $('estateBack').onclick=homesteadTerminal;$('estateConfirm').onclick=()=>{if(!purchaseFarmUpgrade(next))return;close();indexNotice(p.name+' expansion complete!')};
}
function farmParentName(p){return p?escapeHtml(p.name||p.type)+critterGenderLabel(p)+' · Lv '+p.level+natureHTML(p)+inheritedMoveHTML(p):'Empty'}
function farmManagement(kind){
 if(!farmAccess()||!['pairs','incubators'].includes(kind))return;
 const count=farmCapacity()[kind],slots=farmSlots()[kind];
 if(!count)return homesteadTerminal();
 const rows=Array.from({length:count},(_,i)=>{
  const p=slots[i];
  if(kind==='incubators')return '<div class="centerPartyRow">Incubator '+(i+1)+' · '+(p?eggLabel(p)+' · '+eggProgress(p,false)+(eggReady(p)?' <button class="btn" data-farm-hatch="'+i+'">Hatch</button>':'')+' <button class="btn" data-farm-to-party="'+i+'" '+(s.party.length>=PARTY_LIMIT?'disabled':'')+'>Move to Party</button>':'Empty')+'</div>';
  if(!p)return '<div class="centerPartyRow"><b>Pasture '+(i+1)+'</b> · Empty <button class="btn" data-farm-assign="'+i+'">Assign Parents</button></div>';
  return '<div class="centerPartyRow"><b>Pasture '+(i+1)+'</b><p>'+farmParentName(p.parents?.[0])+' / '+farmParentName(p.parents?.[1])+'</p><p>'+(p.egg?'Egg ready — breeding paused':p.parents?.every(Boolean)?(p.progress||0)+' / '+p.required+' steps':'Waiting for compatible parent')+'</p>'
  +[0,1].map(j=>p.parents?.[j]?'<button class="btn" data-farm-return="'+i+':'+j+'">Return '+(j===0?'male':'female')+' to storage</button>':'').join('')+(p.egg?'<button class="btn primary" data-collect-egg="'+i+'">Collect Egg</button>':'')+(p.parents?.filter(Boolean).length===1?'<button class="btn" data-farm-replace="'+i+'">Assign replacement</button>':'')+'</div>';
 }).join('');
 open(kind==='pairs'?'Breeding Pairs':'Farm Incubators','<p>'+slots.slice(0,count).filter(Boolean).length+' / '+count+' occupied</p>'+rows+(kind==='pairs'?'<p>Parents must be the same species and opposite genders. Select from shared home storage. Completed eggs remain safe until collected.</p>':'<p>Farm eggs incubate at half party speed.</p>'+s.party.map((p,i)=>isEgg(p)?'<div class="centerPartyRow">Party slot '+(i+1)+' · '+eggProgress(p.egg,true)+' <button class="btn" data-party-to-farm="'+i+'">Move to Incubator</button></div>':'').join('')+'')+'<button class="btn" id="estateBack">Back</button>');
 $('estateBack').onclick=homesteadTerminal;
 document.querySelectorAll('[data-collect-egg]').forEach(el=>el.onclick=()=>eggDestination('collect',Number(el.dataset.collectEgg)));
 document.querySelectorAll('[data-party-to-farm]').forEach(el=>el.onclick=()=>eggDestination('transfer',Number(el.dataset.partyToFarm)));
 document.querySelectorAll('[data-farm-to-party]').forEach(el=>el.onclick=()=>{if(transferEgg('farm',Number(el.dataset.farmToParty)))farmManagement('incubators')});
 document.querySelectorAll('[data-farm-hatch]').forEach(el=>el.onclick=()=>hatchEggUI('farm',Number(el.dataset.farmHatch)));
 document.querySelectorAll('[data-farm-assign]').forEach(el=>el.onclick=()=>farmChooseParents(Number(el.dataset.farmAssign)));
 document.querySelectorAll('[data-farm-replace]').forEach(el=>el.onclick=()=>farmChooseReplacement(Number(el.dataset.farmReplace)));
 document.querySelectorAll('[data-farm-return]').forEach(el=>el.onclick=()=>{const [i,j]=el.dataset.farmReturn.split(':').map(Number);open('Return Parent','<p>Returning a parent cancels unfinished breeding progress. A completed egg is retained.</p><button class="btn primary" id="farmReturnConfirm">Return Parent</button><button class="btn" id="estateBack">Cancel</button>');$('estateBack').onclick=()=>farmManagement('pairs');$('farmReturnConfirm').onclick=()=>{if(retrieveFarmParent(i,j)){indexNotice('Parent returned to home storage.');farmManagement('pairs')}}});
}
function eggDestination(mode,i){
 if(!farmAccess())return;
 const slots=farmSlots().incubators.slice(0,farmCapacity().incubators);
 open('Choose Egg Destination','<p>Incubation progress is preserved when transferring.</p>'+(mode==='collect'?'<button class="btn" data-egg-dest="party" '+(s.party.length>=PARTY_LIMIT?'disabled':'')+'>Party</button>':'')+slots.map((e,j)=>'<button class="btn" data-egg-dest="'+j+'" '+(e?'disabled':'')+'>Incubator '+(j+1)+(e?' (occupied)':'')+'</button>').join('')+'<button class="btn" id="estateBack">Back</button>');
 $('estateBack').onclick=()=>farmManagement(mode==='collect'?'pairs':'incubators');
 document.querySelectorAll('[data-egg-dest]').forEach(el=>el.onclick=()=>{const dest=el.dataset.eggDest==='party'?'party':Number(el.dataset.eggDest);if(mode==='collect'?collectFarmEgg(i,dest):transferEgg('party',i,dest)){indexNotice('Egg moved to '+(dest==='party'?'party':'farm incubator')+'.');farmManagement(mode==='collect'?'pairs':'incubators')}});
}
function farmChooseParents(i,maleIndex=null){
 if(!farmAccess()||!validPasture(i)||farmSlots().pairs[i])return;
 const candidates=s.storage.map((p,j)=>({p,j})).filter(({p,j})=>maleIndex===null?p.gender==='male'&&s.storage.some(q=>q.gender==='female'&&breedingCompatible(p,q)):p.gender==='female'&&breedingCompatible(s.storage[maleIndex],p));
 open(maleIndex===null?'Choose Male Parent':'Choose Female Parent','<p>Select a compatible Critter from home storage.</p>'+ (candidates.map(({p,j})=>'<div class="centerPartyRow">'+farmParentName(p)+' <button class="btn" data-farm-parent="'+j+'">Select</button></div>').join('')||'<p>No compatible parents in storage. Transfer Critters to storage at a Critter Center.</p>')+'<button class="btn" id="estateBack">Back</button>');
 $('estateBack').onclick=()=>maleIndex===null?farmManagement('pairs'):farmChooseParents(i);
 document.querySelectorAll('[data-farm-parent]').forEach(el=>el.onclick=()=>{const j=Number(el.dataset.farmParent);if(maleIndex===null)return farmChooseParents(i,j);if(assignFarmPair(i,maleIndex,j)){indexNotice('Breeding pair assigned. Walk or run to produce an egg.');farmManagement('pairs')}});
}
function farmChooseReplacement(i){
 if(!farmAccess()||!validPasture(i))return;
 const pair=farmSlots().pairs[i];if(!pair?.parents||pair.parents.filter(Boolean).length!==1)return;
 const existing=pair.parents.find(Boolean);
 const candidates=s.storage.map((p,j)=>({p,j})).filter(({p})=>breedingCompatible(existing,p));
 open('Choose Replacement Parent',(candidates.map(({p,j})=>'<div class="centerPartyRow">'+farmParentName(p)+' <button class="btn" data-farm-replacement="'+j+'">Select</button></div>').join('')||'<p>No compatible Critters in home storage.</p>')+'<button class="btn" id="estateBack">Back</button>');
 $('estateBack').onclick=()=>farmManagement('pairs');
 document.querySelectorAll('[data-farm-replacement]').forEach(el=>el.onclick=()=>{if(replaceFarmParent(i,Number(el.dataset.farmReplacement))){indexNotice('Replacement parent assigned.');farmManagement('pairs')}});
}
function homesteadStorage(){
 if(!s.homestead?.owned)return;
 // Shared storage is viewable at home; party maintenance still requires a Center.
 open('Home Storage','<p>Stored Critters: '+s.storage.length+'</p>'+s.storage.map(p=>'<div class="centerPartyRow">'+escapeHtml(p.name||p.type)+' · Lv '+p.level+natureHTML(p)+inheritedMoveHTML(p)+'</div>').join('')+'<p>Visit a Critter Center to change your active party.</p><button class="btn" id="estateBack">Back</button>');
 $('estateBack').onclick=homesteadTerminal;
}
function rematchMenu(id){open('Trainer Rematch','<p>Challenge this trainer again? Their Critters may be stronger.</p><button class="btn primary" id="yesRematch">Battle</button> <button class="btn" id="noRematch">Not now</button>');$('yesRematch').onclick=()=>{close();startTrainer(id)};$('noRematch').onclick=close}
function enterGym(){if(!s.rivalPassed)return rivalGardenScene();return region('gym',17,23,'Grass Gym — Find all three trainers in the hedge maze.')}
function open(title,body){
 finishWatchGesture(false);suspendWorldNotice();releaseMovement();modal=true;
 const host=$('shade'),panel=host.querySelector('.modal'),watch=/class="watchShell(?:\s|")/.test(body);
 const preserve=watch&&panel&&host.classList.contains('show')&&panel.dataset?.screenMode==='watch';
 const previous=preserve?panel.scrollTop:0;
 $('modalTitle').textContent=title;$('modalBody').innerHTML=body;host.classList.add('show');
 if(panel){panel.dataset.screenMode=watch?'watch':'other';panel.scrollTop=preserve?previous:0}
}
function close(){
 if(battle)return;
 if(typeof window!=='undefined'&&window.CRITTERS_EVOLUTION_CINEMATIC&&startEvolutionCinematics(close))return;
 modal=false;
 const host=$('shade'),panel=host.querySelector('.modal');
 host.classList.remove('show');
 // Remove stale battle/Index content so layout selectors cannot keep a closed
 // overlay on screen, and clear its old scroll state before the next opening.
 $('modalBody').innerHTML='';
 $('modalTitle').textContent='';
 if(panel){panel.dataset.screenMode='other';panel.scrollTop=0}
 $('close').hidden=false;
 releaseMovement();pumpWorldNarrator();
}
function firstAlive(){return s.party.findIndex(p=>!isEgg(p)&&p.hp>0)}
function lead(){return s.party[firstAlive()]}
// Phase 1 battle-stat engine: every Critter has an independent six-stat profile.
// Archived/placeholder Critters get stable neutral defaults, without altering their
// original HP or the established 15-type strengths and weaknesses.
// Phase 16.14 — scaled species stats and personal values are active.
const STAT_FORMULA_VERSION=2;
const BATTLE_BASE_DEFAULT={hp:20,attack:13,defense:13,specialAttack:13,specialDefense:13,speed:13};
const SCALED_BASE_DEFAULT={hp:60,attack:50,defense:50,specialAttack:50,specialDefense:50,speed:50};
const COMBAT_STAT_NAMES=['hp','attack','defense','specialAttack','specialDefense','speed'];
function safeBaseStat(v,defaultValue){
 return Number.isFinite(v)&&v>0?Math.min(250,Math.max(1,v)):defaultValue;
}
function validateActiveStatCatalog(data){
 if(data?.baseStatBalanceVersion!==2||!Array.isArray(data.species)||data.species.length!==211)return null;
 const ids=new Set();
 for(const sp of data.species){
  if(typeof sp?.speciesId!=='string'||!sp.speciesId||ids.has(sp.speciesId)||!Array.isArray(sp.types)||!sp.types.length||!sp.types.every(isKnownType))return null;
  if(!COMBAT_STAT_NAMES.every(k=>Number.isInteger(sp.baseStats?.[k])&&sp.baseStats[k]>=1&&sp.baseStats[k]<=250))return null;
  ids.add(sp.speciesId);
 }
 return data.species;
}
function statProfile(p,version=STAT_FORMULA_VERSION){
 const fromSpecies=speciesFor(p)?.baseStats;
 const base=(version===2?fromSpecies||p?.baseStats:p?.baseStats||fromSpecies)||{};
 const defaults=version===2?SCALED_BASE_DEFAULT:BATTLE_BASE_DEFAULT;
 return Object.fromEntries(COMBAT_STAT_NAMES.map(key=>[key,safeBaseStat(base[key],defaults[key])]));
}
// Pure calculation: no RNG, save mutation, battle stages, gear or legacy
// percentage genetics. Personal values are supplied by later phases.
function boundedStatInteger(value,min,max,fallback=min){
 return Number.isFinite(value)?Math.min(max,Math.max(min,Math.floor(value))):fallback;
}
// Phase 16.4 — stable individual Natures. The name is stored as a canonical
// lowercase ID, never inferred from species, type, level or gender.
const NATURE_STAT_KEYS=['attack','defense','specialAttack','specialDefense','speed'];
const NATURE_NAMES=[
 ['Hardy','Lonely','Adamant','Naughty','Brave'],
 ['Bold','Docile','Impish','Lax','Relaxed'],
 ['Modest','Mild','Bashful','Rash','Quiet'],
 ['Calm','Gentle','Careful','Quirky','Sassy'],
 ['Timid','Hasty','Jolly','Naive','Serious']
];
const CRITTER_NATURES=Object.freeze(NATURE_NAMES.flatMap((row,i)=>row.map((name,j)=>Object.freeze({id:name.toLowerCase(),name,increasedStat:i===j?null:NATURE_STAT_KEYS[i],decreasedStat:i===j?null:NATURE_STAT_KEYS[j]}))));
const NATURE_BY_ID=new Map(CRITTER_NATURES.map(n=>[n.id,n]));
function natureDefinition(value){
 const id=typeof value==='string'?value.trim().toLowerCase():typeof value?.id==='string'?value.id.trim().toLowerCase():null;
 return NATURE_BY_ID.get(id)||null;
}
function rollNature(rng=Math.random){
 const roll=rng(),index=Math.min(CRITTER_NATURES.length-1,Math.max(0,Math.floor((Number.isFinite(roll)?roll:0)*CRITTER_NATURES.length)));
 return CRITTER_NATURES[index].id;
}
function normalizeNature(record){
 if(!record||typeof record!=='object')return 'hardy';
 // Existing saves predate Natures. Neutral fallback preserves their
 // intended strengths and cannot reroll across loads or data refreshes.
 record.nature=natureDefinition(record.nature)?.id||'hardy';
 return record.nature;
}
function natureHTML(p){
 if(!p||isEgg(p))return '';
 const n=natureDefinition(p.nature)||NATURE_BY_ID.get('hardy');
 const labels={attack:'Attack',defense:'Defense',specialAttack:'Sp. Atk',specialDefense:'Sp. Def',speed:'Speed'};
 const effect=n.increasedStat?'+10% '+labels[n.increasedStat]+' · −10% '+labels[n.decreasedStat]:'Neutral · no stat changes';
 return '<div class="watchPartyMeta"><strong>Nature: '+n.name+'</strong> · '+effect+(STAT_FORMULA_VERSION===2?'':' <small>(effects pending stat overhaul)</small>')+'</div>';
}
function scaledNaturePercent(key,nature){
 if(key==='hp'||!nature)return 100;
 const n=natureDefinition(nature)||(typeof nature==='object'&&!nature.id?nature:null);
 if(!n)return 100;
 const up=n.increasedStat,down=n.decreasedStat;
 if(up===down||!COMBAT_STAT_NAMES.includes(up)||!COMBAT_STAT_NAMES.includes(down)||up==='hp'||down==='hp')return 100;
 return key===up?110:key===down?90:100;
}
function calculateScaledStat(key,base,level,iv=0,ev=0,nature=null){
 if(!COMBAT_STAT_NAMES.includes(key))return 0;
 const b=boundedStatInteger(base,1,250,SCALED_BASE_DEFAULT[key]);
 const l=boundedStatInteger(level,1,100,1);
 const gene=boundedStatInteger(iv,0,31,0);
 const effort=boundedStatInteger(ev,0,255,0);
 const core=Math.floor((2*b+gene+Math.floor(effort/4))*l/100);
 return key==='hp'?core+l+10:Math.max(1,Math.floor((core+5)*scaledNaturePercent(key,nature)/100));
}
// Phase 16.6 — EV rewards are authored from the staged species roles and
// base stats, not the old live level-one profiles. No rewards depend on RNG.
const EFFORT_PER_STAT_MAX=255, EFFORT_TOTAL_MAX=510;
const EFFORT_YIELD_GROUPS=Object.freeze({
 "attack:1": [
  "cr-053-poisonip",
  "cr-075-junibun",
  "cr-078-breezlet",
  "cr-108-marblisk",
  "cr-111-gravelark",
  "cr-113-stormew",
  "cr-116-frostip",
  "cr-136-brawlbit",
  "cr-187-coilfin",
  "cr-083-shadeleaf"
 ],
 "attack:2": [
  "cr-094-lucibun",
  "cr-096-dimling",
  "cr-122-crystip",
  "cr-124-gustwing",
  "cr-140-dashkick",
  "cr-152-roundpaw",
  "cr-175-marshling",
  "cr-178-flarefox",
  "cr-194-noctibun",
  "cr-104-furnacat"
 ],
 "attack:3": [
  "cr-201-sporefang",
  "cr-084-blacket"
 ],
 "defense:1": [
  "cr-004-starter-rock-1",
  "cr-062-parryfin",
  "cr-182-quartzling",
  "cr-157-splashowl"
 ],
 "defense:2": [
  "cr-005-starter-rock-2",
  "cr-144-gemhorn",
  "cr-188-arcquill",
  "cr-159-brookettle"
 ],
 "defense:3": [
  "cr-006-starter-rock-3",
  "cr-101-eonolith",
  "cr-133-fogwisp"
 ],
 "hp:1": [
  "cr-013-toxidot",
  "cr-015-scruffin",
  "cr-018-mossplate",
  "cr-022-pebblusk",
  "cr-026-emberpuff",
  "cr-027-sludgip",
  "cr-030-thornix",
  "cr-033-mindwink",
  "cr-038-brinefin",
  "cr-039-coraloo",
  "cr-040-driftkip",
  "cr-041-glintgill",
  "cr-042-wavetail",
  "cr-043-icicleaf",
  "cr-044-kiteclaw",
  "cr-048-dusklet",
  "cr-051-crepuskit",
  "cr-054-corrofin",
  "cr-063-martialet",
  "cr-066-cloverkin",
  "cr-074-reedrill",
  "cr-081-cloakmoth",
  "cr-085-veiloo",
  "cr-087-hollowkin",
  "cr-088-venomoss",
  "cr-089-rotwhisk",
  "cr-090-sludgekip",
  "cr-105-ignifawn",
  "cr-107-sparkmoth",
  "cr-109-cliffmole",
  "cr-114-wirewhisk",
  "cr-119-rimesnout",
  "cr-121-chillume",
  "cr-127-aerobun",
  "cr-134-lanternik",
  "cr-154-thistlehop",
  "cr-158-dewfin",
  "cr-160-ashwhirl",
  "cr-161-torchmink",
  "cr-162-pyrelark",
  "cr-163-thundrill",
  "cr-164-circuitip",
  "cr-171-staticat",
  "cr-180-emberling",
  "cr-183-rockoon",
  "cr-190-hailhorn",
  "cr-192-geliduck",
  "cr-193-umbrapip",
  "cr-195-veilwhisk",
  "cr-197-spectrill",
  "cr-202-vialisk"
 ],
 "hp:2": [
  "cr-014-mothoxin",
  "cr-016-ruffguard",
  "cr-019-bramblevault",
  "cr-023-mastolith",
  "cr-028-toxotter",
  "cr-045-soarwhisk",
  "cr-049-shadepaw",
  "cr-069-streamink",
  "cr-079-plumehop",
  "cr-095-leaflume",
  "cr-097-etherfin",
  "cr-098-echomind",
  "cr-103-charhoof",
  "cr-126-featherkin",
  "cr-132-echomoth",
  "cr-137-strikeling",
  "cr-142-pummelkin",
  "cr-145-ohmlet",
  "cr-147-clouduck",
  "cr-148-sootsprite",
  "cr-149-rubblit",
  "cr-151-midnibug",
  "cr-166-acidillo",
  "cr-176-spooklet",
  "cr-181-glowpup",
  "cr-196-darklilt",
  "cr-200-toxipup",
  "cr-206-kickquill",
  "cr-207-comboon",
  "cr-208-blizzlet"
 ],
 "hp:3": [
  "cr-017-barkwarden",
  "cr-029-venomwake",
  "cr-046-flitwing",
  "cr-080-skylarkit",
  "cr-118-sleetlet",
  "cr-130-hauntlet",
  "cr-138-knucklepup"
 ],
 "specialAttack:1": [
  "cr-210-magmole",
  "cr-001-starter-water-1",
  "cr-047-skyfin",
  "cr-052-sablefin",
  "cr-056-thoughtip",
  "cr-061-synapip",
  "cr-065-feintling",
  "cr-091-oracub",
  "cr-093-prismew",
  "cr-112-chargill",
  "cr-125-zephip",
  "cr-131-booquill",
  "cr-141-jabmink",
  "cr-169-mesmeric",
  "cr-189-powderowl"
 ],
 "specialAttack:2": [
  "cr-211-volcanmole",
  "cr-002-starter-water-2",
  "cr-034-seerclaw",
  "cr-057-mindlet",
  "cr-100-visifin",
  "cr-117-glacibun",
  "cr-155-barkling",
  "cr-173-stinglet",
  "cr-205-pallowl"
 ],
 "specialAttack:3": [
  "cr-003-starter-water-3",
  "cr-179-coalbit",
  "cr-186-voltrit",
  "cr-209-drakoryn"
 ],
 "specialDefense:1": [
  "cr-059-starwhisp",
  "cr-073-petaloor",
  "cr-128-wispkin",
  "cr-167-clairling",
  "cr-168-astralkip",
  "cr-191-polarip"
 ],
 "specialDefense:2": [
  "cr-072-miasmoth",
  "cr-146-flurryfin",
  "cr-203-noxmink"
 ],
 "specialDefense:3": [
  "cr-058-dreamquill"
 ],
 "speed:1": [
  "cr-007-starter-electric-1",
  "cr-010-falquill",
  "cr-020-sparkhorn",
  "cr-024-quilldash",
  "cr-031-wispurr",
  "cr-035-duskhound",
  "cr-037-froststoat",
  "cr-055-blightling",
  "cr-060-trancelot",
  "cr-064-grapplet",
  "cr-076-slatetail",
  "cr-077-winterpaw",
  "cr-102-kindlisk",
  "cr-106-flametip",
  "cr-110-stonewisp",
  "cr-115-plasmip",
  "cr-123-updrift",
  "cr-135-shroudbun",
  "cr-139-sparlet",
  "cr-143-boxibun",
  "cr-156-tidewhisk",
  "cr-165-fumefin",
  "cr-177-cindlet",
  "cr-184-zappet",
  "cr-199-mirelet",
  "cr-086-spiritick"
 ],
 "speed:2": [
  "cr-008-starter-electric-2",
  "cr-011-falrift",
  "cr-021-thundelope",
  "cr-025-aerosaur",
  "cr-032-phantompaw",
  "cr-036-noctirush",
  "cr-067-sapshrew",
  "cr-068-willowink",
  "cr-070-thermalet",
  "cr-071-ebonkip",
  "cr-092-telekin",
  "cr-099-bitterbun",
  "cr-120-snowwhisk",
  "cr-129-phantip",
  "cr-150-buzzmink",
  "cr-172-flashbun",
  "cr-174-psychelet",
  "cr-185-sparkleap",
  "cr-198-glimmergeist",
  "cr-204-shiverkin",
  "cr-170-fistip"
 ],
 "speed:3": [
  "cr-009-starter-electric-3",
  "cr-012-falgrath",
  "cr-050-gloomink",
  "cr-153-feralune",
  "cr-082-nightquill"
 ]
});
const SPECIES_EFFORT_YIELDS=new Map(Object.entries(EFFORT_YIELD_GROUPS).flatMap(([group,ids])=>{
 const [key,amount]=group.split(':');return ids.map(id=>[id,Object.freeze({[key]:Number(amount)})]);
}));
function effortValuesFor(record){
 const raw=record?.effortValues;
 let remaining=EFFORT_TOTAL_MAX;
 return Object.fromEntries(COMBAT_STAT_NAMES.map(key=>{
  const value=Math.min(remaining,boundedStatInteger(raw?.[key],0,EFFORT_PER_STAT_MAX,0));
  remaining-=value;return [key,value];
 }));
}
function normalizeEffortValues(record){
 if(!record||typeof record!=='object'||isEgg(record))return effortValuesFor(null);
 record.effortValues=effortValuesFor(record);return record.effortValues;
}
function effortTotal(values){return COMBAT_STAT_NAMES.reduce((sum,key)=>sum+(values?.[key]||0),0);}
function effortYieldFor(foe){
 if(!foe||isEgg(foe))return {};
 return SPECIES_EFFORT_YIELDS.get(foe.speciesId)||{};
}
function grantEffortValues(p,reward){
 if(!p||isEgg(p))return {};
 const values=normalizeEffortValues(p),gained={};let remaining=EFFORT_TOTAL_MAX-effortTotal(values);
 for(const key of COMBAT_STAT_NAMES){
  const n=Math.min(remaining,EFFORT_PER_STAT_MAX-values[key],boundedStatInteger(reward?.[key],0,EFFORT_PER_STAT_MAX,0));
  if(n>0){values[key]+=n;gained[key]=n;remaining-=n;}
 }
 if(STAT_FORMULA_VERSION===2&&gained.hp)recalculateCritterHP(p);
 return gained;
}
// Phase 16.7 — field-only training supplements and EV-reducing remedies.
const TRAINING_STAT_LABELS=Object.freeze({hp:'HP',attack:'Attack',defense:'Defense',specialAttack:'Sp. Atk',specialDefense:'Sp. Def',speed:'Speed'});
const TRAINING_ITEMS=Object.freeze(Object.fromEntries([
 ['Vitality Vitamin','HP Tonic','hp'],['Power Vitamin','Attack Tonic','attack'],
 ['Guard Vitamin','Defense Tonic','defense'],['Focus Vitamin','Sp. Atk Tonic','specialAttack'],
 ['Spirit Vitamin','Sp. Def Tonic','specialDefense'],['Swift Vitamin','Speed Tonic','speed']
].flatMap(([vitamin,tonic,stat])=>[[vitamin,Object.freeze({stat,delta:10,price:450})],[tonic,Object.freeze({stat,delta:-10,price:150})]])));
function trainingItemDefinition(name){return Object.hasOwn(TRAINING_ITEMS,name)?TRAINING_ITEMS[name]:null;}
function trainingItemChange(p,name){
 const item=trainingItemDefinition(name);
 if(!item||!p||isEgg(p))return 0;
 const values=effortValuesFor(p),current=values[item.stat];
 return item.delta>0?Math.max(0,Math.min(item.delta,100-current,EFFORT_TOTAL_MAX-effortTotal(values))):(current? -Math.min(-item.delta,current):0);
}
function applyTrainingItem(p,name){
 const delta=trainingItemChange(p,name);
 if(!delta)return 0;
 const item=trainingItemDefinition(name);
 if(delta>0)return grantEffortValues(p,{[item.stat]:delta})[item.stat]||0;
 const values=normalizeEffortValues(p);values[item.stat]+=delta;
 if(STAT_FORMULA_VERSION===2&&item.stat==='hp')recalculateCritterHP(p);
 return delta;
}
function trainingItemDescription(name){
 const item=trainingItemDefinition(name);return item?(item.delta>0?'Supports ':'Reduces ')+TRAINING_STAT_LABELS[item.stat]+' training':'';
}
function trainingTargetDescription(p,name){
 if(equippableHeldItem(name))return 'Equip held item';
 const item=trainingItemDefinition(name),change=trainingItemChange(p,name);
 if(!item)return 'HP '+p.hp+'/'+p.maxHp;
 return change?(change>0?'Train ':'Reduce training in ')+TRAINING_STAT_LABELS[item.stat]:'No further training change available';
}
function effortValuesHTML(p){
 if(!p||isEgg(p))return '';
 const labels={hp:'HP',attack:'ATK',defense:'DEF',specialAttack:'S.ATK',specialDefense:'S.DEF',speed:'SPD'};
 const values=effortValuesFor(p),total=effortTotal(values);
 return '<div class="geneticsStats"><strong>Training EVs · '+total+' / '+EFFORT_TOTAL_MAX+' · '+(EFFORT_TOTAL_MAX-total)+' available</strong>'+ (STAT_FORMULA_VERSION===2?'':' <small>(effects pending stat overhaul)</small>')+'<div>'+COMBAT_STAT_NAMES.map(key=>'<span>'+labels[key]+' <b>'+values[key]+' / '+EFFORT_PER_STAT_MAX+'</b></span>').join('')+'</div></div>';
}
function effortYieldHTML(p){
 const yieldStats=effortYieldFor(p),labels={hp:'HP',attack:'Attack',defense:'Defense',specialAttack:'Sp. Atk',specialDefense:'Sp. Def',speed:'Speed'};
 return Object.entries(yieldStats).map(([key,n])=>n+' '+labels[key]).join(' · ');
}
function scaledCombatStat(p,key,profile){
 if(!p||isEgg(p)||!COMBAT_STAT_NAMES.includes(key))return 0;
 return calculateScaledStat(key,profile[key],p.level,p.individualValues?.[key],effortValuesFor(p)[key],p.nature);
}
// Normal growth preserves damage taken; a future stat-schema migration may
// opt into proportional HP instead. Both keep healthy and fainted states.
function resizedCritterHP(oldHP,oldMax,newMax,proportional=false){
 const max=boundedStatInteger(newMax,1,99999,1);
 const previous=boundedStatInteger(oldMax,1,99999,max);
 const current=boundedStatInteger(oldHP,0,previous,previous);
 if(current===0)return 0;
 if(current===previous)return max;
 return Math.max(1,Math.min(max,proportional?Math.floor(current*max/previous):max-(previous-current)));
}
function recalculateCritterHP(p,version=STAT_FORMULA_VERSION,proportional=false,oldHP=p?.hp,oldMax=p?.maxHp){
 if(!p||isEgg(p))return p;
 const max=combatStat(p,'hp',version);
 p.maxHp=max;p.hp=resizedCritterHP(oldHP,oldMax,max,proportional);
 return p;
}
// Genetics remain separate from species base stats and survive evolution.
const GENETIC_CAP=10;
function geneticValue(value){return Math.max(0,Math.min(GENETIC_CAP,Math.round(Number(value)||0)))}
// Phase 16.5: six permanent IVs. Legacy 0–10% genetics remain in saves
// for the old combat engine; the scaled formula uses IVs instead, never both.
const INDIVIDUAL_VALUE_MAX=31;
const INHERITED_IV_COUNT=3;
function randomStatIndex(size,rng=Math.random){
 const roll=rng();
 return Math.min(size-1,Math.max(0,Math.floor((Number.isFinite(roll)?roll:0)*size)));
}
function rollIndividualValues(rng=Math.random){
 return Object.fromEntries(COMBAT_STAT_NAMES.map(key=>[key,randomStatIndex(INDIVIDUAL_VALUE_MAX+1,rng)]));
}
function legacyGeneticIV(value){
 // Median-like baseline for pre-IV Critters; prior breeding bonuses
 // retain a monotonic advantage, with the strongest reaching 31.
 const bonus=Number.isFinite(value)?geneticValue(value):0;
 return Math.round(15+(INDIVIDUAL_VALUE_MAX-15)*bonus/GENETIC_CAP);
}
function individualValuesFor(record){
 const raw=record?.individualValues;
 const source=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 return Object.fromEntries(COMBAT_STAT_NAMES.map(key=>[key,boundedStatInteger(source[key],0,INDIVIDUAL_VALUE_MAX,legacyGeneticIV(record?.genetics?.[key]))]));
}
function normalizeIndividualValues(record){
 if(!record||typeof record!=='object')return individualValuesFor(null);
 record.individualValues=individualValuesFor(record);
 return record.individualValues;
}
function inheritIndividualValues(parents,rng=Math.random){
 const values=rollIndividualValues(rng);
 const [a,b]=Array.isArray(parents)?parents:[];
 if(!a||!b)return values;
 const sources=[individualValuesFor(a),individualValuesFor(b)],remaining=COMBAT_STAT_NAMES.slice();
 // Choose three distinct stats without replacement. Each uses one of
 // the two parents' values; the other three retain independent random rolls.
 for(let i=0;i<INHERITED_IV_COUNT;i++){
  const key=remaining.splice(randomStatIndex(remaining.length,rng),1)[0];
  values[key]=sources[randomStatIndex(2,rng)][key];
 }
 return values;
}
function normalizeGenetics(p){
 if(!p||isEgg(p))return p;
 normalizeIndividualValues(p);
 p.genetics=Object.fromEntries(COMBAT_STAT_NAMES.map(k=>[k,geneticValue(p.genetics?.[k])]));return p;
}
function inheritGenetics(parents,rng=Math.random){
 const [a,b]=parents||[];
 return Object.fromEntries(COMBAT_STAT_NAMES.map(k=>{
  const av=geneticValue(a?.genetics?.[k]),bv=geneticValue(b?.genetics?.[k]);
  const variation=Math.floor(Math.max(0,Math.min(.999999,rng()))*5)-2;
  return [k,geneticValue((av+bv)/2+variation)];
 }));
}
function geneticsHTML(p){
 if(!p||isEgg(p))return '';
 const labels={hp:'HP',attack:'ATK',defense:'DEF',specialAttack:'S.ATK',specialDefense:'S.DEF',speed:'SPD'};
 const ivs=individualValuesFor(p),total=COMBAT_STAT_NAMES.reduce((sum,key)=>sum+ivs[key],0);
 const pending=STAT_FORMULA_VERSION===2?'':' <small>(effects pending stat overhaul)</small>';
 const legacy=STAT_FORMULA_VERSION===2?'':'<div class="geneticsStats"><strong>Current legacy genetics · max +10% each</strong><div>'+COMBAT_STAT_NAMES.map(k=>'<span>'+labels[k]+' <b>+'+geneticValue(p.genetics?.[k])+'%</b></span>').join('')+'</div></div>';
 return '<div class="geneticsStats"><strong>Individual Values · '+total+' / 186</strong>'+pending+'<div>'+COMBAT_STAT_NAMES.map(k=>'<span>'+labels[k]+' <b>'+ivs[k]+' / 31</b></span>').join('')+'</div></div>'+legacy;
}
function combatStat(p,key,version=STAT_FORMULA_VERSION){
 if(version===2)return scaledCombatStat(p,key,statProfile(p,version));
 const profile=statProfile(p,1),lvl=Math.max(1,Number.isFinite(p?.level)?p.level:1);
 const normal=Math.max(1,Math.round(profile[key]+(lvl-1)*(key==='hp'?4:1.25)));
 return normal+Math.floor(normal*geneticValue(p?.genetics?.[key])/100);
}
// Phase 16.12 — read-only stat view models. Keep presentation independent
// of the calculation engine so future Index layouts can reuse these values.
const INDEX_STAT_FIELDS=Object.freeze([
 ['hp','HP'],['attack','Attack'],['defense','Defense'],
 ['specialAttack','Sp. Atk'],['specialDefense','Sp. Def'],['speed','Speed']
]);
function indexStatSnapshot(p,version=STAT_FORMULA_VERSION){
 if(!p||isEgg(p))return null;
 const base=statProfile(p,version),ivs=individualValuesFor(p),evs=effortValuesFor(p);
 const level=boundedStatInteger(p.level,1,100,1),maxHp=Number.isFinite(p.maxHp)&&p.maxHp>0?Math.floor(p.maxHp):combatStat(p,'hp',version);
 const hp=boundedStatInteger(p.hp,0,maxHp,maxHp);
 const rows=INDEX_STAT_FIELDS.map(([key,label])=>({key,label,base:base[key],value:key==='hp'?maxHp:combatStat(p,key,version),iv:ivs[key],ev:evs[key],naturePercent:scaledNaturePercent(key,p.nature)}));
 return {level,hp,maxHp,version,personalEffectsActive:version===2,rows,
  baseTotal:rows.reduce((sum,r)=>sum+r.base,0),ivTotal:rows.reduce((sum,r)=>sum+r.iv,0),
  evTotal:effortTotal(evs),evRemaining:EFFORT_TOTAL_MAX-effortTotal(evs)};
}
function indexSpeciesStatSnapshot(sp){
 const rows=INDEX_STAT_FIELDS.map(([key,label])=>({key,label,value:Number.isFinite(sp?.baseStats?.[key])?sp.baseStats[key]:null}));
 return {rows,total:rows.every(r=>r.value!==null)?rows.reduce((sum,r)=>sum+r.value,0):null};
}
function syncGeneticHP(p){
 if(!p||isEgg(p)||!geneticValue(p.genetics?.hp)||!speciesFor(p))return;
 const max=combatStat(p,'hp'),oldMax=Number(p.maxHp)||max;
 p.hp=p.hp<=0?0:Math.max(1,Math.min(max,max-Math.max(0,oldMax-p.hp)));p.maxHp=max;
}
function defendTypes(p){
 // A second type is considered only if it is a valid distinct elemental type.
 const arr=Array.isArray(p)?p:(Array.isArray(p?.types)&&p.types.length?p.types:[p?.type]);
 const chosen=[];
 for(const t of arr)if(isKnownType(t)&&!chosen.includes(t)&&chosen.length<2)chosen.push(t);
 return chosen.length?chosen:['Grass']; // unavailable old-save metadata remains playable
}
function typeMatchup(atk,def){
 if(!isKnownType(atk))return 1;
 if(strengths[atk]?.includes(def))return 2;
 if(strengths[def]?.includes(atk))return .5;
 return 1;
}
function mult(atk,def){
 // Classic combination: 2×2=4; 2×½=1; ½×½=¼.
 return defendTypes(def).reduce((value,type)=>value*typeMatchup(atk,type),1);
}
// Phase 16.11 — explicit species abilities, derived from the species ID.
// No reroll, saved ability override, or extra breeding trait is required.
const PASSIVE_ABILITIES=Object.freeze({
 "Water": {
  "name": "Tidal Reserve",
  "description": "Water moves deal 25% more damage at one-third HP or less.",
  "surge": "Water"
 },
 "Fire": {
  "name": "Emberheart",
  "description": "Fire moves deal 25% more damage at one-third HP or less.",
  "surge": "Fire"
 },
 "Grass": {
  "name": "Deep Roots",
  "description": "Grass moves deal 25% more damage at one-third HP or less.",
  "surge": "Grass"
 },
 "Electric": {
  "name": "Live Wire",
  "description": "Electric moves deal 25% more damage at one-third HP or less.",
  "surge": "Electric"
 },
 "Rock": {
  "name": "Stonehide",
  "description": "Takes 10% less physical move damage.",
  "physicalDefense": 0.9
 },
 "Steel": {
  "name": "Alloy Shell",
  "description": "Takes 10% less physical move damage.",
  "physicalDefense": 0.9
 },
 "Ground": {
  "name": "Earthbound",
  "description": "Physical moves deal 10% more damage.",
  "physicalAttack": 1.1
 },
 "Fighting": {
  "name": "Iron Fist",
  "description": "Physical moves deal 10% more damage.",
  "physicalAttack": 1.1
 },
 "Flying": {
  "name": "Tailwind",
  "description": "Effective battle Speed is increased by 10%.",
  "speed": 1.1
 },
 "Venom": {
  "name": "Antitoxin",
  "description": "Immune to newly inflicted poison and bad poison.",
  "immune": [
   "poison",
   "miasma",
   "plague"
  ]
 },
 "Ghost": {
  "name": "Phase Veil",
  "description": "Opposing moves have 10% lower hit probability.",
  "evasion": 0.9
 },
 "Psychic": {
  "name": "Mind Focus",
  "description": "Special moves deal 10% more damage.",
  "specialAttack": 1.1
 },
 "Shadow": {
  "name": "Night Edge",
  "description": "Critical hit chance increases from 1/16 to 1/8.",
  "criticalChance": 0.125
 },
 "Ice": {
  "name": "Frostguard",
  "description": "Immune to newly inflicted freeze and burn.",
  "immune": [
   "chill",
   "scorch"
  ]
 },
 "Normal": {
  "name": "Steady Aim",
  "description": "Accuracy of enemy-targeted moves is increased by 10%.",
  "accuracy": 1.1
 },
 "Primordial": {
  "name": "Ancient Renewal",
  "description": "Recovers 1/16 maximum HP at the end of each turn if alive.",
  "renewal": true
 },
 "Beast": {
  "name": "Primal Fury",
  "description": "Physical moves deal 20% more damage at one-third HP or less.",
  "lowPhysical": 1.2
 },
 "Dragon": {
  "name": "Dragonforce",
  "description": "Dragon moves deal 10% more damage.",
  "boostType": "Dragon"
 }
});
const SPECIES_ABILITY_GROUPS=Object.freeze({
 "Water": [
  "cr-001-starter-water-1",
  "cr-002-starter-water-2",
  "cr-003-starter-water-3",
  "cr-027-sludgip",
  "cr-028-toxotter",
  "cr-029-venomwake",
  "cr-039-coraloo",
  "cr-069-streamink",
  "cr-158-dewfin",
  "cr-175-marshling",
  "cr-156-tidewhisk"
 ],
 "Fire": [
  "cr-173-stinglet",
  "cr-210-magmole",
  "cr-211-volcanmole",
  "cr-026-emberpuff",
  "cr-043-icicleaf",
  "cr-102-kindlisk",
  "cr-103-charhoof",
  "cr-105-ignifawn",
  "cr-107-sparkmoth",
  "cr-148-sootsprite",
  "cr-160-ashwhirl",
  "cr-161-torchmink",
  "cr-162-pyrelark",
  "cr-177-cindlet",
  "cr-178-flarefox",
  "cr-179-coalbit",
  "cr-180-emberling",
  "cr-106-flametip"
 ],
 "Grass": [
  "cr-096-dimling",
  "cr-018-mossplate",
  "cr-019-bramblevault",
  "cr-038-brinefin",
  "cr-042-wavetail",
  "cr-066-cloverkin",
  "cr-067-sapshrew",
  "cr-068-willowink",
  "cr-073-petaloor",
  "cr-074-reedrill",
  "cr-095-leaflume",
  "cr-154-thistlehop",
  "cr-155-barkling",
  "cr-097-etherfin"
 ],
 "Electric": [
  "cr-007-starter-electric-1",
  "cr-008-starter-electric-2",
  "cr-009-starter-electric-3",
  "cr-020-sparkhorn",
  "cr-021-thundelope",
  "cr-041-glintgill",
  "cr-112-chargill",
  "cr-113-stormew",
  "cr-115-plasmip",
  "cr-145-ohmlet",
  "cr-163-thundrill",
  "cr-171-staticat",
  "cr-184-zappet",
  "cr-185-sparkleap",
  "cr-186-voltrit",
  "cr-187-coilfin",
  "cr-188-arcquill",
  "cr-150-buzzmink"
 ],
 "Rock": [
  "cr-004-starter-rock-1",
  "cr-005-starter-rock-2",
  "cr-006-starter-rock-3",
  "cr-022-pebblusk",
  "cr-023-mastolith",
  "cr-040-driftkip",
  "cr-098-echomind",
  "cr-110-stonewisp",
  "cr-144-gemhorn",
  "cr-182-quartzling",
  "cr-108-marblisk",
  "cr-157-splashowl",
  "cr-159-brookettle",
  "cr-133-fogwisp"
 ],
 "Steel": [
  "cr-044-kiteclaw",
  "cr-045-soarwhisk",
  "cr-046-flitwing",
  "cr-062-parryfin",
  "cr-076-slatetail",
  "cr-164-circuitip",
  "cr-114-wirewhisk"
 ],
 "Ground": [
  "cr-109-cliffmole",
  "cr-149-rubblit",
  "cr-183-rockoon",
  "cr-111-gravelark",
  "cr-086-spiritick",
  "cr-170-fistip",
  "cr-082-nightquill"
 ],
 "Fighting": [
  "cr-015-scruffin",
  "cr-016-ruffguard",
  "cr-017-barkwarden",
  "cr-063-martialet",
  "cr-064-grapplet",
  "cr-065-feintling",
  "cr-136-brawlbit",
  "cr-137-strikeling",
  "cr-138-knucklepup",
  "cr-139-sparlet",
  "cr-140-dashkick",
  "cr-141-jabmink",
  "cr-142-pummelkin",
  "cr-206-kickquill",
  "cr-207-comboon",
  "cr-143-boxibun"
 ],
 "Flying": [
  "cr-010-falquill",
  "cr-011-falrift",
  "cr-012-falgrath",
  "cr-024-quilldash",
  "cr-025-aerosaur",
  "cr-047-skyfin",
  "cr-070-thermalet",
  "cr-078-breezlet",
  "cr-079-plumehop",
  "cr-080-skylarkit",
  "cr-123-updrift",
  "cr-124-gustwing",
  "cr-125-zephip",
  "cr-126-featherkin",
  "cr-147-clouduck"
 ],
 "Venom": [
  "cr-204-shiverkin",
  "cr-013-toxidot",
  "cr-014-mothoxin",
  "cr-030-thornix",
  "cr-053-poisonip",
  "cr-054-corrofin",
  "cr-055-blightling",
  "cr-072-miasmoth",
  "cr-089-rotwhisk",
  "cr-090-sludgekip",
  "cr-165-fumefin",
  "cr-166-acidillo",
  "cr-199-mirelet",
  "cr-200-toxipup",
  "cr-201-sporefang",
  "cr-202-vialisk",
  "cr-203-noxmink",
  "cr-088-venomoss",
  "cr-083-shadeleaf",
  "cr-104-furnacat",
  "cr-084-blacket"
 ],
 "Ghost": [
  "cr-031-wispurr",
  "cr-032-phantompaw",
  "cr-085-veiloo",
  "cr-087-hollowkin",
  "cr-128-wispkin",
  "cr-129-phantip",
  "cr-130-hauntlet",
  "cr-131-booquill",
  "cr-132-echomoth",
  "cr-134-lanternik",
  "cr-135-shroudbun",
  "cr-197-spectrill",
  "cr-198-glimmergeist",
  "cr-205-pallowl",
  "cr-176-spooklet"
 ],
 "Psychic": [
  "cr-033-mindwink",
  "cr-034-seerclaw",
  "cr-056-thoughtip",
  "cr-057-mindlet",
  "cr-058-dreamquill",
  "cr-059-starwhisp",
  "cr-060-trancelot",
  "cr-061-synapip",
  "cr-091-oracub",
  "cr-092-telekin",
  "cr-093-prismew",
  "cr-094-lucibun",
  "cr-167-clairling",
  "cr-168-astralkip",
  "cr-169-mesmeric",
  "cr-174-psychelet",
  "cr-100-visifin"
 ],
 "Shadow": [
  "cr-035-duskhound",
  "cr-036-noctirush",
  "cr-048-dusklet",
  "cr-049-shadepaw",
  "cr-050-gloomink",
  "cr-051-crepuskit",
  "cr-052-sablefin",
  "cr-071-ebonkip",
  "cr-081-cloakmoth",
  "cr-193-umbrapip",
  "cr-194-noctibun",
  "cr-195-veilwhisk",
  "cr-196-darklilt",
  "cr-151-midnibug"
 ],
 "Ice": [
  "cr-037-froststoat",
  "cr-077-winterpaw",
  "cr-116-frostip",
  "cr-117-glacibun",
  "cr-118-sleetlet",
  "cr-119-rimesnout",
  "cr-120-snowwhisk",
  "cr-121-chillume",
  "cr-122-crystip",
  "cr-146-flurryfin",
  "cr-189-powderowl",
  "cr-190-hailhorn",
  "cr-191-polarip",
  "cr-208-blizzlet",
  "cr-192-geliduck"
 ],
 "Normal": [
  "cr-075-junibun",
  "cr-099-bitterbun",
  "cr-172-flashbun",
  "cr-181-glowpup",
  "cr-127-aerobun"
 ],
 "Primordial": [
  "cr-101-eonolith"
 ],
 "Beast": [
  "cr-153-feralune",
  "cr-152-roundpaw"
 ],
 "Dragon": [
  "cr-209-drakoryn"
 ]
});
const SPECIES_ABILITIES=new Map(Object.entries(SPECIES_ABILITY_GROUPS).flatMap(([key,ids])=>ids.map(id=>[id,key])));
// Emerald-inspired field and weather mechanics. Secondary traits preserve the
// original species passives; selected original Critter families have authored traits.
const EMERALD_TRAITS=Object.freeze({
 'cr-020-sparkhorn':'Charge Lure','cr-021-thundelope':'Charge Lure','cr-041-glintgill':'Charge Lure',
 'cr-040-driftkip':'Metal Lure','cr-062-parryfin':'Metal Lure','cr-076-slatetail':'Metal Lure',
 'cr-033-mindwink':'Nature Echo','cr-034-seerclaw':'Nature Echo','cr-056-thoughtip':'Nature Echo',
 'cr-044-kiteclaw':'Treasure Sight','cr-045-soarwhisk':'Treasure Sight','cr-046-flitwing':'Treasure Sight',
 'cr-015-scruffin':'Wild Deterrent','cr-016-ruffguard':'Wild Deterrent','cr-017-barkwarden':'Wild Deterrent',
 'cr-010-falquill':'Alert Presence','cr-011-falrift':'Alert Presence','cr-012-falgrath':'Alert Presence',
 'cr-026-emberpuff':'Brood Heat','cr-043-icicleaf':'Brood Heat','cr-210-magmole':'Thermal Shell','cr-211-volcanmole':'Thermal Shell',
 'cr-003-starter-water-3':'Rainbringer','cr-066-cloverkin':'Sunbringer','cr-023-mastolith':'Dune Caller',
 'cr-047-skyfin':'Weather Calm','cr-070-thermalet':'Weather Calm','cr-101-eonolith':'Sky Seal'
});
const TRAIT_INFO=Object.freeze({
 'Charge Lure':'50% chance to favor Electric encounters on land.','Metal Lure':'50% chance to favor Steel encounters on land.',
 'Nature Echo':'50% chance to pass the first party slot’s nature to a wild Critter.',
 'Treasure Sight':'Wild held-item odds become 60% common / 20% rare.',
 'Wild Deterrent':'50% chance to avoid wild Critters at least five levels lower.','Alert Presence':'50% chance to avoid wild Critters at least five levels lower.',
 'Brood Heat':'Party eggs incubate twice as fast.','Thermal Shell':'Party eggs incubate twice as fast.',
 'Rainbringer':'Summons lasting rain upon entering battle.','Sunbringer':'Summons lasting sun upon entering battle.',
 'Dune Caller':'Summons a lasting sandstorm upon entering battle.','Weather Calm':'Suppresses weather effects while active.','Sky Seal':'Suppresses weather effects while active.'
});
const NATURE_STONE='Nature Stone';
// Phase 22 — one held slot per Critter; separate from Index modules.
const HELD_EQUIPMENT=Object.freeze({
 'Force Lattice':{price:650,kind:'power',factor:1.12,description:'Boosts damaging moves by 12%.'},
 'Ward Lattice':{price:650,kind:'ward',factor:.88,description:'Reduces incoming ordinary move damage by 12%.'},
 'Tempo Clasp':{price:750,kind:'speed',factor:1.15,description:'Raises battle Speed by 15%.'},
 'Renewal Loop':{price:1000,kind:'renewal',description:'Restores 1/16 maximum HP at the end of each turn.'},
 'Mend Pellet':{price:120,kind:'mend',description:'Consumed at the end of a turn at half HP or less; restores 1/4 maximum HP.'},
 'Clearseed':{price:160,kind:'clear',description:'Consumed at the end of a turn to cure a major status condition.'},
 'Pulse Cell':{price:150,kind:'pulse',description:'Consumed at the end of a turn when a learned move has zero PP; restores up to 10 PP to that move.'}
});
function heldEquipment(name){return Object.hasOwn(HELD_EQUIPMENT,name)?HELD_EQUIPMENT[name]:null;}
function equippableHeldItem(name){return name===NATURE_STONE||!!heldEquipment(name);}
function equipHeldItem(state,index,name){
 const p=state?.party?.[index];
 if(!equippableHeldItem(name)||!p||isEgg(p)||p.heldItem||!(state.inventory?.[name]>0))return false;
 state.inventory[name]--;p.heldItem=name;return true;
}
function takeHeldItem(state,index){
 const p=state?.party?.[index];
 if(!p||isEgg(p)||!EMERALD_HELD_ITEMS.has(p.heldItem))return false;
 state.inventory||={};state.inventory[p.heldItem]=(state.inventory[p.heldItem]||0)+1;p.heldItem='';return true;
}
const EMERALD_HELD_ITEMS=new Set([NATURE_STONE,'Potion','PP Potion','Revive','Bloom Berry',...Object.keys(HELD_EQUIPMENT)]);
function emeraldTrait(p){return p&&!isEgg(p)?EMERALD_TRAITS[p.speciesId]||'':'';}
function fieldLeadTrait(state=s){return emeraldTrait(state?.party?.[0]);}
function partyHatchRate(state=s){return (state?.party||[]).some(p=>['Brood Heat','Thermal Shell'].includes(emeraldTrait(p)))?4:2;}
function inheritedEggNature(parents,rng=Math.random){
 const mother=(parents||[]).find(p=>p?.gender==='female');
 return mother?.heldItem===NATURE_STONE&&rng()<.5?(natureDefinition(mother.nature)?.id||'hardy'):rollNature(rng);
}
// Provisional species-specific item tables. Captured items remain held until
// collected from the Index; no item is created for a species lacking a table.
const WILD_HELD_ITEMS=Object.freeze({
 'cr-026-emberpuff':['Potion','Bloom Berry'],'cr-033-mindwink':['PP Potion',NATURE_STONE],
 'cr-034-seerclaw':['PP Potion',NATURE_STONE],'cr-044-kiteclaw':['Potion',NATURE_STONE],
 'cr-045-soarwhisk':['Potion',NATURE_STONE],'cr-046-flitwing':['Potion',NATURE_STONE],
 'cr-018-mossplate':['Potion','Bloom Berry'],'cr-022-pebblusk':['Potion','Revive'],
 'cr-069-streamink':['Potion','PP Potion'],'cr-077-winterpaw':['Potion','Revive']
});
function wildHeldItem(speciesId,trait,rng=Math.random){
 const table=WILD_HELD_ITEMS[speciesId];if(!table)return '';
 const roll=rng(),boost=trait==='Treasure Sight',common=boost?.6:.5,rare=boost?.2:.05;
 return roll<rare?table[1]:roll<rare+common?table[0]:'';
}
function suppressWildLevel(level,lead,rng=Math.random){
 return ['Wild Deterrent','Alert Presence'].includes(emeraldTrait(lead))&&lead.level-level>=5&&rng()<.5;
}
function wildTypePreference(trait,aquatic,rng=Math.random){
 if(aquatic||!['Charge Lure','Metal Lure'].includes(trait))return '';
 return rng()<.5?(trait==='Charge Lure'?'Electric':'Steel'):'';
}
const BATTLE_WEATHER_NAMES=Object.freeze({sun:'Harsh sunlight',rain:'Rain',sandstorm:'Sandstorm',hail:'Hail'});
const ENTRY_WEATHER=Object.freeze({Rainbringer:'rain',Sunbringer:'sun','Dune Caller':'sandstorm'});
function effectiveBattleWeather(){
 if(!battle?.weather)return '';
 for(const side of ['ally','enemy'])for(const i of side==='ally'?battle.allySlots:battle.enemySlots){
  const p=getCombatant(side,i);if(p?.hp>0&&['Weather Calm','Sky Seal'].includes(emeraldTrait(p)))return '';
 }
 return battle.weather.kind;
}
function setBattleWeather(kind,turns,log){
 if(!battle||!Object.hasOwn(BATTLE_WEATHER_NAMES,kind))return false;
 if(battle.weather?.kind===kind){if(log)log.push(BATTLE_WEATHER_NAMES[kind]+' is already present.');return false;}
 battle.weather={kind,turns};if(log)log.push(BATTLE_WEATHER_NAMES[kind]+' began!');return true;
}
function activateEntryWeather(side,index,log){
 const p=getCombatant(side,index),kind=ENTRY_WEATHER[emeraldTrait(p)];
 if(p?.hp>0&&kind&&battle.weather?.kind!==kind){
  if(log)log.push((p.name||p.type)+' activated '+emeraldTrait(p)+'!');
  setBattleWeather(kind,null,log);
 }
}
function initializeBattleWeather(log){
 const outside=!isInterior(s.area),sky=outside?regionalWeather(s.area):'';
 if(['rain','storm','snow'].includes(sky))setBattleWeather(sky==='snow'?'hail':'rain',null,log);
 const entries=[...battle.allySlots.map(index=>({side:'ally',index})),...battle.enemySlots.map(index=>({side:'enemy',index}))];
 entries.sort((a,b)=>combatSpeed(b.side,b.index)-combatSpeed(a.side,a.index));
 for(const q of entries)activateEntryWeather(q.side,q.index,log);
}
function weatherDamageFactor(move,weather=effectiveBattleWeather()){
 if(move?.solarCharge&&['rain','sandstorm','hail'].includes(weather))return .5;
 if(weather==='sun')return move?.type==='Fire'?1.5:move?.type==='Water'?.5:1;
 if(weather==='rain')return move?.type==='Water'?1.5:move?.type==='Fire'?.5:1;
 return 1;
}
function weatherHealFraction(weather=effectiveBattleWeather()){
 return weather==='sun'?2/3:weather?.length?1/4:1/2;
}
function weatherChipDamage(p,weather=effectiveBattleWeather(),hidden=false){
 if(!p||p.hp<=0||hidden)return 0;
 const types=defendTypes(p);
 if(weather==='sandstorm'&&!types.some(t=>['Rock','Ground','Steel'].includes(t))||weather==='hail'&&!types.includes('Ice'))return Math.min(p.hp,Math.max(1,Math.floor(p.maxHp/16)));
 return 0;
}
function applyBattleWeather(log){
 if(!battle?.weather)return;
 const weather=effectiveBattleWeather();
 for(const side of ['ally','enemy'])for(const i of side==='ally'?battle.allySlots:battle.enemySlots){
  const p=getCombatant(side,i),damage=weatherChipDamage(p,weather,!!volatileState(side,i).semiInvulnerable||!!hiddenCharge(side,i));
  if(damage){p.hp-=damage;log.push((p.name||p.type)+' lost '+damage+' HP to '+BATTLE_WEATHER_NAMES[weather]+'.');if(!p.hp)recordFaint(side,i,log);}
 }
 if(battle.weather.turns!==null&&--battle.weather.turns<=0){log.push(BATTLE_WEATHER_NAMES[battle.weather.kind]+' ended.');battle.weather=null;}
}
function chargedMove(side,index){return battle?.charges?.[side]?.[index]||null;}
const EMERALD_WEATHER_MOVES=Object.freeze([
 {id:'sunbreak',name:'Sunbreak',type:'Fire',category:'status',power:0,accuracy:null,pp:5,target:'field',effect:{id:'weather',name:'sun'},description:"Calls harsh sunlight onto the battlefield. For 5 turns, Fire damage increases by 50%, Water damage halves, and new freezes are prevented."},
 {id:'raincall',name:'Raincall',type:'Water',category:'status',power:0,accuracy:null,pp:5,target:'field',effect:{id:'weather',name:'rain'},description:"Calls rain onto the battlefield. For 5 turns, Water damage increases by 50% and Fire damage halves."},
 {id:'dust-gale',name:'Sandstorm',type:'Rock',category:'status',power:0,accuracy:null,pp:10,target:'field',effect:{id:'weather',name:'sandstorm'},description:"Raises a swirling sandstorm. For 5 turns, deals 1/16 maximum HP each turn to exposed Critters except Rock, Ground and Steel types."},
 {id:'frostfall',name:'Hail',type:'Ice',category:'status',power:0,accuracy:null,pp:10,target:'field',effect:{id:'weather',name:'hail'},description:"Calls a shower of hail. For 5 turns, deals 1/16 maximum HP each turn to exposed Critters except Ice types."},
 {id:'sunlance',name:'Sunlance',type:'Grass',category:'special',power:120,accuracy:100,pp:10,target:'enemy',solarCharge:true,description:"Gathers sunlight into a concentrated beam. Charges for one turn unless the weather is sunny. Damage halves in rain, sandstorm or hail."},
 {id:'stormbolt',name:'Stormbolt',type:'Electric',category:'special',power:120,accuracy:70,pp:10,target:'enemy',weatherThunder:true,effect:{id:'ailment',name:'paralysis',chance:30},description:"Calls down a powerful electrical strike. Bypasses accuracy checks in rain; base accuracy falls to 50% in sun. 30% chance to paralyze the target."},
 {id:'bloom-renewal',name:'Bloom Renewal',type:'Grass',category:'status',power:0,accuracy:null,pp:5,target:'self',effect:{id:'heal',weatherHeal:true,fraction:.5},description:"Draws energy from the surrounding light. Restores 50% of maximum HP normally, two-thirds in sun, or 25% in rain, sandstorm or hail."}
].map(m=>({...m,priority:0,requiredLevelGuide:15})));

function abilityFor(p){
 const key=SPECIES_ABILITIES.get(p?.speciesId);
 return key?PASSIVE_ABILITIES[key]:null;
}
function abilityHTML(p){
 const a=abilityFor(p),trait=emeraldTrait(p);return (a?'<div class="watchPartyMeta"><strong>Ability: '+escapeHtml(a.name)+'</strong> · '+escapeHtml(a.description)+'</div>':'')+(trait?'<div class="watchPartyMeta"><strong>Trait: '+escapeHtml(trait)+'</strong> · '+escapeHtml(TRAIT_INFO[trait])+'</div>':'');
}
function abilitySpeedFactor(p){return abilityFor(p)?.speed??1;}
function abilityHitFactor(actor,target){return (abilityFor(actor)?.accuracy??1)*(abilityFor(target)?.evasion??1);}
function abilityBlocksStatus(p,status){const immune=abilityFor(p)?.immune||[];const aliases={burn:'scorch',freeze:'chill',toxic:'poison'};return immune.includes(status)||immune.includes(aliases[status]);}
function abilityDamageFactor(actor,target,move){
 const a=abilityFor(actor),d=abilityFor(target);
 const category=damageCategory(move),physical=category==='physical',special=category==='special';
 const low=actor.hp>0&&actor.maxHp>0&&actor.hp*3<=actor.maxHp;
 let factor=1;
 if(physical)factor*=(a?.physicalAttack??1)*(d?.physicalDefense??1);
 if(special)factor*=a?.specialAttack??1;
 if(low&&a?.surge&&a.surge===move.type)factor*=1.25;
 if(low&&physical&&a?.lowPhysical)factor*=a.lowPhysical;
 if(a?.boostType&&a.boostType===move.type)factor*=1.1;
 return factor;
}
function abilityCriticalChance(p){return abilityFor(p)?.criticalChance??CRITICAL_HIT_CHANCE;}
function abilityEndTurn(p,log){
 if(!p||p.hp<=0||p.hp>=p.maxHp||!abilityFor(p)?.renewal)return 0;
 const heal=Math.min(p.maxHp-p.hp,Math.max(1,Math.floor(p.maxHp/16)));
 p.hp+=heal;log.push((p.name||p.type)+' restored '+heal+' HP with '+abilityFor(p).name+'.');return heal;
}
function heldSpeedFactor(p){return p?.heldItem==='Tempo Clasp'?HELD_EQUIPMENT['Tempo Clasp'].factor:1;}
function combatSpeed(side,index){
 const actor=getCombatant(side,index);
 return actor&&actor.hp>0?Math.max(1,Math.floor(combatStat(actor,'speed')*statFactor(side,index,'speed')*abilitySpeedFactor(actor)*heldSpeedFactor(actor)*(actor.status==='paralysis'?.25:1)*(battle?.volatileStatuses?.[side]?.[index]?.entangle?2/3:1))):0;
}
function refreshSpeciesMetadata(p){
 if(!p||isEgg(p))return p;
 const previousSchema=p.statSchema,oldHP=p.hp,oldMax=p.maxHp;
 normalizeGenetics(p);
 normalizeNature(p);
 normalizeEffortValues(p);
 normalizeCritterGender(p);
 if(!EMERALD_HELD_ITEMS.has(p.heldItem))p.heldItem='';
 const species=speciesFor(p);
 if(p.speciesId==='cr-137-strikeling')p.nightWins=Math.min(35,Math.max(0,Math.floor(Number(p.nightWins)||0)));
 if(p.speciesId==='cr-123-updrift')p.faintCount=Math.min(9999,Math.max(0,Math.floor(Number(p.faintCount)||0)));
 if(species){
  p.type=species.types[0];
  p.types=species.types.slice(0,2);
  p.baseStats={...species.baseStats};
  p.name=species.name;
 }else{
  p.types=defendTypes(p);
  p.baseStats=previousSchema===2?{...statProfile(p)}:{...SCALED_BASE_DEFAULT};
 }
 recalculateCritterHP(p,STAT_FORMULA_VERSION,previousSchema!==STAT_FORMULA_VERSION,oldHP,oldMax);
 p.statSchema=STAT_FORMULA_VERSION;
 if(speciesDataReady||!p.speciesId)migrateGrowthExperience(p);
 return p;
}

function activeModifier(side){let value=0;for(const m of s.installed){if(!m)continue;if(m==='Power Coil')value+=side==='ally'?0.12:0;if(m==='Guard Plate')value+=side==='enemy'?-0.1:0;if(m==='Weakening Field')value+=side==='ally'?0.1:0}return Math.max(0.5,1+value)}

// Phase 4 — Index is a read-only wrist device outside a Critter Center.
// Party swapping and module configuration remain Center-exclusive.
let indexTab='clock',indexSelection=0;
let playerIndexSection='bag',encyclopediaSection='critters';
const INDEX_TABS=[['clock','Index'],['player','Player'],['encyclopedia','Encyclopedia'],['settings','Settings']];
const INDEX_SECTIONS=[['map','Map'],['clock','Critters'],['tools','Tools']];
let indexMainSection='map',settingsSavedMessage=false,indexPartyDetail=false,indexToolSection='beam';
const INDEX_TOOL_SECTIONS=[['beam','Beam & Field'],['modules','Modules'],['designs','Designs']];
let indexPageMemory=new Map();
const PLAYER_INDEX_SECTIONS=[['bag','Bag'],['records','Records'],['trainer','Trainer'],['wardrobe','Wardrobe']];
const TRAINER_OUTFITS=[{id:'original',name:'Original',color:null},{id:'explorer',name:'Forest Explorer',color:'#54865b'},{id:'researcher',name:'Field Researcher',color:'#577fa8'},{id:'challenger',name:'Gym Challenger',color:'#ad594b'},{id:'veteran',name:'Veteran Traveler',color:'#8a729c'},{id:'caretaker',name:'Community Helper',color:'#c4a05d'},{id:'champion',name:'Champion Attire',color:'#d5b15b'}];
const TRAINER_ACHIEVEMENTS=[
 {id:'first-catch',name:'First Capture',goal:1,metric:'captures',credits:50},
 {id:'collector',name:'Field Researcher',goal:10,metric:'unique',credits:150,outfit:'researcher'},
 {id:'explorer',name:'Forest Explorer',goal:5,metric:'finds',credits:100,outfit:'explorer'},
 {id:'badge',name:'Gym Challenger',goal:1,metric:'badges',credits:150,outfit:'challenger'},
 {id:'traveler',name:'Veteran Traveler',goal:2000,metric:'steps',credits:150,outfit:'veteran'},
 {id:'helper',name:'Community Helper',goal:5,metric:'quests',credits:200,outfit:'caretaker'},
 {id:'trainer',name:'Battle Tested',goal:10,metric:'wins',credits:200},
 {id:'estate',name:'A Place of Your Own',goal:1,metric:'estate',credits:250,decor:'style-9'}
];
function normalizeTrainerProgress(){
 const p=s.trainerProgress&&typeof s.trainerProgress==='object'&&!Array.isArray(s.trainerProgress)?s.trainerProgress:{};
 s.trainerProgress=p;
 p.claimed=Array.isArray(p.claimed)?p.claimed.filter(id=>TRAINER_ACHIEVEMENTS.some(a=>a.id===id)):[];
 p.outfits=Array.isArray(p.outfits)?p.outfits.filter(id=>TRAINER_OUTFITS.some(o=>o.id===id)):['original'];
 if(!p.outfits.includes('original'))p.outfits.push('original');
 if(!p.outfits.includes(p.outfit))p.outfit='original';
 p.wins=Number.isFinite(p.wins)?Math.max(0,Math.floor(p.wins)):Object.keys(s.defeated||{}).filter(id=>s.defeated[id]&&id!=='tutorial').length;
 p.losses=Math.max(0,Math.floor(Number(p.losses)||0));
 normalizeWatchDesigns(s);
}
function trainerMetrics(){return {captures:s.captureCount||0,unique:collectionCounts().captured,finds:allExplorationFinds().filter(o=>s.discoveries?.[o.id]).length,badges:s.badges||0,steps:s.steps||0,quests:SIDE_QUESTS.filter(q=>s.sideQuests?.[q.id]?.status==='complete').length,wins:s.trainerProgress.wins,estate:s.homestead?.owned?1:0}}
function trainerProfile(){
 const m=trainerMetrics(),p=s.trainerProgress;
 return '<div class="watchSectionTitle">Trainer profile · '+escapeHtml(s.name)+'</div><div class="watchMetrics">'+[['Steps',m.steps],['Trainer wins',m.wins],['Battle losses',p.losses],['Quests',m.quests],['Badges',m.badges],['Discoveries',m.finds]].map(([k,v])=>'<div><strong>'+v.toLocaleString()+'</strong><span>'+k+'</span></div>').join('')+'</div>'+gymProgressPanel()+paragonProgressPanel()+hallOfFamePanel()+'<div class="watchSectionTitle">Achievements</div>'+TRAINER_ACHIEVEMENTS.map(a=>'<div class="watchToolCard"><strong>'+a.name+'</strong><p>'+Math.min(a.goal,m[a.metric])+' / '+a.goal+' · '+a.metric+' · Reward '+a.credits+' money'+(a.outfit?' + outfit':a.decor?' + home decoration':'')+'</p>'+(p.claimed.includes(a.id)?'<span>Claimed</span>':'<button class="btn" data-achievement="'+a.id+'" '+(m[a.metric]<a.goal?'disabled':'')+'>Claim reward</button>')+'</div>').join('');
}
function claimTrainerAchievement(id){
 const a=TRAINER_ACHIEVEMENTS.find(a=>a.id===id),p=s.trainerProgress;
 if(!a||p.claimed.includes(id)||trainerMetrics()[a.metric]<a.goal)return;
 p.claimed.push(id);s.money+=a.credits;
 if(a.outfit&&!p.outfits.includes(a.outfit))p.outfits.push(a.outfit);
 if(a.decor&&s.homestead?.owned){const c=cosmeticState();if(!c.owned.includes(a.decor))c.owned.push(a.decor)}
 save();renderIndex();
}
function trainerWardrobe(){
 const p=s.trainerProgress;
 return '<div class="watchSectionTitle">Collectible outfits</div><p class="muted">Unlock cosmetic travel colors through achievements. No battle bonuses.</p>'+TRAINER_OUTFITS.map(o=>'<div class="watchToolCard"><strong>'+o.name+'</strong><p>'+(o.color?'<span style="display:inline-block;width:18px;height:18px;background:'+o.color+';border:1px solid #eee;border-radius:4px"></span> ':'')+(p.outfit===o.id?'Equipped':p.outfits.includes(o.id)?'Owned':o.id==='champion'?'Championship ceremony reward':'Achievement reward')+'</p><button class="btn" data-outfit="'+o.id+'" '+(!p.outfits.includes(o.id)||p.outfit===o.id?'disabled':'')+'>Equip</button></div>').join('');
}
function trainerOutfitColor(){return TRAINER_OUTFITS.find(o=>o.id===s?.trainerProgress?.outfit)?.color||null}

const ENCYCLOPEDIA_SECTIONS=[['critters','Critters'],['moves','Moves']];
function indexSectionNav(sections,selected,attribute,label){
 return '<nav class="watchInnerTabs" aria-label="'+label+'">'
  +sections.map(([key,title])=>'<button type="button" class="watchInnerTab '+(selected===key?'selected':'')+'" '+attribute+'="'+key+'" aria-pressed="'+(selected===key)+'">'+title+'</button>').join('')
  +'</nav>';
}
function indexPlayer(){
 return '<div class="watchPlayerMoney"><span>Money</span><strong>◇ '+s.money+'</strong></div>'
  +indexSectionNav(PLAYER_INDEX_SECTIONS,playerIndexSection,'data-player-section','Player sections')
  +(playerIndexSection==='records'?indexRecords():playerIndexSection==='trainer'?trainerProfile():playerIndexSection==='wardrobe'?trainerWardrobe():indexItems());
}
function indexEncyclopedia(){
 return indexSectionNav(ENCYCLOPEDIA_SECTIONS,encyclopediaSection,'data-encyclopedia-section','Encyclopedia sections')
  +(encyclopediaSection==='moves'?indexMoves():indexCritters());
}
function indexMain(){
 return indexSectionNav(INDEX_SECTIONS,indexMainSection,'data-index-section','Index sections')
  +(indexMainSection==='tools'?indexTools():indexMainSection==='map'?indexRegionMap():indexClock());
}

/* The illustrated map shows the existing region, not a newly generated world.
   Only towns with real Critter Center NPCs are valid travel destinations. */
const REGION_MAP_PLACES=[
 {id:'homestead',name:'Western Grounds',x:4,y:74,kind:'wild',spawn:[17,13]},
 {id:'village',name:'Hinode Village',x:14,y:74,kind:'town'},
 {id:'route1',name:'Route 1 · Rice Fields',x:30,y:72,kind:'route'},
 {id:'town',name:'Komorebi Town',x:48,y:73,kind:'center',spawn:[23,13]},
 {id:'route2',name:'Route 2 · Bamboo Forest',x:49,y:39,kind:'route'},
 {id:'forest',name:'Hidden Forest',x:30,y:36,kind:'wild'},
 {id:'route3',name:'Route 3 · Foothills',x:72,y:34,kind:'route'},
 {id:'cave',name:'Mountain Cave',x:89,y:20,kind:'wild'},
 {id:'route4',name:'Route 4 · Willow River Trail',x:64,y:73,kind:'route'},
 {id:'ridge',name:'Ridge Trail',x:62,y:39,kind:'route'},
 {id:'garden',name:'Garden Town',x:84,y:73,kind:'center',spawn:[14,14]},
 ...Object.entries(REGIONAL_EXPANSION).map(([id,d])=>({id,name:d.name,kind:d.kind==='town'?'center':d.kind==='route'?'route':'wild',...(d.kind==='town'?{spawn:[18,13]}:{})}))
];
// Live atlas: coordinates are derived from the same tile grid and portals as movement.
const ATLAS_PADDING=18;
function atlasBounds(){if(typeof hoshinoActive==='function'&&hoshinoActive())return hoshinoRuntime.atlas.bounds();const b=outdoorWorldBounds();return {w:b.width+ATLAS_PADDING*2,h:b.height+ATLAS_PADDING*2}}
function atlasPoint(area,x,y){
 const b=atlasBounds(),o=outdoorOrigin(area);
 return {x:100*(o.x+x+ATLAS_PADDING)/b.w,y:100*(o.y+y+ATLAS_PADDING)/b.h};
}
function atlasPlacePoint(id){
 if(id==='cave'){const o=OUTDOOR_LINKS.route3.right;return atlasPoint('route3',outdoorSize('route3').w+9,(o[1]+o[2])/2)}
 const {w,h}=outdoorSize(id);return atlasPoint(id,w/2,h*.23);
}
for(const p of REGION_MAP_PLACES)Object.assign(p,atlasPlacePoint(p.id));
const REGION_MAP_INTERIORS=[
 ...Object.entries(TOWN_ROOMS).map(([id,d])=>({id,name:d.name,parent:d.parent})),
 {id:'home',name:'Family Home',parent:'village'},
 {id:'homesteadHome',name:'Personal Home',parent:'homestead'},
 {id:'neighbor',name:'Hinode Village Home',parent:'village'},
 {id:'lab',name:'Research Laboratory',parent:'village'},
 {id:'gym',name:'Grass Gym',parent:'garden'},
 {id:'grotto',name:'Bamboo Grotto',parent:'route2'},
 {id:'willowHollow',name:'Willow Hollow',parent:'route4'},
 {id:'ruins',name:'Forgotten Ruins',parent:'forest'},
 {id:'cavern',name:'Crystal Cavern',parent:'cave'},
 ...Object.entries(SECRET_AREAS).filter(([id])=>!['grotto','willowHollow','ruins','cavern'].includes(id)).map(([id,d])=>({id,name:d.name,parent:d.parent}))
];
// Shared destination resolver: only authored Center interiors are eligible.
function centerArrival(id){
 const parent=TOWN_ROOMS[id]?.kind==='center'?TOWN_ROOMS[id].parent:id;
 const entry=Object.entries(TOWN_ROOMS).find(([room,d])=>d.parent===parent&&d.kind==='center');
 if(!entry)return null;
 const [room]=entry,[x,y]=roomExit(room);
 return {parent,room,x,y:y-2};
}
function ensureMapDiscovery(){
 if(!s)return;
 if(!s.discoveredAreas||typeof s.discoveredAreas!=='object'||Array.isArray(s.discoveredAreas))s.discoveredAreas={};
 if(!s.discoveredCenters||typeof s.discoveredCenters!=='object'||Array.isArray(s.discoveredCenters))s.discoveredCenters={};
 if(s.area){s.discoveredAreas[s.area]=true;const parent=TOWN_ROOMS[s.area]?.parent||REGION_MAP_INTERIORS.find(p=>p.id===s.area)?.parent;if(parent)s.discoveredAreas[parent]=true;}
 // Existing saves record the most recently used Critter Center.
 const last=centerArrival(s.lastCenter);if(last){s.lastCenter=last.parent;s.discoveredAreas[last.parent]=true;s.discoveredCenters[last.parent]=true;}
}
function mapCanFastTravel(id){
 if(typeof hoshinoActive==='function'&&hoshinoActive())return !!hoshinoFastTravelTarget(id);
 if(battle||screen!=='game'||!s||worldTransitionBusy||doorTransition||trainerApproachLocked())return false;
 if(id==='homestead')return !!s.homestead?.owned&&s.area!=='homestead'&&s.area!=='homesteadHome';
 const target=centerArrival(id);return !!target&&id===target.parent&&s.area!==target.room&&!!s.discoveredCenters?.[id]&&REGION_MAP_PLACES.some(p=>p.id===id&&p.kind==='center'&&p.spawn);
}
function regionalPlaceName(p){return p.id==='homestead'&&s?.homestead?.owned?'Personal Home':p.name}
function regionalPlaceUnlocked(p){return p.id==='homestead'?!!s.homestead?.owned:p.kind==='center'&&!!s.discoveredCenters?.[p.id]}
let mapTravelSelection=null,atlasZoom=0;
const atlasTerrainCache=new Map();
function atlasPlayerPoint(state=s){
 if(hoshinoActive()&&state===s)return hoshinoRuntime.atlas.point(state);
 if(OUTDOOR_GRID[state.area])return atlasPoint(state.area,state.x+.5,state.y+.5);
 const room=TOWN_ROOMS[state.area];if(room&&OUTDOOR_GRID[room.parent])return atlasPoint(room.parent,room.door[0]+.5,room.door[1]+.5);
 const secret=SECRET_AREAS[state.area];if(secret&&OUTDOOR_GRID[secret.parent])return atlasPoint(secret.parent,secret.entrance[0]+.5,secret.entrance[1]+.5);
 if(state.area==='cave'||state.area==='cavern')return atlasPlacePoint('cave');
 const house=VILLAGE_HOUSES.find(b=>b.kind===state.area);
 if(house)return atlasPoint('village',house.door+.5,house.y+house.h+1.5);
 if(state.area==='homesteadHome')return atlasPoint('homestead',9.5,9.5);
 if(state.area==='gym')return atlasPoint('garden',24.5,10.5);
 return null;
}
function atlasTerrainColor(area,t){
 if(t>=17&&t<=31)return palette[t];
 const biome=REGIONAL_EXPANSION[area]?.biome||area;
 const base={coast:'#b2ba87',marsh:'#779b76',canyon:'#bb9a72',volcanic:'#89807a',snow:'#d9e7e5',highland:'#96aa8a',ancient:'#9ba78a',forest:'#799e70',route2:'#88a772',route3:'#9ba584',ridge:'#a7a78c'}[biome]||'#a3b985';
 const forest=biome==='snow'?'#769491':biome==='volcanic'?'#5b625e':'#477958';
 const rock=biome==='snow'?'#9faeb3':biome==='volcanic'?'#5d5551':biome==='canyon'?'#927353':'#858d84';
 return [base,'#e9d0a2',forest,'#a05d4d','#c2aa91','#fff2c9','#83a7a4','#d7a8bd','#b49772','#675f58','#9d8e77','#72964d',rock,'#548ea9','#52734e','#b06f46','#b8b8a7'][t]||base;
}
function atlasTerrain(area){
 const key=area==='homestead'?homesteadGeometryKey():'terrain';
 const old=atlasTerrainCache.get(area);if(old&&old.key===key)return old.canvas;
 const chunk=area===s.area&&OUTDOOR_GRID[area]?{tiles,w:W,h:H}:outdoorChunk(area);
 const canvas=document.createElement('canvas');canvas.width=chunk.w;canvas.height=chunk.h;const c=canvas.getContext('2d');
 if(!c)return canvas;
 for(let y=0;y<chunk.h;y++)for(let x=0;x<chunk.w;){
  const tile=chunk.tiles[y][x];let end=x+1;while(end<chunk.w&&chunk.tiles[y][end]===tile)end++;
  c.fillStyle=atlasTerrainColor(area,tile);c.fillRect(x,y,end-x,1);x=end;
 }
 atlasTerrainCache.set(area,{key,canvas});return canvas;
}
function atlasDraw(canvas){
 if(hoshinoActive())return hoshinoRuntime.atlas.draw(canvas,s);
 const c=canvas.getContext('2d');if(!c)return;
 const {w,h}=atlasBounds();canvas.width=w*2;canvas.height=h*2;c.scale(2,2);c.imageSmoothingEnabled=false;
 c.fillStyle='#233e40';c.fillRect(0,0,w,h);
 for(const area of Object.keys(OUTDOOR_GRID)){
  const {x,y}=outdoorOrigin(area),{w:aw,h:ah}=outdoorSize(area),px=x+ATLAS_PADDING,py=y+ATLAS_PADDING;
  if(s.discoveredAreas[area]){
   try{c.drawImage(atlasTerrain(area),px,py,aw,ah)}catch(e){c.fillStyle='#779182';c.fillRect(px,py,aw,ah);console.warn('Atlas preview unavailable',area,e)}
   // Draw authored services at their actual outdoor door coordinates.
   for(const d of Object.values(TOWN_ROOMS))if(d.parent===area&&['center','shop','gym'].includes(d.kind)){
    c.fillStyle={center:'#e8f3e6',shop:'#72b4e5',gym:'#e9b46a'}[d.kind];c.fillRect(px+d.door[0]-1,py+d.door[1]-1,3,3);
    c.strokeStyle='#263e38';c.lineWidth=.45;c.strokeRect(px+d.door[0]-1,py+d.door[1]-1,3,3);
   }
   if(area==='garden'){c.fillStyle='#e9b46a';c.fillRect(px+23,py+9,3,3)}
  }else{
   c.fillStyle='#3f5855';c.fillRect(px+1,py+1,aw-2,ah-2);
   c.strokeStyle='#56706a';c.lineWidth=.45;c.strokeRect(px+1,py+1,aw-2,ah-2);
  }
 }
 // The Mountain Cave is an interior, connected to the eastern foothills portal.
 if(s.discoveredAreas.route3){const o=outdoorOrigin('route3'),x=o.x+ATLAS_PADDING+outdoorSize('route3').w,y=o.y+ATLAS_PADDING+20;c.strokeStyle=s.cut?'#e9d0a2':'#a9956a';c.lineWidth=1.4;c.setLineDash(s.cut?[]:[1.5,1.5]);c.beginPath();c.moveTo(x,y);c.lineTo(x+9,y);c.stroke();c.setLineDash([])}
}
// Map gestures use a continuous scale and preserve the terrain under the
// moving pinch midpoint, rather than stepping through fixed zoom levels.
function atlasZoomAnchor(scale,next,offset,from,to){
 return (offset+from)*next/scale-to;
}
function atlasMount(previous){
 const scroll=$('regionMapScroll'),board=$('regionMapBoard'),canvas=$('regionAtlasCanvas');if(!scroll||!board||!canvas)return;
 const b=atlasBounds(),player=atlasPlayerPoint(),native=hoshinoActive();
 atlasDraw(canvas);
 const fit=Math.max(.01,Math.min(scroll.clientWidth/b.w,scroll.clientHeight/b.h)),max=Math.max(fit,8);
 let scale=fit;
 const clamp=n=>Math.max(fit,Math.min(max,n));
 function size(next){
  scale=clamp(next);atlasZoom=scale<=fit+1e-6?0:scale;
  board.style.width=b.w*scale+'px';board.style.height=b.h*scale+'px';
  // Keep the overview readable and reveal smaller destinations as the
  // player zooms. A selected pin remains visible at every zoom level.
  if(board.dataset)board.dataset.markerDetail=scale/fit>=2.8?'routes':scale/fit>=1.35?'places':'overview';
  positionSelection();
 }
 function positionSelection(){
  const popup=$('atlasSelection'),pin=board.querySelector('.regionMapPin.picked');if(!popup||!pin)return;
  const br=board.getBoundingClientRect(),pr=pin.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;
  const x=pr.left-br.left+pr.width/2-w/2,y=pr.bottom-br.top+3;
  popup.style.left=Math.max(0,Math.min(Math.max(0,board.clientWidth-w),x))+'px';
  popup.style.top=Math.max(0,Math.min(Math.max(0,board.clientHeight-h),y+h<=board.clientHeight?y:pr.top-br.top-h-3))+'px';
 }
 function center(p){if(!p)return;scroll.scrollLeft=board.offsetWidth*p.x/100-scroll.clientWidth/2;scroll.scrollTop=board.offsetHeight*p.y/100-scroll.clientHeight/2;}
 function local(p){const r=scroll.getBoundingClientRect();return {x:p.x-r.left-scroll.clientLeft,y:p.y-r.top-scroll.clientTop};}
 function zoom(next,from,to=from){
  const old=scale,a=local(from),z=local(to),x=scroll.scrollLeft,y=scroll.scrollTop;
  size(next);
  scroll.scrollLeft=atlasZoomAnchor(old,scale,x,a.x,z.x);
  scroll.scrollTop=atlasZoomAnchor(old,scale,y,a.y,z.y);
 }
 function viewportCenter(){const r=scroll.getBoundingClientRect();return {x:r.left+scroll.clientLeft+scroll.clientWidth/2,y:r.top+scroll.clientTop+scroll.clientHeight/2};}
 size(atlasZoom||fit);
 if(previous){scroll.scrollLeft=previous.x;scroll.scrollTop=previous.y;}else if(!native||atlasZoom!==0)center(player);
 const pointers=new Map();let moved=false,suppressClick=false;
 const point=e=>({x:e.clientX,y:e.clientY});
 const pair=()=>{const [a,c]=pointers.values();return {mid:{x:(a.x+c.x)/2,y:(a.y+c.y)/2},distance:Math.hypot(a.x-c.x,a.y-c.y)};};
 function capture(id){try{scroll.setPointerCapture(id)}catch{}}
 scroll.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(pointers.size===0){moved=false;suppressClick=false;}
  if(pointers.size>=2)return;
  const p=point(e);pointers.set(e.pointerId,{...p,startX:p.x,startY:p.y});
  if(pointers.size===2){moved=true;suppressClick=true;for(const id of pointers.keys())capture(id);}
 });
 scroll.addEventListener('pointermove',e=>{
  const old=pointers.get(e.pointerId);if(!old)return;
  const p=point(e);
  if(pointers.size===2){
   const before=pair();pointers.set(e.pointerId,{...old,...p});const after=pair();
   if(before.distance>1&&after.distance>1)zoom(scale*after.distance/before.distance,before.mid,after.mid);
  }else{
   if(!moved&&Math.hypot(p.x-old.startX,p.y-old.startY)<5)return;
   if(!moved){moved=true;suppressClick=true;capture(e.pointerId);}
   scroll.scrollLeft+=old.x-p.x;scroll.scrollTop+=old.y-p.y;
   pointers.set(e.pointerId,{...old,...p});
  }
  if(e.cancelable)e.preventDefault();
 });
 function finish(e){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(moved||e.type!=='pointerup')suppressClick=true;
  if(!pointers.size)moved=false;
 }
 scroll.addEventListener('pointerup',finish);
 scroll.addEventListener('pointercancel',finish);
 scroll.addEventListener('lostpointercapture',e=>{if(e.target===scroll)finish(e);});
 scroll.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!scroll.hasPointerCapture(e.pointerId))finish(e);});
 // A pan/pinch must never select a marker or open a fast-travel confirmation.
 // Keyboard-generated clicks retain their normal behavior.
 scroll.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
 scroll.addEventListener('click',e=>{
  if(mapTravelSelection&&!e.target.closest('.regionMapPin,#atlasSelection')){mapTravelSelection=null;renderIndex();}
 });
 scroll.addEventListener('wheel',e=>{
  e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?scroll.clientHeight:1);
  zoom(scale*Math.exp(-Math.max(-1000,Math.min(1000,delta))*.0025),point(e));
 },{passive:false});
 scroll.addEventListener('keydown',e=>{
  if(e.target!==scroll)return;
  const factor=e.key==='+'||e.key==='='?1.25:e.key==='-'?.8:null;
  if(factor!==null||e.key==='Home'){e.preventDefault();zoom(factor===null?fit:scale*factor,viewportCenter());}
 });
}
function hoshinoFastTravelTarget(id){
 if(!hoshinoActive()||battle||screen!=='game'||worldTransitionBusy||doorTransition||trainerApproachLocked()||hoshinoRuntime.approach||narratorBlocking())return null;
 const kind=hoshinoRuntime.nav.mapKind();
 if(['gym','league','secret','cave'].includes(kind)||currentHoshinoGym()||hoshinoRuntime.nav.mapName()==='Veil Directorate survey facility')return null;
 return hoshinoRuntime.atlas.travelTarget(s,id,hoshinoCapabilities());
}
function fastTravelHoshino(id){
 const target=hoshinoFastTravelTarget(id);if(!target)return false;
 const {nav,atlas}=hoshinoRuntime,old=nav.position(),oldFace=s.face,oldAtlas=JSON.parse(JSON.stringify(s.hoshinoAtlas||{}));
 releaseMovement();
 if(!nav.restore(target,hoshinoCapabilities()))return false;
 s.hoshinoPosition=nav.position();s.face='up';
 if(!save()){nav.restore(old,hoshinoCapabilities());s.hoshinoPosition=old;s.face=oldFace;s.hoshinoAtlas=oldAtlas;return false;}
 hoshinoRuntime.motion=hoshinoMotionReset(s.hoshinoPosition,performance.now());mapTravelSelection=null;worldInteractionHits=[];canvasSizeDirty=true;lastWorldRender=-Infinity;close();
 notifyWorld('Arrived at '+atlas.place(id).name+'.');return true;
}
function atlasSelectionMarkup(id,name,unlocked){
 const travel=unlocked&&mapCanFastTravel(id);
 return '<div id="atlasSelection" class="atlasSelection"><span class="atlasSelectionName">'+escapeHtml(name)+'</span>'+(unlocked?'<button type="button" class="atlasTravelButton" id="regionMapConfirm" '+(travel?'':'disabled title="Fast travel is unavailable here or you are already at this destination"')+'>Fast Travel</button>':'')+'</div>';
}
function indexHoshinoRegionMap(){
 const {atlas}=hoshinoRuntime;atlas.record(s);
 const markers=atlas.markers(s),player=atlas.point(s),bounds=atlas.bounds();
 const selected=markers.find(p=>p.id===mapTravelSelection);
 const name=p=>atlas.isHome(p.id)&&s.homestead?.owned?'Personal Home':p.name;
 const unlocked=p=>!!atlas.destination(s,p.id);
 const symbol=p=>unlocked(p)?'✚':({gym:'▲',league:'★',village:'⌂',town:'⌂',city:'⌂',start:'⌂',cave:'◈',secret:'◇',landmark:'◆',tunnel:'◈',path:'•',wilderness:'•'}[p.markerKind]||'◆');
 const pin=p=>'<button type="button" class="regionMapPin atlasMarkerTier'+p.tier+' '+'discovered '+(unlocked(p)?'unlocked ':'')+(p.id===mapTravelSelection?'picked':'')+'" data-map-place="'+escapeHtml(p.id)+'" data-atlas-kind="'+escapeHtml(p.markerKind)+'" aria-pressed="'+(p.id===mapTravelSelection)+'" aria-label="'+escapeHtml(name(p))+'" title="'+escapeHtml(name(p))+'" style="left:'+100*(p.x+.5)/bounds.w+'%;top:'+100*(p.y+.5)/bounds.h+'%"><span class="regionMapPinSymbol">'+symbol(p)+'</span><span class="regionMapPinName">'+escapeHtml(name(p))+'</span></button>';
 return '<div class="regionMapIntro"><strong>HOSHINO REGION</strong><span>Explore the authored region · Visit attendants to unlock fast travel</span></div>'
 +'<div class="regionMapScroll hoshinoAtlasScroll" id="regionMapScroll" tabindex="0" aria-label="Regional map. Pinch or scroll to zoom; drag to pan. Keyboard plus, minus and Home change zoom."><div class="regionMapBoard expandedRegionMap liveRegionAtlas" id="regionMapBoard" style="width:'+bounds.w*2+'px;height:'+bounds.h*2+'px" role="group" aria-label="Authored Hoshino regional atlas"><canvas class="regionMapArt" id="regionAtlasCanvas" aria-label="Hoshino regional terrain"></canvas>'+markers.map(pin).join('')+(player?'<span class="atlasPlayer" role="img" aria-label="Your current position" style="left:'+player.x+'%;top:'+player.y+'%"></span>':'')+(selected?atlasSelectionMarkup(selected.id,name(selected),unlocked(selected)):'')+'</div></div>';
}
function indexRegionMap(){
 if(hoshinoActive())return indexHoshinoRegionMap();
 ensureMapDiscovery();
 const destination=REGION_MAP_PLACES.find(p=>p.id===mapTravelSelection&&s.discoveredAreas[p.id]),player=atlasPlayerPoint(),bounds=atlasBounds();
 const nodes=REGION_MAP_PLACES.filter(p=>s.discoveredAreas[p.id]).map(p=>{
  const seen=!!s.discoveredAreas[p.id],unlocked=regionalPlaceUnlocked(p);
  const selected=p.id===mapTravelSelection,here=p.id===s.area||p.id===(TOWN_ROOMS[s.area]?.parent||REGION_MAP_INTERIORS.find(q=>q.id===s.area)?.parent);
  return '<button type="button" class="regionMapPin '+(seen?'discovered ':'fogged ')+(unlocked?'unlocked ':'')+(here?'here ':'')+(selected?'picked':'')+'"'
   +' data-map-place="'+p.id+'" aria-pressed="'+selected+'" aria-label="'+escapeHtml(seen?regionalPlaceName(p):'Undiscovered location')+'"'
   +' style="left:'+p.x+'%;top:'+p.y+'%"><span class="regionMapPinSymbol">'+(p.kind==='center'?'✚':p.kind==='town'?'⌂':p.kind==='route'?'◆':'▲')+'</span>'
   +'<span class="regionMapPinName">'+escapeHtml(seen?regionalPlaceName(p):'Unknown')+'</span></button>';
 }).join('');
 return '<div class="regionMapIntro"><strong>THE VALLEY REGION</strong><span>Locations appear as you explore · Centers unlock when visited</span></div>'
  +'<div class="regionMapScroll" id="regionMapScroll" tabindex="0" aria-label="Regional map. Pinch or scroll to zoom; drag to pan. Keyboard plus, minus and Home change zoom."><div class="regionMapBoard expandedRegionMap liveRegionAtlas" id="regionMapBoard" style="width:'+bounds.w*(atlasZoom||2)+'px;height:'+bounds.h*(atlasZoom||2)+'px" role="group" aria-label="Scale-accurate regional terrain and locations">'
  +'<canvas class="regionMapArt" id="regionAtlasCanvas" aria-label="Actual explored overworld terrain"></canvas>'
  +nodes+(player?'<span class="atlasPlayer" role="img" aria-label="Your current position" style="left:'+player.x+'%;top:'+player.y+'%"></span>':'')+(destination?atlasSelectionMarkup(destination.id,regionalPlaceName(destination),regionalPlaceUnlocked(destination)):'')+'</div></div>';
}
function fastTravelToCenter(id){
 if(hoshinoActive())return fastTravelHoshino(id);
 if(!mapCanFastTravel(id))return false;
 const place=REGION_MAP_PLACES.find(p=>p.id===id);
 const [x,y]=place.spawn;
 mapTravelSelection=null;
 close(); // Remove watch modal before using the existing region transition.
 const target=centerArrival(id),room=id==='homestead'?'homesteadHome':target?.room;
 const spawn=target?[target.x,target.y]:room?[roomExit(room)[0],roomExit(room)[1]-2]:[x,y];
 region(room||id,...spawn,'',true);
 return true;
}

function indexSettings(){
 return '<div class="watchSectionTitle">Game settings · v2.62</div>'
   +''
  +'<div class="watchToolCard watchSettingsCard"><strong>Save game</strong><p>'+ (playtestSession?'Playtest changes are temporary and cannot overwrite your adventure.':'Save your adventure, party, inventory, and progress.') +'</p><button type="button" class="btn primary" id="settingsSaveGame" '+(playtestSession?'disabled':'')+'>Save Game</button></div>'
  +'<div class="watchToolCard watchSettingsCard"><strong>Controls</strong><p><b>Move:</b> Touch and slide anywhere on the overworld. Hold to keep moving; release to stop.</p><p><b>Double-tap:</b> Interact with the target you are facing, or use the equipped hand item if there is no target.</p><p><b>Interact:</b> Tap a nearby NPC or object to interact. A yellow exclamation point appears when you face an interactable target. Tap anywhere on the screen to advance active dialogue.</p><p><b>Critter Index:</b> Tap the watch to open the Critter Index. Hold it until the arrows appear, then drag to reposition it. It fades out while walking or running.</p><p><b>Keyboard:</b> WASD or arrow keys to move, E / Enter / Space to interact, I for Index, Esc to close menus.</p></div>'
  +'<div class="watchToolCard watchSettingsCard"><strong>Movement speed</strong><p>Choose your preferred overworld movement speed.</p><label>Run / Walk <select id="settingsMovementMode"><option value="run" '+(s.movementMode!=='walk'?'selected':'')+'>Run</option><option value="walk" '+(s.movementMode==='walk'?'selected':'')+'>Walk</option></select></label></div>'
  +'<div class="watchToolCard watchSettingsCard"><strong>Environmental audio</strong><p>Ambient wind and weather sound.</p><label>Volume <input id="ambientVolume" type="range" min="0" max="100" value="'+Math.round(ambientVolume*100)+'"></label></div>'
  +(mapEditor?.enter?'<div class="watchToolCard watchSettingsCard"><strong>Temporary map editor</strong><p>Development only · paint terrain, arrange assets and NPCs, and export your changes.</p><button type="button" class="btn primary" id="settingsMapEditor">'+(playtestSession?'Return to Map Editor':'Open Map Editor')+'</button></div>':'')
  +'<div class="watchToolCard watchSettingsCard"><strong>Main menu</strong><p>'+ (playtestSession?'Discard this test and return to the editor.':'Save your progress and return to the title screen.') +'</p><button type="button" class="btn" id="settingsReturnTitle">'+(playtestSession?'Discard & Return to Editor':'Save & Return to Title')+'</button></div>';
}
let moveBookType='Water';
let critterBookType='All',critterBookArea='all',critterBookPage=0,critterBookSelected=null,critterBookSearch='';

function index(){if(trainerApproachLocked()||typeof hoshinoRuntime!=='undefined'&&hoshinoRuntime?.ledgeLanding)return;
 if(screen!=='game'||modal||battle||narratorBlocking())return;
 routeEvolutionNotices();
 indexTab='clock';indexMainSection='map';mapTravelSelection=null;atlasZoom=hoshinoActive()?0:3;settingsSavedMessage=false;playerIndexSection='bag';resetFieldBagSelection();indexSelection=0;indexPartyDetail=false;indexToolSection='beam';indexPageMemory.clear();renderIndex();
}
function indexSlotContent(i){
 if(i<8){
  const p=s.party[i];
  if(isEgg(p))return '<span class="watchSlotIcon">Egg</span><span class="watchSlotName">Egg</span><small>'+eggProgress(p.egg,true)+'</small>';
  return p?'<span class="watchSlotIcon">'+(critterSpriteTag(p,'watchSlotSprite')||symbols[p.type]||'◇')+'</span><span class="watchSlotName">'+escapeHtml(p.name||p.type)+critterGenderLabel(p)+'</span><small>Lv '+p.level+'</small>'
   :'<span class="watchSlotIcon empty">◇</span><span class="watchSlotName">Empty</span>';
 }
 const module=s.installed[i-8];
 return '<span class="watchSlotIcon moduleSymbol">✧</span><span class="watchSlotName">'+(module?escapeHtml(module):'Open slot')+'</span>';
}
function indexCurrentStatsHTML(p,compact=false){
 const info=indexStatSnapshot(p);if(!info)return '';
 const heading='Current stats · Lv '+info.level;
 const note='Before temporary battle modifiers.';
 if(compact)return '<div class="watchSelectionStats"><strong>'+heading+'</strong> · '+info.rows.map(r=>r.label+' '+r.value).join(' · ')+'</div>';
 return '<div class="geneticsStats"><strong>'+heading+'</strong><div>'+info.rows.map(r=>'<span>'+r.label+' <b>'+r.value+'</b></span>').join('')+'</div><small>'+note+'</small></div>';
}
function indexBattleStagesHTML(p,index){
 if(!p||isEgg(p)||!battleIndexActive()||!battle.allySlots.includes(index)||p.hp<=0)return '';
 const stages=battle.statStages?.ally?.[index]||{};
 const active=Object.entries(BATTLE_STAGE_LABELS).map(([key,label])=>({label,value:clampStage(stages[key])})).filter(r=>r.value!==0);
 const effectiveSpeed=combatSpeed('ally',index);
 return '<div class="watchSelectionStats"><strong>Battle modifiers:</strong> '+(active.length?active.map(r=>r.label+' '+(r.value>0?'+':'')+r.value).join(' · '):'No stat stages')+' · Effective Speed '+effectiveSpeed+'</div>';
}
function indexProgressLabel(p){
 return p.level>=MAX_CRITTER_LEVEL?'MAX LEVEL · Lv 100':'XP '+Math.max(0,Math.floor(p.xp||0))+' / '+experienceToNextLevel(p);
}
function indexSlotOccupied(i){return Number.isInteger(i)&&i>=0&&i<12&&!!(i<8?s.party[i]:s.installed[i-8]);}
// Shared player-facing elemental palette. Keep module sockets independent.
const CRITTER_TYPE_COLORS=Object.freeze({
 Normal:'#b9b8aa',Fighting:'#d97c64',Flying:'#a5c9e8',Venom:'#c18bd8',
 Ground:'#c99a59',Rock:'#b5aa83',Ghost:'#a79bd7',Steel:'#aebfc9',
 Beast:'#d5a47e',Typeless:'#a4adb5',Fire:'#f47d56',Water:'#69b9ee',
 Grass:'#83c66d',Electric:'#f1d55b',Psychic:'#ee92c2',Ice:'#a1e5e9',
 Dragon:'#8278e6',Shadow:'#787697',Primordial:'#e6b86e'
});
const CRITTER_STATUS_TYPES=Object.freeze({
 Burn:'Fire',Freeze:'Ice',Paralysis:'Electric',Poison:'Venom','Bad Poison':'Venom',
 Sleep:'Normal',Confusion:'Psychic',Flinch:'Fighting',Infatuation:'Psychic',
 Drench:'Water',Entangle:'Grass',Stagger:'Fighting',Dread:'Shadow',Haunt:'Ghost',
 Intimidate:'Beast',Bleed:'Beast',Fracture:'Rock',Bound:'Normal',
 Airborne:'Flying',Underground:'Ground'
});
function critterTypeColor(type){return Object.hasOwn(CRITTER_TYPE_COLORS,type)?CRITTER_TYPE_COLORS[type]:CRITTER_TYPE_COLORS.Typeless;}
function critterColorBadge(label,type,kind){
 return '<span class="critterColorBadge '+kind+'" data-type="'+escapeHtml(type)+'" style="--critter-color:'+critterTypeColor(type)+'">'+escapeHtml(label)+'</span>';
}
function critterTypeLabels(p){
 return '<span class="critterTypeLabels" aria-label="Critter types">'+defendTypes(p).map(t=>critterColorBadge(t,t,'critterTypeBadge')).join('')+'</span>';
}
function critterStatusLabels(p,side){
 const labels=statusLabel(p,side);
 return labels?'<span class="critterStatusLabels" aria-label="Status effects">'+labels.split(' / ').map(label=>critterColorBadge(label,CRITTER_STATUS_TYPES[label]||'Typeless','critterStatusBadge')).join('')+'</span>':'';
}
function indexClock(){
 if(indexPartyDetail&&!indexSlotOccupied(indexSelection))indexPartyDetail=false;
 let clock='<div class="watchClock" role="group" aria-label="Critter Index 12 clock slots">'
  +'<div class="watchDialInner">'+indexMenuIcon('paw')+'<span class="watchDialText">CRITTER INDEX</span><strong>'+s.party.length+' / 8</strong><small>ACTIVE PARTY</small>'
  +'<span class="watchDialDivider"></span><span class="watchDialModules">MODULES '+s.installed.filter(Boolean).length+' / 4</span></div>';
 for(let i=0;i<12;i++){
  const angle=(i+1)*Math.PI/6-Math.PI/2;
  const x=50+39*Math.cos(angle),y=50+39*Math.sin(angle);
  const party=s.party[i],module=s.installed[i-8],filled=indexSlotOccupied(i);
  const slotType=i<8&&party&&!isEgg(party)?defendTypes(party)[0]:'';
  const slotName=i<8?(party?(isEgg(party)?'Egg':party.name||party.type):'Empty party position'):(module||'Empty module socket');
  clock+='<button type="button" class="watchPosition '+(i>=8?'isModule ':'')+(filled?'filled ':'emptySlot ')+(filled&&indexSelection===i?'selected':'')+'" data-index-slot="'+i+'" '+(slotType?'data-critter-type="'+escapeHtml(slotType)+'" ':'')+(filled?'':'disabled ')
    +'style="left:'+x.toFixed(2)+'%;top:'+y.toFixed(2)+'%'+(slotType?';--critter-color:'+critterTypeColor(slotType):'')+'" aria-pressed="'+(filled&&indexSelection===i)+'" title="'+escapeHtml(slotName)+'" aria-label="'+(i+1)+' o’clock slot: '+escapeHtml(slotName)+'">'
    +'<span class="watchTinyIcon">'+(i<8?(party?(isEgg(party)?indexMenuIcon('egg'):critterSpriteTag(party,'watchTinySprite'))||indexMenuIcon('paw'):indexMenuIcon('empty')):indexModuleIcon(module))+'</span></button>';
 }
 clock+='</div>';
 if(!indexPartyDetail)return '<div class="indexPartyOverview">'+beamMeterHTML()+'<div class="watchClockLayout indexDialOnly">'+clock+'</div></div>';
 const i=indexSelection,p=s.party[i],mod=s.installed[i-8];
 let detail;
 if(i<8&&isEgg(p))detail='<div class="watchSelectionHeading">Egg</div><p>'+eggProgress(p.egg,true)+'</p>'+(!battleIndexActive()&&eggReady(p.egg)?'<button class="btn" data-hatch-party="'+i+'">Hatch Egg</button>':'');
 else if(i<8&&p){
  const pct=Math.max(0,Math.min(100,Math.round(p.hp/Math.max(1,p.maxHp)*100)));
  detail='<div class="watchSelectionHeading">'+escapeHtml(p.name||p.type)+critterGenderLabel(p)+' <span>Lv '+p.level+'</span></div>'+critterTypeLabels(p)
   +'<div class="watchMeter"><div style="width:'+pct+'%"></div></div><div class="watchSelectionStats">HP '+p.hp+' / '+p.maxHp+' · '+indexProgressLabel(p)+'</div>'
   +'<div class="watchSelectionStats">Status: '+(critterStatusLabels(p,battleIndexActive()?'ally':undefined)||'Healthy')+'</div>'
   +indexCurrentStatsHTML(p,battleIndexActive())+indexBattleStagesHTML(p,i)+abilityHTML(p)
   +(!battleIndexActive()?natureHTML(p)+inheritedMoveHTML(p)+(Array.isArray(speciesFor(p)?.evolutionBranches)?partyEvolutionControls(p,i):''):'');
 }else if(i<8){
  detail='<div class="watchSelectionHeading">Empty party position</div><p>Capture a wild Critter to fill this slot.</p>';
 }else{
  detail='<div class="watchSelectionHeading">Module socket '+(i+1)+'</div><p>'+(mod?escapeHtml(mod):'No module installed')+'</p>'
   +'<small>Module changes are available only at a Critter Center.</small>';
 }
 return '<button type="button" class="btn indexScreenBack" id="indexPartyBack">← Back to Critters</button><div class="watchSelection indexPartyDetail">'
  +'<span class="watchEyebrow">'+(i+1)+' O’CLOCK '+(i<8?'· PARTY':'· MODULE')+'</span>'+detail
  +(battleIndexActive()&&i<8&&p&&!isEgg(p)
     ?(battle.allySlots.includes(i)?'<div class="watchSelectionStats">Currently battling</div>'
       :p.hp<=0?'<div class="watchSelectionStats">Fainted — cannot switch</div>'
       :battle.pending.some(q=>q.kind==='switch'&&q.target===i)?'<div class="watchSelectionStats">Already selected to switch</div>'
       :'<button type="button" class="btn watchBattleAction" data-index-battle-switch="'+i+'">Switch into battle</button>')
     :(!battleIndexActive()&&i>=8?'<button type="button" class="btn watchMinor" id="watchViewTab">View modules</button>':''))
  +'</div>';
}
function battleIndexActive(){return !!(battle&&battle.phase==='choose'&&battle.indexOpen)}
function openBattleIndex(tab='party'){
 if(!battle||battle.phase!=='choose')return;
 battle.indexOpen=true;indexTab=tab==='items'?'items':'clock';indexSelection=battle.allySlots?.[battle.acting]??0;indexPartyDetail=false;indexPageMemory.clear();battle.ppPicker=false;renderIndex();
}
function returnFromBattleIndex(){
 if(!battle||!battle.indexOpen)return;
 battle.indexOpen=false;battle.ppPicker=false;battle.uiMenu='root';renderBattle();
}
function indexParty(){
 const cards=Array.from({length:8},(_,i)=>{
  const p=s.party[i];
  if(!p)return '<div class="watchPartyCard empty"><span>Slot '+(i+1)+'</span><strong>◇ Empty</strong></div>';
  if(isEgg(p))return '<div class="watchPartyCard"><strong>Egg · Slot '+(i+1)+'</strong><p>'+eggProgress(p.egg,true)+'</p>'+(!battleIndexActive()&&eggReady(p.egg)?'<button class="btn" data-hatch-party="'+i+'">Hatch Egg</button>':'')+'</div>';
  const pct=Math.round(100*p.hp/Math.max(1,p.maxHp));
  return '<div class="watchPartyCard"><div><span class="watchPartyNumber">'+(i+1)+'</span><strong>'+(critterSpriteTag(p,'watchPartySprite')||symbols[p.type]||'◇')+' '+escapeHtml(p.name||p.type)+critterGenderLabel(p)+'</strong>'
   +'<small>Lv '+p.level+'</small></div>'+critterTypeLabels(p)+'<div class="watchMeter"><div style="width:'+pct+'%"></div></div>'
   +'<div class="watchPartyMeta">HP '+p.hp+'/'+p.maxHp+' · '+(critterStatusLabels(p,battleIndexActive()?'ally':undefined)||'Healthy')+'</div>'
    +'<div class="watchPartyMeta">'+(p.level>=MAX_CRITTER_LEVEL?'MAX LEVEL · Lv 100':'XP '+Math.floor(p.xp||0)+' / '+experienceToNextLevel(p)+' to Lv '+(p.level+1))+'</div>'
    +'<div class="watchMeter"><div style="width:'+(p.level>=MAX_CRITTER_LEVEL?100:Math.min(100,Math.max(0,Math.round(100*(p.xp||0)/experienceToNextLevel(p)))))+'%"></div></div>'
    +'<div class="watchPartyMeta">'+(nextLevelMove(p)?'Next move: '+escapeHtml(getMove(p,nextLevelMove(p).moveId).name)+' at Lv '+nextLevelMove(p).level:'No further level-up moves assigned')+'</div>'
   +(battleIndexActive()?'<div class="watchPartyMeta">'+(battle.allySlots.includes(i)?'Currently battling':p.hp>0?'Available to switch':'Fainted')+'</div>'+(p.hp>0&&!battle.allySlots.includes(i)&&!battle.pending.some(q=>q.kind==='switch'&&q.target===i)?'<button type="button" class="btn watchBattleAction" data-index-battle-switch="'+i+'">Switch into battle</button>':''):'')
    +indexCurrentStatsHTML(p,battleIndexActive())+indexBattleStagesHTML(p,i)
   +'<div class="watchPartyMeta">'+(p.moves||[]).map(id=>{const m=getMove(p,id);return escapeHtml(m.name)+' ('+(p.movePP?.[id]??m.pp)+' PP)'}).join(' · ')+'</div>'
    +abilityHTML(p)+(p.heldItem?'<div class="watchPartyMeta">Held item: '+itemIconHTML(p.heldItem)+escapeHtml(p.heldItem)+(!battleIndexActive()?'<button class="btn watchMinor" data-take-held="'+i+'">Take item</button>':'')+'</div>':'')+(battleIndexActive()?'':natureHTML(p)+inheritedMoveHTML(p)+partyEvolutionControls(p,i))+'</div>';
 }).join('');
 return '<div class="watchSectionTitle">Active party <small>'+s.party.length+' / 8</small></div>'
  +'<div class="watchPartyGrid">'+cards+'</div><div class="watchReadOnly">⌁ Party rearranging and home storage retrieval require a Critter Center. Stored at home: '+s.storage.length+'</div>';
}

// Status remedies share one rule set between shops, field use and battle.
const STATUS_REMEDIES=Object.freeze({
 'Burn Salve':{price:25,major:['burn'],description:'Cures Burn'},
 'Thaw Drops':{price:30,major:['freeze'],description:'Cures Freeze'},
 'Nerve Tonic':{price:30,major:['paralysis'],description:'Cures Paralysis'},
 'Antidote':{price:25,major:['poison','toxic'],description:'Cures Poison and Bad Poison'},
 'Wake Drops':{price:30,major:['sleep'],description:'Cures Sleep'},
 'Clarity Tonic':{price:35,minor:['confusion','infatuation'],description:'Cures Confusion and Infatuation'},
 'Full Cleanse':{price:100,all:true,description:'Cures all major and temporary status conditions'}
});
function statusRemedy(name){return Object.hasOwn(STATUS_REMEDIES,name)?STATUS_REMEDIES[name]:null;}
function remedyConditions(p,name,temporary={}){
 const item=statusRemedy(name);
 if(!item||!p||isEgg(p)||p.hp<=0)return {major:'',minor:[]};
 const current=majorStatus(p);
 return {major:current&&(item.all||item.major?.includes(current))?current:'',
  minor:Object.keys(VOLATILE_STATUS_NAMES).filter(k=>temporary[k]&&(item.all||item.minor?.includes(k)))};
}
function canUseStatusRemedy(p,name,temporary={}){
 const cures=remedyConditions(p,name,temporary);return !!(cures.major||cures.minor.length);
}
function applyStatusRemedy(p,name,temporary={}){
 const cures=remedyConditions(p,name,temporary),labels=[];
 if(cures.major){labels.push(MAJOR_STATUS_NAMES[cures.major]);cureMajorStatus(p);delete temporary.toxicCounter;}
 for(const k of cures.minor){delete temporary[k];labels.push(VOLATILE_STATUS_NAMES[k]);}
 return labels;
}
function battleItemName(action){
 return action.kind==='statusRemedy'&&statusRemedy(action.item)?action.item:({potion:'Potion',ppPotion:'PP Potion',revive:'Revive'}[action.kind]);
}
function battleRemedyTargets(name){
 if(!battle||!statusRemedy(name)||itemQty(name)<=battle.pending.filter(q=>battleItemName(q)===name).length)return [];
 return s.party.map((p,i)=>({p,i})).filter(({p,i})=>canUseStatusRemedy(p,name,volatileState('ally',i))&&!battle.pending.some(q=>q.kind==='statusRemedy'&&q.target===i));
}
function selectStatusRemedy(name){
 if(!battleIndexActive()||battle.phase!=='choose')return;
 const targets=battleRemedyTargets(name);
 if(!targets.length)return;
 const html=targets.map(({p,i})=>'<button type="button" class="btn" data-remedy-target="'+i+'">'+escapeHtml(p.name||p.type)+' · Lv '+p.level+' · '+escapeHtml(statusLabel(p,'ally'))+'</button>').join('');
 open('Critter Index · '+name,'<div class="watchShell battleIndexShell"><div class="watchSectionTitle">Choose a Critter to cure</div><div class="options classicSelector">'+html+'</div><div class="watchFooter"><button class="btn primary" id="cancelSelection">Back to Index</button></div></div>');
 $('close').hidden=true;
 document.querySelectorAll('[data-remedy-target]').forEach(el=>el.onclick=()=>{
  const target=Number(el.dataset.remedyTarget);
  if(!battleRemedyTargets(name).some(q=>q.i===target))return;
  queueBattleAction({kind:'statusRemedy',item:name,target});
 });
 $('cancelSelection').onclick=()=>renderIndex();
}
let fieldBagItem=null,fieldBagTarget=null,fieldBagResult='',fieldBagQuantity=1,fieldBagQuantityConfirmed=false;
function potionHealingAmount(p,version=STAT_FORMULA_VERSION){
 return version===2?Math.max(20,Math.floor((p?.maxHp||0)*.20)):20;
}
// Bloom Berries grant only the experience remaining for one level.
function bloomBerryXP(p){
 if(!p||isEgg(p)||!Number.isInteger(p.level)||p.level<1||p.level>=MAX_CRITTER_LEVEL)return 0;
 const threshold=experienceToNextLevel(p);
 const progress=Math.max(0,Math.min(threshold-1,Number.isFinite(p.xp)?Math.floor(p.xp):0));
 return threshold-progress;
}
function fieldBagItemUsable(name){
 if(!s||battle||!s.inventory?.[name])return false;
 if(name==='Bloom Berry'||equippableHeldItem(name))return fieldBagTargets(name).length>0;
 if(name==='Potion')return s.party.some(p=>p.hp>0&&p.hp<p.maxHp);
 if(name==='Revive')return s.party.some(p=>p.hp===0);
 if(name==='PP Potion')return s.party.some(p=>{
  if(isEgg(p)||p.hp<=0)return false;
  normalizeMoves(p);
  return p.moves.some(id=>p.movePP[id]<getMove(p,id).pp);
 });
 if(statusRemedy(name)||trainingItemDefinition(name))return fieldBagTargets(name).length>0;
 if(EVOLUTION_STONES[name])return s.party.some(p=>evolutionRule(p,name)?.stone===name&&evolutionReady(p,true,name));
 return false;
}
function fieldBagTargets(name){
 return (s?.party||[]).map((p,i)=>({p,i})).filter(({p})=>{
  if(!p||isEgg(p)||!s.inventory?.[name])return false;
  if(equippableHeldItem(name))return !p.heldItem;
  if(name==='Bloom Berry')return bloomBerryXP(p)>0;
  if(name==='Potion')return p.hp>0&&p.hp<p.maxHp;
  if(name==='Revive')return p.hp===0;
  if(name==='PP Potion')return p.hp>0&&(p.moves||[]).some(id=>(p.movePP?.[id]??getMove(p,id).pp)<getMove(p,id).pp);
  if(statusRemedy(name))return canUseStatusRemedy(p,name);
  if(trainingItemDefinition(name))return trainingItemChange(p,name)!==0;
  return !!EVOLUTION_STONES[name]&&evolutionRule(p,name)?.stone===name&&evolutionReady(p,true,name);
 });
}
function fieldBagRepeated(name){
 return ['Potion','PP Potion','Bloom Berry'].includes(name)||!!trainingItemDefinition(name);
}
function fieldBagTargetUseLimit(name,target,moveId=null){
 const p=s?.party?.[target];
 if(!p||!fieldBagTargets(name).some(q=>q.i===target))return 0;
 if(name==='Potion')return Math.ceil(Math.max(0,p.maxHp-p.hp)/potionHealingAmount(p));
 if(name==='Bloom Berry')return MAX_CRITTER_LEVEL-p.level;
 if(name==='PP Potion'){
  const moves=moveId===null?p.moves:p.moves.filter(id=>id===moveId);
  return Math.max(0,...moves.map(id=>{
   const max=getMove(p,id).pp,current=p.movePP?.[id]??max;
   return Math.ceil(Math.max(0,max-current)/10);
  }));
 }
 if(equippableHeldItem(name)||name==='Revive'||statusRemedy(name)||EVOLUTION_STONES[name])return 1;
 const item=trainingItemDefinition(name);
 if(item){
  const values=effortValuesFor(p),current=values[item.stat];
  const useful=item.delta>0?Math.max(0,Math.min(100-current,EFFORT_TOTAL_MAX-effortTotal(values))):Math.max(0,current);
  return Math.ceil(useful/Math.abs(item.delta));
 }
 return 0;
}
function fieldBagQuantityMax(name){
 if(!s||battle)return 0;
 const owned=Math.max(0,Math.floor(Number(s.inventory?.[name])||0));
 return Math.min(owned,Math.max(0,...fieldBagTargets(name).map(({i})=>fieldBagTargetUseLimit(name,i))));
}
function resetFieldBagSelection(){
 fieldBagItem=null;fieldBagTarget=null;fieldBagResult='';fieldBagQuantity=1;fieldBagQuantityConfirmed=false;
}
function useFieldBagItem(name,target,moveId=null){
 return useFieldBagItems(name,target,1,moveId)>0;
}
function useFieldBagItems(name,target,quantity,moveId=null){
 if(battle||!s||!Number.isInteger(target)||!Number.isInteger(quantity)||quantity<1||quantity>(s.inventory?.[name]||0))return 0;
 const p=s.party[target];
 if(!p)return 0;
 // Recheck current capacity at commit time. Any selected items that no
 // longer help this Critter (or its chosen move) remain in the bag.
 const count=Math.min(quantity,fieldBagTargetUseLimit(name,target,moveId));
 if(!count)return 0;
 if(equippableHeldItem(name)){
  if(!equipHeldItem(s,target,name))return 0;
  resetFieldBagSelection();save();indexNotice((p.name||p.type)+' is holding '+name+'.');return 1;
 }
 if(name==='Bloom Berry'){
  let used=0,totalXP=0;const events=[],originalName=p.name||p.type,initialLevel=p.level;
  for(let i=0;i<count;i++){
   const xp=bloomBerryXP(p),level=p.level;if(!xp)break;
   // Preserve each level's real learnset, stat change and evolution.
   p.xp=experienceToNextLevel(p)-xp;
   const learned=awardExperience(p,xp);
   if(p.level!==level+1)break;
   s.inventory[name]--;used++;totalXP+=xp;events.push(...learned);
  }
  if(!used)return 0;
  resetFieldBagSelection();save();
  indexNotice(used===1?'Used Bloom Berry on '+originalName+'. Gained '+totalXP+' XP.':'Used '+used+' × Bloom Berry on '+originalName+'. Lv '+initialLevel+' → '+p.level+' ('+totalXP+' XP).');
  for(const event of events)if(!event.includes(' evolved into ')&&(used===1||!event.includes(' reached Lv ')))indexNotice(event);
  routeEvolutionNotices();return used;
 }
 let used=count,notice='';
 if(name==='Potion'){for(let i=0;i<count;i++)p.hp=Math.min(p.maxHp,p.hp+potionHealingAmount(p));}
 else if(name==='Revive'){p.hp=Math.max(1,Math.floor(p.maxHp/2));used=1;}
 else if(name==='PP Potion'){
  normalizeMoves(p);
  if(!moveId||!p.moves.includes(moveId))return 0;
  const m=getMove(p,moveId),current=p.movePP[moveId];
  used=Math.min(count,Math.ceil(Math.max(0,m.pp-current)/10));if(!used)return 0;
  p.movePP[moveId]=Math.min(m.pp,current+used*10);
 }else if(statusRemedy(name)){
  if(!applyStatusRemedy(p,name).length)return 0;
  used=1;
 }else if(trainingItemDefinition(name)){
  let total=0;used=0;
  for(let i=0;i<count;i++){const delta=applyTrainingItem(p,name);if(!delta)break;total+=delta;used++;}
  if(!used)return 0;
  notice=(p.name||p.type)+': '+TRAINING_STAT_LABELS[trainingItemDefinition(name).stat]+' training '+(total>0?'increased':'reduced')+'.';
 }else if(EVOLUTION_STONES[name]){
  // evolveCritter owns stone consumption; never decrement it again here.
  const results=tryEvolveChain(p,1,true,name);
  if(!results.length)return 0;
  routeEvolutionNotices();resetFieldBagSelection();save();return 1;
 }else return 0;
 s.inventory[name]-=used;
 indexNotice(notice||'Used '+(used===1?name:used+' × '+name)+' on '+(p.name||p.type)+'.');
 resetFieldBagSelection();save();return used;
}
function fieldBagTargetSummary(name,p,target,quantity){
 const used=Math.min(quantity,fieldBagTargetUseLimit(name,target));
 if(name==='Bloom Berry')return 'Lv '+p.level+' → '+(p.level+used);
 if(name==='Potion')return 'HP '+p.hp+' → '+Math.min(p.maxHp,p.hp+used*potionHealingAmount(p))+'/'+p.maxHp;
 if(name==='PP Potion')return 'Choose a move · up to '+used+' usable';
 if(statusRemedy(name))return statusLabel(p);
 const item=trainingItemDefinition(name);
 if(item){
  return (item.delta>0?'Train ':'Reduce training in ')+TRAINING_STAT_LABELS[item.stat];
 }
 return trainingTargetDescription(p,name);
}
function fieldBagUI(){
 if(!fieldBagItem)return '';
 const name=fieldBagItem,owned=Math.max(0,Math.floor(Number(s.inventory?.[name])||0));
 if(!owned){resetFieldBagSelection();return ''}
 const targets=fieldBagTargets(name),max=fieldBagQuantityMax(name),repeat=fieldBagRepeated(name);
 if(!max){resetFieldBagSelection();return '<div class="watchEmpty">No eligible Critters. Reopen the bag to choose another item.</div>'}
 fieldBagQuantity=Math.min(max,Math.max(1,Math.floor(Number(fieldBagQuantity)||1)));
 const count=fieldBagQuantity,safeName=escapeHtml(name);
 const backLabel=Number.isInteger(fieldBagTarget)?'Back to Critters':repeat&&fieldBagQuantityConfirmed?'Change quantity':'Back to bag';
 const back='<button type="button" class="btn watchMinor" id="fieldItemCancel">'+backLabel+'</button>';
 if(repeat&&!fieldBagQuantityConfirmed){
  return '<div class="watchSectionTitle">Use '+safeName+': how many?</div><p class="muted">Owned: '+owned+' · Up to '+max+' useful on one Critter.</p>'
   +'<div class="fieldQuantityControls"><button type="button" class="btn" id="fieldQuantityMinus" aria-label="Decrease quantity">−</button>'
   +'<input id="fieldQuantityInput" type="number" inputmode="numeric" min="1" max="'+max+'" step="1" value="'+count+'" aria-label="Quantity">'
   +'<button type="button" class="btn" id="fieldQuantityPlus" aria-label="Increase quantity">+</button>'
   +'<button type="button" class="btn" id="fieldQuantityMax">Max</button></div>'
   +'<div class="fieldQuantityActions"><button type="button" class="btn primary" id="fieldQuantityNext">Choose Critter</button>'+back+'</div>';
 }
 const header='<div class="watchSectionTitle">'+(equippableHeldItem(name)?'Equip '+safeName:'Use '+count+' × '+safeName)+' on which Critter?</div>'
  +(repeat?'<p class="muted">Any extra items that cannot help your chosen Critter will stay in your bag.</p>':'');
 if(name==='PP Potion'&&Number.isInteger(fieldBagTarget)){
  const p=s.party[fieldBagTarget];
  if(!p||!targets.some(x=>x.i===fieldBagTarget)){fieldBagTarget=null;return fieldBagUI()}
  normalizeMoves(p);
  const moves=p.moves.filter(id=>p.movePP[id]<getMove(p,id).pp).map(id=>{
   const m=getMove(p,id),used=Math.min(count,fieldBagTargetUseLimit(name,fieldBagTarget,id));
   return '<button type="button" class="btn" data-field-move="'+escapeHtml(id)+'">'+escapeHtml(m.name)+' · '+p.movePP[id]+' → '+Math.min(m.pp,p.movePP[id]+used*10)+'/'+m.pp+' PP · Use '+used+'</button>';
  }).join('');
  return '<div class="watchSectionTitle">Restore PP to '+escapeHtml(p.name||p.type)+'</div><div class="fieldBagTargets">'+moves+'</div>'+back;
 }
 return header+'<div class="fieldBagTargets">'+(targets.length?targets.map(({p,i})=>{
  const used=Math.min(count,fieldBagTargetUseLimit(name,i));
  return '<button type="button" class="btn" data-field-target="'+i+'">'+escapeHtml(p.name||p.type)+critterGenderLabel(p)+' · Lv '+p.level+'<small>'+escapeHtml(fieldBagTargetSummary(name,p,i,count))+(repeat&&name!=='PP Potion'?' · Use '+used:'')+'</small></button>';
 }).join(''):'<div class="watchEmpty">No eligible Critters.</div>')+'</div>'+back;
}

// Shared display-only artwork lookup; no changes to inventory or item effects.
function itemIconHTML(key,kind='inventory',fallback=''){
 return globalThis.CRITTERS_ITEM_ICONS?.instance?.html(key,kind,fallback)??escapeHtml(fallback);
}
function indexItems(){
 const items=Object.entries(s.inventory||{}).filter(([,v])=>v>0);
 const list=items.length?items.map(([k,v])=>'<div class="watchRow"><span>'+itemIconHTML(k,'inventory','▣ ')+escapeHtml(k)+'</span><strong>×'+v+'</strong></div>').join(''):'<div class="watchEmpty">Your bag is empty.</div>';
 const modules=['Power Coil','Guard Plate','Weakening Field'];
 const owned=modules.map(m=>{const count=s.modules.filter(x=>x===m).length;return count?'<div class="watchRow"><span>'+itemIconHTML(m,'index-module','✧ ')+escapeHtml(m)+'</span><strong>×'+count+'</strong></div>':''}).join('');
 const current=battleIndexActive()?battle.allySlots[battle.acting]:-1;
 const ppCritter=s.party[current];
 const ppMoves=ppCritter?(ppCritter.moves||[]).map(id=>{
  const m=getMove(ppCritter,id),remaining=ppCritter.movePP?.[id]??m.pp;
  return '<button type="button" class="btn watchBattleAction" data-battle-pp-move="'+escapeHtml(id)+'" '+(remaining>=m.pp||!itemQty('PP Potion')?'disabled':'')+'>'
   +escapeHtml(m.name)+' · '+remaining+'/'+m.pp+' PP</button>';
 }).join(''):'';
 const battleTools=battleIndexActive()?'<div class="watchSectionTitle">Available battle items</div><div class="battleBagActions">'
   +'<button type="button" class="btn" id="watchBattlePotion" '+(!itemQty('Potion')||ppCritter?.hp>=ppCritter?.maxHp?'disabled':'')+' >'+itemIconHTML('Potion')+'Potion · Heal '+potionHealingAmount(ppCritter)+' HP ('+itemQty('Potion')+')</button>'
   +'<button type="button" class="btn" id="watchBattleRevive" '+(!itemQty('Revive')||!s.party.some(p=>p.hp===0)?'disabled':'')+'>'+itemIconHTML('Revive')+'Revive · Restore fainted Critter ('+itemQty('Revive')+')</button>'
   +'<button type="button" class="btn" id="watchBattlePP" '+(!itemQty('PP Potion')||!(ppCritter?.moves||[]).some(id=>(ppCritter.movePP?.[id]??getMove(ppCritter,id).pp)<getMove(ppCritter,id).pp)?'disabled':'')+'>'+itemIconHTML('PP Potion')+'PP Potion · Restore 10 PP ('+itemQty('PP Potion')+')</button>'
   +Object.entries(STATUS_REMEDIES).filter(([name])=>itemQty(name)>0).map(([name,item])=>'<button type="button" class="btn" data-battle-remedy="'+escapeHtml(name)+'" '+(!battleRemedyTargets(name).length?'disabled':'')+'>'+itemIconHTML(name)+escapeHtml(name)+' · '+escapeHtml(item.description)+' ('+itemQty(name)+')</button>').join('')
   +beamBattleButton('watchBattleBeam')
   +'</div>'
   +(battle.ppPicker?'<div class="watchSectionTitle">Choose a move to restore PP</div><div class="watchPartyGrid">'+ppMoves+'</div><button type="button" class="btn watchMinor" id="watchPPCancel">Back to bag</button>':'')
   :'';

 if(battleIndexActive())return battleTools;
 if(fieldBagItem){const picker=fieldBagUI();if(picker)return '<div class="watchSectionTitle">Bag</div>'+picker;}
 const fieldList=items.length?items.map(([name,count])=>{
  const usable=fieldBagItemUsable(name);
  return '<div class="watchRow fieldBagRow"><span>'+itemIconHTML(name)+escapeHtml(name)+' ×'+count+(name===SADDLE_NAME?' · Reusable swimming equipment':name==='Bloom Berry'?' · Gain one level':heldEquipment(name)?' · '+escapeHtml(heldEquipment(name).description):trainingItemDefinition(name)?' · '+escapeHtml(trainingItemDescription(name)):statusRemedy(name)?' · '+escapeHtml(statusRemedy(name).description):'')+'</span>'
   +(usable?'<button type="button" class="btn watchMinor" data-field-item="'+escapeHtml(name)+'">'+(equippableHeldItem(name)?'Equip':'Use')+'</button>':
    '<small>'+((name==='Potion'||name==='Revive'||name==='PP Potion'||name==='Bloom Berry'||equippableHeldItem(name)||EVOLUTION_STONES[name]||trainingItemDefinition(name)||statusRemedy(name))?'No eligible Critter':name===SADDLE_NAME?'Automatically used when entering water':'Not usable in the field')+'</small>')+'</div>';
 }).join(''):'<div class="watchEmpty">Your bag is empty.</div>';
 return '<div class="watchSectionTitle">Bag</div>'
   +''
  +fieldList
  +'<div class="watchSectionTitle">Available modules</div>'+(owned||'<div class="watchEmpty">No uninstalled modules owned.</div>')
  +'<div class="watchReadOnly">Use healing supplies, status remedies, PP Potions, Revives, Bloom Berries, evolution stones and training items from the bag. Bloom Berries grant one level outside battle. Vitamins support stat training; tonics reduce it. Training items are field-only. Capture Beam is available during wild battles; modules are installed at Critter Centers.</div>';
}

// Collection phase: species IDs are the permanent keys, not editable names.
// Older saves backfill only provable captured species, never guessed type placeholders.
const COLLECTION_MILESTONES=[
 {count:5,credits:100,potions:2,revives:0},
 {count:10,credits:200,potions:3,revives:0},
 {count:25,credits:400,potions:4,revives:1},
 {count:50,credits:800,potions:5,revives:2},
 {count:100,credits:1600,potions:8,revives:3},
 {count:150,credits:2400,potions:10,revives:4},
 {count:200,credits:4000,potions:15,revives:5}
];
const COLLECTION_STATUS=['all','unseen','seen','captured'];
let critterBookDiscovery='all';
function collectionData(){
 if(!s)return {seen:{},caught:{},claimedMilestones:[]};
 if(!s.collection||typeof s.collection!=='object'||Array.isArray(s.collection))s.collection={};
 const c=s.collection;
 if(!c.seen||typeof c.seen!=='object'||Array.isArray(c.seen))c.seen={};
 if(!c.caught||typeof c.caught!=='object'||Array.isArray(c.caught))c.caught={};
 if(!Array.isArray(c.claimedMilestones))c.claimedMilestones=[];
 c.claimedMilestones=[...new Set(c.claimedMilestones.filter(n=>Number.isInteger(n)&&COLLECTION_MILESTONES.some(m=>m.count===n)))];
 return c;
}
function validCollectionSpecies(id){return typeof id==='string'&&id.length>0&&speciesRegistry.has(id)}
function discoveryStatus(id){
 if(!validCollectionSpecies(id))return 'unseen';
 const c=collectionData();
 return c.caught[id]?'captured':c.seen[id]?'seen':'unseen';
}
function collectionCounts(){
 const c=collectionData(),ids=[...speciesRegistry.keys()];
 return {total:ids.length,seen:ids.filter(id=>!!c.seen[id]||!!c.caught[id]).length,captured:ids.filter(id=>!!c.caught[id]).length};
}
function encounterStamp(){return {day:Number.isFinite(s?.worldDay)?Math.max(1,Math.floor(s.worldDay)):1,area:hoshinoActive()?hoshinoEncounterLocation():SECRET_AREAS[s?.area]?.parent||s?.area||'unknown'}}
function noteCritterSeen(p){
 const id=p?.speciesId;
 if(!validCollectionSpecies(id))return false;
 const c=collectionData(),stamp=encounterStamp();
 if(!c.seen[id]){
  c.seen[id]={firstArea:stamp.area,firstDay:stamp.day,encounters:1,lastArea:stamp.area};
  return true;
 }
 c.seen[id].encounters=Math.max(0,Number(c.seen[id].encounters)||0)+1;
 c.seen[id].lastArea=stamp.area;
 return false;
}
function noteCritterCaptured(p){
 const id=p?.speciesId;
 if(!validCollectionSpecies(id))return false;
 const c=collectionData(),stamp=encounterStamp();
 if(!c.seen[id])noteCritterSeen(p);
 if(!c.caught[id]){
  c.caught[id]={firstArea:stamp.area,firstDay:stamp.day,firstLevel:p.level||1,captures:1};
  return true;
 }
 c.caught[id].captures=Math.max(0,Number(c.caught[id].captures)||0)+1;
 return false;
}
function migrateCollection(){
 const c=collectionData();
 // A stored Critter proves capture; an old capture-log entry proves capture.
 // We cannot infer identity from legacy type-only records or defeated trainers.
 const known=[];
 for(const p of [...(s.party||[]),...(s.storage||[])])if(p?.speciesId)known.push({speciesId:p.speciesId,level:p.level,area:s.area});
 for(const entry of s.captureLog||[])if(entry?.speciesId)known.push({speciesId:entry.speciesId,level:entry.level,area:entry.area});
 for(const p of known){
  if(!validCollectionSpecies(p.speciesId))continue;
  const entry=c.seen[p.speciesId]||{firstArea:p.area||'unknown',firstDay:null,encounters:0,lastArea:p.area||'unknown'};
  c.seen[p.speciesId]=entry;
  c.caught[p.speciesId]=c.caught[p.speciesId]||{firstArea:p.area||'unknown',firstDay:null,firstLevel:p.level||1,captures:1,imported:true};
 }
}
function milestonePrize(m){
 return [m.credits+' money',m.potions?m.potions+' Potions':'',m.revives?m.revives+' Revives':''].filter(Boolean).join(' · ');
}
function claimCollectionMilestone(count){
 const m=COLLECTION_MILESTONES.find(x=>x.count===count),c=collectionData();
 if(!m||c.claimedMilestones.includes(count)||collectionCounts().captured<count)return false;
 c.claimedMilestones.push(count);
 s.money+=m.credits;
 s.inventory=s.inventory||{};
 s.inventory.Potion=(s.inventory.Potion||0)+m.potions;
 s.inventory.Revive=(s.inventory.Revive||0)+m.revives;
 save();
 return true;
}
function collectionProgressUI(){
 const count=collectionCounts(),pct=count.total?Math.round(count.captured/count.total*100):0;
 return '<div class="collectionProgress"><div class="collectionProgressNums"><strong>'+count.captured+' captured</strong><span>'+count.seen+' seen · '+count.total+' total</span></div>'
   +'<div class="watchMeter"><div style="width:'+pct+'%"></div></div><small>'+pct+'% collection complete</small></div>';
}
function collectionMilestonesUI(){
 const count=collectionCounts().captured,c=collectionData();
 return '<div class="watchSectionTitle">Collection milestones</div>'
  +'<div class="collectionMilestones">'+COLLECTION_MILESTONES.map(m=>{
   const claimed=c.claimedMilestones.includes(m.count),unlocked=count>=m.count;
   return '<div class="collectionMilestone"><div><strong>'+m.count+' unique species</strong><small>'+escapeHtml(milestonePrize(m))+'</small></div>'
    +(claimed?'<span class="collectionClaimed">Claimed</span>':unlocked?'<button class="btn" type="button" data-collection-claim="'+m.count+'">Claim reward</button>'
      :'<span class="collectionLocked">'+count+'/'+m.count+'</span>')+'</div>';
  }).join('')+'</div>';
}

function allExplorationFinds(){return [...EXPLORATION_SITES,...ROUTE1_SITES.filter(o=>o.reward),...EXPLORATION_OBJECTS.filter(o=>o.reward||o.credits),...Object.entries(SECRET_AREAS).map(([id,d])=>({id:'secret-'+id,title:d.name}))]}
function indexRecords(){
 const log=(s.captureLog||[]).slice(-12).reverse();
 const history=log.length?log.map(q=>'<div class="watchRow"><span>'+(symbols[q.type]||'◇')+' '+escapeHtml(q.name||q.type)+' <small>Lv '+Number(q.level||1)+'</small></span><span class="watchRecordLocation">'+escapeHtml(q.area||'Unknown')+' · '+escapeHtml(q.storage||'Party')+'</span></div>').join('')
  :'<div class="watchEmpty">New captures will appear here. Older saves retain their capture totals, but individual capture histories were not previously stored.</div>';
 return '<div class="watchMetrics">'
  +'<div><strong>'+s.captureCount+'</strong><span>Total captures</span></div>'
  +'<div><strong>'+s.storage.length+'</strong><span>Home storage</span></div>'
  +'<div><strong>'+s.badges+'</strong><span>Badges</span></div>'
   +'<div><strong>'+allExplorationFinds().filter(o=>s.discoveries?.[o.id]).length+'/'+allExplorationFinds().length+'</strong><span>Exploration finds</span></div>'
  +'</div><div class="watchSectionTitle">Recent capture registrations</div>'+history
  +'<div class="watchSectionTitle">Landmark discoveries</div>'
   +allExplorationFinds().map(o=>'<div class="watchRow"><span>'+escapeHtml(s.discoveries?.[o.id]?o.title:'Undiscovered location')+'</span><span>'+(s.discoveries?.[o.id]?'Discovered':'Not yet found')+'</span></div>').join('')
   +storyMilestonePanel()+regionalHistoryPanel()+dragonStoryPanel()+primordialStoryPanel()+beastStoryPanel()+eclipseHQPanel()+postgamePanel()+hallOfFamePanel()+sideQuestIndex()+collectionProgressUI()+collectionMilestonesUI()
  +'<div class="watchReadOnly">Only distinct registered species count toward milestones. Your previous captures are credited when their species IDs are available.</div>';
}
function indexMoves(){
 const types=Object.keys(strengths).concat('Typeless');
 if(!types.includes(moveBookType))moveBookType='Water';
 const buttons=types.map(type=>'<button type="button" class="watchTypeButton '+(moveBookType===type?'selected':'')+'" data-move-type="'+escapeHtml(type)+'" aria-pressed="'+(moveBookType===type)+'" style="--critter-color:'+critterTypeColor(type)+'">'+escapeHtml(type)+'</button>').join('');
 const list=[...moveRegistry.values()].filter(m=>m.type===moveBookType).sort((a,b)=>(a.requiredLevelGuide||0)-(b.requiredLevelGuide||0));
 const content=list.map(m=>'<div class="watchMoveRow"><div class="watchMoveTop"><strong>'+escapeHtml(m.name)+'</strong><span>'+escapeHtml(damageCategory(m)||m.category)+' · '+(m.pp||0)+' PP</span></div>'
 +'<div class="watchMoveStats">Power '+(m.fixedDamage?'Fixed':m.powerScale?'Variable (max '+m.power+')':m.multiHit?m.power+' / hit':m.power||'—')+' · Accuracy '+(m.accuracy===null?'No check':(m.accuracy??100)+'%')+' · Priority '+((m.priority||0)>0?'+':'')+(m.priority||0)+' · '+escapeHtml(({enemy:'Opponent',self:'User',field:'Battlefield',ally:'Teammate',ally_team:'Active team'})[m.target]||m.target||'Opponent')+'</div>'
 +'<p>'+escapeHtml(m.description||'No description')+'</p></div>').join('');
 return '<div class="watchSectionTitle">Move library <small>'+moveRegistry.size+' registered</small></div>'
  +'<div class="watchTypeButtons">'+buttons+'</div><p class="muted">'+escapeHtml(TYPE_DAMAGE_CATEGORY[moveBookType]||'')+' damage type · status moves remain separate.</p>'+content
  +'<div class="watchReadOnly">This is a reference catalog. Each species learns its own curated moves at specific levels. Move editing happens in the repository.</div>';
}

// The 200-species library is a view of the live registry, not a hard-coded
// duplicate. Names, artwork, habitat and learnsets update from critters.json.
const CRITTER_AREA_LABELS={...Object.fromEntries(Object.entries(REGIONAL_EXPANSION).map(([id,d])=>[id,d.name])),all:'All areas',route1:'Route 1 · Rice Fields',route2:'Route 2 · Bamboo Forest',forest:'Hidden Forest',route3:'Route 3 · Foothills',cave:'Mountain Cave',garden:'Garden Town Outskirts'};
function critterArtwork(sp){
 const artwork=critterSpriteTag(sp,'speciesPortrait');
 return artwork||'<div class="speciesSilhouette" role="img" aria-label="Artwork pending"><span>◇</span><small>ART PENDING</small></div>';
}
function critterStatTable(sp){
 const info=indexSpeciesStatSnapshot(sp),scale=STAT_FORMULA_VERSION===2?180:50;
 return '<div class="speciesStatGrid">'+info.rows.map(({label,value})=>{
  const width=value===null?0:Math.min(100,Math.max(0,value/scale*100));
  return '<div class="speciesStat"><span>'+label+'</span><strong>'+(value??'—')+'</strong><div class="speciesStatTrack"><i style="width:'+width+'%"></i></div></div>';
 }).join('')+'</div><div class="watchPartyMeta"><strong>Base stat total: '+(info.total??'Unavailable')+'</strong> · '+(STAT_FORMULA_VERSION===2?'Species constants, not individual level-one stats.':'Current legacy catalog; rebalanced base stats activate later.')+'</div>';
}
function collectionSpeciesHistory(id){
 const c=collectionData(),seen=c.seen[id],caught=c.caught[id];
 if(!seen&&!caught)return '<div class="watchReadOnly">Not encountered yet. Explore the listed habitat to discover this species.</div>';
 const a=seen?.firstArea||caught?.firstArea||'unknown';
 return '<div class="collectionHistory"><strong>Discovery record</strong><span>First sighting: '+escapeHtml(CRITTER_AREA_LABELS[a]||a)
  +(seen?.firstDay?' · Day '+seen.firstDay:'')+'</span>'
  +'<span>Encounters recorded: '+(seen?.encounters||0)+'</span>'
  +(caught?'<span>'+(caught.obtainedBy==='evolution'?'First obtained through evolution':'First capture')+': '+escapeHtml(CRITTER_AREA_LABELS[caught.firstArea]||caught.firstArea)
   +' · Lv '+(caught.firstLevel||'?')+'</span><span>Capture-beam catches recorded: '+Math.max(0,caught.captures||0)+'</span>':'<span>Not captured yet</span>')
  +'</div>';
}
function indexCritters(){
 const all=[...speciesRegistry.values()].sort((a,b)=>critterIndexNumber(a)-critterIndexNumber(b));
 const filtered=all.filter(sp=>{
  const byType=critterBookType==='All'||sp.types?.includes(critterBookType);
  const byArea=critterBookArea==='all'||sp.habitats?.some(h=>h.areaId===critterBookArea);
  const term=critterBookSearch.trim().toLowerCase();
  const bySearch=!term||String(sp.name).toLowerCase().includes(term)||String(critterIndexNumber(sp)).includes(term)||String(sp.speciesId).includes(term);
  return byType&&byArea&&bySearch&&(critterBookDiscovery==='all'||discoveryStatus(sp.speciesId)===critterBookDiscovery);
 });
 const selection=critterBookSelected?speciesRegistry.get(critterBookSelected):null;
 const types=Object.keys(strengths);
 const typeFilters=['All',...types].map(type=>'<option value="'+escapeHtml(type)+'" '+(critterBookType===type?'selected':'')+'>'+escapeHtml(type)+'</option>').join('');
 const areaFilters=Object.entries({...CRITTER_AREA_LABELS,lab:'Research Laboratory — Starters'}).map(([id,name])=>'<option value="'+id+'" '+(critterBookArea===id?'selected':'')+'>'+escapeHtml(name)+'</option>').join('');
 const collectionOptions=[['all','All discoveries'],['unseen','Unseen'],['seen','Seen only'],['captured','Captured']].map(([id,label])=>'<option value="'+id+'" '+(critterBookDiscovery===id?'selected':'')+'>'+label+'</option>').join('');
 const search='<div class="collectionDiscoverFilter"><label>Discovery status<select id="critterDiscoveryFilter" aria-label="Filter discovery status">'+collectionOptions+'</select></label></div>'
  +'<div class="speciesFilters"><label>Type<select id="critterTypeFilter" aria-label="Filter Critter type">'+typeFilters+'</select></label>'
  +'<label>Habitat<select id="critterAreaFilter" aria-label="Filter habitat">'+areaFilters+'</select></label></div>'
  +'<div class="speciesSearch"><input id="critterSearch" aria-label="Search Critters" placeholder="Search name or number" value="'+escapeHtml(critterBookSearch)+'">'
  +'<button type="button" class="btn" id="critterSearchGo">Find</button><button type="button" class="btn" id="critterReset">Reset</button></div>';
 let body='';
 if(selection){
  const locations=(selection.habitats||[]).map(h=>'<li>'+escapeHtml(h.areaName||CRITTER_AREA_LABELS[h.areaId]||h.areaId)
   +' · Lv '+h.minLevel+'–'+h.maxLevel+' · '+escapeHtml(h.rarity||'common')+encounterConditionsLabel(selection.encounterConditions)+encounterConditionsLabel(h.encounterConditions)+'</li>').join('');
  const moveRows=registeredLearnset(selection).map(e=>{
   const move=validMove(e.moveId);
   return '<div class="speciesMoveLine"><span>Lv '+e.level+'</span><strong>'+escapeHtml(move?.name||e.moveId)+'</strong>'+critterColorBadge(move?.type||'Unknown',move?.type||'Typeless','critterTypeBadge')+'</div>';
  }).join('');
  body='<button class="btn speciesBack" type="button" id="critterBack">← Back to all Critters</button>'
   +'<div class="speciesIdentity">'+critterArtwork(selection)+'<div><span class="speciesNumber">#'+String(critterIndexNumber(selection)).padStart(3,'0')+'</span>'
   +'<h3>'+escapeHtml(selection.name)+'</h3>'+critterTypeLabels(selection.types)
   +'<small>'+escapeHtml(selection.role||'balanced')+' · '+(completeCritterArt(selection.art)?'Art uploaded':'Awaiting front and rear art')+'</small>'
   +'<div class="collectionStatus '+discoveryStatus(selection.speciesId)+'">'+discoveryStatus(selection.speciesId).toUpperCase()+'</div></div></div>'
    +abilityHTML(selection)+'<div class="watchSectionTitle">Species base stats</div>'+critterStatTable(selection)
   +collectionSpeciesHistory(selection.speciesId)
   +'<div class="watchSectionTitle">Where to find it</div><ul class="speciesHabitats">'+locations+'</ul>'
   +evolutionChainInfo(selection)
   +'<div class="watchSectionTitle">Level-up learnset</div><div class="speciesLearnset">'+moveRows+'</div>'
   +'<div class="watchReadOnly">Draft species. Cody and Kyle can revise its name, types, stats, habitat and learnset in the species registry.</div>';
 }else{
  const list=filtered.map(sp=>{
   const first=sp.habitats?.[0];
   return '<button type="button" class="speciesTile" data-critter-id="'+escapeHtml(sp.speciesId)+'">'
    +'<span class="speciesMiniIcon">'+(critterSpriteTag(sp,'speciesMiniSprite')||symbols[sp.types?.[0]]||'◇')+'</span><span><small>#'+String(critterIndexNumber(sp)).padStart(3,'0')+'</small><strong>'+escapeHtml(sp.name)+'</strong>'
    +critterTypeLabels(sp.types)+'<small>'+escapeHtml(first?.areaName||'Undiscovered area')+'</small>'
    +'<small class="collectionStatus '+discoveryStatus(sp.speciesId)+'">'+discoveryStatus(sp.speciesId).toUpperCase()+'</small></span><span class="speciesArrow">›</span></button>';
  }).join('')||'<div class="watchEmpty">No Critters match these filters.</div>';
  body='<div class="speciesResults">Showing '+filtered.length+' of '+all.length+' Critters</div>'+collectionProgressUI()
   +'<div class="speciesGrid">'+list+'</div>';
 }
 return selection?body:'<div class="watchSectionTitle">Master Critter Index <small>'+all.length+' species</small></div>'+search+body;
}

function indexTools(){
 const cutter=!!s.cut,level=s.badges>=5?'Rare':s.badges>=2?'Advanced':'Basic';
 let modules=Array.from({length:4},(_,i)=>'<div class="watchModuleRow"><span>'+(i+9)+' O’CLOCK</span><strong>'+escapeHtml(s.installed[i]||'Empty module socket')+'</strong></div>').join('');
 const nav=indexSectionNav(INDEX_TOOL_SECTIONS,indexToolSection,'data-index-tool','Tool categories');
 const beam='<div class="watchToolCard"><strong>✧ Capture Beam</strong><span>'+(beamStatus().charge?'ONLINE':'EMPTY')+'</span><p>'+beamStatus().name+' · '+beamChargeLabel()+'. Recharge and upgrade at Critter Shops.</p>'+beamMeterHTML()+'</div>';
 const field='<div class="watchToolCard"><strong>Equipped hand item</strong><p>'+escapeHtml(equippedHandItem()||'No item equipped')+'</p><small>Double-tap the overworld when no interaction target is ahead to use your equipped item.</small></div>'
  +'<div class="watchToolCard"><strong>Vegetation Cutter</strong><span>'+(cutter?'UNLOCKED':'LOCKED')+'</span><p>'+(cutter?'First-badge cutting function is active.':'Earn the first Grass Gym badge to unlock vegetation cutting.')+'</p></div>';
 const sockets='<div class="watchToolCard"><strong>◇ Module Access</strong><span>'+level.toUpperCase()+'</span><p>Basic at 0 badges · Advanced at 2 · Rare at 5.</p></div><div class="watchSectionTitle">Module sockets</div>'+modules+'<div class="watchReadOnly">Modules are automatic after installation at a Critter Center.</div>';
 const designs='<div class="indexDesignPanel"><div class="watchSectionTitle">Watch designs</div><p>Shop for designs or earn badge rewards. Equip owned designs for free.</p>'+watchDesignCards()+'</div>';
 return nav+({beam:beam+field,field:beam+field,modules:sockets,designs}[indexToolSection]||beam+field);
}
// The same creature-free background classes used by battles are used behind the Index.
function indexBackdropEnvironment(env,area,rooms,regional){
 const room=rooms[area];
 if(room&&room.kind!=='gym'&&area!=='eclipseHQ'&&area!=='championshipHall'){
  const parent=room.parent;
  if(regional[parent]||['village','town','garden','route1','route2','route3','forest','cave'].includes(parent))return {...env,area:parent};
 }
 if(area==='homesteadHome')return {...env,area:'home'};
 if(area==='homestead')return {...env,area:'village'};
 return env;
}
function updateIndexBackdrop(battleViewing){
 const node=$('indexScene');if(!node)return;
 const env=battleViewing&&battle?.environment?battle.environment:indexBackdropEnvironment(battleEnvironment(),s.area,TOWN_ROOMS,REGIONAL_EXPANSION);
 node.className='indexScene combatArena '+battleEnvironmentClass(env);
}
function indexMenuIcon(name){
 const shapes={
  clock:'<path d="M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3z"/><path d="M12 7v14M6 9h3m-3 4h3m6-4h3m-3 4h3"/>',
  player:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3z"/>',
  encyclopedia:'<path d="M5 3h15l-3 14H3zM3 17l2 4h14l1-4M8 7h8m-9 4h8"/>',
  settings:'<path d="m9 2 6 0 1 4 4 1 2 5-3 3v4l-5 3-3-3-4 1-4-5 2-4-1-4 5-2z"/><circle cx="12" cy="12" r="3"/>',
  paw:'<path d="M6 16c0-3 4-6 6-6s6 3 6 6-3 5-6 3c-3 2-6 0-6-3z" fill="currentColor" stroke="none"/><ellipse cx="5" cy="8" rx="2" ry="3" fill="currentColor" stroke="none"/><ellipse cx="10" cy="5" rx="2" ry="3" fill="currentColor" stroke="none"/><ellipse cx="15" cy="5" rx="2" ry="3" fill="currentColor" stroke="none"/><ellipse cx="20" cy="8" rx="2" ry="3" fill="currentColor" stroke="none"/>',
  pin:'<path d="M12 22s7-8 7-13a7 7 0 0 0-14 0c0 5 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/>',
  coil:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m13 6-5 7h4l-1 5 6-8h-5z"/>',
  guard:'<path d="m12 3 8 3v6c0 4-4 8-8 10-4-2-8-6-8-10V6zM8 12l3 3 5-6"/>',
  field:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 2v20M2 12h20"/>',
  empty:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z" stroke-dasharray="2 3"/>',
  egg:'<path d="M12 2c5 0 9 9 9 13a9 9 0 0 1-18 0c0-4 4-13 9-13zM6 12l5 3 5-3 4 2"/>'
 };
 return '<svg class="indexMenuIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(shapes[name]||shapes.empty)+'</svg>';
}
function indexModuleIcon(module){return indexMenuIcon({'Power Coil':'coil','Guard Plate':'guard','Weakening Field':'field'}[module]||(module?'coil':'empty'))}
function indexDeviceHeader(battleViewing){
 const clock=watchClockLabel(s.worldMinutes),weather=watchWeatherKey(regionalWeather(),s.worldMinutes),location=watchLocationLabel(),b=beamStatus();
 return '<header class="indexDeviceHeader"><div class="indexDeviceStatus"><span class="indexDeviceTime">'+escapeHtml(clock)+'</span><span class="indexDeviceWeather" aria-label="'+escapeHtml(weather)+'">'+watchWeatherSVG(weather)+'</span><span class="indexDeviceLocation">'+indexMenuIcon('pin')+'<span>'+escapeHtml(location)+'</span></span><span class="indexDeviceBattery" aria-label="Capture Beam '+b.charge+' of '+b.capacity+' charges"><span class="indexBatteryCell"><i style="width:'+Math.round(100*b.charge/b.capacity)+'%"></i></span><small>'+b.charge+'/'+b.capacity+'</small></span></div><div class="indexDeviceTitle">'+indexMenuIcon('paw')+'<strong>Critter Index</strong>'+(battleViewing?'':'<button type="button" class="indexDeviceClose" id="watchClose" aria-label="Close Critter Index">×</button>')+'</div></header>';
}
// Measure actual rendered cards against the available watch viewport. Long
// lists are split at element boundaries; original controls are moved, not copied.
function indexPageKey(battleViewing){
 return JSON.stringify([battleViewing,indexTab,indexMainSection,indexPartyDetail?indexSelection:null,indexToolSection,playerIndexSection,fieldBagItem,fieldBagQuantityConfirmed,fieldBagTarget,encyclopediaSection,critterBookSelected,critterBookType,critterBookArea,critterBookDiscovery,critterBookSearch,moveBookType,battleViewing?!!battle.ppPicker:false]);
}
function mountIndexPages(battleViewing){
 const screen=document.querySelector('#shade .watchScreen');if(!screen)return;
 const isMap=!battleViewing&&indexTab==='clock'&&indexMainSection==='map';
 if(isMap){screen.classList.add('indexMapScreen');return;}
 const catalog=!battleViewing&&indexTab==='encyclopedia'&&encyclopediaSection==='critters'&&!critterBookSelected;
 const key=indexPageKey(battleViewing),fixed=[...screen.children].filter(el=>el.matches('.watchInnerTabs,.indexScreenBack,.speciesBack'));
 const content=[...screen.children].filter(el=>!fixed.includes(el));
 const stage=document.createElement('div');stage.className='indexPageStage';
 const pager=document.createElement('nav');pager.className='indexPageControls';pager.setAttribute('aria-label','Index pages');
 pager.innerHTML='<button type="button" class="btn" '+(catalog?'id="critterPrev"':'')+' aria-label="Previous page">‹ Previous</button><span aria-live="polite"></span><button type="button" class="btn" '+(catalog?'id="critterNext"':'')+' aria-label="Next page">Next ›</button>';
 screen.append(stage,pager);
 const pages=[];let page;
 const makePage=()=>{if(page)page.hidden=true;page=document.createElement('div');page.className='indexContentPage';stage.append(page);pages.push(page);};
 makePage();
 const fits=()=>page.scrollHeight<=stage.clientHeight+1;
 const splitAllowed=el=>el.childElementCount>1&&!el.matches('button,input,select,label,nav,.watchClock,.indexPartyOverview,.indexDesignPanel,.watchMeter,.fieldQuantityControls,.fieldQuantityActions,.speciesIdentity,.geneticsStats,.speciesStatGrid,.watchMetrics,.collectionProgress,.watchToolCard,.watchMoveRow,.watchRow,.collectionHistory')&&!el.id&&[...el.childNodes].every(n=>n.nodeType===1||!n.textContent.trim());
 function fitSingle(el){
  const ratio=Math.min(1,stage.clientHeight/Math.max(1,page.scrollHeight));
  if(ratio<1)el.style.zoom=ratio;
 }
 function add(el){
  page.append(el);if(fits())return;
  el.remove();
  if(!splitAllowed(el)){
   if(page.childElementCount)makePage();
   page.append(el);if(!fits())fitSingle(el);return;
  }
  // Preserve grids/list semantics in each chunk and never duplicate element IDs.
  const children=[...el.children];let chunk=el.cloneNode(false);page.append(chunk);
  const columns=getComputedStyle(chunk).display==='grid'?Math.max(1,getComputedStyle(chunk).gridTemplateColumns.trim().split(/\s+/).length):1;
  for(let i=0;i<children.length;i+=columns){
   const group=children.slice(i,i+columns);chunk.append(...group);
   if(fits())continue;
   for(const n of group)n.remove();
   if(chunk.childElementCount||page.childElementCount>1){
    if(!chunk.childElementCount)chunk.remove();
    makePage();chunk=el.cloneNode(false);page.append(chunk);
   }
   chunk.append(...group);
   if(!fits())fitSingle(chunk);
  }
 }
 for(const el of content)add(el);
 // Empty content is still a valid screen.
 let current=Math.max(0,Math.min(pages.length-1,catalog?critterBookPage:(indexPageMemory.get(key)||0)));
 const [prev,label,next]=pager.children;
 function showPage(n){current=Math.max(0,Math.min(pages.length-1,n));pages.forEach((p,i)=>p.hidden=i!==current);prev.disabled=current===0;next.disabled=current===pages.length-1;label.textContent=(current+1)+' / '+pages.length;if(catalog)critterBookPage=current;else indexPageMemory.set(key,current);}
 pager.hidden=pages.length===1;
 prev.onclick=()=>showPage(current-1);next.onclick=()=>showPage(current+1);showPage(current);
}
function renderIndex(){
 if(!s||screen!=='game'||(battle&&!battleIndexActive()))return;
 const priorAtlas=$('regionMapScroll'),atlasScroll=priorAtlas?{x:priorAtlas.scrollLeft,y:priorAtlas.scrollTop}:null;
 const battleViewing=battleIndexActive();
 // Battle quick views remain strictly limited to the clock or battle-item screen.
 if(battleViewing)indexTab=indexTab==='items'?'items':'clock';
 else{
  if(indexTab==='party')indexTab='clock';
  if(indexTab==='items'||indexTab==='records'){playerIndexSection=indexTab==='records'?'records':'bag';indexTab='player';}
  if(indexTab==='moves'||indexTab==='critters'){encyclopediaSection=indexTab;indexTab='encyclopedia';}
  if(indexTab==='tools'){indexTab='clock';indexMainSection='tools';}
 }
 const tabs=battleViewing?'':INDEX_TABS.map(([key,label])=>'<button type="button" class="watchTab '+(indexTab===key?'selected':'')+'" data-watch-tab="'+key+'" aria-pressed="'+(indexTab===key)+'">' +indexMenuIcon(key)+'<span>'+(key==='player'?escapeHtml(s.name):label)+'</span></button>').join('');
 let content=battleViewing?(indexTab==='items'?indexItems():indexClock()):
   indexTab==='player'?indexPlayer():indexTab==='clock'?indexMain():indexTab==='encyclopedia'?indexEncyclopedia():indexSettings();
 open('Critter Index','<div class="watchShell index-finish-'+activeWatchDesign()+' '+(battleViewing?'battleIndexShell battleQuickView':'')+'">'
   +indexDeviceHeader(battleViewing)+(battleViewing?'<div class="watchSectionTitle">'+(indexTab==='items'?'Use battle item':'Choose a Critter')+'</div>'
    :'<nav class="watchTabs" aria-label="Critter Index screens">'+tabs+'</nav>')
  +'<div class="watchScreen" role="region" aria-label="Critter Index '+escapeHtml(indexTab)+' screen">'+content+'</div>'
  +(battleViewing?'<div class="watchFooter"><button type="button" class="btn primary" id="watchReturnBattle">Return to Battle</button></div>':'')+'<div class="indexDeviceFoot" aria-hidden="true"><span></span>'+indexMenuIcon('paw')+'<span></span></div></div>');
 updateIndexBackdrop(battleViewing);
 mountIndexPages(battleViewing);
 if(!battleViewing&&indexTab==='clock'&&indexMainSection==='map')atlasMount(atlasScroll);
 const watchClose=$('watchClose');if(watchClose)watchClose.onclick=close;
 document.querySelectorAll('[data-watch-tab]').forEach(b=>b.onclick=()=>{
  if(battleViewing||!INDEX_TABS.some(([key])=>key===b.dataset.watchTab))return;
  indexTab=b.dataset.watchTab;renderIndex();
 });
 document.querySelectorAll('[data-index-section]').forEach(b=>b.onclick=()=>{
  if(battleViewing||indexTab!=='clock'||!INDEX_SECTIONS.some(([key])=>key===b.dataset.indexSection))return;
  indexMainSection=b.dataset.indexSection;indexPartyDetail=false;if(indexMainSection!=='map')mapTravelSelection=null;renderIndex();
 });
 document.querySelectorAll('[data-index-tool]').forEach(b=>b.onclick=()=>{if(battleViewing||!INDEX_TOOL_SECTIONS.some(([id])=>id===b.dataset.indexTool))return;indexToolSection=b.dataset.indexTool;renderIndex();});
 const partyBack=$('indexPartyBack');if(partyBack)partyBack.onclick=()=>{indexPartyDetail=false;renderIndex()};
 document.querySelectorAll('[data-map-place]').forEach(b=>b.onclick=()=>{
  if(battleViewing||indexTab!=='clock'||indexMainSection!=='map')return;
  if(hoshinoActive()?!hoshinoRuntime.atlas.markers(s).some(p=>p.id===b.dataset.mapPlace):!REGION_MAP_PLACES.some(p=>p.id===b.dataset.mapPlace&&s.discoveredAreas[p.id]))return;
  mapTravelSelection=b.dataset.mapPlace;renderIndex();
 });
 const mapConfirm=$('regionMapConfirm');if(mapConfirm)mapConfirm.onclick=()=>{
  if(mapTravelSelection&&mapCanFastTravel(mapTravelSelection))fastTravelToCenter(mapTravelSelection);
 };
 document.querySelectorAll('[data-player-section]').forEach(b=>b.onclick=()=>{
  if(battleViewing||!PLAYER_INDEX_SECTIONS.some(([key])=>key===b.dataset.playerSection))return;
  playerIndexSection=b.dataset.playerSection;renderIndex();
 });
 document.querySelectorAll('[data-field-item]').forEach(b=>b.onclick=()=>{
  if(battleViewing||indexTab!=='player'||playerIndexSection!=='bag')return;
  const name=b.dataset.fieldItem;
  if(!fieldBagItemUsable(name)||!fieldBagQuantityMax(name))return;
  resetFieldBagSelection();fieldBagItem=name;fieldBagQuantityConfirmed=!fieldBagRepeated(name);renderIndex();
 });
 const quantityInput=$('fieldQuantityInput'),quantityNext=$('fieldQuantityNext');
 if(quantityInput&&quantityNext&&!battleViewing){
  const minus=$('fieldQuantityMinus'),plus=$('fieldQuantityPlus'),maxBtn=$('fieldQuantityMax');
  const syncQuantity=(value,write=true)=>{
   const limit=fieldBagQuantityMax(fieldBagItem);
   if(!limit)return;
   const n=Number(value);fieldBagQuantity=Math.min(limit,Math.max(1,Number.isFinite(n)?Math.floor(n):1));
   if(write)quantityInput.value=fieldBagQuantity;
   quantityInput.max=limit;minus.disabled=fieldBagQuantity<=1;plus.disabled=fieldBagQuantity>=limit;maxBtn.disabled=fieldBagQuantity>=limit;
  };
  syncQuantity(fieldBagQuantity);
  quantityInput.oninput=()=>{if(quantityInput.value!=='')syncQuantity(quantityInput.value,false)};
  quantityInput.onchange=()=>syncQuantity(quantityInput.value);
  minus.onclick=()=>syncQuantity(fieldBagQuantity-1);
  plus.onclick=()=>syncQuantity(fieldBagQuantity+1);
  maxBtn.onclick=()=>syncQuantity(fieldBagQuantityMax(fieldBagItem));
  quantityNext.onclick=()=>{syncQuantity(quantityInput.value);if(!fieldBagQuantityMax(fieldBagItem))return;fieldBagQuantityConfirmed=true;fieldBagTarget=null;renderIndex()};
 }
 document.querySelectorAll('[data-field-target]').forEach(b=>b.onclick=()=>{
  if(battleViewing||!fieldBagItem||!fieldBagQuantityConfirmed)return;
  const target=Number(b.dataset.fieldTarget);
  if(!Number.isInteger(target)||!fieldBagTargets(fieldBagItem).some(x=>x.i===target))return;
  if(fieldBagItem==='PP Potion'){fieldBagTarget=target;renderIndex();return;}
  if(useFieldBagItems(fieldBagItem,target,fieldBagQuantity))close();
 });
 document.querySelectorAll('[data-field-move]').forEach(b=>b.onclick=()=>{
  if(battleViewing||fieldBagItem!=='PP Potion'||!fieldBagQuantityConfirmed||!Number.isInteger(fieldBagTarget))return;
  if(useFieldBagItems('PP Potion',fieldBagTarget,fieldBagQuantity,b.dataset.fieldMove))close();
 });
 const fieldCancel=$('fieldItemCancel');if(fieldCancel)fieldCancel.onclick=()=>{
  if(Number.isInteger(fieldBagTarget))fieldBagTarget=null;
  else if(fieldBagQuantityConfirmed&&fieldBagRepeated(fieldBagItem))fieldBagQuantityConfirmed=false;
  else resetFieldBagSelection();
  renderIndex();
 };

 document.querySelectorAll('[data-encyclopedia-section]').forEach(b=>b.onclick=()=>{
  if(battleViewing||!ENCYCLOPEDIA_SECTIONS.some(([key])=>key===b.dataset.encyclopediaSection))return;
  encyclopediaSection=b.dataset.encyclopediaSection;renderIndex();
 });
 document.querySelectorAll('[data-move-type]').forEach(b=>b.onclick=()=>{
  if(!Object.keys(strengths).concat('Typeless').includes(b.dataset.moveType))return;
  moveBookType=b.dataset.moveType;renderIndex();
 });
 document.querySelectorAll('[data-take-held]').forEach(el=>el.onclick=()=>{if(battleViewing)return;if(!takeHeldItem(s,Number(el.dataset.takeHeld)))return;save();renderIndex()});
 document.querySelectorAll('[data-hatch-party]').forEach(el=>el.onclick=()=>{if(!battleViewing)hatchEggUI('party',Number(el.dataset.hatchParty))});
 document.querySelectorAll('[data-evolve-party]').forEach(b=>b.onclick=()=>{
  if(battleViewing)return;
  const i=Number(b.dataset.evolveParty),p=s.party[i],target=b.dataset.evolveTarget||null;if(!p||!evolutionReady(p,true,target))return;
  const result=tryEvolveChain(p,2,true,target);if(!result.length)return;
  routeEvolutionNotices();save();close();
 });
 document.querySelectorAll('[data-critter-id]').forEach(b=>b.onclick=()=>{
  if(!speciesRegistry.has(b.dataset.critterId))return;
  critterBookSelected=b.dataset.critterId;indexPageMemory.delete(indexPageKey(battleViewing));renderIndex();
 });
 const discoveryFilter=$('critterDiscoveryFilter');
 if(discoveryFilter)discoveryFilter.onchange=()=>{if(!COLLECTION_STATUS.includes(discoveryFilter.value))return;critterBookDiscovery=discoveryFilter.value;critterBookPage=0;critterBookSelected=null;renderIndex()};
 const crType=$('critterTypeFilter'),crArea=$('critterAreaFilter');
 if(crType)crType.onchange=()=>{critterBookType=crType.value;critterBookPage=0;critterBookSelected=null;renderIndex()};
 if(crArea)crArea.onchange=()=>{critterBookArea=crArea.value;critterBookPage=0;critterBookSelected=null;renderIndex()};
 const searchInput=$('critterSearch');
 const doSearch=()=>{critterBookSearch=searchInput?.value||'';critterBookPage=0;critterBookSelected=null;renderIndex()};
 const searchBtn=$('critterSearchGo'),resetBtn=$('critterReset');
 if(searchBtn)searchBtn.onclick=doSearch;
 if(searchInput)searchInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();doSearch()}};
 if(resetBtn)resetBtn.onclick=()=>{critterBookSearch='';critterBookArea='all';critterBookType='All';critterBookDiscovery='all';critterBookPage=0;critterBookSelected=null;renderIndex()};
 document.querySelectorAll('[data-collection-claim]').forEach(b=>b.onclick=()=>{if(claimCollectionMilestone(Number(b.dataset.collectionClaim))){indexNotice('Collection milestone reward received.');close()}});
 const back=$('critterBack');if(back)back.onclick=()=>{critterBookSelected=null;renderIndex()};
 document.querySelectorAll('[data-index-slot]').forEach(b=>b.onclick=()=>{
  const n=Number(b.dataset.indexSlot);if(!indexSlotOccupied(n))return;
  indexSelection=n;indexPartyDetail=true;indexPageMemory.delete(indexPageKey(battleViewing));renderIndex();
 });
 const view=$('watchViewTab');
 if(view)view.onclick=()=>{if(battleViewing)return;indexTab='clock';indexMainSection='tools';indexToolSection='modules';indexPartyDetail=false;renderIndex()};
 if(battleViewing){
  $('watchReturnBattle').onclick=returnFromBattleIndex;
  document.querySelectorAll('[data-index-battle-switch]').forEach(el=>el.onclick=()=>{
   const target=Number(el.dataset.indexBattleSwitch);
   if(!Number.isInteger(target))return;
   battle.indexOpen=false;queueBattleAction({kind:'switch',target});
  });
  const potion=$('watchBattlePotion');if(potion)potion.onclick=()=>{
   const actor=battle.allySlots[battle.acting];
   if(!itemQty('Potion')||!s.party[actor]||s.party[actor].hp>=s.party[actor].maxHp)return;
   battle.indexOpen=false;queueBattleAction({kind:'potion',target:actor});
  };
  const pp=$('watchBattlePP');if(pp)pp.onclick=()=>{
   if(!itemQty('PP Potion'))return;
   battle.ppPicker=true;indexTab='items';renderIndex();
  };
  const cancelPP=$('watchPPCancel');if(cancelPP)cancelPP.onclick=()=>{battle.ppPicker=false;renderIndex()};
  document.querySelectorAll('[data-battle-pp-move]').forEach(el=>el.onclick=()=>{
   const id=el.dataset.battlePpMove,actor=battle.allySlots[battle.acting],cr=s.party[actor];
   if(!itemQty('PP Potion')||!cr||!cr.moves.includes(id)||(cr.movePP[id]??getMove(cr,id).pp)>=getMove(cr,id).pp)return;
   battle.ppPicker=false;battle.indexOpen=false;queueBattleAction({kind:'ppPotion',target:actor,moveId:id});
  });
  const beam=$('watchBattleBeam');if(beam)beam.onclick=()=>{
   if(battle.kind!=='wild')return;
   battle.indexOpen=false;queueBattleAction({kind:'capture'});
  };
  document.querySelectorAll('[data-battle-remedy]').forEach(el=>el.onclick=()=>selectStatusRemedy(el.dataset.battleRemedy));
  const revive=$('watchBattleRevive');if(revive)revive.onclick=selectRevive;
 }else{
  document.querySelectorAll('[data-achievement]').forEach(b=>b.onclick=()=>claimTrainerAchievement(b.dataset.achievement));
  document.querySelectorAll('[data-outfit]').forEach(b=>b.onclick=()=>{if(s.trainerProgress.outfits.includes(b.dataset.outfit)){s.trainerProgress.outfit=b.dataset.outfit;save();renderIndex()}});
  document.querySelectorAll('[data-index-style]').forEach(b=>b.onclick=()=>{if(equipWatchDesign(b.dataset.indexStyle)){save();drawAtmosphereHUD();renderIndex()}});
  const movement=$('settingsMovementMode');if(movement)movement.onchange=()=>{s.movementMode=movement.value==='walk'?'walk':'run';syncMovementToggle();save()};
  const volume=$('ambientVolume');if(volume)volume.oninput=()=>{ambientVolume=Number(volume.value)/100;try{if(!playtestSession)localStorage.setItem('critters-ambient-volume',String(ambientVolume))}catch{}unlockAmbient()};
  const saveButton=$('settingsSaveGame');
  if(saveButton)saveButton.onclick=()=>{if(save()){indexNotice(playtestSession?'Playtest progress stays in memory only.':'Game saved successfully.');close()}else{close();notifyWorld('Game could not be saved.')}};
  const editorButton=$('settingsMapEditor');if(editorButton)editorButton.onclick=()=>playtestSession?finishPlaytest():mapEditor?.enter?.();
  const titleButton=$('settingsReturnTitle');
  if(titleButton)titleButton.onclick=()=>{if(playtestSession)return finishPlaytest();if(save()){close();show('title')}else{close();notifyWorld('Game could not be saved. You are still in your adventure.')}};
 }
}
// Rotation reflows the current page without losing selection or map zoom.
let indexResizeFrame=0;
window.addEventListener('resize',()=>{if(!document.querySelector('#shade.show .watchShell')||document.activeElement?.matches('input,select,textarea'))return;cancelAnimationFrame(indexResizeFrame);indexResizeFrame=requestAnimationFrame(()=>{if(document.querySelector('#shade.show .watchShell'))renderIndex()});});
function inventoryText(){return Object.entries(s.inventory).filter(([,v])=>v>0).map(([k,v])=>k+' ×'+v).join(', ')||'Empty'}
function escapeHtml(str){return String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

// Phase 14.1: independent, save-compatible story milestones and prerequisite graph.
// Later gym types, Eclipse motives and legendary capture conditions are not inferred.
const STORY_STRUCTURE=Object.freeze({gymCount:8,firstGym:'Grass',paragonCount:4,championRole:'evolving rival',antagonist:'The Veil Directorate',legendaryTypes:['Dragon','Primordial','Beast']});
const STORY_CHAPTERS=Object.freeze([
 {id:'opening',title:'The beginning',requires:[],milestone:'tutorial',active:true},
 {id:'firstBadge',title:'First regional badge',requires:['tutorial'],milestone:'grassBadge',active:true},
 {id:'rivalJourney',title:'Rival journey',requires:['tutorial'],milestone:'rivalJourneyComplete',active:true},
 {id:'eclipseIntro',title:'The Veil Directorate',requires:['grassBadge'],milestone:'eclipseIntroduced',active:true},
 {id:'eclipseOperations',title:'The Veil Directorate operations',requires:['eclipseIntroduced'],milestone:'eclipseOperationsComplete',active:true},
 {id:'regionalHistory',title:'Regional history',requires:['grassBadge'],milestone:'regionalHistoryRevealed',active:true},
 {id:'legendaryDragon',title:'Dragon legend',requires:['regionalHistoryRevealed'],milestone:'dragonStoryComplete',active:true},
 {id:'legendaryPrimordial',title:'Primordial legend',requires:['regionalHistoryRevealed'],milestone:'primordialStoryComplete',active:true},
 {id:'legendaryBeast',title:'Beast legend',requires:['regionalHistoryRevealed'],milestone:'beastStoryComplete',active:true},
 {id:'eclipseFinale',title:'The Veil Directorate confrontation',requires:['eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete'],milestone:'eclipseResolved',active:true},
 {id:'resolution',title:'Story resolution',requires:['eclipseResolved'],milestone:'storyResolved',active:true}
]);
// Inactive chapters are reserved integration points, not playable quests.
function normalizeStoryState(state=s){
 const old=state.story&&typeof state.story==='object'&&!Array.isArray(state.story)?state.story:{};
 const raw=old.flags&&typeof old.flags==='object'&&!Array.isArray(old.flags)?old.flags:{};
 const flags=Object.fromEntries(Object.entries(raw).filter(([id,value])=>value===true&&!['__proto__','constructor','prototype'].includes(id)));
 state.story={...old,version:2,flags};
 if(state.introComplete)flags.tutorial=true;
 if(state.rivalPassed)flags.gardenRival=true;
 if(state.defeated?.rival)flags.rivalVictory=true;
 if(state.badges>=1)flags.grassBadge=true;
 if(state.introComplete===true&&state.badges>=1&&REGIONAL_HISTORY_RECORDS.every(q=>flags[q.id]&&state.puzzles?.[q.puzzle]===true))flags.regionalHistoryRevealed=true;
 if(dragonAlreadyCaptured(state)){flags.dragonCaptured=true;if(flags.regionalHistoryRevealed)flags.dragonStoryComplete=true;}
 if(primordialAlreadyCaptured(state)){flags.primordialCaptured=true;if(flags.regionalHistoryRevealed)flags.primordialStoryComplete=true;}
 if(beastAlreadyCaptured(state)){flags.beastCaptured=true;if(flags.regionalHistoryRevealed)flags.beastStoryComplete=true;}
 for(let n=1;n<=Math.min(8,Math.max(0,Math.floor(Number(state.badges)||0)));n++)flags['regionalBadge'+n]=true;
 if(state.badges>=8)flags.regionalGymsComplete=true;
 if(state.paragonProgress?.registered===true)flags.paragonRegistered=true;
 if(Array.isArray(state.paragonProgress?.cleared))for(let i=0;i<4;i++){if(state.paragonProgress.cleared[i]!=='paragon-'+(i+1))break;flags['paragonVictory'+(i+1)]=true;}
 if(flags.paragonVictory4)flags.paragonComplete=true;
 if(state.paragonProgress?.championDefeated===true&&flags.paragonComplete){flags.championVictory=true;flags.rivalJourneyComplete=true;}
 for(const operation of ECLIPSE_OPERATIONS)if(flags.eclipseIntroduced&&state.badges>=operation.badges&&state.defeated?.[operation.id]===true)flags[operation.id+'Won']=true;
 if(flags.eclipseIntroduced&&ECLIPSE_OPERATIONS.every(q=>flags[q.id+'Won']&&state.badges>=q.badges))flags.eclipseOperationsComplete=true;
 if(eclipseHQPrerequisites(state)){for(const q of ECLIPSE_HQ_OPPONENTS){if(state.defeated?.[q.id]!==true)break;flags[q.id+'Won']=true;}if(ECLIPSE_HQ_OPPONENTS.every(q=>flags[q.id+'Won'])&&flags.eclipseDeviceShutdown)flags.eclipseResolved=true;}
 for(const encounter of RIVAL_JOURNEY)if(state.defeated?.[encounter.id]===true)flags[encounter.id+'Won']=true;
 if(state.paragonProgress?.ceremonyComplete===true&&flags.championVictory)flags.hallOfFame=true;
 if(flags.storyResolved&&!flags.eclipseResolved){delete flags.storyResolved;}
 if(flags.storyResolved&&POSTGAME_SANCTUARIES.every(q=>flags[q.flag]))flags.postgameSanctuariesComplete=true;
 else delete flags.postgameSanctuariesComplete;
 if(flags.storyResolved&&flags.championVictory&&state.defeated?.['postgame-rival']===true)flags.postgameRivalWon=true;else delete flags.postgameRivalWon;
 return state.story;
}
function storyFlag(id,state=s){return state.story?.flags?.[id]===true}
function storyChapterStatus(id,state=s){
 normalizeStoryState(state);
 const chapter=STORY_CHAPTERS.find(q=>q.id===id);
 if(!chapter)return 'unknown';
 if(!chapter.active)return 'reserved';
 if(storyFlag(chapter.milestone,state))return 'complete';
 return chapter.requires.every(flag=>storyFlag(flag,state))?'available':'locked';
}
function setStoryFlag(id,state){
 if(typeof id!=='string'||!id||['__proto__','constructor','prototype'].includes(id))return false;
 normalizeStoryState(state);
 if(storyFlag(id,state))return false;
 const chapter=STORY_CHAPTERS.find(q=>q.milestone===id);
 if(id==='regionalHistoryRevealed'||id==='dragonStoryComplete'||id==='dragonCaptured'||id==='primordialStoryComplete'||id==='primordialCaptured'||id==='beastStoryComplete'||id==='beastCaptured'||id==='eclipseResolved'||id==='eclipseDeviceShutdown'||id==='storyResolved'||id==='postgameSanctuariesComplete'||id==='postgameRivalWon')return false; // Derived only from both authenticated records.
 if(chapter&&storyChapterStatus(chapter.id,state)!=='available')return false;
 state.story.flags[id]=true;return true;
}
function markStory(id){if(!setStoryFlag(id,s))return false;save();return true}
let pendingStoryScene=null;
function storyScene(id,lines,callback){
 if(storyFlag(id)){if(callback)callback();return false}
 if(pendingStoryScene?.owner!==s)pendingStoryScene=null;
 if(pendingStoryScene)return false;
 const chapter=STORY_CHAPTERS.find(q=>q.milestone===id);
 if(chapter&&storyChapterStatus(chapter.id)!=='available')return false;
 const owner=s,scene={id,owner};pendingStoryScene=scene;
 say(lines,()=>{if(pendingStoryScene!==scene)return;pendingStoryScene=null;if(s!==owner)return;markStory(id);if(callback)callback()});return true;
}
function storyMilestonePanel(state=s){
 normalizeStoryState(state);
 const rows=[['Laboratory training','tutorial'],['Garden rival encounter','gardenRival'],['First badge ceremony','grassCeremony'],['Researcher debrief','researchDebrief'],['First reports of The Veil Directorate','eclipseIntroduced'],['Harbor operation disrupted','eclipse-op-harborWon'],['Canyon operation disrupted','eclipse-op-canyonWon'],['Highland operation disrupted','eclipse-op-highlandWon'],['The Veil Directorate operations investigated','eclipseOperationsComplete'],['Founders Tablet translated','history-ruins-tablet'],['Keepers Tablet translated','history-archive-tablet'],['Ancient regional history recovered','regionalHistoryRevealed'],['Dragon legend investigated','dragonStoryComplete'],['Primordial legend investigated','primordialStoryComplete'],['Beast legend investigated','beastStoryComplete'],['Headquarters security defeated','eclipse-hq-guardWon'],['Research division defeated','eclipse-hq-researchWon'],['Eclipse commander defeated','eclipse-hq-commanderWon'],['The Veil Directorate operation stopped','eclipseResolved'],['Regional restoration ceremony','storyResolved'],['Sanctuary restoration survey','postgameSanctuariesComplete'],['Veteran rival victory','postgameRivalWon'],['Harbor rival victory','rival-harborWon'],['Volcanic rival victory','rival-volcanicWon'],['Highland rival victory','rival-highlandWon'],['Eight regional badges','regionalGymsComplete'],['The Paragon defeated','paragonComplete'],['Champion defeated','championVictory'],['Hall of Fame induction','hallOfFame']];
 const completed=rows.filter(([,id])=>storyFlag(id,state));
 return '<div class="watchSectionTitle">Journey history</div>'+(completed.length?completed.map(([label])=>'<div class="watchRow"><span>'+label+'</span><span>Recorded</span></div>').join(''):'<div class="watchReadOnly">Your completed story milestones will appear here.</div>');
}
// Phase 14.2: optional rival encounters do not gate Gyms or championship access.
const RIVAL_JOURNEY=Object.freeze([
 {id:'rival-harbor',area:'harborTown',badges:2,level:24,award:220,team:[['cr-012-falgrath',22],['cr-017-barkwarden',23]],lines:['Rival: I used to think choosing the stronger starter was enough. The Harbor Gym taught me otherwise.','I have been working with my whole team. Want to see how far we have come?'],after:'That was a good lesson. I need to trust every member of my team.'},
 {id:'rival-volcanic',area:'volcanicTown',badges:4,level:42,award:480,team:[['cr-012-falgrath',39],['cr-046-flitwing',40],['cr-017-barkwarden',41]],lines:['Rival: I lost a difficult match recently. Trying to force every battle to go my way did not help.','I have changed how I train. Let us put that to the test.'],after:'Win or lose, I want to understand what my Critters need from me.'},
 {id:'rival-highland',area:'highlandTown',badges:6,level:56,award:750,team:[['cr-012-falgrath',53],['cr-046-flitwing',54],['cr-073-petaloor',54],['cr-062-parryfin',55]],lines:['Rival: Remember how competitive we were back in the village? I still want to win, but I respect the trainer you have become.','Let us battle again before we reach the championship.'],after:'I am going to keep training. I hope we meet on the championship stage.'}
]);
function rivalEncounterAvailable(id,state=s){
 const q=RIVAL_JOURNEY.find(r=>r.id===id);
 return !!q&&state.introComplete===true&&state.badges>=q.badges&&!state.paragonProgress?.championDefeated&&['Water','Rock','Electric'].includes(state.rival||({Rock:'Water',Water:'Electric',Electric:'Rock'}[state.starter]));
}
function rivalEncounterDialogue(id){
 const q=RIVAL_JOURNEY.find(r=>r.id===id);
 if(!q||!rivalEncounterAvailable(id)||!storyAreaMatches(q.area))return;
 if(s.defeated?.[id])return say([q.after]);
 return say(q.lines,()=>startRivalEncounter(id));
}
function startRivalEncounter(id){
 const q=RIVAL_JOURNEY.find(r=>r.id===id);
 if(!q||!rivalEncounterAvailable(id)||!storyAreaMatches(q.area)||s.defeated?.[id])return;
 if(!speciesDataReady||!moveDataReady||q.team.some(([id])=>!speciesRegistry.has(id)))return notifyWorld('Critter data is loading. Try again shortly.');
 if(firstAlive()<0)return notifyWorld('Heal your party before challenging your rival.');
 const enemies=[...q.team.map(([id,level])=>critter(id,level)),rivalPartnerAtLevel(q.level)];
 startBattle({kind:'trainer',id,name:'Childhood Rival',award:q.award,enemies,rivalJourney:true},'Your childhood rival challenges you!');
}
// Phase 14.3: first contact only. Leadership, motives and legendary mechanics remain reserved.
const ECLIPSE_INTRO_SITES=Object.freeze([
 {area:'harborTown',id:'eclipse-harbor-contact',kind:'site-attendant',lines:['Dock worker: A group calling themselves The Veil Directorate has been asking about old records and remote places.','They would not tell us why. If you meet them, pay attention to what they say.']},
 {area:'marshTown',id:'eclipse-marsh-contact',kind:'site-attendant',lines:['The Veil Directorate member: You have heard our name? Then you know we are interested in this region.','Our work is not something we discuss with passing trainers. Stay out of our way.']},
 {area:'eclipseSite',id:'eclipseSite-attendant-12',kind:'site-attendant',lines:['Survey worker: The Veil Directorate has been seen near these grounds. The facility is closed to visitors.','There is no authorized access beyond the public area.']}
]);
function eclipseIntroAvailable(state=s){
 return state.introComplete===true&&state.badges>=1;
}
function eclipseContactDialogue(id){
 const q=ECLIPSE_INTRO_SITES.find(p=>p.id===id);
 if(!q||!storyAreaMatches(q.area))return;
 if(!eclipseIntroAvailable(s))return say(['There is nothing further to report at present.']);
 const flag='eclipseContact:'+id;
 if(storyFlag(flag)){if(storyChapterStatus('eclipseIntro',s)==='available')markStory('eclipseIntroduced');return say(q.lines);}
 return storyScene(flag,q.lines,()=>{
  if(storyChapterStatus('eclipseIntro',s)==='available')markStory('eclipseIntroduced');
 });
}
// Phase 14.4: field operations, not the headquarters or legendary storyline.
const ECLIPSE_OPERATIONS=Object.freeze([
 {id:'eclipse-op-harbor',area:'harborTown',badges:2,award:260,team:[['cr-012-falgrath',22],['cr-017-barkwarden',24]],lines:['The Veil Directorate operative: These copies of the harbor survey records are for our field teams. You should not be asking questions.','If you insist on interfering, face my Critters.'],after:'The operative withdraws. You recover a copy of a survey inventory listing equipment shipments to several inland sites.'},
 {id:'eclipse-op-canyon',area:'canyonTown',badges:4,award:520,team:[['cr-046-flitwing',37],['cr-017-barkwarden',39],['cr-062-parryfin',41]],lines:['The Veil Directorate operative: We have been marking remote trails for our survey crews. This work is not open to outsiders.','You have come far enough. Prepare to battle.'],after:'The operative calls off the local survey. Their discarded route notes identify several remote survey locations, but reveal no reason for the work.'},
 {id:'eclipse-op-highland',area:'highlandTown',badges:6,award:850,team:[['cr-012-falgrath',51],['cr-046-flitwing',53],['cr-073-petaloor',54],['cr-062-parryfin',56]],lines:['The Veil Directorate operative: Our field reports have been delayed. We are relocating the remaining survey equipment.','I will not let you interfere with this operation.'],after:'The operative abandons the relocation. You record a field dispatch confirming that the surveyed sites are connected to a larger operation.'}
]);
function eclipseOperationAvailable(id,state=s){
 const q=ECLIPSE_OPERATIONS.find(p=>p.id===id);
 return !!q&&state.introComplete===true&&state.badges>=q.badges&&storyFlag('eclipseIntroduced',state);
}
function eclipseOperationDialogue(id){
 const q=ECLIPSE_OPERATIONS.find(p=>p.id===id);
 if(!q||!storyAreaMatches(q.area))return;
 if(!eclipseOperationAvailable(id))return say(['A survey worker turns away. Speak with the harbor dock worker or wetland contact to learn more about the Veil Directorate.']);
 if(s.defeated?.[id])return say(['This field operation has ended.',q.after]);
 return say(q.lines,()=>startEclipseOperation(id));
}
function startEclipseOperation(id){
 const q=ECLIPSE_OPERATIONS.find(p=>p.id===id);
 if(!q||!storyAreaMatches(q.area)||!eclipseOperationAvailable(id)||s.defeated?.[id]||battle)return;
 if(!speciesDataReady||!moveDataReady||q.team.some(([id])=>!speciesRegistry.has(id)))return notifyWorld('Critter data is loading. Try again shortly.');
 if(firstAlive()<0)return notifyWorld('Heal your party before challenging the Veil Directorate.');
 startBattle({kind:'trainer',id,name:'The Veil Directorate Operative',award:q.award,enemies:q.team.map(([id,level])=>critter(id,level)),eclipseOperation:true},'The Veil Directorate challenges you!');
}
// Phase 14.5: surviving records distinguish history from oral legend.
const REGIONAL_HISTORY_RECORDS=Object.freeze([
 {id:'history-ruins-tablet',area:'ruins',puzzle:'ruinsOpened',title:'The Founding Age',location:'Forgotten Ruins, Hidden Forest',lines:['Founders Tablet: Before the regional towns were established, small communities settled beside rivers, forests and mountain trails.','They learned to travel and cultivate the land alongside Critters, sharing knowledge between settlements. Stone waymarkers and sheltered gathering places joined their communities.','A later period of severe floods, tremors and failing harvests scattered many settlements. Survivors preserved their knowledge in stone archives and rebuilt the routes.'],summary:'Early communities lived alongside Critters, built shared routes and rebuilt after a period of natural upheaval.'},
 {id:'history-archive-tablet',area:'oldArchive',puzzle:'archiveOpened',title:'The Age of the Keepers',location:'Old Stone Archive, Ancient Trail',lines:['Keepers Tablet: After the upheaval, custodians established protected sanctuaries and recorded the region’s oldest accounts.','Their writings describe three extraordinary Critters, associated with the Dragon, Primordial and Beast lineages. The accounts disagree about their origins and role in the upheaval.','The custodians warned that knowledge must be preserved and living habitats respected. Later settlements maintained this tradition through local challenges and shared research.'],summary:'Custodians preserved records and sanctuaries. Three legendary lineages are documented, but their origins and role remain uncertain.'}
]);
function regionalHistoryAvailable(state=s){return state.introComplete===true&&state.badges>=1;}
function regionalHistoryDialogue(id){
 const q=REGIONAL_HISTORY_RECORDS.find(r=>r.id===id);
 if(!q||!storyAreaMatches(q.area))return;
 if(!regionalHistoryAvailable(s))return say(['The script is difficult to interpret. Complete your first regional Gym challenge and return.']);
 if(s.puzzles?.[q.puzzle]!==true)return say(['The inscription remains sealed behind the archive barrier.']);
 if(storyFlag(id))return say(q.lines);
 return storyScene(id,q.lines,()=>{
  if(storyFlag('regionalHistoryRevealed'))return say(['Your Critter Index combines the two translations into a regional history record.','The accounts of the three legendary Critters remain open questions.']);
  const other=REGIONAL_HISTORY_RECORDS.find(r=>r.id!==id);
  return say(['Translation saved to your Critter Index. The companion record is at '+other.location+'.']);
 });
}
function regionalHistoryPanel(state=s){
 if(!regionalHistoryAvailable(state))return '';
 const count=REGIONAL_HISTORY_RECORDS.filter(q=>storyFlag(q.id,state)).length;
 return '<div class="watchSectionTitle">Ancient regional history · '+count+'/2</div>'+REGIONAL_HISTORY_RECORDS.map(q=>'<div class="watchToolCard"><strong>'+escapeHtml(q.title)+'</strong><p>'+escapeHtml(storyFlag(q.id,state)?q.summary:'Record not yet translated. Search '+q.location+'.')+'</p></div>').join('');
}
// Phase 14.6: one story encounter, normal capture rules, no permanent failure.
const DRAGON_LEGEND=Object.freeze({speciesId:'cr-209-drakoryn',legacyId:'cr-198-drakoryn',area:'legendaryReserveC',level:70});
function dragonAlreadyCaptured(state=s){
 const ids=[DRAGON_LEGEND.speciesId,DRAGON_LEGEND.legacyId];
 return state.story?.flags?.dragonCaptured===true||ids.some(id=>!!state.collection?.caught?.[id])||
  [state.party,state.storage,state.captureLog].some(list=>Array.isArray(list)&&list.some(p=>ids.includes(p?.speciesId)));
}
function dragonEncounterAvailable(state=s){
 return state.introComplete===true&&state.badges>=1&&storyFlag('regionalHistoryRevealed',state)&&!dragonAlreadyCaptured(state);
}
function dragonObserverDialogue(){
 normalizeStoryState(s);
 if(!storyFlag('regionalHistoryRevealed'))return say(['Trail observer: The ancient records may explain the purpose of this sanctuary. Translate both tablets before approaching its guardian.']);
 if(dragonAlreadyCaptured(s))return say(['Trail observer: Drakoryn has joined a trainer. The sanctuary remains a protected place.']);
 return say(['Trail observer: The Keepers recorded sightings of Drakoryn, a Dragon and Fire Critter that rests near warm stone.','Approach the clearing quietly. If you choose to challenge it, use your normal Capture Beam. You can return if the encounter ends without a capture.'],()=>{markStory('dragonSanctuaryVisited');});
}
function dragonEncounterDialogue(){
 if(!legendaryEncounterHere(DRAGON_LEGEND)||!dragonEncounterAvailable(s))return say(['The clearing is quiet.']);
 return say(['Drakoryn rises from the warm stone, watching your Critter Index.','You may approach it as a wild Critter.'],()=>startDragonEncounter());
}
function startDragonEncounter(){
 if(!legendaryEncounterHere(DRAGON_LEGEND)||!dragonEncounterAvailable(s)||battle)return;
 if(!speciesDataReady||!moveDataReady||!speciesRegistry.has(DRAGON_LEGEND.speciesId))return notifyWorld('Critter data is loading. Try again shortly.');
 if(firstAlive()<0)return notifyWorld('Heal your party before approaching Drakoryn.');
 startBattle({kind:'wild',name:'Drakoryn',award:0,enemies:[critter(DRAGON_LEGEND.speciesId,DRAGON_LEGEND.level)],dragonLegend:true},'The legendary Drakoryn challenges you!');
}
function dragonStoryPanel(state=s){
 if(!storyFlag('regionalHistoryRevealed',state))return '';
 const description=dragonAlreadyCaptured(state)?'Drakoryn is registered. The Dragon legend is complete.':(hoshinoActive()?'Visit the highest summit at the end of Route 61. Drakoryn is level 70. Approach it and use the normal Capture Beam.':'Visit the Remote Volcanic Sanctuary south of Volcanic Settlement. Approach level 70 Drakoryn and capture it using the normal Capture Beam.');
 return '<div class="watchSectionTitle">Dragon legend</div><div class="watchToolCard"><strong>Drakoryn · Dragon / Fire</strong><p>'+description+'</p></div>';
}
// Phase 14.7: the coastal record and its living witness.
const PRIMORDIAL_LEGEND=Object.freeze({speciesId:'cr-101-eonolith',legacyId:'cr-199-eonolith',area:'legendaryReserveA',level:70});
function primordialAlreadyCaptured(state=s){
 const ids=[PRIMORDIAL_LEGEND.speciesId,PRIMORDIAL_LEGEND.legacyId];
 return state.story?.flags?.primordialCaptured===true||ids.some(id=>!!state.collection?.caught?.[id])||
  [state.party,state.storage,state.captureLog].some(list=>Array.isArray(list)&&list.some(p=>ids.includes(p?.speciesId)));
}
function primordialEncounterAvailable(state=s){
 return state.introComplete===true&&state.badges>=1&&storyFlag('regionalHistoryRevealed',state)&&!primordialAlreadyCaptured(state);
}
function primordialObserverDialogue(){
 normalizeStoryState(s);
 if(!storyFlag('regionalHistoryRevealed'))return say(['Coastal observer: The old stone platform carries the mark of the Keepers. Translate both ancient tablets before approaching its guardian.']);
 if(primordialAlreadyCaptured(s))return say(['Coastal observer: Eonolith has joined a trainer. We will continue preserving this sanctuary.']);
 return say(['Coastal observer: The Keepers called this Critter Eonolith. Their records describe it returning to the shore after great storms, when communities were rebuilding.','The oldest inscriptions do not tell us its age or whether it caused the upheaval. They only record its presence beside the surviving stone markers.','It rests in the clearing. Approach it with care; your normal Capture Beam will work.'],()=>{markStory('primordialSanctuaryVisited');});
}
function primordialEncounterDialogue(){
 if(!legendaryEncounterHere(PRIMORDIAL_LEGEND)||!primordialEncounterAvailable(s))return say(['The stone platform is quiet.']);
 return say(['Eonolith turns toward you. Its stone-like body bears patterns resembling the ancient waymarkers.','It responds to your approach with a challenge.'],()=>startPrimordialEncounter());
}
function startPrimordialEncounter(){
 if(!legendaryEncounterHere(PRIMORDIAL_LEGEND)||!primordialEncounterAvailable(s)||battle)return;
 if(!speciesDataReady||!moveDataReady||!speciesRegistry.has(PRIMORDIAL_LEGEND.speciesId))return notifyWorld('Critter data is loading. Try again shortly.');
 if(firstAlive()<0)return notifyWorld('Heal your party before approaching Eonolith.');
 startBattle({kind:'wild',name:'Eonolith',award:0,enemies:[critter(PRIMORDIAL_LEGEND.speciesId,PRIMORDIAL_LEGEND.level)],primordialLegend:true},'The legendary Eonolith challenges you!');
}
function primordialStoryPanel(state=s){
 if(!storyFlag('regionalHistoryRevealed',state))return '';
 const description=primordialAlreadyCaptured(state)?'Eonolith is registered. The Primordial legend is complete.':(hoshinoActive()?'Reach the island sanctuary through the Route 65 cave (Badge 8). Eonolith is level 70. Use the normal Capture Beam.':'Visit the Remote Coastal Sanctuary south of Harbor Settlement. Approach level 70 Eonolith. The normal Capture Beam is used.');
 return '<div class="watchSectionTitle">Primordial legend</div><div class="watchToolCard"><strong>Eonolith · Primordial / Rock</strong><p>'+description+'</p></div>';
}
// Phase 14.8: the wetland guardian and the surviving Keepers' accounts.
const BEAST_LEGEND=Object.freeze({speciesId:'cr-153-feralune',legacyId:'cr-200-feralune',area:'legendaryReserveB',level:70});
function beastAlreadyCaptured(state=s){
 const ids=[BEAST_LEGEND.speciesId,BEAST_LEGEND.legacyId];
 return state.story?.flags?.beastCaptured===true||ids.some(id=>!!state.collection?.caught?.[id])||
  [state.party,state.storage,state.captureLog].some(list=>Array.isArray(list)&&list.some(p=>ids.includes(p?.speciesId)));
}
function beastEncounterAvailable(state=s){
 return state.introComplete===true&&state.badges>=1&&storyFlag('regionalHistoryRevealed',state)&&!beastAlreadyCaptured(state);
}
function beastObserverDialogue(){
 normalizeStoryState(s);
 if(!storyFlag('regionalHistoryRevealed'))return say(['Wetland observer: The old records describe a guardian of these pools. Translate both ancient tablets before approaching it.']);
 if(beastAlreadyCaptured(s))return say(['Wetland observer: Feralune has joined a trainer. The pools remain protected for all the Critters that live here.']);
 return say(['Wetland observer: The Keepers called this Critter Feralune. Travelers once reported seeing its silhouette guiding stranded Critters toward higher ground after floods.','Other accounts describe a fiercely territorial guardian. We cannot know which stories are true, but the old raised paths still lead to its clearing.','Approach quietly and let it challenge you. Your normal Capture Beam will work.'],()=>{markStory('beastSanctuaryVisited');});
}
function beastEncounterDialogue(){
 if(!legendaryEncounterHere(BEAST_LEGEND)||!beastEncounterAvailable(s))return say(['The wetland clearing is quiet.']);
 return say(['Feralune steps out from the reeds and studies your movements.','The guardian stands its ground, ready to test your team.'],()=>startBeastEncounter());
}
function startBeastEncounter(){
 if(!legendaryEncounterHere(BEAST_LEGEND)||!beastEncounterAvailable(s)||battle)return;
 if(!speciesDataReady||!moveDataReady||!speciesRegistry.has(BEAST_LEGEND.speciesId))return notifyWorld('Critter data is loading. Try again shortly.');
 if(firstAlive()<0)return notifyWorld('Heal your party before approaching Feralune.');
 startBattle({kind:'wild',name:'Feralune',award:0,enemies:[critter(BEAST_LEGEND.speciesId,BEAST_LEGEND.level)],beastLegend:true},'The legendary Feralune challenges you!');
}
function beastStoryPanel(state=s){
 if(!storyFlag('regionalHistoryRevealed',state))return '';
 const description=beastAlreadyCaptured(state)?'Feralune is registered. The Beast legend is complete.':(hoshinoActive()?'Visit the wetland sanctuary along Route 60. Feralune is level 70. Approach it and use the normal Capture Beam.':'Visit the Secluded Wetland Sanctuary south of Wetland Settlement. Approach level 70 Feralune. The normal Capture Beam is used.');
 return '<div class="watchSectionTitle">Beast legend</div><div class="watchToolCard"><strong>Feralune · Beast / Shadow</strong><p>'+description+'</p></div>';
}
// Phase 14.9: headquarters, sequential battles, and a durable shutdown.
const ECLIPSE_HQ_OPPONENTS=Object.freeze([
 {id:'eclipse-hq-guard',name:'Veil Security Captain',x:14,y:19,award:900,team:[['cr-164-circuitip',55],['cr-182-quartzling',56],['cr-188-arcquill',57]],lines:['Security captain: The survey records were never meant to leave this facility.','You will not reach the research division.'],after:'The security captain steps aside. The research division is accessible.'},
 {id:'eclipse-hq-research',name:'Veil Research Chief',x:14,y:12,award:1100,team:[['cr-167-clairling',57],['cr-169-mesmeric',58],['cr-174-psychelet',59],['cr-195-veilwhisk',60]],lines:['Research chief: We built a resonance device from our sanctuary surveys. We believed its readings could help predict another regional upheaval.','The commander has ignored every warning about forcing the signal. I cannot allow you to interfere with our work.'],after:'The chief steps away from the controls. The command chamber is accessible.'},
 {id:'eclipse-hq-commander',name:'Veil Commander',x:14,y:6,award:1600,team:[['cr-188-arcquill',60],['cr-190-hailhorn',61],['cr-174-psychelet',62],['cr-183-rockoon',62],['cr-195-veilwhisk',63],['cr-196-darklilt',64]],lines:['Commander: The ancient upheaval scattered entire communities. I will not wait helplessly for history to repeat itself.','With the resonance device I intended to control the forces we detected at the sanctuaries. The risks were acceptable to me.','You protected the three legendary Critters from our interference. If you believe my approach is wrong, prove it in battle.'],after:'The commander yields. The resonance device remains active. Shut it down at the control terminal.'}
]);
function eclipseHQPrerequisites(state=s){
 return state.introComplete===true&&state.badges>=6&&['eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete'].every(id=>storyFlag(id,state));
}
function eclipseHQAvailable(state=s){normalizeStoryState(state);return eclipseHQPrerequisites(state);}
function eclipseHQOpponentReady(id,state=s){
 const i=ECLIPSE_HQ_OPPONENTS.findIndex(q=>q.id===id);
 return i>=0&&eclipseHQPrerequisites(state)&&state.defeated?.[id]!==true&&ECLIPSE_HQ_OPPONENTS.slice(0,i).every(q=>state.defeated?.[q.id]===true);
}
function eclipseHQEntranceDialogue(){
 return say(storyFlag('eclipseResolved')?['Survey worker: The facility is secure and the device has been shut down.']:['Survey worker: Your recovered field reports and sanctuary records establish the connection.','The research facility entrance is on the northwestern building. Be careful inside.']);
}
function eclipseHQOpponentDialogue(id){
 const q=ECLIPSE_HQ_OPPONENTS.find(p=>p.id===id);
 if(!q||!storyAreaMatches('eclipseHQ'))return;
 if(s.defeated?.[id])return say([q.after]);
 if(!eclipseHQOpponentReady(id))return say(['Access is restricted.']);
 return say(q.lines,()=>startEclipseHQBattle(id));
}
function startEclipseHQBattle(id){
 const q=ECLIPSE_HQ_OPPONENTS.find(p=>p.id===id);
 if(!q||!storyAreaMatches('eclipseHQ')||!eclipseHQOpponentReady(id)||battle)return;
 if(!speciesDataReady||!moveDataReady||q.team.some(([id])=>!speciesRegistry.has(id)))return notifyWorld('Critter data is loading. Try again shortly.');
 if(firstAlive()<0)return notifyWorld('Heal your party before challenging the Veil Directorate.');
 startBattle({kind:'trainer',id,name:q.name,award:q.award,enemies:q.team.map(([id,level])=>critter(id,level)),eclipseHQ:true},q.name+' challenges you!');
}
function completeEclipseShutdown(state){
 if(!eclipseHQPrerequisites(state)||!storyAreaMatches('eclipseHQ',state)||!ECLIPSE_HQ_OPPONENTS.every(q=>state.defeated?.[q.id]===true)||storyFlag('eclipseDeviceShutdown',state))return false;
 normalizeStoryState(state);state.story.flags.eclipseDeviceShutdown=true;normalizeStoryState(state);return true;
}
function eclipseShutdownDialogue(){
 if(storyFlag('eclipseDeviceShutdown'))return say(['The resonance device is offline. The sanctuary readings have stabilized.']);
 if(!ECLIPSE_HQ_OPPONENTS.every(q=>s.defeated?.[q.id]===true))return say(['The terminal is locked by the command division.']);
 const owner=s;
 return say(['You inspect the resonance device. Its forced signal is disrupting the sanctuary readings.','You disengage the amplification controls and preserve the research records.','The device powers down. The Veil Directorate’s operation has been stopped.'],()=>{if(s!==owner||!completeEclipseShutdown(s))return;save();build();});
}
function eclipseHQPanel(state=s){
 if(!storyFlag('eclipseIntroduced',state))return '';
 const ready=eclipseHQPrerequisites(state),done=storyFlag('eclipseResolved',state);
 const text=done?'Resonance device shut down. Headquarters operation stopped.':ready?'Enter headquarters south of Canyon Pass. Defeat the three divisions and shut down the device.':'Complete the three field operations and all three legendary chapters to gain access.';
 return '<div class="watchSectionTitle">The Veil Directorate headquarters</div><div class="watchToolCard"><p>'+text+'</p>'+ECLIPSE_HQ_OPPONENTS.map(q=>'<div class="watchRow"><span>'+q.name+'</span><span>'+(state.defeated?.[q.id]?'Defeated':'Pending')+'</span></div>').join('')+'</div>';
}
// Phase 14.10: a saved epilogue and optional postgame activities.
const POSTGAME_SANCTUARIES=Object.freeze([
 {area:'legendaryReserveA',npc:'legendaryReserveA-attendant-12',flag:'postgameCoastSurvey',name:'Coastal Sanctuary',lines:['Coastal observer: The readings have returned to normal. The tide pools are healthy, and we have reopened the observation paths.','You record the restored coastal habitat in your Critter Index.']},
 {area:'legendaryReserveB',npc:'legendaryReserveB-attendant-12',flag:'postgameMarshSurvey',name:'Wetland Sanctuary',lines:['Wetland observer: The pools are quiet again. Critters have returned to the reeds and the raised paths are safe.','You record the restored wetland habitat in your Critter Index.']},
 {area:'legendaryReserveC',npc:'legendaryReserveC-attendant-12',flag:'postgameVolcanicSurvey',name:'Volcanic Sanctuary',lines:['Trail observer: The abnormal resonance has faded. We can monitor the natural springs without interference.','You record the restored volcanic habitat in your Critter Index.']}
]);
const POSTGAME_RIVAL_TEAM=Object.freeze([['cr-012-falgrath',69],['cr-046-flitwing',70],['cr-073-petaloor',71],['cr-062-parryfin',72],['cr-188-arcquill',73]]);
function completeStoryResolution(state){
 normalizeStoryState(state);
 if(!storyAreaMatches('lab',state)||!storyFlag('eclipseResolved',state)||storyFlag('storyResolved',state))return false;
 state.story.flags.storyResolved=true;
 state.story.resolutionDay=Math.max(1,Math.floor(Number(state.worldDay)||1));
 state.money=(Number(state.money)||0)+1500;
 state.inventory=state.inventory||{};
 state.inventory.Revive=(state.inventory.Revive||0)+3;
 return true;
}
function storyResolutionDialogue(){
 const owner=s;
 return say(['Researcher: The sanctuary readings have stabilized. Your recovered records will help us understand the past without repeating its mistakes.','The regional communities are working together to restore the protected sites. The Veil Directorate’s device will remain offline and its research records will be preserved.','Rival: We started here with our first Critters. We have both learned that strength means more than winning battles.','Researcher: Your journey belongs to you now. Explore, train, and care for the Critters you have met.','The main story is complete. Your adventure continues.'],()=>{
  if(s!==owner||!completeStoryResolution(s))return;
  save();build();notifyWorld('Story complete! Received 1,500 money and 3 Revives. Postgame sanctuary surveys are available.');
 });
}
function postgameSanctuaryDialogue(id){
 const q=POSTGAME_SANCTUARIES.find(r=>r.npc===id);
 if(!q||!storyAreaMatches(q.area)||!storyFlag('storyResolved'))return;
 if(storyFlag(q.flag))return say(['The sanctuary remains healthy. Thank you for helping preserve it.']);
 return storyScene(q.flag,q.lines,()=>{normalizeStoryState(s);if(storyFlag('postgameSanctuariesComplete'))say(['All three restoration surveys are recorded. Return to the researcher for your reward.']);});
}
function claimPostgameSurvey(state){
 normalizeStoryState(state);
 if(!storyAreaMatches('lab',state)||!storyFlag('postgameSanctuariesComplete',state)||storyFlag('postgameSurveyReward',state))return false;
 state.story.flags.postgameSurveyReward=true;
 state.money=(Number(state.money)||0)+1200;
 state.inventory=state.inventory||{};
 state.inventory['PP Potion']=(state.inventory['PP Potion']||0)+3;
 return true;
}
function postgameRivalAvailable(state=s){
 return storyFlag('storyResolved',state)&&storyFlag('championVictory',state);
}
function postgameRivalDialogue(){
 if(!postgameRivalAvailable(s)||!storyAreaMatches('lab'))return;
 if(s.defeated?.['postgame-rival'])return say(['Rival: That was our best battle yet. Let us keep training and enjoy the journey.']);
 return say(['Rival: We have both finished the championship and helped protect the region.','How about one more friendly battle, right where it all began?'],()=>startPostgameRival());
}
function startPostgameRival(){
 if(!postgameRivalAvailable(s)||!storyAreaMatches('lab')||s.defeated?.['postgame-rival']||battle)return;
 if(!speciesDataReady||!moveDataReady||POSTGAME_RIVAL_TEAM.some(([id])=>!speciesRegistry.has(id)))return notifyWorld('Critter data is loading. Try again shortly.');
 if(firstAlive()<0)return notifyWorld('Heal your party before challenging your rival.');
 startBattle({kind:'trainer',id:'postgame-rival',name:'Veteran Rival',award:1800,enemies:[...POSTGAME_RIVAL_TEAM.map(([id,level])=>critter(id,level)),rivalPartnerAtLevel(75)],postgameRival:true},'Your childhood rival challenges you!');
}
function postgamePanel(state=s){
 if(!storyFlag('eclipseResolved',state))return '';
 if(!storyFlag('storyResolved',state))return '<div class="watchSectionTitle">Story resolution</div><div class="watchToolCard"><p>Return to the researcher in the Hinode Village laboratory for the conclusion.</p></div>';
 return '<div class="watchSectionTitle">Postgame · Main story complete</div><div class="watchToolCard"><strong>Sanctuary restoration surveys</strong>'+POSTGAME_SANCTUARIES.map(q=>'<div class="watchRow"><span>'+q.name+'</span><span>'+(storyFlag(q.flag,state)?'Recorded':'Visit observer')+'</span></div>').join('')+'<p>'+(storyFlag('postgameSurveyReward',state)?'Reward claimed.':storyFlag('postgameSanctuariesComplete',state)?'Return to the researcher for your reward.':'Visit each sanctuary observer.')+'</p></div><div class="watchToolCard"><strong>Veteran rival challenge</strong><p>'+(storyFlag('postgameRivalWon',state)?'Victory recorded.':postgameRivalAvailable(state)?'Challenge your rival in the Hinode Village laboratory.':'Become regional Champion to unlock this challenge.')+'</p></div>';
}
function researcherStoryDialogue(){
 if(!s.starter)return say(['Welcome to the research laboratory!','Your Critter Index is a capture device, inventory and party manager.','Choose a Rock, Water or Electric starter.'],starterMenu);
 if(hoshinoActive()&&!s.hoshinoRivalCompleted)return say(['Researcher: Your rival is waiting outside the laboratory. Finish your friendly match before leaving the village.']);
 if(!s.introComplete)return say(['Researcher: Let us finish your introductory training match.'],()=>startTrainer('tutorial'));
 normalizeStoryState(s);
 if(storyFlag('eclipseResolved')&&!storyFlag('storyResolved'))return storyResolutionDialogue();
 if(storyFlag('storyResolved')){
  if(storyFlag('postgameSanctuariesComplete')&&!storyFlag('postgameSurveyReward'))return say(['Researcher: All three habitats are recovering. Thank you for documenting their restoration.'],()=>{if(claimPostgameSurvey(s)){save();notifyWorld('Received 1,200 money and 3 PP Potions.');}});
  return say(['Researcher: The region is recovering. Continue exploring at your own pace.',storyFlag('postgameSurveyReward')?'Your restoration reports are safely archived.':'Visit the three sanctuary observers to document their recovery.',postgameRivalAvailable(s)?'Your rival is here for a veteran challenge.':'The regional championship is still open to you.']);
 }
 if(s.badges>=1&&!storyFlag('researchDebrief'))return storyScene('researchDebrief',[
  'Researcher: Congratulations on earning your first badge.',
  'There are eight regional Gyms. Every challenge will help you grow alongside your Critters.',
  'Our archives contain accounts of three legendary Critters. Their full story remains a subject of research.',
  'Researcher: If you hear the name The Veil Directorate during your travels, remember it.'
 ]);
 if(regionalHistoryAvailable(s)&&!storyFlag('regionalHistoryBriefed'))return storyScene('regionalHistoryBriefed',[
  'Researcher: Two surviving inscriptions may explain how this region was founded. One lies in the Forgotten Ruins in Hidden Forest; the other in the Old Stone Archive off the Ancient Trail.',
  'Solve the existing rune puzzles to reach the records. Your Critter Index can preserve both translations.',
  'The accounts mention three legendary lineages, but we must distinguish evidence from folklore.'
 ]);
 if(storyFlag('regionalHistoryRevealed')&&!storyFlag('dragonBriefed'))return storyScene('dragonBriefed',['Researcher: The Keepers mention a Dragon and Fire Critter called Drakoryn. A trail observer at the Remote Volcanic Sanctuary may know more.','Travel south from Volcanic Settlement. The sanctuary is protected; approach the Critter with care.']);
 if(storyFlag('regionalHistoryRevealed')&&!storyFlag('primordialBriefed'))return storyScene('primordialBriefed',['Researcher: The second lineage is the Primordial Critter Eonolith. Coastal records describe a figure beside the stone waymarkers after the upheaval.','Visit the Remote Coastal Sanctuary south of Harbor Settlement. Its observer may have more information.']);
 if(storyFlag('regionalHistoryRevealed')&&!storyFlag('beastBriefed'))return storyScene('beastBriefed',['Researcher: The third lineage is the Beast Critter Feralune. The Keepers recorded sightings near the wetland paths after the upheaval.','Visit the Secluded Wetland Sanctuary south of Wetland Settlement. The observer there may know more.']);
 if(eclipseHQAvailable(s)&&!storyFlag('eclipseResolved')&&!storyFlag('eclipseHQBriefed'))return storyScene('eclipseHQBriefed',['Researcher: Comparing the three sanctuary records with the recovered field dispatches identifies the facility south of Canyon Pass as The Veil Directorate’s headquarters.','Investigate the facility and stop whatever is disrupting the sanctuary readings.']);
 if(storyFlag('eclipseIntroduced')){
  normalizeStoryState(s);
  const remaining=ECLIPSE_OPERATIONS.filter(q=>!storyFlag(q.id+'Won'));
  if(!remaining.length)return say(['Researcher: Your recovered reports confirm that The Veil Directorate is coordinating surveys across the region.','Keep these records safe. We still do not know their purpose.']);
  return say(['Researcher: Investigate the field teams in the harbor, canyon and highland settlements as your badge journey progresses.','Operations still to investigate: '+remaining.length+'.']);
 }
 if(regionalHistoryAvailable(s))return say(storyFlag('regionalHistoryRevealed')?['Researcher: Your translations are invaluable. The three legendary accounts deserve further study.']:['Researcher: Look for the two sealed inscriptions in Forgotten Ruins and Old Stone Archive. Your Index records each translation.']);
 return say(['Researcher: Your Critter Index is functioning well. Good luck!']);
}
function rivalGardenScene(){
 if(s.rivalPassed&&(!hoshinoActive()||s.defeated?.rival))return;
 s.rivalPassed=true;normalizeStoryState();save();
 say(['Your childhood rival greets you outside the Grass Gym.','Rival: We have both come a long way since the laboratory.','Rival: Let us see how much we have improved!'],()=>startTrainer('rival'));
}
function storyGrassBadgeScene(){
 if(s.badges<1)return;
 storyScene('grassCeremony',[
  'Grass Gym Leader: You have earned the first of the eight regional badges.',
  'Grass Gym Leader: Your Critter Index vegetation cutter is now unlocked.',
  'Grass Gym Leader: Keep exploring. Your journey is only beginning.'
 ]);
}
function tickStoryScenes(){
 if(pendingStoryScene&&pendingStoryScene.owner!==s)pendingStoryScene=null;
 if(!s||screen!=='game'||modal||battle||worldTransitionBusy||doorTransition||narratorBlocking()||trainerApproachLocked())return;
 if(s.area==='gym'&&s.badges>=1&&!storyFlag('grassCeremony'))storyGrassBadgeScene();
}
function storyArchiveDialogue(){
 return say(['The archive contains references to three legendary Critters: Dragon, Primordial and Beast.','The records do not reveal their full history or how to approach them.']);
}
function noteOpeningEvent(key){
 s.earlyJourney=s.earlyJourney&&typeof s.earlyJourney==='object'?s.earlyJourney:{};
 if(!s.earlyJourney[key]){s.earlyJourney[key]=true;save()}
}
function earlyBattleTip(){
 if(!battle)return '';
 if(battle.kind==='tutorial')return '<p class="openingTip">Training match: Try your starter’s attacks! Everyone will be healed afterward.</p>';
 if(battle.id==='rt1'&&!s.defeated?.rt1)return '<p class="openingTip">Trainer tip: Guard, switch Critters, or use a Potion if you need to.</p>';
 return '';
}

function starterMenu(){
 const choices=[['Water','Drizzlet','assets/critters/starters/water.png'],['Rock','Craglet','assets/critters/starters/rock.png'],['Electric','Sparkin','assets/critters/starters/electric.png']];
 open('Choose Your Starter','<p>Choose your first partner. The Critter Index holds your team, inventory, and capture beam.</p><div class="options starterChoices">'+choices.map(([type,name,path])=>'<button class="btn starterChoice" data-starter="'+type+'"><img src="'+path+'" alt="'+name+'" class="starterChoiceSprite"><strong>'+name+'</strong><small>'+type+' type</small></button>').join('')+'</div><p class="muted">Water beats Rock · Rock beats Electric · Electric beats Water</p>');
 document.querySelectorAll('[data-starter]').forEach(b=>b.onclick=()=>{s.starter=b.dataset.starter;const starterId=starterSpeciesId(s.starter);
  const partner=critter(starterId,5);
  if(!speciesRegistry.has(starterId)){partner.speciesId=starterId;partner.name={Water:'Drizzlet',Rock:'Craglet',Electric:'Sparkin'}[s.starter]||s.starter+' Starter';partner.type=s.starter;partner.types=[s.starter]}
  partner.starterOrigin=true;s.party=[partner];s.rival={Rock:'Water',Water:'Electric',Electric:'Rock'}[s.starter];save();close();if(hoshinoActive())return say(['Your '+s.starter+' starter joins your Critter Index.','Your rival is waiting outside the laboratory. Complete your friendly match before leaving the village.']);say(['Your '+s.starter+' starter joins your Critter Index.','Your rival chooses '+s.rival+' — the advantageous starter type.','This is a friendly match. Your whole team will be healed afterward!'],()=>startTrainer('tutorial'))})
}
// World / encounter balancing (v31) — area-specific encounter density, species
// rarity, wild level ranges, and tiny novelty/time-of-day influences.
// None of these alter type strengths, battle turns, or party storage rules.
// Regional pacing: early routes remain gentle, while post-badge visits gradually
// reveal higher-level habitats. The authored species/habitat JSON is untouched.
const WILD_AREA_BALANCE={
 route1:{stepRate:.075,levels:[2,5],weights:{common:16,uncommon:4,rare:.7,legendary:0},novelty:1.6},
 route2:{stepRate:.09,levels:[5,10],weights:{common:14,uncommon:5,rare:1,legendary:0},novelty:1.5},
 forest:{stepRate:.105,levels:[7,14],weights:{common:12,uncommon:5,rare:1.35,legendary:.025},novelty:1.55},
 route3:{stepRate:.10,levels:[10,18],weights:{common:12,uncommon:5.5,rare:1.5,legendary:.03},novelty:1.45},
 garden:{stepRate:.08,levels:[12,20],weights:{common:14,uncommon:4.5,rare:1.25,legendary:0},novelty:1.5},
 cave:{stepRate:.11,levels:[15,22],weights:{common:11,uncommon:5.5,rare:1.8,legendary:.04},novelty:1.4},
 coastRoute:{stepRate:.085,levels:[17,23],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35},
 marshRoute:{stepRate:.085,levels:[20,27],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35},
 canyonRoute:{stepRate:.085,levels:[24,31],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35},
 volcanicRoute:{stepRate:.085,levels:[28,35],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35},
 ashPass:{stepRate:.085,levels:[32,39],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35},
 snowRoute:{stepRate:.085,levels:[36,43],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35},
 ancientRoute:{stepRate:.085,levels:[40,47],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35},
 victoryRoad:{stepRate:.085,levels:[44,52],weights:{common:13,uncommon:5,rare:1.1,legendary:0},novelty:1.35}
};
function activeWildLevelRange(area){
 const config=WILD_AREA_BALANCE[area];
 if(!config)return null;
 // Optional wilderness revisits grow tougher after earning additional badges.
 const bonus=Math.max(0,Math.min(12,((s?.badges||0)-1)*2));
 return [config.levels[0],config.levels[1]+bonus];
}
function effectiveWildHabitat(sp,area){
 const habitat=sp.habitats?.find(h=>h.areaId===area);
 const range=activeWildLevelRange(area);
 if(!habitat||!range||!Number.isFinite(habitat.minLevel)||!Number.isFinite(habitat.maxLevel))return null;
 const min=Math.max(1,Math.ceil(habitat.minLevel),range[0]),max=Math.min(Math.floor(habitat.maxLevel),range[1]);
 return min<=max?{...habitat,minLevel:min,maxLevel:max}:null;
}
// Every resident species within an area's current habitat/level limits is
// eligible from the first encounter. Rarity and location determine its chance,
// never the number of prior encounters or battles.
// Authored opt-in only. Absent conditions mean unrestricted.
function encounterConditionsLabel(c){
 if(!c)return '';
 const parts=[];if(Array.isArray(c.times)&&c.times.length)parts.push('Time: '+c.times.join(', '));
 if(Array.isArray(c.weather)&&c.weather.length)parts.push('Weather: '+c.weather.join(', '));
 return parts.length?' · '+escapeHtml(parts.join(' / ')):'';
}
function encounterConditionsAllow(conditions,area,hour=worldHour(),weather=regionalWeather(area)){
 if(!conditions||typeof conditions!=='object')return true;
 const times=conditions.times,weathers=conditions.weather;
 const phase=hour<5||hour>=20?'night':hour<7?'dawn':hour<17?'day':'dusk';
 return (!Array.isArray(times)||!times.length||times.includes(phase))&&
  (!Array.isArray(weathers)||!weathers.length||weathers.includes(weather));
}
function encounterSpeciesFor(area){
 const hour=worldHour(),weather=regionalWeather(area);
 return [...speciesRegistry.values()].filter(sp=>{
  if([DRAGON_LEGEND.speciesId,PRIMORDIAL_LEGEND.speciesId,BEAST_LEGEND.speciesId].includes(sp.speciesId))return false; // Story-only encounter, never a random duplicate.
  const h=effectiveWildHabitat(sp,area);
  return h&&encounterConditionsAllow(sp.encounterConditions,area,hour,weather)&&encounterConditionsAllow(h.encounterConditions,area,hour,weather);
 });
}
function wildHabitat(sp,area){return effectiveWildHabitat(sp,area)}
function encounterWeight(sp,area){
 const config=WILD_AREA_BALANCE[area];if(!config)return 0;
 const habitat=wildHabitat(sp,area);if(!habitat)return 0;
 const rarity=habitat.rarity||'common';
 let weight=config.weights[rarity]||0;
 // Legendary Critters remain rare and do not appear before the first badge.
 if(rarity==='legendary'&&(s.badges||0)<1)return 0;
 const known=discoveryStatus(sp.speciesId);
 if(known==='unseen')weight*=config.novelty;
 else if(known==='captured')weight*=.9;
 return Math.max(0,weight);
}
function chooseWildSpecies(area,roll=Math.random(),zone=null,preferredType=''){
 let pool=encounterSpeciesFor(area).filter(sp=>(!zone?.aquatic||sp.types?.includes('Water'))&&(!zone?.hoshino||!breedingLegendary(sp)&&!sp.starterFamily&&wildHabitat(sp,area)?.rarity!=='starter')&&(!zone?.species?.length||zone.species.includes(sp.speciesId)));const preferred=preferredType?pool.filter(sp=>sp.types?.includes(preferredType)&&encounterWeight(sp,area)>0):[];if(preferred.length)pool=preferred;const weights=pool.map(sp=>{const weight=encounterWeight(sp,area);const rarity=wildHabitat(sp,area)?.rarity;return SECRET_AREAS[s?.area]?.parent===area&&['grotto','cavern'].includes(s.area)&&rarity==='rare'?weight*1.5:weight});
 const total=weights.reduce((a,b)=>a+b,0);if(total<=0)return null;
 let target=Math.max(0,Math.min(.999999999,roll))*total;
 for(let i=0;i<pool.length;i++){target-=weights[i];if(target<0)return pool[i]}
 for(let i=pool.length-1;i>=0;i--)if(weights[i]>0)return pool[i];return null;
}
function shouldStartWildEncounter(steps,rate,roll=Math.random()){
 if(!Number.isFinite(rate)||rate<=0)return false;
 const n=Math.max(0,Math.floor(Number(steps)||0));
 if(n<=3)return false;
 if(n>=Math.ceil(3/rate))return true;
 return roll<Math.min(.35,rate*(n>=20?1.5:1));
}
function wildEncounterChance(area){return WILD_AREA_BALANCE[regionalEncounterPool(area)]?.stepRate||0}
function areaTypes(){return {coastRoute:["Water","Flying"],marshRoute:["Venom","Water","Grass"],canyonRoute:["Rock","Ground","Steel","Fighting"],volcanicRoute:["Fire","Ground","Rock"],ashPass:["Fire","Shadow","Steel"],snowRoute:["Ice","Steel"],ancientRoute:["Ghost","Psychic","Rock"],victoryRoad:["Fighting","Steel","Ground","Flying","Electric","Rock"],route1:['Grass','Water','Flying'],route2:['Grass','Flying','Venom'],forest:['Grass','Ghost','Shadow'],route3:['Rock','Electric','Fighting'],cave:['Rock','Ghost','Ice'],garden:['Grass','Water','Psychic']}[s.area]||['Grass']}
function startWild(zone=null){
 if(firstAlive()<0)return blackout();
 s.wildStepsSinceEncounter=0;
 const encounterArea=zone?.pool||regionalEncounterPool(s.area);
 const trait=fieldLeadTrait(),preferred=wildTypePreference(trait,zone?.aquatic),authored=zone?.hoshino&&zone.entries?chooseHoshinoEntry(zone,speciesRegistry,Math.random(),preferred):null;
 const choice=zone?.hoshino&&zone.entries?(authored&&speciesRegistry.get(authored.speciesId)):chooseWildSpecies(encounterArea,Math.random(),zone,preferred);
 if(choice){
  const h=authored?null:wildHabitat(choice,encounterArea);
  const min=authored?.min??zone?.min??Math.max(1,Math.floor(h.minLevel)),max=authored?.max??zone?.max??Math.max(min,Math.floor(h.maxLevel));
  const level=min+Math.floor(Math.random()*(max-min+1));
  if(suppressWildLevel(level,s.party[0]))return;
  const foe=critter(choice.speciesId,level);
  if(trait==='Synchronize'&&Math.random()<.5){foe.nature=normalizeNature(s.party[0]);recalculateCritterHP(foe);foe.hp=foe.maxHp;}
  foe.heldItem=wildHeldItem(choice.speciesId,trait);
  return startBattle({kind:'wild',enemies:[foe],name:'Wild Critter',award:0},'A wild '+choice.name+' appeared!');
 }
 if(speciesRegistry.size||zone)return; // Never bypass authored conditions or custom pools with a placeholder.
 // If the registry is unavailable (for example while offline), preserve the
 // original placeholder encounter behavior rather than silently removing battles.
 const types=areaTypes(),type=types[Math.floor(Math.random()*types.length)];
 const level=s.area==='route1'?2+Math.floor(Math.random()*4):s.area==='route2'?5+Math.floor(Math.random()*6):10+Math.floor(Math.random()*8);
 return startBattle({kind:'wild',enemies:[critter(type,level)],name:'Wild Critter',award:0},'A wild '+type+' type Critter appeared!');
}
// Trainers use the authored species library in their home habitats. Starter
// placeholders remain intact until the creators assign official starter designs.
// Phase 16.13 — generated trainer teams respect species progression.
// Explicit authored teams are not changed, including boss exceptions.
function trainerCandidatePool(registry,type,level,area,used=new Set()){
 const all=Array.from(registry.values());
 const eligible=all.filter(sp=>{
  if(!sp.types?.includes(type)||used.has(sp.speciesId)||sp.starterFamily||breedingLegendary(sp))return false;
  const habitats=(sp.habitats||[]).filter(h=>h.rarity!=='starter'&&h.rarity!=='legendary'&&!h.wildOnly&&Number.isFinite(h.minLevel));
  if(!habitats.some(h=>h.minLevel<=level))return false;
  const parent=registry.get(sp.evolvesFrom);
  const parentRule=parent?.evolutionBranches?.find(r=>r.speciesId===sp.speciesId)||parent?.evolvesTo;
  if(parentRule?.speciesId===sp.speciesId&&Number.isFinite(parentRule.minLevel)&&parentRule.minLevel>level)return false;
  return true;
 });
 const local=eligible.filter(sp=>sp.habitats.some(h=>h.areaId===area&&!h.wildOnly&&h.minLevel<=level));
 const pool=local.length?local:eligible;
 return pool.sort((a,b)=>a.speciesId.localeCompare(b.speciesId));
}
function trainerSpecies(type,level,area,trainerId,slot,used){
 const candidates=trainerCandidatePool(speciesRegistry,type,level,area,used);
 // Reuse a legal species only when the unique pool is exhausted; avoid
 // substituting a high-tier species or an unrelated type.
 const pool=candidates.length?candidates:trainerCandidatePool(speciesRegistry,type,level,area,new Set());
 if(!pool.length)return critter(type,level);
 const seed=trainerId+':'+slot+':'+type;
 let hash=0;for(const char of seed)hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0;
 // Later generated teams seek complementary secondary types and roles while
 // keeping the requested gym/route type, habitat and level constraints.
 let chosen=pool[hash%pool.length];
 if(level>=18&&pool.length>1&&used.size){
  const teammates=[...used].map(id=>speciesRegistry.get(id)).filter(Boolean);
  const covered=new Set(teammates.flatMap(p=>p.types||[])),roles=new Set(teammates.map(p=>p.role));
  const score=p=>(p.types||[]).filter(t=>t!==type&&!covered.has(t)).length*3+(!roles.has(p.role)?2:0);
  const best=Math.max(...pool.map(score)),preferred=pool.filter(p=>score(p)===best);
  chosen=preferred[hash%preferred.length];
 }
 used.add(chosen.speciesId);
 return critter(chosen.speciesId,level);
}
function rivalPartnerAtLevel(level){
 let id=starterSpeciesId(s.rival),seen=new Set();
 while(id&&!seen.has(id)){seen.add(id);const rule=speciesRegistry.get(id)?.evolvesTo;if(!rule||!Number.isFinite(rule.minLevel)||level<rule.minLevel||rule.item||rule.stone||rule.condition||!speciesRegistry.has(rule.speciesId))break;id=rule.speciesId}
 return critter(id,level);
}
function startTrainer(id){
 const gymBattle=gymTrainerDefinition(id),leaderGym=GYM_CHALLENGES.find(g=>g.leaderId===id&&g.active),canonicalGym=GYM_CHALLENGES.find(g=>g.leaderId===id||g.trainerIds.includes(id));
 if(hoshinoActive()&&canonicalGym){if(currentHoshinoGym()!==canonicalGym||!hoshinoGymOrderAllowed(canonicalGym))return notifyWorld('Visit the appropriate Gym after earning the previous badges.');if(gymEarned(canonicalGym)||s.defeated?.[id])return notifyWorld('This Gym challenge is already completed.');}
 if(leaderGym&&!gymRequirements(leaderGym).ready)return notifyWorld(gymRequirements(leaderGym).reason);
 if(gymBattle&&!gymBattle.leader&&s.defeated?.[id])return notifyWorld('You have already defeated this Gym trainer.');
 if(gymBattle&&(hoshinoActive()?currentHoshinoGym()!==gymBattle.gym:s.area!==gymBattle.gym.room))return notifyWorld('Visit the Gym to challenge its trainers.');
 if(gymBattle&&GYM_CHALLENGES.some(g=>g.number<gymBattle.gym.number&&!gymEarned(g)))return notifyWorld('Earn the previous regional badges first.');
 if(firstAlive()<0)return blackout();
 const expansion=EXPANSION_TRAINERS[id];
 const area=gymBattle?.gym.town||expansion?.area||(id.startsWith('rt')?({rt1:'route1',rt2:'route2',rt3:'route3'}[id]||'route2'):'garden');
 const used=new Set();
 const make=(t,l)=>trainerSpecies(t,l,area,id,used.size,used);
 let enemies,name,award,kind='trainer';
 if(gymBattle){const t=gymBattle.trainer;if(hoshinoActive()&&t.team.some(member=>member.speciesId&&!speciesRegistry.has(member.speciesId)))return notifyWorld('Gym roster data is unavailable.');enemies=t.team.map((member,i)=>member.speciesId?critter(member.speciesId,member.level):make(member.type,member.level));name=t.name;award=t.award||0;}
 else if(expansion){const up=s.defeated[id]?2:0;enemies=expansion.levels.map((l,i)=>make(expansion.types[i%expansion.types.length],l+up));name=expansion.name;award=expansion.award;}
 else if(id==='tutorial'){enemies=[rivalPartnerAtLevel(5)];name='Childhood Rival';award=0;kind='tutorial'}
 else if(id==='rival'){enemies=[rivalPartnerAtLevel(12),make('Fighting',10),make('Flying',14)];name='Childhood Rival';award=65}
 else if(id==='quest-garden'){if(s.sideQuests?.['garden-challenge']?.status!=='active'||s.sideQuests['garden-challenge'].won)return;enemies=[make('Grass',10),make('Water',11)];name='Garden Caretaker';award=0}
 else if(id==='leader'){enemies=[make('Grass',13),make('Grass',15),make('Grass',16),make('Grass',18)];name='Grass Gym Leader';award=180}
 else if(id.startsWith('rt')){const n=Number(id.slice(2)),up=s.defeated[id]?2:0;enemies=n===1?[make('Flying',4+up)]:n===2?[make('Flying',7+up),make('Grass',7+up)]:[make('Rock',10+up),make('Electric',11+up)];name='Route Trainer '+n;award=20+n*15}
 else {const n=Number(id.slice(1));enemies=[make('Grass',8+n),make(n===2?'Venom':'Grass',9+n)];name='Garden Trainer '+n;award=35+n*10}
 if(hoshinoActive()&&canonicalGym)name=hoshinoRuntime.population.actors().find(n=>n.id===id)?.name||name;
 startBattle({kind,enemies,name,award,id},name+' challenges you!')
}

// Battle Phase 2: each side takes a complete team turn. Trainer doubles are
// two active Critters per side; wild, tutorial, rival, and first gym stay 1v1.
// Snapshot the battlefield's actual overworld context before opening the modal.
const BATTLE_AREAS=['village','route1','town','route2','forest','route3','cave','garden','gym','lab','home','neighbor'];
const BATTLE_AREA_LABELS={village:'Hinode Village',route1:'Rice Fields',town:'Komorebi Town',route2:'Bamboo Trail',forest:'Hidden Forest',route3:'Mountain Foothills',cave:'Mountain Cave',garden:'Garden Town',gym:'Grass Gym',lab:'Research Laboratory',home:'Player Home',neighbor:'Hinode Village Home'};
function battleEnvironment(){
 if(hoshinoActive()){
  const gym=currentHoshinoGym();if(gym)return {area:gym.room,terrain:'field',phase:worldPhase()};
  const nav=hoshinoRuntime.nav,p=nav.position(),t=nav.tile(p.x,p.y),kind=typeof t==='string'?t:t?.overlay||t?.terrain;
  const area=({forest:'forest',rice:'route1',water:'coastRoute',mountain:'route3',rock:'route3',cavefloor:'cave',cavewall:'cave',snow:'snowRoute',volcanic:'volcanicRoute',swamp:'marshRoute',desert:'canyonRoute'})[kind]||'route1';
  return {area,terrain:kind==='water'?'water':kind==='rice'?'rice':kind==='rock'||kind==='cavefloor'?'stone':'field',phase:worldPhase()};
 }
 const sourceArea=s.area==='eclipseHQ'?'lab':s.area==='championshipHall'?'gym':TOWN_ROOMS[s.area]?.kind==='gym'?TOWN_ROOMS[s.area].parent:SECRET_AREAS[s.area]?.parent||s.area;
 const area=BATTLE_AREAS.includes(sourceArea)||REGIONAL_EXPANSION[sourceArea]?sourceArea:'route1';
 const tile=tiles?.[s.y]?.[s.x];
 const terrain=tile===T.rice?'rice':tile===T.tall?'grass':tile===T.stone?'stone':tile===T.flower?'flowers':tile===T.path?'path':tile===T.water?'water':'field';
 return {area,terrain,phase:worldPhase()};
}
function startBattle(data,msg){
 if(worldTransitionBusy)return;
 if(firstAlive()<0){if(s.party.some(p=>!isEgg(p)))return blackout();return notifyWorld('You need a battle-capable Critter in your party.');}
 fadeWorldChange(()=>beginBattleAfterFade(data,msg));
}
// Phase 16.13 — deterministic trainer preparation, never applied to wild
// or legendary catches. EVs are distributed across three relevant stats.
const OPPONENT_TRAINING_PROFILES=Object.freeze({
 tutorial:{iv:10,ev:0},route:{iv:12,ev:0},gym:{iv:15,ev:48},
 leader:{iv:17,ev:84},rival:{iv:17,ev:72},eclipse:{iv:18,ev:96},
 paragon:{iv:22,ev:144},champion:{iv:24,ev:180}
});
function opponentTrainingProfile(data,level){
 if(data.kind==='wild')return null;
 if(data.kind==='tutorial')return OPPONENT_TRAINING_PROFILES.tutorial;
 const id=data.id||'';
 const gym=GYM_CHALLENGES.find(g=>g.leaderId===id||g.trainerIds.includes(id));
 const kind=data.champion||data.postgameRival?'champion':data.paragon?'paragon':
  data.eclipseHQ||data.eclipseOperation?'eclipse':gym?(gym.leaderId===id?'leader':'gym'):
  data.rivalJourney||id==='rival'?'rival':'route';
 const profile=OPPONENT_TRAINING_PROFILES[kind];
 // Route teams gain modest training later in the journey; boss budgets
 // scale up gradually rather than fully training the first Gym.
 const factor=Math.min(1,Math.max(0,(level-5)/45));
 return {iv:profile.iv,ev:kind==='route'?Math.floor(Math.max(0,level-15)*1.2):Math.floor(profile.ev*factor)};
}
// Phase 21: opponents choose legal moves from their existing species learnset.
function trainerDifficulty(data,level){
 if(data.kind!=='trainer')return 0;
 if(data.champion||data.paragon||data.postgameRival||data.eclipseHQ)return 3;
 if(data.eclipseOperation||data.rivalJourney||level>=35)return 2;
 return level>=18?1:0;
}
function trainerAttackQuality(m,types){
 let score=m.power*(m.accuracy??100)/100*(types.includes(m.type)?1.5:1);
 if(m.fixedDamage)score=35;
 if(m.multiHit)score*=averageHitCount(m);
 if(m.chargeState||m.solarCharge||m.effect?.id==='recharge')score*=.6;
 if(m.effect?.id==='recoil')score*=.85;
 if(m.priority>0)score+=8;
 if(m.spread==='opponents')score+=5;
 if(m.onHit?.id==='drain')score+=8;
 return score;
}
function trainerUtilityQuality(m){
 return ({heal:25,screen:24,entry_hazard:17,bind:15,team_buff:16,team_cure:17,reset_stages:15,cure_status:15,ailment:17,stat_bundle:19,raise_stat:13,lower_stat:10,terrain:10,weather:9,guard:5,team_guard:8}[m.effect?.id]||0)*(m.accuracy??100)/100;
}
function strategicTrainerLoadout(p,data){
 const spec=speciesFor(p),tier=trainerDifficulty(data,p.level);
 if(!tier||!spec||opponentLoadouts.has(p))return null;
 const types=spec.types||[p.type],role=spec.role;
 const legal=registeredLearnset(spec).filter(q=>q.level<=p.level&&moveAllowedFor(p,validMove(q.moveId))).map(q=>validMove(q.moveId));
 const unique=[...new Map(legal.map(m=>[m.id,m])).values()];
 const attacks=unique.filter(m=>m.target==='enemy'&&m.category!=='status'&&m.power>0).sort((a,b)=>trainerAttackQuality(b,types)-trainerAttackQuality(a,types)||a.id.localeCompare(b.id));
 const utility=unique.filter(m=>m.category==='status'&&trainerUtilityQuality(m)>0).sort((a,b)=>trainerUtilityQuality(b)-trainerUtilityQuality(a)||a.id.localeCompare(b.id));
 const selected=[],add=m=>{if(m&&!selected.includes(m.id)&&selected.length<4)selected.push(m.id)};
 add(unique.find(m=>m.id===spec.signatureMoveId&&m.signature));
 for(const type of types)add(attacks.find(m=>m.type===type));
 add(attacks[0]);
 if(tier>=2||role==='support'||role==='defender')add(utility[0]);
 const represented=new Set(selected.map(id=>validMove(id)?.type));
 add(attacks.find(m=>!represented.has(m.type)));
 for(const m of [...attacks,...utility])add(m);
 return selected.length&&attacks.length?selected:null;
}
function prepareTrainerLoadout(p,data){
 const ids=strategicTrainerLoadout(p,data);
 if(ids){opponentLoadouts.set(p,ids);normalizeMoves(p);refillMovePP(p);}
 return p;
}
function prepareOpponentTraining(p,data){
 const profile=opponentTrainingProfile(data,p.level);
 if(!profile)return p;
 p.nature='hardy';
 p.individualValues=Object.fromEntries(COMBAT_STAT_NAMES.map(key=>[key,profile.iv]));
 const attacks=(p.moves||[]).map(id=>validMove(id)).filter(m=>m?.power>0);
 const physical=attacks.filter(m=>m.category==='physical').length,special=attacks.filter(m=>m.category==='special').length;
 const offense=physical>=special?'attack':'specialAttack';
 const role=speciesFor(p)?.role;
 const keys=role==='defender'?['hp','defense','specialDefense']:role==='support'?['hp','specialDefense','speed']:[offense,'hp','speed'];
 const allocation=Math.floor(profile.ev/3),extra=profile.ev%3;
 p.effortValues=effortValuesFor({effortValues:Object.fromEntries(keys.map((key,i)=>[key,allocation+(i<extra?1:0)]))});
 if(STAT_FORMULA_VERSION===2){p.maxHp=combatStat(p,'hp');p.hp=p.maxHp;}
 return p;
}
function prepareTrainerEquipment(data){
 if(data.kind!=='trainer'||!(data.champion||data.paragon||data.postgameRival||data.eclipseHQ))return;
 // Two late-boss items maximum, never granted to wild encounters or saves.
 let count=0;
 for(const p of data.enemies||[]){
  if(count>=2)break;if(p.heldItem||p.level<35)continue;
  const role=speciesFor(p)?.role;
  p.heldItem=role==='support'?'Clearseed':role==='defender'?'Ward Lattice':count===0?'Force Lattice':'Mend Pellet';count++;
 }
}
function beginBattleAfterFade(data,msg){
 const doubles=data.kind==='trainer'&&(['rt2','rt3'].includes(data.id)||EXPANSION_TRAINERS[data.id]?.doubles)&&s.party.filter(p=>!isEgg(p)&&p.hp>0).length>=2&&data.enemies.length>=2;
 const allySlots=s.party.map((p,i)=>!isEgg(p)&&p.hp>0?i:-1).filter(i=>i>=0).slice(0,doubles?2:1);
 data.enemies.forEach(p=>{normalizeMoves(refreshSpeciesMetadata(p));prepareTrainerLoadout(p,data);prepareOpponentTraining(p,data);noteCritterSeen(p)});
 prepareTrainerEquipment(data);
 if(data.kind==='wild'&&s.area==='route1')noteOpeningEvent('firstEncounter');
 save();
 battle={...data,mode:doubles?2:1,allySlots,enemySlots:data.enemies.map((p,i)=>i).slice(0,doubles?2:1),
  nextEnemy:doubles?2:1,startedAtNight:worldHour()>=20||worldHour()<5,faintRecorded:[],nightWinEligible:allySlots.filter(i=>s.party[i]?.speciesId==='cr-137-strikeling'),participants:[...allySlots],effortParticipants:Object.fromEntries(data.enemies.slice(0,doubles?2:1).map((_,i)=>[i,[...allySlots]])),rewardedEnemyIndices:[],pending:[],acting:0,turn:1,phase:'choose',lastTurnLog:[],
  guards:{},focus:{},statStages:{ally:{},enemy:{}},volatileStatuses:{ally:{},enemy:{}},charges:{ally:{},enemy:{}},weather:null,acted:{ally:{},enemy:{}},feedback:msg,impact:'',criticalSide:'',lastTarget:null,uiMenu:'root',environment:battleEnvironment()};
 const weatherLog=[];initializeBattleWeather(weatherLog);renderBattle([msg,...weatherLog].join(' '));
}
function itemQty(name){return s.inventory[name]||0}
function activeAllies(){return battle.allySlots.filter(i=>s.party[i]&&s.party[i].hp>0)}
function activeEnemies(){return battle.enemySlots.filter(i=>battle.enemies[i]&&battle.enemies[i].hp>0)}
function activeEnemyDefault(){return activeEnemies()[0]}
function registerEffortParticipants(foe,allies){
 battle.effortParticipants=battle.effortParticipants||{};
 const participants=battle.effortParticipants[foe]||(battle.effortParticipants[foe]=[]);
 for(const i of allies)if(!participants.includes(i))participants.push(i);
}
function claimParticipant(i){
 if(!battle.participants.includes(i))battle.participants.push(i);
 if(s.party[i]?.speciesId==='cr-137-strikeling'){battle.nightWinEligible ||= [];if(!battle.nightWinEligible.includes(i))battle.nightWinEligible.push(i);}
 for(const foe of activeEnemies())registerEffortParticipants(foe,[i]);
}
function hpCard(p,side,active=false){
 if(!p)return '';
 const pct=Math.max(0,Math.round(100*p.hp/Math.max(1,p.maxHp))),low=pct<=25;
 return '<div class="combatCard '+side+(active?' active':'')+(p.hp<=0?' fainted':'')+'">'
  +'<div class="combatCardHead"><strong>'+escapeHtml(p.name||p.type)+critterGenderLabel(p)+'</strong><small>Lv '+p.level+'</small></div>'+critterTypeLabels(p)
  +'<div class="health"><div class="'+(low?'low':'')+'" style="width:'+pct+'%"></div></div>'
  +'<div class="combatCardFoot">HP '+p.hp+'/'+p.maxHp+(p.hp===0?' · Fainted':'')+critterStatusLabels(p,side)+'</div></div>';
}
// Only approved starter species have rear battle artwork. Keep Index and enemy fronts unchanged.
const STARTER_REAR_BATTLE_SPRITES=Object.freeze({
 'cr-001-starter-water-1':'water-starter-stage-1-back.png',
 'cr-002-starter-water-2':'water-starter-stage-2-back.png',
 'cr-003-starter-water-3':'water-starter-stage-3-back.png',
 'cr-004-starter-rock-1':'rock-starter-stage-1-back.png',
 'cr-005-starter-rock-2':'rock-starter-stage-2-back.png',
 'cr-006-starter-rock-3':'rock-starter-stage-3-back.png',
 'cr-007-starter-electric-1':'electric-starter-stage-1-back.png',
 'cr-008-starter-electric-2':'electric-starter-stage-2-back.png',
 'cr-009-starter-electric-3':'electric-starter-stage-3-back.png'
});
function battleFigureArtwork(p,side){
 const rearFile=side==='ally'?STARTER_REAR_BATTLE_SPRITES[p?.speciesId]:null;
 if(rearFile){
  const path='assets/critters/battle-backs/starters/'+rearFile;
  const fallback=critterSpritePath(p);
  // If a cached deployment does not yet have its rear asset, retain the approved front sprite.
  return '<img class="combatSprite combatSpriteRear" src="'+path+'" alt="'+escapeHtml(p.name||speciesFor(p)?.name||'Critter')+' (rear view)" decoding="async"'+
   (fallback?' onerror="this.onerror=null;this.src=\''+fallback+'\'";':'')+'>';
 }

 const art=speciesFor(p)?.art;
 const variant=p?.gender&&art?.genderVariants?.[p.gender];
 const rearPath=side==='ally'&&completeCritterArt(art)?(variant?.rearSpritePath||art.rearSpritePath):null;
 if(typeof rearPath==='string'&&rearPath.startsWith('assets/critters/')&&rearPath.endsWith('.png')&&!rearPath.includes('..')){
  const fallback=critterSpritePath(p);
  return '<img class="combatSprite combatSpriteRear" src="'+escapeHtml(rearPath)+'" alt="'+escapeHtml(p.name||speciesFor(p)?.name||'Critter')+' (rear view)" decoding="async"'+
   (fallback?' onerror="this.onerror=null;this.src=&quot;'+fallback+'&quot;"':'')+'>';
 }
 return critterSpriteTag(p,'combatSprite')||'<span class="combatSymbol">'+(symbols[p.type]||'✦')+'</span>';
}
function sceneFigure(p,side,i){
 if(!p)return '';
 const fx=battle.lastVfx,attacking=fx?.side===side&&fx.actorIndex===i,receiving=fx?.targetSide===side&&fx.targetIndex===i&&!fx.missed;
 if(p.hp<=0&&!receiving)return '';
 return '<div class="combatFigure '+side+(attacking?' actingFx':'')+(receiving?' receivingFx':'')+(p.hp<=0?' faintFx':'')+' '+(battle.impact===side&&battle.lastTarget===i?'hit':'')+'" aria-label="'+escapeHtml(p.name||p.type)+'">'
  +battleFigureArtwork(p,side)+(receiving?'<span class="targetImpact" aria-hidden="true"></span>':'')+'</div>';
}
function battleVisual(){
 const fx=battle?.lastVfx;
 if(!fx)return '';
 const safeType=String(fx.type||'Typeless').replace(/[^a-zA-Z]/g,'');
 const direction=fx.side==='enemy'?'reverse':'forward';
 const typeClass='vfx-'+safeType.toLowerCase()+' fx-'+(fx.category==='physical'?'physical':fx.category==='status'?'status':'special')+(fx.targetSide===fx.side?' fx-support':'');
 return '<div class="battleVfx '+typeClass+' '+direction+(fx.missed?' missed':'')+'" aria-hidden="true">'
  +'<span class="battleVfxBeam"></span><span class="battleVfxCore"></span><span class="battleVfxBurst"></span>'
  +'<span class="battleVfxParticles"></span><span class="battleVfxLabel">'+escapeHtml(fx.name||'Attack')+'</span></div>';
}
// Eight approved, creature-free cinematic backgrounds, selected by saved area.
const BATTLE_SCENE_ART={
 village:'rice',route1:'rice',route2:'bamboo',forest:'hidden-forest',
 route3:'foothills',cave:'cave',town:'town',garden:'town',
 gym:'gym',lab:'laboratory'
};
function battleEnvironmentClass(env=battle?.environment||{area:'route1',terrain:'field',phase:'Day'}){
 const art=env.terrain==='water'?null:BATTLE_SCENE_ART[env.area];
 return 'arena-'+env.area+' terrain-'+env.terrain+' phase-'+env.phase.toLowerCase()
  +(art?' scene-image scene-'+art:'')+(typeof REGIONAL_EXPANSION!=='undefined'&&REGIONAL_EXPANSION[env.area]?' biome-'+REGIONAL_EXPANSION[env.area].biome:'');
}
function battleHeader(moveOverlay=''){
 const ally=battle.allySlots.map((i,slot)=>hpCard(s.party[i],'ally',battle.phase==='choose'&&slot===battle.acting)).join('');
 const foe=battle.enemySlots.map(i=>hpCard(battle.enemies[i],'enemy')).join('');
 const their=battle.enemySlots.map(i=>sceneFigure(battle.enemies[i],'enemy',i)).join('');
 const ours=battle.allySlots.map(i=>sceneFigure(s.party[i],'ally',i)).join('');
 const scene=battle.environment||{area:'route1',phase:'Day'};
 const fieldInfo=['ally','enemy'].map(side=>{const f=battle.sideFields?.[side]||{},parts=[];for(const category of ['physical','special'])if(f.screens?.[category]>0)parts.push(category+' barrier '+f.screens[category]+'t');if(f.ridges)parts.push('ridges '+f.ridges+'/3');return parts.length?(side==='ally'?'Your field: ':'Opponent field: ')+parts.join(' · '):'';}).filter(Boolean).join(' | ');
 return '<div class="combatTop"><span>'+(battle.mode===2?'2v2 TRAINER BATTLE':'1v1 BATTLE')+' · '+escapeHtml(battle.paragon?'Championship Hall':BATTLE_AREA_LABELS[scene.area]||REGIONAL_EXPANSION[scene.area]?.name||'Wildlands')+'</span><span>TEAM TURN '+battle.turn+(battle.weather?' · '+BATTLE_WEATHER_NAMES[battle.weather.kind]+(effectiveBattleWeather()?'':' (suppressed)')+(battle.weather.turns===null?'':' '+battle.weather.turns+'t'):'')+'</span></div>'
  +(fieldInfo?'<div class="classicFootnote" role="status">'+escapeHtml(fieldInfo)+'</div>':'')
  +'<div class="combatRoster"><div><div class="rosterTitle">'+battleTrainerPortrait(battle.id)+'OPPONENT TEAM</div>'+foe+'</div></div>'
  +'<div class="combatArena '+battleEnvironmentClass()+(battle.mode===2?' arena-doubles':'')+'"><div class="battleScenery" aria-hidden="true"><span class="sceneryCloud cloudA"></span><span class="sceneryCloud cloudB"></span><span class="sceneryTree treeA"></span><span class="sceneryTree treeB"></span><span class="sceneryTree treeC"></span><span class="sceneDetail detailA"></span><span class="sceneDetail detailB"></span><span class="sceneStructure"></span></div><div class="combatSide enemies">'+their+'</div><div class="combatSide allies">'+ours+'</div>'+battleVisual()+moveOverlay+'</div>'
  +'<div class="combatAllyStatus" aria-label="Your active Critter health">'+ally+'</div>';
}

// Battle dialogue uses fast typewriter text. The first tap completes the line;
// subsequent taps advance only once the current attack effect has finished.
let combatNarratorState=null,combatNarratorTick=null,combatNarratorDelay=null;
function clearCombatNarrator(){
 if(combatNarratorTick!==null){clearInterval(combatNarratorTick);combatNarratorTick=null;}
 if(combatNarratorDelay!==null){clearTimeout(combatNarratorDelay);combatNarratorDelay=null;}
 combatNarratorState=null;
}
function attachCombatNarrator(){
 const el=document.querySelector?.('#shade .combatMessage');
 if(!el)return;
 clearCombatNarrator();
 const full=String(battle?.feedback||'Choose an action.');
 const state={text:full,shown:0,ready:true,advance:null,typed:false};
 combatNarratorState=state;
 el.textContent='';
 el.setAttribute('role','button');
 el.setAttribute('tabindex','0');
 el.setAttribute('aria-label','Battle narrator. Tap to finish typing or skip ahead.');
 const advance=()=>{
  if(combatNarratorState!==state||!state.typed||!state.ready||!state.advance)return;
  if(combatNarratorDelay!==null){clearTimeout(combatNarratorDelay);combatNarratorDelay=null;}
  const cb=state.advance;state.advance=null;cb();
 };
 const scheduleAdvance=()=>{
  if(combatNarratorState!==state||!state.typed||!state.advance||combatNarratorDelay!==null)return;
  combatNarratorDelay=setTimeout(()=>{
   combatNarratorDelay=null;
   if(combatNarratorState!==state||!state.advance)return;
   if(state.ready)advance();
   else scheduleAdvance(); // Never cut a move animation short.
  },1000);
 };
 state.scheduleAdvance=scheduleAdvance;
 const finish=()=>{
  if(combatNarratorState!==state)return;
  state.shown=full.length;state.typed=true;el.textContent=full;
  if(combatNarratorTick!==null){clearInterval(combatNarratorTick);combatNarratorTick=null;}
  scheduleAdvance();
 };
 el.onclick=()=>{
  if(combatNarratorState!==state)return;
  if(!state.typed)finish();
  else advance(); // Optional manual skip; battles also progress on their own.
 };
 el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick();}};
 if(!full){finish();return;}
 combatNarratorTick=setInterval(()=>{
  if(combatNarratorState!==state){clearInterval(combatNarratorTick);combatNarratorTick=null;return;}
  state.shown=Math.min(full.length,state.shown+2);
  el.textContent=full.slice(0,state.shown);
  if(state.shown===full.length)finish();
 },18);
}
function narrateCombatLine(text,moveEffect=null){
 if(!battle)return Promise.resolve();
 battle.feedback=text;
 // The move's VFX is inserted only for its own narration, never repeated
 // by subsequent HP/effectiveness lines or later menu interactions.
 battle.lastVfx=moveEffect;
 if(!moveEffect){battle.impact='';battle.lastTarget=null;}
 renderBattle();
 return new Promise(resolve=>{
  const state=combatNarratorState;
  if(!state){resolve();return;}
  state.ready=!moveEffect;
  state.advance=resolve;
  // Narration auto-advances one second after typing completes.
  // A move must also finish its attack animation before advancing.
  state.scheduleAdvance();
  if(moveEffect){
   setTimeout(()=>{if(combatNarratorState===state)state.ready=true;},820);
  }
 });
}
async function narrateCombatEvents(entries,moveEffect){
 const owner=battle;
 for(let n=0;n<entries.length;n++){
  if(!battle||battle!==owner)return;
  // A move's attack animation runs with its "uses" announcement.
  const line=entries[n];
  const moveAnnouncement=/\suses\s.+\.$/.test(line)||/\sused\s.+\.$/.test(line);
  await narrateCombatLine(line,moveEffect&&moveAnnouncement?moveEffect:null);
  if(!battle||battle!==owner)return;
 }
 if(battle===owner&&battle){battle.lastVfx=null;battle.impact='';battle.lastTarget=null;}
}

function battleMessage(msg){return '<div class="combatMessage" role="status">'+escapeHtml(msg||battle.feedback||'Choose your actions.')+'</div>'}
function battleMainActions(mode){
 return '<div class="classicMenu classicMainMenu">'
  +'<button class="btn classicBattle" id="menuBattle" aria-pressed="'+(mode==='battle')+'">Attack</button>'
  +'<button class="btn classicIndex" id="menuUse">Use</button>'
  +'<button class="btn classicCritters" id="menuCritters">Critters</button>'
  +'<button class="btn classicEscape" id="menuEscape" '+(battle.kind!=='wild'?'disabled title="Cannot escape a trainer battle"':'')+'>Escape</button></div>'
  +(battle.kind!=='wild'?'<p class="classicFootnote">Escape is unavailable against trainers.</p>':'');
}
function renderBattle(message){
 if(!battle)return;
 if(typeof message==='string')battle.feedback=message;
 const i=battle.allySlots[battle.acting],actor=s.party[i];
 const targets=activeEnemies();
 const queued=battle.pending.map(q=>{
  const p=s.party[q.actor];return (p?.name||p?.type||'Critter')+' → '+(q.kind==='move'?getMove(p,q.moveId).name:q.kind);
 }).join(' · ');
 const mode=battle.uiMenu||'root';
 let actions='',moveOverlay='',noUsableMoves=false;
 if(battle.phase==='choose'&&actor&&actor.hp>0){
  normalizeMoves(actor);
  const allMoves=actor.moves.filter(id=>validMove(id));
  noUsableMoves=!allMoves.some(id=>(actor.movePP[id]||0)>0);
  if(chargedMove('ally',i)){
   actions='<div class="classicMenu"><button class="btn primary" id="releaseChargedMove">Release '+escapeHtml(validMove(chargedMove('ally',i).moveId)?.name||'charged move')+'</button></div>';
  }else if(mode==='battle'){
   const moveButtons=allMoves.flatMap(id=>{
    const m=getMove(actor,id),remaining=actor.movePP[id]||0;
    const targetsForMove=m.target==='enemy'?(m.spread?targets.slice(0,1):targets):
     m.target==='ally'?activeAllies():[i];
    const choices=targetsForMove.length?targetsForMove:(m.target==='ally'?[i]:m.target==='enemy'?[]:[i]);
    return choices.map(target=>{
     const who=m.spread==='all_others'?'All others (incl. ally)':m.spread==='opponents'?'All opponents':m.target==='enemy'?(battle.enemies[target]?.name||battle.enemies[target]?.type):m.target==='ally'?(s.party[target]?.name||s.party[target]?.type):'';
     const type=String(m.type||'Typeless').toLowerCase().replace(/[^a-z]/g,'');
     return '<button class="btn combatAttack battleMove type-'+type+'" data-use-move="'+escapeHtml(id)+'" data-move-target="'+target+'" '
      +(remaining===0?'disabled':'')+' title="'+escapeHtml(m.description||'')+'">'
      +'<span class="moveName">'+escapeHtml(m.name)+'</span>'
      +'<span class="moveMeta">'+escapeHtml(m.type)+' · '+escapeHtml(damageCategory(m)||m.category)+' · '+remaining+'/'+m.pp+' PP'+(who?' · '+escapeHtml(who):'')+'</span></button>';
    });
   }).join('')+(noUsableMoves?'<button class="btn combatAttack battleMove type-typeless" data-use-move="opening-flick" data-move-target="'+(targets[0]??i)+'"><span class="moveName">Last Resort</span><span class="moveMeta">No PP needed</span></button>':'');
   moveOverlay='<div class="battleMovesAround" role="group" aria-label="Moves for '+escapeHtml(actor.name||actor.type)+'">'+moveButtons+'</div>';
   // Attack reveals move choices around the Critter, without a secondary popup.
   // Keep the four commands visible so Attack can toggle the moves closed.
   actions=battleMainActions('battle');
  }else if(mode==='index'){
   actions='<div class="classicMenu classicIndexMenu"><button class="btn" id="indexSwitch">Switch Critter</button>'
     +'<button class="btn" id="indexItem">▣ Use Item</button>'
     +beamBattleButton('indexCapture')
     +'<button class="btn" id="battleBack">Back</button></div>';
  }else if(mode==='items'){
   actions='<div class="classicMenu classicItemsMenu">'
     +'<button class="btn" id="potion" '+(!itemQty('Potion')?'disabled':'')+'>Potion · '+itemQty('Potion')+'</button>'
     +'<button class="btn" id="revive" '+(!itemQty('Revive')||!s.party.some(q=>q.hp===0)?'disabled':'')+'>Revive · '+itemQty('Revive')+'</button>'
     +'<button class="btn" id="battleBack">Back</button></div>';
  }else{
   actions=battleMainActions('root');
  }
 }
 open(battle.kind==='wild'?'Wild Encounter':battle.name,battleHeader(moveOverlay)+battleMessage(battle.feedback)
  +(queued?'<div class="combatQueue"><b>Queued:</b> '+escapeHtml(queued)+'</div>':'')
  +actions+(battle.phase==='choose'&&battle.pending.length?'<button class="btn" id="undoBattleAction">Undo previous action</button>':'')+recentBattleLog()+earlyBattleTip());
 // A resolved move should animate exactly once. Keep the current DOM's effect,
 // but do not reinsert it on every later Battle/Index/Back menu redraw.
 battle.lastVfx=null;
 battle.impact='';
 battle.lastTarget=null;
 $('close').hidden=true;
 attachCombatNarrator();
 if(battle.phase!=='choose')return;
 const undo=$('undoBattleAction');if(undo)undo.onclick=()=>{battle.pending.pop();battle.acting=Math.max(0,battle.acting-1);battle.uiMenu='root';renderBattle('Previous action removed. Choose again.')};
 const release=$('releaseChargedMove');if(release)release.onclick=()=>{const charge=chargedMove('ally',i);if(charge)queueBattleAction({kind:'move',moveId:charge.moveId,target:activeEnemies().includes(charge.target)?charge.target:activeEnemies()[0]})};
 const menuTo=(next)=>{battle.uiMenu=next;renderBattle()};
 if($('menuBattle'))$('menuBattle').onclick=()=>{
  const next=mode==='battle'?'root':'battle';
  battle.uiMenu=next;
  renderBattle(next==='battle'?'Choose a move…':'Choose an action.');
 };
 if($('menuUse'))$('menuUse').onclick=()=>openBattleIndex('items');
 if($('menuCritters'))$('menuCritters').onclick=()=>openBattleIndex('clock');
 if($('menuEscape'))$('menuEscape').onclick=attemptWildEscape;
 if($('battleBack'))$('battleBack').onclick=()=>menuTo(mode==='items'?'index':'root');
 document.querySelectorAll('[data-use-move]').forEach(el=>el.onclick=()=>{
  const moveId=el.dataset.useMove,target=Number(el.dataset.moveTarget);
  if(!validMove(moveId)||((actor.movePP[moveId]||0)<1&&!(moveId==='opening-flick'&&noUsableMoves)))return;
  queueBattleAction({kind:'move',moveId,target});
 });
 if($('indexSwitch'))$('indexSwitch').onclick=selectPoke;
 if($('indexItem'))$('indexItem').onclick=()=>menuTo('items');
 if($('indexCapture'))$('indexCapture').onclick=()=>{if(battle.kind==='wild')queueBattleAction({kind:'capture'})};
 if($('potion'))$('potion').onclick=()=>{if(itemQty('Potion'))queueBattleAction({kind:'potion',target:i})};
 if($('revive'))$('revive').onclick=()=>{if(itemQty('Revive')&&s.party.some(q=>q.hp===0))selectRevive()};
}

// Escape is a synchronous world transition, not a narrated combat action.
function finishWildEscape(){
 if(!battle||battle.kind!=='wild')return false;
 battle=null;modal=false;
 clearCombatNarrator();clearWorldNarrator();
 clearTimeout(worldFadeTimer);worldFadeTimer=null;worldTransitionBusy=false;doorTransition=null;
 $('worldFade')?.classList.remove('active');
 $('shade').classList.remove('show');
 $('modalBody').innerHTML='';$('close').hidden=false;
 releaseMovement();atmospherePreviousFrame=0;canvasSizeDirty=true;
 save();notifyWorld('You escaped safely.');
 return true;
}
function attemptWildEscape(){
 if(!battle||battle.kind!=='wild'||battle.phase!=='choose')return false;
 const actor=battle.allySlots[battle.acting];if(activeBinding('ally',actor)){renderBattle('Your Critter is bound and cannot escape.');return false;}
 if(chargedMove('ally',actor)){renderBattle('Release the charged move first.');return false;}
 if(Math.random()<.82)return finishWildEscape();
 queueBattleAction({kind:'failedEscape'});return false;
}
function queueBattleAction(action){
 if(action.kind==='run')return attemptWildEscape();
 if(!battle||battle.phase!=='choose')return;
 const actor=battle.allySlots[battle.acting];
 if(actor==null||!s.party[actor]||s.party[actor].hp<=0)return;
 const charge=chargedMove('ally',actor);if(charge)action={kind:'move',moveId:charge.moveId,target:activeEnemies().includes(charge.target)?charge.target:activeEnemies()[0]};
 if(action.kind==='capture'&&!canFireBeam())return;
 if(action.kind==='move'){
  const pp=s.party[actor].movePP||{};
  const hasMoves=(s.party[actor].moves||[]).some(id=>(pp[id]||0)>0);
  const chosen=validMove(action.moveId);
   if(!chosen||!moveAllowedFor(s.party[actor],chosen)||(!charge&&(pp[action.moveId]||0)<=0&&(action.moveId!=='opening-flick'||hasMoves)))return;
   if(chosen.spread)action={...action,target:activeEnemies()[0]};
   if(chosen.target==='enemy'&&!activeEnemies().includes(action.target))return;
   if(chosen.target==='ally'&&action.target!==actor&&!activeAllies().includes(action.target))return;
 }
 if(action.kind==='switch'){
   if(activeBinding('ally',actor))return renderBattle('Your Critter is bound and cannot switch.');
   if(!Number.isInteger(action.target)||!s.party[action.target]||s.party[action.target].hp<=0
    ||battle.allySlots.includes(action.target)
    ||battle.pending.some(q=>q.kind==='switch'&&q.target===action.target))return;
  }
  if(action.kind==='revive'&&(!Number.isInteger(action.target)||s.party[action.target]?.hp!==0||battle.pending.some(q=>q.kind==='revive'&&q.target===action.target)))return;
  if(action.kind==='statusRemedy'&&(!Number.isInteger(action.target)||!battleRemedyTargets(action.item).some(q=>q.i===action.target)))return;
  const itemFor=battleItemName(action);
  if(itemFor&&battle.pending.filter(q=>battleItemName(q)===itemFor).length>=itemQty(itemFor))return renderBattle('All available '+itemFor+' items are already queued. Choose another action.');
  if(action.kind==='ppPotion'){
   const p=s.party[actor],move=validMove(action.moveId);
   if(!itemQty('PP Potion')||action.target!==actor||!move||!p.moves.includes(action.moveId)
     ||(p.movePP?.[action.moveId]??move.pp)>=move.pp)return;
  }
  battle.pending.push({...action,actor});
 battle.indexOpen=false;
 battle.ppPicker=false;
 battle.uiMenu='root';
 battle.acting++;
 if(battle.acting<activeAllies().length){
  renderBattle(s.party[actor].type+' is ready. Choose the next Critter’s move.');
 }else resolveTeamTurn();
}
function selectPoke(){
 if(!battle||battle.phase!=='choose')return;
 const candidates=s.party.map((p,i)=>({p,i})).filter(({p,i})=>p.hp>0&&!battle.allySlots.includes(i)&&!battle.pending.some(q=>q.kind==='switch'&&q.target===i));
 const html=candidates.map(({p,i})=>'<button class="btn" data-poke="'+i+'">'+(symbols[p.type]||'◇')+' '+p.type+' Lv'+p.level+' · HP '+p.hp+'/'+p.maxHp+'</button>').join('');
 if(!html){battle.uiMenu='index';renderBattle('No available bench Critter to switch into.');return}
 open(battle.name,battleHeader()+battleMessage('Choose a healthy reserve Critter.')+'<div class="options classicSelector">'+html+'<button class="btn" id="cancelSelection">Back to Index</button></div>');
 $('close').hidden=true;
 document.querySelectorAll('[data-poke]').forEach(el=>el.onclick=()=>queueBattleAction({kind:'switch',target:Number(el.dataset.poke)}));
 $('cancelSelection').onclick=()=>{battle.uiMenu='index';renderBattle('Choose an action.')};
}
function selectRevive(){
 if(!battle||battle.phase!=='choose')return;
 const html=s.party.map((p,i)=>p.hp===0?'<button class="btn" data-revive="'+i+'">'+escapeHtml(p.type)+' · Lv '+p.level+'</button>':'').join('');
 if(battle.indexOpen){
  open('Critter Index · Revive','<div class="watchShell battleIndexShell"><div class="watchSectionTitle">Choose a fainted Critter</div><div class="options classicSelector">'+html+'</div><div class="watchFooter"><button class="btn primary" id="cancelSelection">Back to Index</button></div></div>');
 }else open(battle.name,battleHeader()+battleMessage('Choose a fainted Critter to revive.')+'<div class="options classicSelector">'+html+'<button class="btn" id="cancelSelection">Back to Items</button></div>');
 $('close').hidden=true;
 document.querySelectorAll('[data-revive]').forEach(el=>el.onclick=()=>{battle.indexOpen=false;queueBattleAction({kind:'revive',target:Number(el.dataset.revive)})});
 $('cancelSelection').onclick=()=>{if(battle.indexOpen)renderIndex();else{battle.uiMenu='items';renderBattle('Choose an action.')}};
}
function defeatFoe(i,log){
 const enemy=battle.enemies[i];if(!enemy||enemy.hp>0)return;
 battle.rewardedEnemyIndices=battle.rewardedEnemyIndices||[];
 if(battle.rewardedEnemyIndices.includes(i))return;
 battle.rewardedEnemyIndices.push(i);
 const recipients=[...new Set(battle.effortParticipants?.[i]||battle.participants)].filter(index=>s.party[index]&&!isEgg(s.party[index])&&s.party[index].hp>0);
 const evRecipients=[...new Set(battle.effortParticipants?.[i]||recipients)].filter(index=>s.party[index]&&!isEgg(s.party[index])&&s.party[index].hp>0);
 const reward=effortYieldFor(enemy);
 for(const index of evRecipients){
  const p=s.party[index],gained=grantEffortValues(p,reward);
  if(effortTotal(gained)>0)log.push((p.name||p.type)+' earned '+effortTotal(gained)+' EV'+(effortTotal(gained)===1?'':'s')+'.');
 }
 const gain=emeraldExperienceGain(enemy,recipients.length,battle.kind==='trainer');
 log.push((enemy.name||enemy.type)+' fainted! Participating Critters gain '+gain+' XP each.');
 recipients.forEach(index=>{
  const p=s.party[index],events=awardExperience(p,gain);
  log.push(...events);
 });
}

// One effect executor handles both player and AI; target indices are always
// indexed into the corresponding roster (supports the existing 1v1 and 2v2).
// Phase 16.9 — temporary stages, independent of permanent species stats.
const STAGE_LIMIT=6;
const BATTLE_STAGE_LABELS=Object.freeze({attack:'Attack',defense:'Defense',special_attack:'Sp. Atk',special_defense:'Sp. Def',speed:'Speed',accuracy:'Accuracy',evasion:'Evasion'});
function stageKey(stat){
 const key=stat==='specialAttack'?'special_attack':stat==='specialDefense'?'special_defense':stat;
 return Object.hasOwn(BATTLE_STAGE_LABELS,key)?key:null;
}
function clampStage(value){
 return Number.isFinite(value)?Math.max(-STAGE_LIMIT,Math.min(STAGE_LIMIT,Math.trunc(value))):0;
}
function battleStages(side,index){
 battle.statStages=battle.statStages||{ally:{},enemy:{}};
 return battle.statStages[side][index]||(battle.statStages[side][index]={});
}
function stageMultiplier(stat,stage){
 const base=stat==='accuracy'||stat==='evasion'?3:2,n=clampStage(stage);
 return n>=0?(base+n)/base:base/(base-n);
}
function statFactor(side,index,stat){
 const key=stageKey(stat);return key?stageMultiplier(key,battleStages(side,index)[key]):1;
}
function changeBattleStage(side,index,stat,delta,log){
 const key=stageKey(stat),p=getCombatant(side,index);
 if(!key||!p||p.hp<=0||!Number.isFinite(delta)||!delta)return 0;
 const stages=battleStages(side,index),from=clampStage(stages[key]),to=clampStage(from+Math.trunc(delta)),actual=to-from;
 stages[key]=to;
 const label=(p.name||p.type)+"'s "+BATTLE_STAGE_LABELS[key];
 if(actual===0)log.push(label+" cannot "+(delta>0?'rise':'fall')+' further!');
 else log.push(label+(actual>0?' rose':' fell')+' by '+Math.abs(actual)+' stage'+(Math.abs(actual)===1?'':'s')+' ('+(to>0?'+':'')+to+').');
 return actual;
}
// Phase 19: battle-local side effects and source-linked bindings.
// Phase 20: multi-target moves use a snapshot of living active slots.
function rememberBattleSwitch(side,from,to){
 battle.switchRedirects||={ally:{},enemy:{}};battle.switchRedirects[side][from]=to;
}
function redirectedBattleTarget(side,index){
 const redirects=battle?.switchRedirects?.[side]||{},seen=new Set();
 while(Object.hasOwn(redirects,index)&&!seen.has(index)){seen.add(index);index=redirects[index];}
 return index;
}
function spreadTargets(move,side,index){
 if(!move?.spread)return [];
 const opposing=enemySide(side),opponents=opposing==='ally'?activeAllies():activeEnemies();
 const targets=opponents.map(i=>({side:opposing,index:i}));
 if(move.spread==='all_others'){
  for(const i of side==='ally'?activeAllies():activeEnemies())if(i!==index)targets.push({side,index:i});
 }
 return targets;
}
function spreadDamageFactor(move,side,index){
 return move?.spread&&spreadTargets(move,side,index).length>1?.5:1;
}
function spreadTypeFactor(move,target){
 if(move.groundedOnly&&defendTypes(target).includes('Flying'))return 0;
 return move.type==='Typeless'?1:mult(move.type,target);
}
function clearFieldEffects(side,options,log){
 let cleared=0;
 if(options.clearRidges){const field=battle.sideFields?.[side];if(field?.ridges){cleared+=field.ridges;delete field.ridges;log.push('The ridge layers on '+(side==='ally'?'your':'the opposing')+' field were cleared.');}}
 if(options.clearBarriers)for(const team of ['ally','enemy']){
  const field=battle.sideFields?.[team];
  if(field?.screens&&Object.keys(field.screens).length){cleared+=Object.keys(field.screens).length;delete field.screens;log.push((team==='ally'?'Your':'The opposing')+' barriers were cleared.');}
  const guards=team==='ally'?battle.guards:battle.enemyGuards;
  if(guards&&Object.values(guards).some(Boolean)){cleared++;if(team==='ally')battle.guards={};else battle.enemyGuards={};log.push((team==='ally'?'Your':'The opposing')+' protective cover was cleared.');}
 }
 if(options.clearTerrain&&battle.terrain){battle.terrain=null;cleared++;log.push('The temporary terrain faded.');}
 return cleared;
}
function sideField(side){
 battle.sideFields||={ally:{},enemy:{}};
 return battle.sideFields[side]||={};
}
function screenDamageFactor(side,category){
 const turns=battle?.sideFields?.[side]?.screens?.[category]||0;
 return turns>0?(battle.mode===2?2/3:.5):1;
}
function setBattleScreen(side,category,turns,log){
 if(!['physical','special'].includes(category))return false;
 const field=sideField(side);field.screens||={};
 if(field.screens[category]>0){log.push('That barrier is already active.');return false;}
 field.screens[category]=turns;log.push((side==='ally'?'Your':'The opposing')+' team raised a '+category+' barrier!');return true;
}
function setEntryHazard(side,log){
 const field=sideField(side),layers=field.ridges||0;
 if(layers>=3){log.push('The field already has three ridge layers.');return false;}
 field.ridges=layers+1;log.push((side==='ally'?'Your':'The opposing')+' field gained a ridge layer ('+field.ridges+'/3).');return true;
}
function entryHazardDamage(p,layers){
 if(!p||p.hp<=0||!layers||defendTypes(p).includes('Flying'))return 0;
 return Math.min(p.hp,Math.max(1,Math.floor(p.maxHp*([0,1/8,1/6,1/4][Math.min(3,layers)]))));
}
function applyEntryHazard(side,index,log){
 const p=getCombatant(side,index),damage=entryHazardDamage(p,battle?.sideFields?.[side]?.ridges||0);
 if(damage){p.hp-=damage;log.push((p.name||p.type)+' lost '+damage+' HP to field ridges.');if(!p.hp)recordFaint(side,index,log);}
 return damage;
}
function activeBinding(side,index){
 const binding=volatileState(side,index).binding;
 if(!binding||binding.turns<=0)return null;
 const slots=binding.sourceSide==='ally'?battle.allySlots:battle.enemySlots;
 const source=getCombatant(binding.sourceSide,binding.sourceIndex);
 return slots.includes(binding.sourceIndex)&&source?.hp>0?binding:null;
}
function bindCombatant(side,index,sourceSide,sourceIndex,log,rng=Math.random){
 if(activeBinding(side,index)){log.push('The target is already bound.');return false;}
 const p=getCombatant(side,index);if(!p||p.hp<=0)return false;
 volatileState(side,index,true).binding={sourceSide,sourceIndex,turns:multiHitCount({multiHit:{min:2,max:5}},rng)};
 log.push((p.name||p.type)+' was bound!');return true;
}
function tickAdvancedEffects(log){
 for(const side of ['ally','enemy']){
  const slots=side==='ally'?battle.allySlots:battle.enemySlots;
  for(const i of slots){
   const p=getCombatant(side,i),binding=activeBinding(side,i);
   if(!p||p.hp<=0)continue;
   if(!binding){delete volatileState(side,i).binding;continue;}
   const damage=Math.min(p.hp,Math.max(1,Math.floor(p.maxHp/16)));
   p.hp-=damage;log.push((p.name||p.type)+' lost '+damage+' HP while bound.');
   if(!p.hp){recordFaint(side,i,log);continue;}
   if(--binding.turns<=0){delete volatileState(side,i).binding;log.push((p.name||p.type)+' broke free!');}
  }
  const screens=battle.sideFields?.[side]?.screens||{};
  for(const category of Object.keys(screens))if(--screens[category]<=0){delete screens[category];log.push((side==='ally'?'Your':'The opposing')+' '+category+' barrier faded.');}
 }
}
function hiddenCharge(side,index){return battle?.charges?.[side]?.[index]?.hidden||null;}
function resetBattleStages(side,index){
 if(battle?.charges?.[side])delete battle.charges[side][index];
 if(battle?.recharges?.[side])delete battle.recharges[side][index];
 if(battle?.statStages?.[side])delete battle.statStages[side][index];
 if(battle?.volatileStatuses?.[side])delete battle.volatileStatuses[side][index];
 // A departed infatuation source cannot keep a target immobilized.
 for(const table of Object.values(battle?.volatileStatuses||{}))for(const v of Object.values(table)){if(v.infatuation?.sourceSide===side&&v.infatuation.sourceIndex===index)delete v.infatuation;if(v.binding?.sourceSide===side&&v.binding.sourceIndex===index)delete v.binding;}
}
function moveHitChance(move,side,actorIndex,targetSide,targetIndex){
 if(move?.target==='enemy'&&hiddenCharge(targetSide,targetIndex))return 0;
 const weather=effectiveBattleWeather();if(move?.weatherThunder&&weather==='rain')return 100;
 const raw=move?.weatherThunder&&weather==='sun'?50:move?.accuracy;
 if(raw===null||move?.alwaysHit===true)return 100;
 // Friendly, self and field utility should not miss due to opposing evasion.
 if(move?.target!=='enemy'&&targetSide===side)return 100;
 const base=Number.isFinite(raw)?Math.max(0,Math.min(100,raw)):100;
 const accuracy=clampStage(battleStages(side,actorIndex).accuracy);
 const evasion=clampStage(battleStages(targetSide,targetIndex).evasion);
 return Math.min(100,base*stageMultiplier('accuracy',accuracy-evasion)*abilityHitFactor(getCombatant(side,actorIndex),getCombatant(targetSide,targetIndex)));
}
function enemySide(side){return side==='ally'?'enemy':'ally'}
function getRoster(side){return side==='ally'?s.party:battle.enemies}
function getCombatant(side,index){return getRoster(side)[index]||null}
function recordFaint(side,index,log){
 const p=getCombatant(side,index);
 if(!p||p.hp>0)return;
 resetBattleStages(side,index);
 if(side==='enemy')defeatFoe(index,log);
 else {
  if(p.speciesId==='cr-123-updrift'&&battle.allySlots?.includes(index)){
   battle.faintRecorded ||= [];
   if(!battle.faintRecorded.includes(index)){battle.faintRecorded.push(index);p.faintCount=Math.min(9999,Math.max(0,Math.floor(Number(p.faintCount)||0))+1);}
  }
  log.push((p.name||p.type)+' fainted!');
 }
}
// Persistent major statuses are saved on the Critter. Volatile statuses,
// toxic escalation and infatuation sources live only in the battle.
const MAJOR_STATUS_NAMES=Object.freeze({burn:'Burn',freeze:'Freeze',paralysis:'Paralysis',poison:'Poison',toxic:'Bad Poison',sleep:'Sleep'});
const STATUS_ALIASES=Object.freeze({scorch:'burn',chill:'freeze',jolt:'paralysis',miasma:'toxic',plague:'toxic',confuse:'confusion',disorient:'confusion'});
const VOLATILE_STATUS_NAMES=Object.freeze({confusion:'Confusion',flinch:'Flinch',infatuation:'Infatuation',drench:'Drench',entangle:'Entangle',stagger:'Stagger',dread:'Dread',haunt:'Haunt',intimidate:'Intimidate',bleed:'Bleed',fracture:'Fracture'});
function canonicalStatus(raw){return typeof raw==='string'?(STATUS_ALIASES[raw]||raw):'';}
function majorStatus(p){const key=canonicalStatus(p?.status);return Object.hasOwn(MAJOR_STATUS_NAMES,key)?key:'';}
function normalizeMajorStatus(p){
 if(!p||isEgg(p))return p;
 p.status=majorStatus(p);
 if(p.status==='sleep')p.statusTurns=Math.max(1,Math.min(3,Math.floor(Number(p.statusTurns)||2)));
 else delete p.statusTurns;
 return p;
}
function volatileState(side,index,create=false){
 if(!battle)return {};
 if(create){battle.volatileStatuses||={ally:{},enemy:{}};battle.volatileStatuses[side]||={};return battle.volatileStatuses[side][index]||={};}
 return battle.volatileStatuses?.[side]?.[index]||{};
}
function statusLabel(p,side){
 const labels=[];const major=majorStatus(p);if(major)labels.push(MAJOR_STATUS_NAMES[major]);
 if(side&&battle){const i=getRoster(side).indexOf(p);if(i>=0){const state=volatileState(side,i);for(const key of Object.keys(VOLATILE_STATUS_NAMES))if(state[key])labels.push(VOLATILE_STATUS_NAMES[key]);if(activeBinding(side,i))labels.push('Bound');if(hiddenCharge(side,i))labels.push(hiddenCharge(side,i)==='airborne'?'Airborne':'Underground');}}
 return labels.join(' / ');
}
function statusImmune(p,key){
 const types=defendTypes(p);
 return abilityBlocksStatus(p,key)||(key==='burn'&&types.includes('Fire'))||(key==='freeze'&&types.includes('Ice'))||(key==='paralysis'&&types.includes('Electric'))||(['poison','toxic'].includes(key)&&types.some(t=>t==='Venom'||t==='Steel'));
}
function canInflictStatus(target,key,side,index,actor){
 key=canonicalStatus(key);
 if(!target||target.hp<=0||statusImmune(target,key)||(key==='freeze'&&effectiveBattleWeather()==='sun'))return false;
 if(Object.hasOwn(MAJOR_STATUS_NAMES,key))return !majorStatus(target);
 if(!Object.hasOwn(VOLATILE_STATUS_NAMES,key)||volatileState(side,index)[key])return false;
 if(key==='flinch')return !battle?.acted?.[side]?.[index];
 if(key==='infatuation')return ['male','female'].includes(actor?.gender)&&['male','female'].includes(target.gender)&&actor.gender!==target.gender;
 return true;
}
function inflictStatus(target,raw,side,index,actor,sourceSide,sourceIndex,log,rng=Math.random){
 const key=canonicalStatus(raw),name=target.name||target.type;
 if(!canInflictStatus(target,key,side,index,actor)){log.push(name+' resisted '+(MAJOR_STATUS_NAMES[key]||VOLATILE_STATUS_NAMES[key]||key)+'!');return false;}
 if(Object.hasOwn(MAJOR_STATUS_NAMES,key)){
  target.status=key;
  if(key==='sleep')target.statusTurns=1+Math.min(2,Math.floor(rng()*3));
  if(key==='toxic')volatileState(side,index,true).toxicCounter=0;
 }else{
  const v=volatileState(side,index,true);
  v[key]=key==='infatuation'?{sourceSide,sourceIndex}:key==='flinch'?true:key==='confusion'?2+Math.min(3,Math.floor(rng()*4)):3;
  // Entangle's temporary Speed reduction is applied independently of stat stages.
 }
 log.push(name+' is afflicted with '+(MAJOR_STATUS_NAMES[key]||VOLATILE_STATUS_NAMES[key])+'!');
 return true;
}
function cureMajorStatus(p){p.status='';delete p.statusTurns;}
function applyWalkingPoison(party){
 let changed=false;
 for(const p of party||[])if(p&&!isEgg(p)&&p.hp>1&&['poison','toxic'].includes(majorStatus(p))){p.hp--;changed=true;}
 return changed;
}
function statusPreventsMove(actor,move,side,index,log,rng=Math.random){
 const name=actor.name||actor.type,v=volatileState(side,index),major=majorStatus(actor);
 if(v.flinch){delete v.flinch;log.push(name+' flinched!');return true;}
 if(major==='sleep'){
  if(actor.statusTurns>0){actor.statusTurns--;log.push(name+' is asleep!');if(actor.statusTurns<=0){cureMajorStatus(actor);log.push(name+' woke up.');}if(!move.usableWhileAsleep)return true;}
  else cureMajorStatus(actor);
 }
 if(major==='freeze'){
  if(move.thawsUser===true||rng()<.2){cureMajorStatus(actor);log.push(name+' thawed out!');}
  else{log.push(name+' is frozen solid!');return true;}
 }
 if(major==='paralysis'&&rng()<.25){log.push(name+' is fully paralyzed!');return true;}
 if(v.confusion){
  v.confusion--;const hurt=rng()<.5;
  if(!v.confusion){delete v.confusion;log.push(name+' is no longer confused.');}
  if(hurt){
   const model={version:STAT_FORMULA_VERSION,level:actor.level,targetLevel:actor.level,power:40,attack:combatStat(actor,'attack'),defense:combatStat(actor,'defense'),offenseStage:battleStages(side,index).attack,defenseStage:battleStages(side,index).defense,typeFactor:1,stab:1,other:1,burnFactor:major==='burn'?.5:1};
   const damage=calculateMoveDamage(model,false,100);actor.hp=Math.max(0,actor.hp-damage);
   log.push(name+' hurt itself in confusion for '+damage+' HP!');
   if(actor.hp===0)recordFaint(side,index,log);
   return true;
  }
 }
 if(v.infatuation){
  const source=getCombatant(v.infatuation.sourceSide,v.infatuation.sourceIndex);
  const slots=v.infatuation.sourceSide==='ally'?battle.allySlots:battle.enemySlots;
  if(!source||source.hp<=0||!slots.includes(v.infatuation.sourceIndex))delete v.infatuation;
  else if(rng()<.5){log.push(name+' is immobilized by infatuation!');return true;}
 }
 if(v.stagger&&rng()<.18){log.push(name+' staggered and could not act!');return true;}
 if(v.entangle&&rng()<.08){log.push(name+' is entangled!');return true;}
 return false;
}
function applyResidualStatus(p,side,index,log){
 const v=volatileState(side,index,true),major=majorStatus(p);
 let fraction=major==='burn'||major==='poison'?1/8:0;
 if(major==='toxic'){v.toxicCounter=Math.min(15,(v.toxicCounter||0)+1);fraction=v.toxicCounter/16;}
 if(v.bleed)fraction+=1/16;
 if(v.haunt)fraction+=1/16;
 if(fraction>0){const dmg=Math.min(p.hp,Math.max(1,Math.floor(p.maxHp*fraction)));p.hp-=dmg;log.push((p.name||p.type)+' lost '+dmg+' HP to status effects.');if(p.hp===0){recordFaint(side,index,log);return;}}
 delete v.flinch;
 for(const key of ['drench','entangle','stagger','dread','haunt','intimidate','bleed','fracture'])if(v[key]&&--v[key]<=0)delete v[key];
}
function runMoveEffect(effect,side,actorIndex,targetSide,targetIndex,log,dealt=0){
 if(!effect||!battle||Math.random()*100>=Math.min(100,Math.max(0,effect.chance??100)))return;
 const actor=getCombatant(side,actorIndex),target=getCombatant(targetSide,targetIndex);
 if(!actor||!target)return;
 const name=target.name||target.type;
 const stats=battleStages(targetSide,targetIndex);
 switch(effect.id){
  case 'weather':setBattleWeather(effect.name,5,log);return;
  case 'screen':setBattleScreen(side,effect.category,effect.turns||5,log);return;
  case 'entry_hazard':setEntryHazard(enemySide(side),log);return;
  case 'bind':bindCombatant(targetSide,targetIndex,side,actorIndex,log);return;
  case 'stat_bundle':
   for(const [stat,delta] of Object.entries(effect.changes||{}))changeBattleStage(targetSide,targetIndex,stat,delta,log);
   return;
  case 'reset_stages':
   for(const team of ['ally','enemy'])for(const i of team==='ally'?activeAllies():activeEnemies()){
    const stages=battleStages(team,i);for(const key of Object.keys(stages))stages[key]=0;
   }
   log.push('All active stat changes were cleared.');clearFieldEffects(side,effect,log);return;
  case 'team_cure':{
   let count=0;for(const p of getRoster(side))if(p&&!isEgg(p)&&majorStatus(p)){cureMajorStatus(p);count++;}
   log.push(count?count+' team member(s) recovered from major status conditions.':'No team member needed a status cure.');return;
  }
  case 'raise_stat':
  case 'lower_stat':{
   const sign=effect.id==='raise_stat'?1:-1;
   changeBattleStage(targetSide,targetIndex,effect.stat||'attack',sign*(effect.stages||1),log);return;
  }
  case 'ailment':
   inflictStatus(target,effect.name,targetSide,targetIndex,actor,side,actorIndex,log);return;
  case 'heal':{
   const healed=Math.min(target.maxHp-target.hp,Math.max(1,Math.floor(target.maxHp*(effect.weatherHeal?weatherHealFraction():effect.fraction||.25))));
   target.hp+=Math.max(0,healed);log.push(name+' restored '+Math.max(0,healed)+' HP.');return;
  }
  case 'recoil':{
   if(effect.basis==='dealt'&&dealt<=0)return;
   const lost=Math.min(actor.hp,Math.max(1,Math.floor((effect.basis==='dealt'?dealt:actor.maxHp)*(effect.fraction||.2))));
   actor.hp=Math.max(0,actor.hp-lost);log.push((actor.name||actor.type)+' suffered '+lost+' recoil damage.');
   if(actor.hp===0)recordFaint(side,actorIndex,log);
   return;
  }
  case 'recharge':
   battle.recharges=battle.recharges||{ally:{},enemy:{}};
   battle.recharges[side][actorIndex]=Math.max(1,effect.turns||1);
   log.push((actor.name||actor.type)+' must recover next turn.');return;
  case 'terrain':
   battle.terrain={name:effect.name||'field',type:actor.type,turns:effect.turns||4};
   log.push('The '+battle.terrain.name.replace(/-/g,' ')+' spreads across the field!');return;
  case 'switch':{
   if(activeBinding(side,actorIndex)){log.push('The bound Critter cannot switch.');return;}
   const slots=side==='ally'?battle.allySlots:battle.enemySlots;
   const spare=getRoster(side).findIndex((p,i)=>p&&!isEgg(p)&&p.hp>0&&!slots.includes(i));
   const pos=slots.indexOf(actorIndex);
   if(spare>=0&&pos>=0){resetBattleStages(side,actorIndex);resetBattleStages(side,spare);slots[pos]=spare;rememberBattleSwitch(side,actorIndex,spare);if(side==='ally')claimParticipant(spare);else registerEffortParticipants(spare,activeAllies());log.push((actor.name||actor.type)+' retreats to its team.');applyEntryHazard(side,spare,log);activateEntryWeather(side,spare,log);}
   return;
  }
  case 'guard':
   if(side==='ally')battle.guards[targetIndex]=true;
   else{battle.enemyGuards=battle.enemyGuards||{};battle.enemyGuards[targetIndex]=true;}
   log.push(name+' gains protective cover.');return;
  case 'team_guard':{
   const slots=side==='ally'?battle.allySlots:battle.enemySlots;
   for(const i of slots){
    if(side==='ally')battle.guards[i]=true;
    else{battle.enemyGuards=battle.enemyGuards||{};battle.enemyGuards[i]=true;}
   }
   log.push('The entire '+(side==='ally'?'player':'opposing')+' team braces!');return;
  }
  case 'team_buff':{
   const slots=side==='ally'?battle.allySlots:battle.enemySlots;
   for(const i of slots)if(getCombatant(side,i)?.hp>0){
    changeBattleStage(side,i,effect.stat||'attack',effect.stages||1,log);
   }
   log.push('The '+(side==='ally'?'player':'opposing')+' team rallied!');return;
  }
  case 'cure_status':
   cureMajorStatus(target);if(battle?.volatileStatuses?.[targetSide])delete battle.volatileStatuses[targetSide][targetIndex];log.push(name+' recovered from its status conditions.');clearFieldEffects(side,effect,log);return;
  case 'reveal':
   if(clampStage(stats.evasion)>0){stats.evasion=0;log.push(name+"'s concealment was exposed!");}
   else log.push(name+' has no evasion boost to remove.');return;
 }
}
// Phase 16.10 — shared damage engine. Keep the legacy base curve until
// the scaled species stats and proportional HP migration activate together.
const CRITICAL_HIT_CHANCE=1/16, CRITICAL_HIT_MULTIPLIER=2, SAME_TYPE_BONUS=1.5;
function sameTypeBonus(attacker,move){
 return move?.type!=='Typeless'&&defendTypes(attacker).includes(move?.type)?SAME_TYPE_BONUS:1;
}
function damageStatStages(offenseStage,defenseStage,critical){
 return {
  offense:stageMultiplier('attack',critical?Math.max(0,clampStage(offenseStage)):offenseStage),
  defense:stageMultiplier('defense',critical?Math.min(0,clampStage(defenseStage)):defenseStage)
 };
}
function damageBase(model,critical=false){
 const power=Math.max(0,Number(model.power)||0);
 if(!power)return 0;
 const attack=Math.max(1,Number(model.attack)||1),defense=Math.max(1,Number(model.defense)||1);
 const level=boundedStatInteger(model.level,1,100,1),targetLevel=boundedStatInteger(model.targetLevel,1,100,1);
 const stages=damageStatStages(model.offenseStage,model.defenseStage,critical);
 if(model.version===2){
  const a=Math.max(1,Math.floor(attack*stages.offense)),d=Math.max(1,Math.floor(defense*stages.defense));
  let core=Math.floor(Math.floor((Math.floor(2*level/5)+2)*power*a/d)/50);
  // Burn and weather affect the core before the flat two-point addition.
  core=Math.floor(core*(model.burnFactor??1));
  core=Math.floor(core*(model.weatherFactor??1));
  return core+2;
 }
 const ratio=Math.max(.4,Math.min(2.5,Math.sqrt(attack/defense)));
 return Math.max(1,power/11+(level-targetLevel)*.6)*ratio*stages.offense/stages.defense;
}
function damageFromBase(model,base,critical=false,randomPercent=100){
 if(!base||model.typeFactor===0)return 0;
 const roll=boundedStatInteger(randomPercent,85,100,100)/100;
 if(model.version===2){
  // Keep Critters' custom module/terrain/guard modifiers distinct from
  // the classic core. Truncate at each independent damage stage.
  let damage=Math.floor(base*(critical?CRITICAL_HIT_MULTIPLIER:1));
  if(!critical)damage=Math.floor(damage*(model.screenFactor??1));
  damage=Math.floor(damage*(model.other??1));
  damage=Math.floor(damage*(model.spreadFactor??1));
  damage=Math.floor(damage*(model.stab??1));
  damage=Math.floor(damage*(model.typeFactor??1));
  return Math.max(1,Math.floor(damage*roll));
 }
 const factor=(model.typeFactor??1)*(model.stab??1)*(model.other??1)*(model.burnFactor??1)*(model.weatherFactor??1)*(model.spreadFactor??1)*(critical?CRITICAL_HIT_MULTIPLIER:1)*roll;
 return Math.max(1,Math.floor(base*factor));
}
function calculateMoveDamage(model,critical=false,randomPercent=100){
 return damageFromBase(model,damageBase(model,critical),critical,randomPercent);
}
function rollMoveDamage(model,rng=Math.random){
 const critical=rng()<(model.criticalChance??CRITICAL_HIT_CHANCE);
 const randomPercent=85+Math.max(0,Math.min(15,Math.floor(rng()*16)));
 return {damage:calculateMoveDamage(model,critical,randomPercent),critical,randomPercent};
}
function expectedMoveDamage(model,hitChance=100){
 const normal=damageBase(model,false),critical=damageBase(model,true),chance=model.criticalChance??CRITICAL_HIT_CHANCE;
 let sum=0;
 for(let roll=85;roll<=100;roll++){
  sum+=damageFromBase(model,normal,false,roll)*(1-chance)+damageFromBase(model,critical,true,roll)*chance;
 }
 return sum/16*Math.min(100,Math.max(0,hitChance))/100;
}
// Move effect primitives. Kept independent of UI and persistence.
function multiHitCount(move,rng=Math.random){
 const h=move.multiHit;if(!h)return 1;if(h.min===h.max)return h.min;
 const r=rng();return r<3/8?2:r<6/8?3:r<7/8?4:5;
}
function averageHitCount(move){return move.multiHit?(move.multiHit.min===move.multiHit.max?move.multiHit.min:3):1;}
function effectiveMovePower(move,actor){
 if(move.powerScale==='currentHP')return Math.max(1,Math.floor(move.power*actor.hp/Math.max(1,actor.maxHp)));
 if(move.powerScale==='lowHP'){
  const ratio=Math.floor(48*actor.hp/Math.max(1,actor.maxHp));
  return ratio<=1?200:ratio<=4?150:ratio<=9?100:ratio<=16?80:ratio<=32?40:20;
 }
 return move.power;
}
function directMoveDamage(move,actor,target,typeFactor){
 if(!move.fixedDamage)return null;
 if(typeFactor===0)return 0;
 if(move.fixedDamage==='level')return Math.max(1,Math.floor(actor.level));
 if(move.fixedDamage==='halfHP')return Math.max(1,Math.floor(target.hp/2));
 return null;
}
function moveCriticalChance(actor,move){
 const base=abilityCriticalChance(actor);
 return move.highCritical?(base>=1/8?1/4:1/8):base;
}
function heldDamageFactor(actor,target){
 return (actor?.heldItem==='Force Lattice'?HELD_EQUIPMENT['Force Lattice'].factor:1)*(target?.heldItem==='Ward Lattice'?HELD_EQUIPMENT['Ward Lattice'].factor:1);
}
function tickHeldEquipment(p,side,index,log){
 if(!p||p.hp<=0||!p.heldItem)return false;
 const name=p.heldItem,item=heldEquipment(name);if(!item)return false;
 let detail='';
 if(item.kind==='renewal'||item.kind==='mend'){
  if(p.hp>=p.maxHp||item.kind==='mend'&&p.hp*2>p.maxHp)return false;
  const heal=Math.min(p.maxHp-p.hp,Math.max(1,Math.floor(p.maxHp/(item.kind==='renewal'?16:4))));
  p.hp+=heal;detail='restored '+heal+' HP';
 }else if(item.kind==='clear'){
  if(!majorStatus(p))return false;
  cureMajorStatus(p);delete volatileState(side,index).toxicCounter;detail='recovered from its major status';
 }else if(item.kind==='pulse'){
  const id=(p.moves||[]).find(id=>p.movePP?.[id]===0&&validMove(id)?.pp>0);if(!id)return false;
  const restored=Math.min(10,validMove(id).pp);p.movePP[id]=restored;detail='restored '+restored+' PP to '+validMove(id).name;
 }else return false;
 if(item.kind!=='renewal')p.heldItem='';
 log.push((p.name||p.type)+' '+detail+' with '+name+(item.kind==='renewal'?'.':' (consumed).'));return true;
}
function battleDamageModel(actor,target,move,side,actorIndex,targetSide,targetIndex,version=STAT_FORMULA_VERSION){
 const category=damageCategory(move),physical=category==='physical',offense=physical?'attack':'special_attack',defense=physical?'defense':'special_defense';
 const focus=side==='ally'?(battle.focus?.[actorIndex]||0):0;
 const terrain=battle.terrain?.type===move.type?1.12:1;
 const reduced=targetSide==='ally'?!!battle.guards?.[targetIndex]:!!battle.enemyGuards?.[targetIndex];
 const av=volatileState(side,actorIndex),dv=volatileState(targetSide,targetIndex);
 const ailmentAttack=(av.dread||av.intimidate)?0.85:1;
 const burnFactor=physical&&majorStatus(actor)==='burn'?.5:1,weatherFactor=weatherDamageFactor(move);
 const ailmentDefense=(dv.drench||dv.fracture)?1.12:1;
 return {version,level:actor.level,targetLevel:target.level,power:category==='status'?0:effectiveMovePower(move,actor),
  attack:combatStat(actor,physical?'attack':'specialAttack',version),defense:combatStat(target,physical?'defense':'specialDefense',version),
  offenseStage:battleStages(side,actorIndex)[offense]||0,defenseStage:battleStages(targetSide,targetIndex)[defense]||0,
  typeFactor:spreadTypeFactor(move,target),stab:sameTypeBonus(actor,move),criticalChance:moveCriticalChance(actor,move),spreadFactor:spreadDamageFactor(move,side,actorIndex),
  burnFactor,weatherFactor,screenFactor:screenDamageFactor(targetSide,category),
  other:activeModifier(side)*(1+focus)*terrain*ailmentAttack*ailmentDefense*(reduced?.5:1)*abilityDamageFactor(actor,target,move)*heldDamageFactor(actor,target)};
}
// Signature benefits are resolved only on a damaging hit, including a knockout.
// Drain uses actual HP removed, not overkill damage; immunity yields no benefit.
function applySignatureHitEffect(effect,actor,side,actorIndex,dealt,log,rng=Math.random){
 if(!effect||!actor||actor.hp<=0||dealt<=0||rng()*100>=(effect.chance??100))return false;
 if(effect.id==='drain'){
  const heal=Math.min(actor.maxHp-actor.hp,Math.max(1,Math.floor(dealt*effect.fraction)));
  if(heal>0){actor.hp+=heal;log.push((actor.name||actor.type)+' restored '+heal+' HP.');}
  return heal>0;
 }
 if(effect.id==='raise_stat')return changeBattleStage(side,actorIndex,effect.stat,effect.stages,log)>0;
 if(effect.id==='stat_bundle'){let changed=false;for(const [stat,delta] of Object.entries(effect.changes||{}))if(changeBattleStage(side,actorIndex,stat,delta,log))changed=true;return changed;}
 return false;
}
// Spread moves spend PP and perform the action check in performMove only once.
function performSpreadMove(actor,move,side,actorIndex,log,rng=Math.random){
 const targets=spreadTargets(move,side,actorIndex),factor=targets.length>1?.5:1;
 // Build every model before damage/XP changes so a KO cannot strengthen later hits.
 const entries=targets.map(q=>{const target=getCombatant(q.side,q.index);return {...q,target,model:{...battleDamageModel(actor,target,move,side,actorIndex,q.side,q.index),spreadFactor:factor},accuracy:moveHitChance(move,side,actorIndex,q.side,q.index)};});
 let total=0,connected=false;
 const selfEffect=['recoil','recharge','terrain','weather','switch','team_buff','team_guard','reset_stages','team_cure'].includes(move.effect?.id);
 for(const q of entries){
  const target=q.target,name=target.name||target.type;
  battle.lastVfx={name:move.name,type:move.type,side,actorIndex,targetSide:q.side,targetIndex:q.index,category:move.category,effect:move.effect?.id,missed:false};
  if(q.accuracy<=0||q.accuracy<100&&rng()*100>=q.accuracy){battle.lastVfx.missed=true;log.push(name+' avoided the attack.');continue;}
  connected=true;
  if(q.model.typeFactor===0){log.push('It had no effect on '+name+'.');continue;}
  const direct=directMoveDamage(move,actor,target,q.model.typeFactor);
  const hits=multiHitCount(move,rng);let dealt=0,actual=0,critical=false;
  for(let i=0;i<hits&&target.hp>0;i++){
   const result=direct===null?rollMoveDamage(q.model,rng):{damage:direct,critical:false};
   const damage=Math.min(target.hp,result.damage);target.hp-=damage;dealt+=damage;actual++;critical||=result.critical&&damage>0;
  }
  total+=dealt;battle.lastVfx.critical=critical;battle.impact=q.side;battle.lastTarget=q.index;
  log.push(name+' took '+dealt+' damage.'+(actual>1?' ('+actual+' hits)':''));
  if(critical)log.push('A critical hit on '+name+'!');
  if(direct===null&&q.model.typeFactor>1)log.push('Super effective against '+name+'!');
  if(direct===null&&q.model.typeFactor<1)log.push('Not very effective against '+name+'.');
  if(dealt>0&&move.type==='Fire'&&majorStatus(target)==='freeze'){cureMajorStatus(target);log.push(name+' thawed out!');}
  if(dealt>0&&target.hp>0&&move.effect&&!selfEffect)runMoveEffect(move.effect,side,actorIndex,q.side,q.index,log,dealt);
 }
 if(connected&&side==='ally'&&battle.focus)battle.focus[actorIndex]=0;
 // Process all knockouts after the complete spread, once per target.
 for(const q of entries)if(q.target.hp===0)recordFaint(q.side,q.index,log);
 if(total>0&&move.onHit)applySignatureHitEffect(move.onHit,actor,side,actorIndex,total,log,rng);
 if(total>0&&move.effect&&selfEffect&&actor.hp>0)runMoveEffect(move.effect,side,actorIndex,side,actorIndex,log,total);
 return total;
}
function performMove(actor,move,side,actorIndex,targetIndex,log){
 if(!battle||!actor||actor.hp<=0||!(side==='ally'?activeAllies():activeEnemies()).includes(actorIndex))return;
 const recharge=battle.recharges?.[side]?.[actorIndex]||0;
 if(recharge>0){
  battle.recharges[side][actorIndex]=recharge-1;
  log.push((actor.name||actor.type)+' is recovering and cannot act.');return;
 }
 normalizeMoves(actor);
 const charging=chargedMove(side,actorIndex);if(charging){move=validMove(charging.moveId)||move;targetIndex=charging.target;}
 const moveId=move.id;
 if(!moveAllowedFor(actor,move))return;
 if(!actor.moves.includes(moveId)&&moveId!=='opening-flick')return;
 if(!charging&&moveId!=='opening-flick'&&(actor.movePP[moveId]||0)<=0){
  log.push((actor.name||actor.type)+' has no PP left for '+move.name+'.');return;
 }
 // Last Resort is a temporary desperation action, not a learned move.
 // Never overwrite one of the Critter's four equipped attacks.
 const fallback=moveId==='opening-flick'&&(actor.movePP[moveId]||0)<=0;
 if(fallback&&actor.moves.some(id=>(actor.movePP[id]||0)>0))return;

 let targetSide=move.target==='enemy'?enemySide(side):side;
 if(move.target==='enemy'||move.target==='ally')targetIndex=redirectedBattleTarget(targetSide,targetIndex);
 let target=getCombatant(targetSide,targetIndex);
 if(move.target==='enemy'){
  if(!target||target.hp<=0||!(targetSide==='enemy'?activeEnemies():activeAllies()).includes(targetIndex)){
   const available=targetSide==='enemy'?activeEnemies():activeAllies();
   targetIndex=available[0];target=getCombatant(targetSide,targetIndex);
  }
 }else if(move.target==='self'||move.target==='field'||move.target==='ally_team'){
  targetIndex=actorIndex;target=actor;
 }else if(move.target==='ally'&&(!target||target.hp<=0||!(side==='ally'?activeAllies():activeEnemies()).includes(targetIndex))){targetIndex=actorIndex;target=actor}
 if(!target||target.hp<=0)return;
 const name=actor.name||actor.type;
 // Conditions can disrupt a turn without consuming PP.
 if(statusPreventsMove(actor,move,side,actorIndex,log)){if(charging)delete battle.charges[side][actorIndex];return;}
 if(charging)delete battle.charges[side][actorIndex];
 else if(fallback)log.push(name+' has no remaining PP and uses Last Resort!');else actor.movePP[moveId]--;
 if(!charging&&(move.chargeState||move.solarCharge&&effectiveBattleWeather()!=='sun')){battle.charges[side][actorIndex]={moveId,target:targetIndex,hidden:move.chargeState||null};log.push(name+(move.chargeState==='airborne'?' took to the air!':move.chargeState==='underground'?' burrowed underground!':' is gathering sunlight for '+move.name+'!'));return;}
 log.push(name+' uses '+move.name+'.');
 if(move.spread){performSpreadMove(actor,move,side,actorIndex,log);return;}
 // Store the final animated action only; the damage and turn system are unchanged.
 battle.lastVfx={name:move.name,type:move.type,side,actorIndex,targetSide,targetIndex,category:move.category,effect:move.effect?.id,missed:false};
 const hitChance=moveHitChance(move,side,actorIndex,targetSide,targetIndex);
 if(hitChance<100&&Math.random()*100>=hitChance){
  battle.lastVfx.missed=true;
  log.push('It missed!');return;
 }
 let landedDamage=0;
 if(move.category!=='status'&&move.power>0){
  const model=battleDamageModel(actor,target,move,side,actorIndex,targetSide,targetIndex);
  const factor=model.typeFactor,direct=directMoveDamage(move,actor,target,factor);
  const hits=multiHitCount(move);let actualHits=0,anyCritical=false;
  if(factor!==0){
   for(let h=0;h<hits&&target.hp>0;h++){
    const result=direct===null?rollMoveDamage(model):{damage:direct,critical:false};
    const dmg=Math.min(target.hp,result.damage);target.hp-=dmg;landedDamage+=dmg;actualHits++;
    anyCritical=anyCritical||result.critical&&dmg>0;
   }
  }
  battle.lastVfx.critical=anyCritical;
  if(landedDamage>0&&move.type==='Fire'&&majorStatus(target)==='freeze'){cureMajorStatus(target);log.push((target.name||target.type)+' thawed out!');}
  if(side==='ally')battle.focus[actorIndex]=0;
  battle.impact=targetSide;battle.lastTarget=targetIndex;
  log.push(landedDamage+' damage.'+(hits>1&&actualHits?' ('+actualHits+' hits)':''));
  if(anyCritical)log.push('A critical hit!');
  if(factor===0)log.push('It had no effect.');
  else if(direct===null){
   if(factor>=4)log.push('Super effective! (4× damage)');
   else if(factor>1)log.push('Super effective!');
   else if(factor<=.25)log.push('Not very effective. (¼× damage)');
   else if(factor<1)log.push('Not very effective.');
  }
  if(target.hp===0)recordFaint(targetSide,targetIndex,log);
  if(move.onHit)applySignatureHitEffect(move.onHit,actor,side,actorIndex,landedDamage,log);
 }
 if(move.effect&&(move.category==='status'||landedDamage>0)){
  // Recoil and recharge refer to the user. Field effects use the battlefield.
  const selfEffect=['recoil','recharge','terrain','weather','switch','team_buff','team_guard','reset_stages','team_cure','reveal'].includes(move.effect.id)&&move.effect.id!=='reveal';
  const effSide=selfEffect?side:targetSide,effIndex=selfEffect?actorIndex:targetIndex;
  if(target.hp>0||selfEffect)runMoveEffect(move.effect,side,actorIndex,effSide,effIndex,log,landedDamage);
 }
}
function endOfTeamTurn(log){
 if(!battle)return;
 applyBattleWeather(log);
 for(const side of ['ally','enemy']){
  const roster=getRoster(side),slots=side==='ally'?battle.allySlots:battle.enemySlots;
  for(const i of slots){
   const p=roster[i];if(!p||p.hp<=0)continue;
   applyResidualStatus(p,side,i,log);
   abilityEndTurn(p,log);
  }
 }
 tickAdvancedEffects(log);
 for(const side of ['ally','enemy'])for(const i of side==='ally'?battle.allySlots:battle.enemySlots)tickHeldEquipment(getCombatant(side,i),side,i,log);
 if(battle.terrain&&--battle.terrain.turns<=0)battle.terrain=null;
}

// Gen III capture arithmetic with the existing battery-powered Capture Beam.
function captureShakeThreshold(foe){
 if(!foe||!Number.isFinite(foe.maxHp)||foe.maxHp<=0||!Number.isFinite(foe.hp)||foe.hp<=0)return 0;
 const sp=speciesFor(foe),rarityRates={starter:45,common:255,uncommon:120,rare:45,legendary:3};
 const rates=(sp?.habitats||[]).map(h=>rarityRates[h.rarity]).filter(Number.isFinite);
 const catchRate=boundedStatInteger(sp?.catchRate,1,255,rates.length?Math.max(...rates):120);
 const max=Math.floor(foe.maxHp),hp=Math.min(max,Math.floor(foe.hp));
 let odds=Math.floor(catchRate*(3*max-2*hp)/(3*max));
 const status=majorStatus(foe);
 if(status==='sleep'||status==='freeze')odds*=2;
 else if(['burn','paralysis','poison','toxic'].includes(status))odds=Math.floor(odds*1.5);
 if(odds>=255)return 65536;
 if(odds<=0)return 0;
 const root=Math.floor(Math.sqrt(Math.floor(Math.sqrt(Math.floor(16711680/odds)))));
 return Math.min(65536,Math.floor(1048560/root));
}
function captureChance(foe){return (captureShakeThreshold(foe)/65536)**4;}
function rollCapture(foe,rng=Math.random){
 const threshold=captureShakeThreshold(foe);
 if(threshold>=65536)return true;
 for(let i=0;i<4;i++)if(Math.floor(rng()*65536)>=threshold)return false;
 return threshold>0;
}
function addCapturedCritter(caught){
 const destination=s.party.length<PARTY_LIMIT?'Party':'Home';
 if(destination==='Party')s.party.push(caught);else s.storage.push(caught);
 return destination;
}
function performPlayerAction(action,log){
 if(!battle)return;
 const actor=s.party[action.actor];if(!actor||actor.hp<=0){log.push('A fainted Critter cannot act.');return}
 switch(action.kind){
  case 'move':{
   const m=getMove(actor,action.moveId);
   performMove(actor,m,'ally',action.actor,action.target,log);
   return;
  }
  case 'guard':battle.guards[action.actor]=true;log.push(actor.type+' braces for the opponent team.');return;
  case 'focus':battle.focus[action.actor]=Math.min(0.8,(battle.focus[action.actor]||0)+0.2);log.push(actor.type+' focuses its energy.');return;
  case 'switch':{
   if(activeBinding('ally',action.actor)){log.push('The bound Critter cannot switch.');return;}
   const to=action.target;if(!s.party[to]||isEgg(s.party[to])||s.party[to].hp<=0||battle.allySlots.includes(to)){log.push('Switch cancelled — that Critter is unavailable.');return}
   const slot=battle.allySlots.indexOf(action.actor);
   if(slot>=0){resetBattleStages('ally',action.actor);resetBattleStages('ally',to);battle.allySlots[slot]=to;rememberBattleSwitch('ally',action.actor,to);claimParticipant(to);applyEntryHazard('ally',to,log);activateEntryWeather('ally',to,log);log.push(actor.type+' switched out for '+s.party[to].type+'.')}
   return;
  }
  case 'potion':if(itemQty('Potion')&&actor.hp<actor.maxHp){s.inventory.Potion--;const healed=Math.min(potionHealingAmount(actor),actor.maxHp-actor.hp);actor.hp+=healed;log.push(actor.type+' recovered '+healed+' HP.')}return;
  case 'statusRemedy':{
   const target=s.party[action.target];
   if(!statusRemedy(action.item)||!itemQty(action.item)||!target||isEgg(target)||target.hp<=0)return;
   const cures=applyStatusRemedy(target,action.item,volatileState('ally',action.target));
   if(cures.length){s.inventory[action.item]--;log.push((target.name||target.type)+' recovered from '+cures.join(', ')+' using '+action.item+'.');}
   else log.push('No matching status remains. '+action.item+' was not used.');
   return;
  }
  case 'ppPotion':{
   const m=validMove(action.moveId);
   if(itemQty('PP Potion')&&m&&actor.moves.includes(action.moveId)){
    const current=actor.movePP?.[action.moveId]??m.pp,restored=Math.min(10,m.pp-current);
    if(restored>0){s.inventory['PP Potion']--;actor.movePP[action.moveId]=current+restored;log.push(actor.type+' restored '+restored+' PP to '+m.name+'.')}
   }
   return;
  }
  case 'revive':if(itemQty('Revive')&&s.party[action.target]?.hp===0){s.inventory.Revive--;const q=s.party[action.target];q.hp=Math.max(1,Math.floor(q.maxHp/2));if(battle.faintRecorded)battle.faintRecorded=battle.faintRecorded.filter(i=>i!==action.target);log.push(q.type+' was revived with '+q.hp+' HP.')}return;
  case 'capture':if(battle.kind==='wild'){
    const foe=battle.enemies[0];
    if(!foe||foe.hp<=0||hiddenCharge('enemy',0)){log.push('Capture target is unavailable.');return}
    if(!consumeBeamCharge(s)){log.push('Capture Beam battery empty. Recharge at a Critter Shop.');return}
    save(); // Persist a fired beam even if the page closes before battle narration ends.
    if(rollCapture(foe)){
     const caught={...foe,hp:Math.max(1,foe.hp),xp:0};
     const destination=addCapturedCritter(caught);
     s.questCaptureCounts=s.questCaptureCounts||{};
     const questArea=SECRET_AREAS[s.area]?.parent||s.area;
     s.questCaptureCounts[questArea]=(s.questCaptureCounts[questArea]||0)+1;
     s.captureCount++;noteCritterCaptured(caught);if(s.area==='route1')noteOpeningEvent('firstCapture');s.captureLog=s.captureLog||[];s.captureLog.push({speciesId:foe.speciesId||null,name:foe.name||foe.type,type:foe.type,level:foe.level,gender:foe.gender,area:encounterStamp().area,storage:destination});s.captureLog=s.captureLog.slice(-80);
     if(battle.dragonLegend||battle.primordialLegend||battle.beastLegend)normalizeStoryState(s);
     endBattle(true,'Capture successful! '+(foe.name||foe.type)+(destination==='Party'?' joined your party ('+s.party.length+'/'+PARTY_LIMIT+').':' was automatically sent to home storage ('+s.storage.length+' stored).'),false);
    }else log.push('The capture beam missed! '+beamChargeLabel()+' remaining.');
   }return;
  case 'failedEscape':if(battle.kind==='wild')log.push('You failed to escape!');return;
 }
}
function refillEnemyTeam(log=[]){
 while(battle.enemySlots.length<battle.mode){
  // Include previously switched-out opponents; never insert a duplicate slot.
  const i=battle.enemies.findIndex((p,index)=>p?.hp>0&&!battle.enemySlots.includes(index));
  if(i<0)break;
  resetBattleStages('enemy',i);battle.enemySlots.push(i);registerEffortParticipants(i,activeAllies());applyEntryHazard('enemy',i,log);activateEntryWeather('enemy',i,log);if(!battle.enemies[i].hp)battle.enemySlots=battle.enemySlots.filter(n=>n!==i);
 }
}
function refillAllyTeam(log){
 battle.allySlots=battle.allySlots.filter(i=>s.party[i]?.hp>0);
 for(let i=0;i<s.party.length&&battle.allySlots.length<battle.mode;i++){
  if(!isEgg(s.party[i])&&s.party[i].hp>0&&!battle.allySlots.includes(i)){
   resetBattleStages('ally',i);battle.allySlots.push(i);claimParticipant(i);applyEntryHazard('ally',i,log);activateEntryWeather('ally',i,log);if(!s.party[i].hp)battle.allySlots=battle.allySlots.filter(n=>n!==i);else log.push(s.party[i].type+' joins your active team.');
  }
 }
}

// Trainer tactics v35. Wild and laboratory opponents use forgiving move selection.
// All choices use the same legal learned moves, PP and existing damage executor.
function predictedMoveDamage(foe,target,move,enemyIndex,allyIndex){
 if(!move||!target||move.category==='status'||!move.power)return 0;
 const model=battleDamageModel(foe,target,move,'enemy',enemyIndex,'ally',allyIndex);
 const accuracy=moveHitChance(move,'enemy',enemyIndex,'ally',allyIndex);
 const direct=directMoveDamage(move,foe,target,model.typeFactor);
 return direct===null?expectedMoveDamage(model,accuracy)*averageHitCount(move):direct*accuracy/100;
}
// Tactics differ by trainer role; all actions still use learned moves and PP.
function trainerTactics(){
 if(battle.dragonLegend||battle.primordialLegend||battle.beastLegend)return {support:.85,setup:.8,noise:2.8,conserve:.5};
 if(battle.id==='eclipse-hq-commander')return {support:1.3,setup:1.25,noise:.3,conserve:1.5,adaptive:true};
 if(battle.id==='eclipse-hq-research')return {support:1.45,setup:1.3,noise:.6,conserve:1.2,control:true};
 if(battle.id==='paragon-1')return {support:1.55,setup:1.4,noise:.55,conserve:2,defensive:true};
 if(battle.id==='paragon-2')return {support:1.05,setup:1.2,noise:.35,conserve:.6,aggressive:true};
 if(battle.id==='paragon-3')return {support:1.45,setup:1.35,noise:.4,conserve:1.2,control:true};
 if(battle.id==='paragon-4')return {support:1.25,setup:1.2,noise:.25,conserve:1.5,adaptive:true};
 if(battle.id==='champion-rival')return {support:1.3,setup:1.25,noise:.15,conserve:1.5,adaptive:true,champion:true};
 if(battle.id==='leader')return {support:1.65,setup:1.65,noise:.7,conserve:1};
 if(battle.id==='rival')return {support:1.1,setup:1.2,noise:1.3,conserve:.7};
 if(battle.id==='rival-harbor')return {support:1.15,setup:1.2,noise:1,conserve:.8};
 if(battle.id==='rival-volcanic')return {support:1.25,setup:1.25,noise:.7,conserve:1,control:true};
 if(battle.id==='rival-highland')return {support:1.25,setup:1.2,noise:.45,conserve:1.2,adaptive:true};
 if(battle.mode===2)return {support:1.35,setup:1.2,noise:1,conserve:.8};
 return {support:1,setup:1,noise:2.4,conserve:.5};
}
function trainerMoveScore(foe,move,enemyIndex,targetIndex,planned=[]){
 const tactics=trainerTactics(),effect=move.effect||{},offensive=move.target==='enemy';
 const target=offensive?s.party[targetIndex]:battle.enemies[targetIndex]||foe;
 if(!target||target.hp<=0)return -Infinity;
 const hpRatio=target.hp/Math.max(1,target.maxHp),chance=(effect.chance??100)/100;
 const projected=planned.filter(a=>a.move?.target==='enemy'&&(a.move.spread||a.target===targetIndex)).reduce((sum,a)=>sum+predictedMoveDamage(battle.enemies[a.enemyIndex],target,a.move,a.enemyIndex,targetIndex),0);
 let score=0;
 if(offensive&&move.category!=='status'){
  const damage=predictedMoveDamage(foe,target,move,enemyIndex,targetIndex);
  const remaining=Math.max(0,target.hp-projected);
  score=Math.min(damage,remaining)*1.2+(remaining>0&&damage>=remaining?18:0)+(move.priority||0)*1.5;
  if(projected>=target.hp)score-=12;
  if(effect.id==='recoil')score-=Math.min(foe.hp,foe.maxHp*(effect.fraction||.2))*.55;
  if(effect.id==='recharge')score-=damage*.25;
  if(move.onHit?.id==='drain')score+=Math.min(foe.maxHp-foe.hp,Math.min(damage,remaining)*move.onHit.fraction)*.6;
  if(move.onHit?.id==='raise_stat'&&(battleStages('enemy',enemyIndex)[move.onHit.stat]||0)<6)score+=3*(move.onHit.chance??100)/100;
  if(move.onHit?.id==='stat_bundle')score+=Object.values(move.onHit.changes||{}).reduce((a,b)=>a+b,0)*3;
  if(tactics.aggressive){
   // Prefer reliable type coverage, immediate pressure and safe finishing blows.
   score+=Math.min(damage,remaining)*.65;
   if(remaining>0&&damage>=remaining)score+=30;
   if(effect.id==='recharge'&&damage<remaining)score-=damage*.45;
   if(effect.id==='recoil'&&foe.hp<=Math.ceil(foe.maxHp*(effect.fraction||.2)))score-=damage<remaining?40:12;
  }
 }
 let utility=0;
 const side=offensive?'ally':'enemy',stage=battleStages(side,targetIndex)[effect.stat||'attack']||0;
 if(effect.id==='heal')utility=Math.min(target.maxHp-target.hp,target.maxHp*(effect.fraction||.25))*(hpRatio<.45?1.4:.7);
 if(effect.id==='cure_status')utility=majorStatus(target)||Object.keys(volatileState(side,targetIndex)).some(k=>Object.hasOwn(VOLATILE_STATUS_NAMES,k))?13:0;
 if(effect.id==='ailment')utility=canInflictStatus(target,effect.name,side,targetIndex,foe)&&!planned.some(a=>a.target===targetIndex&&a.move?.effect?.id==='ailment')?(battle.turn<=4?10:6):0;
 if(effect.id==='lower_stat')utility=stage>-STAGE_LIMIT?(battle.turn<=3?8:4)*tactics.setup:0;
 if(effect.id==='raise_stat')utility=stage<STAGE_LIMIT?(battle.turn<=3?9:4)*tactics.setup:0;
 if(effect.id==='team_buff')utility=activeEnemies().reduce((sum,i)=>sum+((battleStages('enemy',i)[effect.stat||'attack']||0)<STAGE_LIMIT?5:0),0)*tactics.setup;
 if(effect.id==='weather')utility=battle.weather?.kind===effect.name?0:9*tactics.setup;
 if(effect.id==='stat_bundle')utility=Object.entries(effect.changes||{}).reduce((sum,[key,delta])=>sum+((delta>0&& (battleStages('enemy',enemyIndex)[key]||0)<6)?6:0),0)*tactics.setup;
 if(effect.id==='team_cure')utility=getRoster('enemy').filter(p=>p&&!isEgg(p)&&majorStatus(p)).length*10;
 if(effect.id==='reset_stages'){const tally=team=> (team==='ally'?activeAllies():activeEnemies()).reduce((sum,i)=>sum+Object.values(battleStages(team,i)).reduce((a,b)=>a+b,0),0);utility=Math.max(0,5*(tally('ally')-tally('enemy')));}
 if(effect.id==='terrain')utility=battle.terrain?.type===foe.type?0:8*tactics.setup;
 if(effect.clearRidges)utility+=(battle.sideFields?.enemy?.ridges||0)*7;
 if(effect.clearBarriers){const count=team=>Object.values(battle.sideFields?.[team]?.screens||{}).filter(n=>n>0).length;utility+=Math.max(0,(count('ally')-count('enemy'))*12);}
 if(effect.id==='screen')utility=screenDamageFactor('enemy',effect.category)<1||planned.some(a=>a.move?.effect?.id==='screen'&&a.move?.effect.category===effect.category)?0:12*tactics.setup;
 if(effect.id==='entry_hazard')utility=(battle.sideFields?.ally?.ridges||0)>=3?0:s.party.filter((p,i)=>p.hp>0&&!isEgg(p)&&!battle.allySlots.includes(i)&&!defendTypes(p).includes('Flying')).length*4;
 if(effect.id==='bind')utility=activeBinding('ally',targetIndex)?0:10;
 if(move.chargeState&&!chargedMove('enemy',enemyIndex))score*=.65;
 if(effect.id==='guard'||effect.id==='team_guard')utility=1; // Retain conservative guard scoring.
 if(effect.id==='switch')utility=0;
 if(effect.id==='reveal')utility=(battleStages('ally',targetIndex).evasion||0)>0?7:0;
 if(planned.some(a=>a.move?.effect?.id===effect.id&&['terrain','team_buff','team_guard'].includes(effect.id)))utility*=.25;
 if(tactics.defensive){
  // Defense is valuable early, but do not waste turns stacking beyond +2.
  if(effect.id==='raise_stat'&&['defense','special_defense','specialDefense'].includes(effect.stat))utility=stage<2&&hpRatio>.35?(battle.turn<=4?37:23):0;
  if(effect.id==='heal')utility=hpRatio<=.6?Math.min(target.maxHp-target.hp,target.maxHp*(effect.fraction||.25))*1.25:0;
  if(effect.id==='lower_stat'&&effect.stat==='accuracy')utility=stage>-1&&battle.turn<=4?8:0;
  if(effect.id==='recoil'&&foe.hp/foe.maxHp<.35)score-=22;
 }
 if(tactics.aggressive){
  if(move.category==='status'){
   if(effect.id==='raise_stat'&&['attack','special_attack'].includes(effect.stat)){
    const category=effect.stat==='attack'?'physical':'special';
    const compatible=foe.moves?.some(id=>{const m=validMove(id);return m?.category===category&&m.target==='enemy'&&(foe.movePP?.[id]||0)>0;});
    utility=compatible&&stage<2&&hpRatio>.65?24:0;
   }else if(effect.id==='raise_stat'&&effect.stat==='speed'){
     const rival=battle.allySlots?.[0]??0;
     utility=stage<2&&hpRatio>.65&&combatSpeed('enemy',enemyIndex)<combatSpeed('ally',rival)?22:0;
    }
   else utility*=.3;
  }
 }
 if(tactics.control){
  const foeRatio=foe.hp/Math.max(1,foe.maxHp);
  const opposing=offensive?target:(s.party[battle.allySlots?.[0]??0]||null);
  if(effect.id==='ailment'){
   const persistent=Object.hasOwn(MAJOR_STATUS_NAMES,canonicalStatus(effect.name));
   utility=canInflictStatus(target,effect.name,side,targetIndex,foe)&&hpRatio>.24&&foeRatio>.18?(persistent?40:30):0;
  }
  if(effect.id==='lower_stat'){
   const useful=['defense','special_defense','attack','special_attack','accuracy','evasion','speed'].includes(effect.stat);
   utility=useful&&stage>-2&&hpRatio>.3&&foeRatio>.25?(move.category==='status'?24:17):0;
  }
  if(effect.id==='terrain'){
   const matching=foe.moves?.some(id=>{const m=validMove(id);return m?.type===foe.type&&m.power>0&&(foe.movePP?.[id]||0)>0;});
   utility=matching&&foeRatio>.45&&opposing&&opposing.hp/opposing.maxHp>.35&&(!battle.terrain||battle.terrain.type!==foe.type||battle.terrain.turns<=1)?(battle.terrain&&battle.terrain.type!==foe.type?27:15):0;
  }
  if(offensive&&move.category!=='status'&&predictedMoveDamage(foe,target,move,enemyIndex,targetIndex)>=target.hp)score+=28;
 }
 if(tactics.adaptive){
  const ratio=foe.hp/Math.max(1,foe.maxHp),opponent=offensive?target:s.party[battle.allySlots?.[0]??0];
  const opposingRatio=opponent?opponent.hp/Math.max(1,opponent.maxHp):0;
  const available=(foe.moves||[]).map(id=>validMove(id)).filter(m=>m&&(foe.movePP?.[m.id]||0)>0);
  const attacks=available.filter(m=>m.target==='enemy'&&m.power>0);
  const incoming=(opponent?.moves||[]).map(id=>validMove(id)).filter(m=>m&&m.target==='enemy'&&m.power>0&&(opponent.movePP?.[m.id]||0)>0);
  const physical=incoming.filter(m=>m.category==='physical').length,special=incoming.filter(m=>m.category==='special').length;
  const best=opponent?Math.max(0,...attacks.map(m=>predictedMoveDamage(foe,opponent,m,enemyIndex,battle.allySlots?.[0]??0))):0;
  const canFinish=!!opponent&&best>=opponent.hp;
  if(effect.id==='heal')utility=ratio<=.55&&!canFinish?Math.min(foe.maxHp-foe.hp,foe.maxHp*(effect.fraction||.25))*1.45:0;
  if(effect.id==='raise_stat'){
   const defense=effect.stat==='defense'||effect.stat==='special_defense';
   const relevant=effect.stat==='defense'?physical>=special:effect.stat==='special_defense'?special>=physical:attacks.some(m=>m.category===(effect.stat==='attack'?'physical':effect.stat==='special_attack'?'special':'none'));
   utility=relevant&&stage<2&&ratio>.55&&opposingRatio>.45&&!canFinish?(defense?30:24):0;
    if(effect.stat==='speed')utility=opponent&&stage<2&&ratio>.55&&!canFinish&&combatSpeed('enemy',enemyIndex)<combatSpeed('ally',battle.allySlots?.[0]??0)?22:0;
  }
  if(effect.id==='ailment')utility=canInflictStatus(target,effect.name,side,targetIndex,foe)&&hpRatio>.35&&ratio>.3&&!canFinish?27:0;
  if(effect.id==='lower_stat')utility=stage>-2&&hpRatio>.35&&!canFinish?12:0;
  if(effect.id==='terrain')utility=ratio>.6&&opposingRatio>.6&&!canFinish&&attacks.some(m=>m.type===foe.type)&&battle.terrain?.type!==foe.type?18:0;
  if(offensive&&move.category!=='status'){
   const damage=predictedMoveDamage(foe,target,move,enemyIndex,targetIndex);
   score+=Math.min(damage,target.hp)*.35;
   if(damage>=target.hp)score+=45;
   if(effect.id==='recharge'&&damage<target.hp)score-=damage*.35;
   if(effect.id==='recoil'&&foe.hp<=Math.ceil(foe.maxHp*(effect.fraction||.2)))score-=damage<target.hp?45:15;
  }
 }
 if(tactics.champion&&offensive&&move.category!=='status'){
  const damage=predictedMoveDamage(foe,target,move,enemyIndex,targetIndex);
  score+=Math.min(damage,target.hp)*.3;
  if(move.type===foe.type&&damage>0)score+=3;
 }
 if(move.spread&&offensive){
  for(const q of spreadTargets(move,'enemy',enemyIndex)){
   if(q.side==='ally'&&q.index===targetIndex)continue;
   const other=getCombatant(q.side,q.index);if(!other||other.hp<=0)continue;
   const model=battleDamageModel(foe,other,move,'enemy',enemyIndex,q.side,q.index);
   const hit=moveHitChance(move,'enemy',enemyIndex,q.side,q.index),damage=expectedMoveDamage(model,hit)*averageHitCount(move);
   if(q.side==='ally'){
    const assigned=planned.filter(a=>a.move?.target==='enemy'&&(a.move.spread||a.target===q.index)).reduce((sum,a)=>sum+predictedMoveDamage(battle.enemies[a.enemyIndex],other,a.move,a.enemyIndex,q.index),0);
    const remaining=Math.max(0,other.hp-assigned);score+=Math.min(damage,remaining)*1.2+(remaining>0&&damage>=remaining?18:0);
   }else score-=Math.min(damage,other.hp)*1.5+(damage>=other.hp?35:0);
  }
 }
 if(effect.id==='ailment'&&!canInflictStatus(target,effect.name,side,targetIndex,foe))utility=0;
 score+=utility*chance*tactics.support;
 if(move.category==='status'&&utility<=0)score-=9;
 if((foe.movePP?.[move.id]||0)<=1)score-=tactics.conserve;
 return score;
}
// Limited late-game switches use current visible combat state, not queued commands.
function matchupPressure(attacker,target){
 if(!attacker||!target||attacker.hp<=0||target.hp<=0)return 0;
 const attacks=(attacker.moves||[]).map(validMove).filter(m=>m&&m.category!=='status'&&m.power>0&&m.target==='enemy'&&(attacker.movePP?.[m.id]||0)>0);
 let best=0;
 for(const m of attacks){
  const physical=damageCategory(m)==='physical';
  const model={version:STAT_FORMULA_VERSION,level:attacker.level,targetLevel:target.level,power:effectiveMovePower(m,attacker),
   attack:combatStat(attacker,physical?'attack':'specialAttack'),defense:combatStat(target,physical?'defense':'specialDefense'),
   typeFactor:spreadTypeFactor(m,target),stab:sameTypeBonus(attacker,m),burnFactor:physical&&majorStatus(attacker)==='burn'?.5:1,weatherFactor:weatherDamageFactor(m),
   criticalChance:moveCriticalChance(attacker,m),other:heldDamageFactor(attacker,target)};
  const direct=directMoveDamage(m,attacker,target,model.typeFactor);
  let damage=direct===null?expectedMoveDamage(model,m.accuracy??100)*averageHitCount(m):direct*(m.accuracy??100)/100;
  if(m.chargeState||m.solarCharge&&effectiveBattleWeather()!=='sun'||m.effect?.id==='recharge')damage*=.55;
  best=Math.max(best,damage);
 }
 return best;
}
function trainerSwitchRating(p,opponents,entryDamage=0){
 const hp=p.hp-entryDamage;if(hp<=0||!opponents.length)return -Infinity;
 const threat=Math.max(...opponents.map(q=>matchupPressure(q,p)));
 const pressure=Math.max(...opponents.map(q=>matchupPressure(p,q)/Math.max(1,q.hp)));
 return pressure-Math.min(2,threat/hp)*1.25+hp/Math.max(1,p.maxHp)*.2;
}
function chooseTrainerSwitch(enemyIndex,planned=[]){
 const foe=battle.enemies[enemyIndex];
 if(!foe||trainerDifficulty(battle,foe.level)<3||battle.turn<2||(battle.lastTacticalSwitch&&battle.turn-battle.lastTacticalSwitch<3)||
 (battle.tacticalSwitches||0)>=2||planned.some(a=>a.kind==='switch')||activeBinding('enemy',enemyIndex)||chargedMove('enemy',enemyIndex)||battle.recharges?.enemy?.[enemyIndex]>0)return null;
 const opponents=activeAllies().map(i=>s.party[i]);
 if(!opponents.length)return null;
 const threat=Math.max(...opponents.map(p=>matchupPressure(p,foe)));
 const ownPressure=Math.max(...opponents.map(p=>matchupPressure(foe,p)/Math.max(1,p.hp)));
 if(ownPressure>=1||threat<foe.hp*.45)return null;
 const current=trainerSwitchRating(foe,opponents);
 let best=null;
 for(const [i,p] of battle.enemies.entries()){
  if(!p?.hp||isEgg(p)||battle.enemySlots.includes(i)||planned.some(a=>a.kind==='switch'&&a.target===i))continue;
  const entry=entryHazardDamage(p,battle.sideFields?.enemy?.ridges||0),score=trainerSwitchRating(p,opponents,entry);
  if(score>current+.55&&(!best||score>best.score))best={kind:'switch',enemyIndex,target:i,score};
 }
 return best;
}
function performTrainerSwitch(action,log){
 const from=action.enemyIndex,to=action.target,p=battle.enemies[from],q=battle.enemies[to],slot=battle.enemySlots.indexOf(from);
 if(slot<0||!p?.hp||!q?.hp||isEgg(q)||battle.enemySlots.includes(to)||activeBinding('enemy',from)||chargedMove('enemy',from)||battle.recharges?.enemy?.[from]>0)return false;
 resetBattleStages('enemy',from);resetBattleStages('enemy',to);
 battle.enemySlots[slot]=to;rememberBattleSwitch('enemy',from,to);
 battle.lastTacticalSwitch=battle.turn;battle.tacticalSwitches=(battle.tacticalSwitches||0)+1;
 log.push((p.name||p.type)+' switched out for '+(q.name||q.type)+'.');
 registerEffortParticipants(to,activeAllies());applyEntryHazard('enemy',to,log);activateEntryWeather('enemy',to,log);
 return true;
}
function chooseTrainerAction(enemyIndex,planned=[]){
 const foe=battle?.enemies[enemyIndex],allies=activeAllies();
 if(!foe||!allies.length)return null;
 const charge=chargedMove('enemy',enemyIndex);if(charge)return {enemyIndex,move:validMove(charge.moveId),target:allies.includes(charge.target)?charge.target:allies[0]};
 normalizeMoves(foe);
 const tactical=chooseTrainerSwitch(enemyIndex,planned);if(tactical)return tactical;
 const legal=foe.moves.map(id=>getMove(foe,id)).filter(m=>(foe.movePP?.[m.id]||0)>0);
 if(!legal.length)return {enemyIndex,move:moveFallbacks[0],target:allies[0]};
 const relaxed=(battle.kind==='wild'&&!battle.dragonLegend&&!battle.primordialLegend&&!battle.beastLegend)||battle.kind==='tutorial';
 if(relaxed){
  const attack=legal.filter(m=>m.target==='enemy'&&m.category!=='status'),choices=attack.length?attack:legal;
  const move=choices[Math.floor(Math.random()*choices.length)];
  return {enemyIndex,move,target:move.target==='enemy'?allies[Math.floor(Math.random()*allies.length)]:enemyIndex};
 }
 const candidates=[];
 for(const move of legal){
  const targets=move.target==='enemy'?(move.spread?allies.slice(0,1):allies):move.target==='ally'?activeEnemies():[enemyIndex];
  for(const target of targets)candidates.push({enemyIndex,move,target,score:trainerMoveScore(foe,move,enemyIndex,target,planned)+(Math.random()-.5)*trainerTactics().noise});
 }
 candidates.sort((a,b)=>b.score-a.score);
 return candidates[0]||null;
}
function planEnemyTeam(){
 const choices=[];
 for(const i of activeEnemies()){const choice=chooseTrainerAction(i,choices);if(choice)choices.push(choice)}
 return choices;
}
// Phase 16.8 — one cross-team queue, frozen at the beginning of a turn.
// Non-move field commands resolve ahead of attacks; move priority then Speed
// determines order. Draw a tie key once per action, never inside the comparator.
function orderBattleActions(actions,enemyChoices,speedFor=combatSpeed,moveFor=validMove,rng=Math.random){
 const entries=[
  ...actions.map(action=>({side:'ally',index:action.actor,action,move:action.kind==='move'?moveFor(action.moveId):null})),
  ...enemyChoices.map(action=>({side:'enemy',index:action.enemyIndex,action,move:action.move}))
 ];
 return entries.map((entry,ordinal)=>({...entry,ordinal,command:entry.side==='ally'&&entry.action.kind!=='move'||entry.action.kind==='switch'?1:0,
  priority:Number.isFinite(entry.move?.priority)?entry.move.priority:0,
  speed:speedFor(entry.side,entry.index),tie:rng()}))
  .sort((a,b)=>b.command-a.command||b.priority-a.priority||b.speed-a.speed||a.tie-b.tie||a.ordinal-b.ordinal);
}
function recentBattleLog(){
 if(!battle?.lastTurnLog?.length)return '';
 return '<details class="combatLog" open><summary>Last turn · '+battle.lastTurnLog.length+' events</summary>'
  +'<ol>'+battle.lastTurnLog.slice(-18).map(entry=>'<li>'+escapeHtml(entry)+'</li>').join('')+'</ol></details>';
}

async function resolveTeamTurn(){
 if(!battle)return;
 const currentBattle=battle,log=[];
 battle.phase='resolve';battle.impact='';battle.lastTarget=null;battle.lastVfx=null;
 const actions=battle.pending.slice();battle.pending=[];battle.switchRedirects={ally:{},enemy:{}};
 // Choose both teams' moves before resolving either team's actions.
 const queue=orderBattleActions(actions,planEnemyTeam());
 for(const entry of queue){
  if(battle!==currentBattle)return;
  if(!activeAllies().length||!activeEnemies().length)break;
  const active=entry.side==='ally'?activeAllies():activeEnemies();
  if(!active.includes(entry.index))continue;
  const before=log.length;battle.lastVfx=null;
  battle.acted||={ally:{},enemy:{}};battle.acted[entry.side][entry.index]=true;
  if(entry.side==='ally')performPlayerAction(entry.action,log);
  else{
   const {enemyIndex,move,target}=entry.action;
   if(entry.action.kind==='switch')performTrainerSwitch(entry.action,log);
   else performMove(battle.enemies[enemyIndex],move,'enemy',enemyIndex,target,log);
  }
  if(battle!==currentBattle)return; // capture ended battle
  const fx=battle.lastVfx;
  await narrateCombatEvents(log.slice(before),fx);
  if(battle!==currentBattle)return;
 }
 if(battle!==currentBattle)return;
 if(!s.party.some(p=>!isEgg(p)&&p.hp>0)&&battle.paragon)return blackout();
 if(!s.party.some(p=>!isEgg(p)&&p.hp>0)&&(battle.eclipseHQ||battle.eclipseOperation||battle.postgameRival))return blackout();
 if(!battle.enemies.some(p=>p.hp>0)){await narrateCombatEvents(['Victory!'],null);if(battle===currentBattle)return endBattle(true,'Victory!',true);return}
 if(battle!==currentBattle)return;
 const beforeEffects=log.length;
 endOfTeamTurn(log);
 battle.guards={};battle.enemyGuards={};
 await narrateCombatEvents(log.slice(beforeEffects),null);
 if(battle!==currentBattle)return;
 if(!s.party.some(p=>!isEgg(p)&&p.hp>0)&&battle.paragon)return blackout(); // A mutual knockout cannot earn a championship victory.
 if(!s.party.some(p=>!isEgg(p)&&p.hp>0)&&(battle.eclipseHQ||battle.eclipseOperation||battle.postgameRival))return blackout();
 if(!battle.enemies.some(p=>p.hp>0)){await narrateCombatEvents(['Victory!'],null);if(battle===currentBattle)return endBattle(true,'Victory!',true);return}
 if(!s.party.some(p=>!isEgg(p)&&p.hp>0))return blackout();
 battle.enemySlots=battle.enemySlots.filter(i=>battle.enemies[i]?.hp>0);
 const beforeEntry=log.length;refillEnemyTeam(log);refillAllyTeam(log);
 await narrateCombatEvents(log.slice(beforeEntry),null);if(battle!==currentBattle)return;
 if(!s.party.some(p=>!isEgg(p)&&p.hp>0))return blackout();
 if(!battle.enemies.some(p=>p.hp>0)){await narrateCombatEvents(['Victory!'],null);if(battle===currentBattle)return endBattle(true,'Victory!',true);return;}
 battle.lastTurnLog=log.slice(-30);
 battle.switchRedirects={ally:{},enemy:{}};battle.turn++;battle.acted={ally:{},enemy:{}};battle.acting=0;battle.phase='choose';battle.uiMenu='root';
 save();
 renderBattle('Choose an action.');
}
function capture(){if(battle&&battle.kind==='wild')queueBattleAction({kind:'capture'})}

// v30 Evolution progression. Chains are authored in data/critters.json.
// Evolutions consume no items or money, cannot affect opponents, and
// use the existing world species plus the reserved starter families.
const EVOLUTION_STONE_TYPES=['Grass','Water','Fire','Rock','Electric','Ice','Flying','Shadow','Ghost','Venom','Psychic','Fighting','Normal','Steel','Ground'];
const EVOLUTION_STONES=Object.fromEntries(EVOLUTION_STONE_TYPES.map(type=>[type+' Stone',type]));
function evolutionRules(sp){return Array.isArray(sp?.evolutionBranches)?sp.evolutionBranches:sp?.evolvesTo?[sp.evolvesTo]:[]}
function evolutionRule(p,selector=null){
 const sp=speciesFor(p),rules=evolutionRules(sp);
 // Stone branches stay manual; the thunderbird chooses its qualifying day/night or faint branch.
 if(selector)return rules.find(r=>r.speciesId===selector||r.stone===selector)||null;
 if(sp?.speciesId==='cr-123-updrift'){
  if((p.faintCount||0)>=15)return rules.find(r=>r.condition?.kind==='faints')||null;
  return rules.find(r=>r.condition?.kind==='day'&&worldHour()>=7&&worldHour()<17||r.condition?.kind==='night'&&(worldHour()>=20||worldHour()<5))||null;
 }
 return sp?.evolvesTo||null;
}
function evolutionTarget(rule){return rule?.speciesId?speciesRegistry.get(rule.speciesId):null}
function evolutionConditionLabel(rule){
 if(!rule)return '';
 const level='Lv '+(rule.minLevel||1)+(rule.stone?' · '+rule.stone:'');
 const condition=rule.condition;
 if(!condition)return level;
 if(condition.kind==='night')return level+' · nighttime (20:00–05:00)';
 if(condition.kind==='day')return level+' · daytime (07:00–17:00)';
 if(condition.kind==='badge')return level+' · '+(condition.minimum||1)+' badge'+((condition.minimum||1)>1?'s':'');
 if(condition.kind==='area')return level+' · '+(CRITTER_AREA_LABELS[condition.areaId]||condition.areaId);
 if(condition.kind==='nightWins')return condition.minimum+' nighttime battle wins while participating';
 if(condition.kind==='faints')return condition.minimum+' lifetime faints';
 return level;
}
function evolutionReady(p,usingStone=false,selector=null){
 if(!p?.speciesId||p.hp<=0)return false;
 const rule=evolutionRule(p,selector),next=evolutionTarget(rule);
 if(!rule||!next||!Number.isInteger(rule.minLevel)||p.level<rule.minLevel)return false;
 if(rule.manualOnly&&(!usingStone||selector!==rule.speciesId))return false;
 const specialBeast=p.speciesId==='cr-127-aerobun'&&next.speciesId==='cr-152-roundpaw'&&rule.manualOnly===true&&rule.condition?.kind==='badge'&&rule.condition.minimum===8&&rule.minLevel===45&&next.types?.length===1&&next.types[0]==='Beast';
 if(next.speciesId===p.speciesId||!Array.isArray(next.types)||(!specialBeast&&next.types.some(t=>['Dragon','Primordial','Beast'].includes(t))))return false;
 if(rule.stone&&(!usingStone||!EVOLUTION_STONES[rule.stone]||(s.inventory?.[rule.stone]||0)<1))return false;
 const condition=rule.condition;
 if(!condition)return true;
 if(p.speciesId==='cr-123-updrift'&&(p.faintCount||0)>=15&&condition.kind!=='faints')return false;
 switch(condition.kind){
  case 'nightWins':return (p.nightWins||0)>=condition.minimum;
  case 'faints':return (p.faintCount||0)>=condition.minimum;
  case 'night':return worldHour()>=20||worldHour()<5;
  case 'day':return worldHour()>=7&&worldHour()<17;
  case 'badge':return s.badges>=(condition.minimum||1);
  case 'area':return s.area===condition.areaId;
  default:return false;
 }
}
function registerEvolution(p,fromId){
 // Evolution counts as a new obtained species without falsifying beam captures.
 const id=p.speciesId;if(!validCollectionSpecies(id))return;
 const col=collectionData(),stamp=encounterStamp();
 if(!col.seen[id])col.seen[id]={firstArea:stamp.area,firstDay:stamp.day,encounters:0,lastArea:stamp.area,discoveredBy:'evolution'};
 if(!col.caught[id])col.caught[id]={firstArea:stamp.area,firstDay:stamp.day,firstLevel:p.level,captures:0,obtainedBy:'evolution',evolvedFrom:fromId};
}
function evolveCritter(p,usingStone=false,selector=null){
 if(!evolutionReady(p,usingStone,selector))return null;
 const from=speciesFor(p),rule=evolutionRule(p,selector),to=evolutionTarget(rule);
 if(!from||!to)return null;
 // Only a deliberate party-screen evolution consumes a stone.
 if(rule.stone)s.inventory[rule.stone]--;
 const oldMax=p.maxHp,oldHP=p.hp,oldPP={...(p.movePP||{})},oldMoves=[...(p.moves||[])];
 const evolvedId=to.speciesId;
 const history=Array.isArray(p.evolutionHistory)?p.evolutionHistory.slice(-19):[];
 history.push({from:from.speciesId,to:evolvedId,level:p.level,day:s.worldDay||1,area:s.area});
 p.evolutionHistory=history;
 p.speciesId=evolvedId;
 refreshSpeciesMetadata(p);
 recalculateCritterHP(p,STAT_FORMULA_VERSION,Array.isArray(from.evolutionBranches),oldHP,oldMax);
 // Upgrade equipped moves to evolved learnset, retaining any shared PP.
 p.moves=oldMoves;p.movePP=oldPP;normalizeMoves(p);
 registerEvolution(p,from.speciesId);
 save();
 return {from:from.name,to:to.name,level:p.level,fromId:from.speciesId,toId:evolvedId,gender:p.gender||null};
}
function tryEvolveChain(p,limit=2,usingStone=false,selector=null){
 const results=[];for(let i=0;i<limit;i++){const result=evolveCritter(p,usingStone,selector);if(!result)break;results.push(result);usingStone=false;selector=null}
 if(results.length){s.evolutionNews=Array.isArray(s.evolutionNews)?s.evolutionNews:[];s.evolutionNews.push(...results);s.evolutionNews=s.evolutionNews.slice(-20);save()}
 return results;
}
function flushEvolutionNotices(){
 const records=Array.isArray(s?.evolutionNews)?s.evolutionNews:[];
 if(!records.length)return;
 s.evolutionNews=[];for(const e of records)indexNotice(e.from+' evolved into '+e.to+' at Lv '+e.level+'!');save();
}
function routeEvolutionNotices(){
 // Retain the persisted presentation queue until the field modal closes.
 // The gameplay change is already committed; skipping affects presentation only.
 if(typeof window!=='undefined'&&window.CRITTERS_EVOLUTION_CINEMATIC)return;
 flushEvolutionNotices();
}
function startEvolutionCinematics(onDone){
 if(typeof window==='undefined')return false;
 const cinematic=window.CRITTERS_EVOLUTION_CINEMATIC;
 if(cinematic?.isActive())return true;
 const record=s?.evolutionNews?.[0];
 if(!record||battle||!cinematic||screen!=='game')return false;
 const owner=s,previousModal=modal;
 const to=speciesRegistry.get(record.toId);
 const from=speciesRegistry.get(record.fromId)||speciesRegistry.get(to?.evolvesFrom)||[...speciesRegistry.values()].find(sp=>sp.name===record.from);
 const art=sp=>sp?critterSpritePath({...sp,gender:record.gender}):null;
 try{
  finishWatchGesture(false);releaseMovement();suspendWorldNotice();modal=true;
  const started=cinematic.play({...record,fromSprite:art(from),toSprite:art(to),type:to?.types?.[0]||from?.types?.[0]},()=>{
   if(s!==owner)return;
   if(s.evolutionNews?.[0]===record){s.evolutionNews.shift();save();}
   if(!startEvolutionCinematics(onDone))onDone();
  });
  if(started)return true;
 }catch(error){console.error('Evolution presentation unavailable:',error);}
 // A failed presentation must not obstruct gameplay or consume another item.
 modal=previousModal;flushEvolutionNotices();return false;
}
function evolutionNotification(){
 const records=Array.isArray(s?.evolutionNews)?s.evolutionNews:[];
 s.evolutionNews=[];
 return records.length?'<div class="evoNotices"><div class="evoPulse" aria-hidden="true">✦</div><strong>✧ Evolution!</strong>'+records.map(e=>'<p>'+escapeHtml(e.from)+' evolved into <b>'+escapeHtml(e.to)+'</b> at Lv '+e.level+'!</p>').join('')+'</div>':'';
}
function evolutionChainInfo(sp){
 if(!sp)return '';
 const family=Array.isArray(sp.evolutionBranches)?sp:speciesRegistry.get(sp.evolvesFrom);
 if(Array.isArray(family?.evolutionBranches)){
  const heading='<div class="watchSectionTitle">Evolution family</div><div class="evoLine"><div class="evoStage"><strong>'+escapeHtml(family.name)+'</strong>'+critterTypeLabels(family.types)+'<small>Base form</small></div>';
  const rows=family.evolutionBranches.map(rule=>{const next=evolutionTarget(rule);return next?'<div class="evoStage"><strong>'+escapeHtml(next.name)+'</strong>'+critterTypeLabels(next.types)+'<small>'+escapeHtml(evolutionConditionLabel(rule))+'</small></div>':''}).join('');
  return heading+rows+'</div><div class="watchReadOnly">'+(sp.speciesId===family.speciesId?(family.speciesId==='cr-123-updrift'?'Evolve during daytime or nighttime from Lv 25, or after 15 lifetime faints. Ghost takes precedence.':'Choose one evolution using its matching stone in Party or Bag. Crownmane is a deliberate Party evolution after eight badges at Lv 45.'):'Final form; no further evolution.')+'</div>';
 }
 const seen=new Set(),backward=[];let cursor=sp;
 while(cursor?.evolvesFrom&&!seen.has(cursor.speciesId)&&backward.length<3){
  seen.add(cursor.speciesId);const parent=speciesRegistry.get(cursor.evolvesFrom);if(!parent)break;backward.unshift(parent);cursor=parent;
 }
 const chain=[...backward,sp],conditions=[];
 cursor=sp;
 while(cursor?.evolvesTo&&chain.length<4&&!seen.has('forward:'+cursor.speciesId)){
  seen.add('forward:'+cursor.speciesId);const rule=cursor.evolvesTo,next=evolutionTarget(rule);
  if(!next||chain.some(v=>v.speciesId===next.speciesId))break;
  conditions.push({from:cursor,to:next,rule});chain.push(next);cursor=next;
 }
 const rows=[];
 for(let i=0;i<chain.length;i++){
  const stage=chain[i],rule=i<chain.length-1?chain[i].evolvesTo:null;
  rows.push('<div class="evoStage"><strong>#'+String(critterIndexNumber(stage)).padStart(3,'0')+' '+escapeHtml(stage.name)+'</strong>'
   +critterTypeLabels(stage.types||[])+'</div>');
  if(rule&&i<chain.length-1)rows.push('<div class="evoArrow">↓ '+escapeHtml(evolutionConditionLabel(rule))+'</div>');
 }
 return '<div class="watchSectionTitle">Evolution family</div><div class="evoLine">'+(rows.join('')||'<div>No evolutions</div>')+'</div>'
  +(sp.evolvesTo?'<div class="watchReadOnly">Next evolution: '+escapeHtml(evolutionConditionLabel(sp.evolvesTo))+'. Eligible Critters evolve when leveling up, or on the Party screen when the condition is met. Stone evolutions require a stone in your bag and a deliberate Party screen action.</div>'
  :'<div class="watchReadOnly">No further evolution is currently assigned.</div>');
}
function partyEvolutionControls(p,i){
 const sp=speciesFor(p),rules=evolutionRules(sp);
 return rules.map(rule=>{
  const next=evolutionTarget(rule);if(!next)return '';
  const selector=Array.isArray(sp?.evolutionBranches)?rule.speciesId:null;
  return '<div class="evoPartyRow"><span>Evolution → '+escapeHtml(next.name)+' · '+escapeHtml(evolutionConditionLabel(rule))+'</span>'
   +'<button class="btn" type="button" data-evolve-party="'+i+'"'+(selector?' data-evolve-target="'+escapeHtml(selector)+'"':'')+' '+(!evolutionReady(p,true,selector)?'disabled':'')+'>'+(rule.stone?'Use Stone & Evolve':'Evolve')+'</button></div>';
 }).join('');
}

// Gen III growth curves; original Critters default to medium-fast until species growth metadata is authored.
function growthExperience(level,group='medium-fast'){
 const n=boundedStatInteger(level,1,100,1),c=n*n*n;
 if(n===1)return 0;
 switch(group){
  case 'fast':return Math.floor(4*c/5);
  case 'medium-slow':return Math.max(0,Math.floor(6*c/5)-15*n*n+100*n-140);
  case 'slow':return Math.floor(5*c/4);
  case 'erratic':return n<=50?Math.floor(c*(100-n)/50):n<=68?Math.floor(c*(150-n)/100):n<=98?Math.floor(c*Math.floor((1911-10*n)/3)/500):Math.floor(c*(160-n)/100);
  case 'fluctuating':return n<=15?Math.floor(c*(Math.floor((n+1)/3)+24)/50):n<=36?Math.floor(c*(n+14)/50):Math.floor(c*(Math.floor(n/2)+32)/50);
  default:return c;
 }
}
function experienceToNextLevel(p){
 const n=boundedStatInteger(p?.level,1,100,1);if(n>=MAX_CRITTER_LEVEL)return 0;
 const group=speciesFor(p)?.growthRate||'medium-fast';
 return Math.max(1,growthExperience(n+1,group)-growthExperience(n,group));
}
function migrateGrowthExperience(p){
 if(!p||isEgg(p)||p.xpSchema===1)return;
 const oldNeed=Math.max(12,(p.level||1)*12),newNeed=experienceToNextLevel(p);
 const oldProgress=Math.max(0,Math.min(oldNeed-1,Math.floor(Number(p.xp)||0)));
 p.xp=newNeed?Math.min(newNeed-1,Math.floor(oldProgress*newNeed/oldNeed)):0;
 p.xpSchema=1;
}
function emeraldExperienceGain(foe,participants,trainer=false){
 if(participants<=0)return 0;
 const sp=speciesFor(foe),stats=sp?.baseStats||foe?.baseStats;
 const sum=Object.values(stats||{}).reduce((a,b)=>a+(Number(b)||0),0);
 // Original-species provisional yields, not copied Pokémon species data.
 const yieldValue=boundedStatInteger(sp?.baseExperience,1,255,Math.max(1,Math.min(255,Math.round(sum/3)||91)));
 const shared=Math.max(1,Math.floor(Math.floor(yieldValue*boundedStatInteger(foe?.level,1,100,1)/7)/participants));
 return trainer?Math.floor(shared*1.5):shared;
}
function nextLevelMove(p){
 if(p?.level>=MAX_CRITTER_LEVEL)return null;
 const spec=speciesFor(p);
 return registeredLearnset(spec).find(e=>e.level>p.level&&validMove(e.moveId))||null;
}
function awardExperience(p,xp){
 if(!p||isEgg(p))return [];
 if(p.level>=MAX_CRITTER_LEVEL){p.level=MAX_CRITTER_LEVEL;p.xp=0;return []}
 const events=[];
 p.xp=Math.max(0,Number.isFinite(p.xp)?p.xp:0)+Math.max(0,Math.floor(xp));
 // Gen III growth thresholds; preserve within-level XP and derive HP on level-up.
 while(p.level<MAX_CRITTER_LEVEL&&p.xp>=experienceToNextLevel(p)){
  p.xp-=experienceToNextLevel(p);
  p.level++;
  if(p.level===MAX_CRITTER_LEVEL)p.xp=0;
  const oldMax=p.maxHp,oldHP=p.hp;
  if(STAT_FORMULA_VERSION===2)recalculateCritterHP(p);
  else{
   p.maxHp=geneticValue(p.genetics?.hp)>0?combatStat(p,'hp'):oldMax+4;
   p.hp=oldHP<=0?0:Math.min(p.maxHp,oldHP+Math.max(0,p.maxHp-oldMax));
  }
  events.push((p.name||p.type)+' reached Lv '+p.level+'!');
  const learned=gainLevelMoves(p);
  if(learned.length)events.push((p.name||p.type)+' learned '+learned.join(', ')+'.');
  const evolved=tryEvolveChain(p);
  for(const result of evolved)events.push(result.from+' evolved into '+result.to+'!');
 }
 return events;
}
// Track once per completed, genuinely defeated nighttime battle, only for
// individuals that actually participated as Duskray (not bench or capture).
function recordDuskrayNightVictory(b,won,defeated,party){
 if(!b||b.nightVictoryRecorded||!won||!defeated||b.kind==='tutorial'||!b.startedAtNight)return [];
 b.nightVictoryRecorded=true;
 const affected=[];
 for(const i of new Set(b.nightWinEligible||[])){
  const p=party[i];if(p?.speciesId!=='cr-137-strikeling')continue;
  p.nightWins=Math.min(35,Math.max(0,Math.floor(Number(p.nightWins)||0))+1);affected.push(p);
 }
 return affected;
}
function endBattle(won,message,defeated){
 const b=battle,originalMessage=message,startingMoney=s.money;clearCombatNarrator();battle=null;$('close').hidden=false;
 for(const result of recordDuskrayNightVictory(b,won,defeated,s.party)){
  if(result.hp>0&&result.nightWins>=35){const evolved=tryEvolveChain(result,1);if(evolved.length)message+=' '+evolved[0].from+' evolved into '+evolved[0].to+'!';}
 }
 if(b.kind==='trainer'&&won&&defeated)s.trainerProgress.wins++;else if(!won&&b.kind!=='tutorial')s.trainerProgress.losses++;
 if(b.kind==='tutorial'){s.introComplete=true;if(hoshinoActive())completeHoshinoOpening(s);s.party.forEach(p=>{if(isEgg(p))return;p.hp=p.maxHp;cureMajorStatus(p);refillMovePP(p)})}
 else if(b.champion&&defeated&&won){if(recordChampionWin(s)){s.money+=b.award||0;s.defeated[b.id]=true;message+=' You defeated your childhood rival and won the championship battle!';build();}}
 else if(b.paragon&&defeated&&won){if(recordParagonWin(b.id,s)){s.money+=b.award||0;s.defeated[b.id]=true;message+=' Paragon victory recorded. '+(paragonStatus(s).championEligible?'You are eligible to challenge the Champion.':'The next chamber is unlocked.');build();}}
 else if(b.paragon&&!won){s.money=Math.max(0,s.money-Math.floor(s.money*0.1));recoverParagonDefeat();message+=' Previous Paragon victories are preserved.';}
 else if(defeated&&won){s.money+=b.award||0;if(b.id==='quest-garden'&&s.sideQuests?.['garden-challenge']?.status==='active')s.sideQuests['garden-challenge'].won=true;else if(b.id&&b.id!=='tutorial')s.defeated[b.id]=true;
  if(b.eclipseOperation){normalizeStoryState(s);message+=' Field report recorded in your Critter Index.';}
  if(b.eclipseHQ){normalizeStoryState(s);build();message+=' Headquarters progress recorded.';}
  const g=GYM_CHALLENGES.find(g=>g.active&&g.leaderId===b.id);
  if(g&&awardGymBadge(g)){message+=g.number===1?' You earned your first badge! The Critter Index vegetation cutter is now unlocked.':' You earned the '+(g.badgeName||'regional badge '+g.number)+'!';}
 }
 else if(!won){s.money=Math.max(0,s.money-Math.floor(s.money*0.1));s.party.forEach(p=>{if(!isEgg(p)){p.hp=p.maxHp;cureMajorStatus(p)}});if(hoshinoActive()){const nav=hoshinoRuntime.nav;if(!nav.restore(s.hoshinoLastCenter,hoshinoCapabilities()))nav.restore(hoshinoRuntime.initial,hoshinoCapabilities());s.hoshinoPosition=nav.position();}else{s.area='town';s.x=17;s.y=15;}build()}
 // Turn narration already reports attacks, XP, learned moves and evolutions.
 const evolveMessages=typeof window!=='undefined'&&window.CRITTERS_EVOLUTION_CINEMATIC?'':evolutionNotification();
 const afterBattle=()=>{close();if(b.postgameRival&&won&&defeated)return say(['Rival: That was our best battle yet. Our journey is far from over.']);if(b.eclipseHQ&&won&&defeated)return say([ECLIPSE_HQ_OPPONENTS.find(q=>q.id===b.id).after]);if(b.beastLegend&&won){if(beastAlreadyCaptured(s)){build();return say(['Feralune is registered in your Critter Index. The Beast legend is complete.']);}return say(['Feralune retreats into the reeds. You may approach it again when you are ready.']);}if(b.primordialLegend&&won){if(primordialAlreadyCaptured(s)){build();return say(['Eonolith is registered in your Critter Index. The Primordial legend is complete.']);}return say(['Eonolith returns to the stone platform. You may approach it again when you are ready.']);}if(b.dragonLegend&&won){if(dragonAlreadyCaptured(s)){build();return say(['Drakoryn is registered in your Critter Index. The Dragon legend is complete.']);}return say(['Drakoryn withdraws to rest. You may approach it again when you are ready.']);}if(b.champion&&won&&defeated)return championCeremony();if(b.eclipseOperation&&won&&defeated)return say([ECLIPSE_OPERATIONS.find(q=>q.id===b.id).after]);if(b.rivalJourney&&won&&defeated)return say([RIVAL_JOURNEY.find(q=>q.id===b.id).after]);if(b.kind==='tutorial')say(hoshinoActive()?['Your friendly match is complete. Your team is fully healed.','The southern Route 1 and western coastal exits are now open.','Lower wild Critters’ HP before using the Index capture beam.']:['Researcher: Excellent! Your team is fully healed.','Travel east to Route 1 and walk in rice fields to find wild Critters.','Lower wild Critters’ HP before using the Index capture beam.']);if(b.id==='leader'){build();storyGrassBadgeScene()}};
 save();
 if(won){
  // Capture success and newly awarded progression were not in the turn narrator.
  const notices=[];
  if(originalMessage.startsWith('Capture successful!'))notices.push(originalMessage);
  if(s.money>startingMoney)notices.push('You received '+(s.money-startingMoney)+' money.');
  const progression=message.slice(originalMessage.length).trim();if(progression)notices.push(progression);
  const finishVictory=()=>{afterBattle();if(notices.length)notifyWorld(notices);};
  if(typeof window==='undefined'||!window.CRITTERS_EVOLUTION_CINEMATIC||!startEvolutionCinematics(finishVictory))finishVictory();
  return;
 }
 // Keep the distinct defeat/recovery flow; only the redundant victory modal is removed.
 open('Defeated','<p>'+message+'</p>'+evolveMessages+(b.kind==='tutorial'?'<p>The researcher heals both starters. No money penalty applies.</p>':'')+'<button class="btn primary" id="battleDone">Continue</button>');
 $('battleDone').onclick=()=>{if(typeof window==='undefined'||!window.CRITTERS_EVOLUTION_CINEMATIC||!startEvolutionCinematics(afterBattle))afterBattle();};
}
function blackout(){
 const wasParagon=battle?.paragon===true,wasTutorial=battle?.kind==='tutorial';if(battle&&!wasTutorial)s.trainerProgress.losses++;clearCombatNarrator();battle=null;$('close').hidden=false;
 if(!wasTutorial)s.money=Math.max(0,s.money-Math.floor(s.money*0.1));s.party.forEach(p=>{if(!isEgg(p)){p.hp=p.maxHp;cureMajorStatus(p)}});
 if(wasParagon){recoverParagonDefeat();}else if(wasTutorial){s.introComplete=true;if(hoshinoActive())completeHoshinoOpening(s);else{s.area='lab';s.x=17;s.y=14;}s.party.forEach(p=>{if(!isEgg(p))refillMovePP(p)})}else{if(hoshinoActive()){const nav=hoshinoRuntime.nav;if(!nav.restore(s.hoshinoLastCenter,hoshinoCapabilities()))nav.restore(hoshinoRuntime.initial,hoshinoCapabilities());s.hoshinoPosition=nav.position();}const target=centerArrival(s.lastCenter);s.area=target?.room||'village';s.x=target?.x??17;s.y=target?.y??16;s.face='up'}build();resetOutdoorCamera();save();
 open('Blackout','<p>'+(wasTutorial?'Your friendly tutorial match ended. The researcher healed your starter without a penalty.':wasParagon?'Your party recovered at championship reception. Previous Paragon victories are preserved.':'Your whole party fainted. You lost a little money and recovered at your last Critter Center.')+'</p><button class="btn primary" id="blackoutDone">Continue</button>');$('blackoutDone').onclick=close
}
function center(){
 const parent=townServiceParent();if(!hoshinoActive()){ensureMapDiscovery();if(REGION_MAP_PLACES.some(p=>p.id===parent&&p.kind==='center'))s.discoveredCenters[parent]=true;}
 if(!hoshinoActive())s.lastCenter=parent;s.party.forEach(p=>{if(isEgg(p))return;p.hp=p.maxHp;cureMajorStatus(p);refillMovePP(p)});save();indexNotice('Your party has been fully healed.');
 open('Critter Center','<p>Manage party storage or install modules.</p><div class="options"><button class="btn" id="manageParty">Manage Party / Home Storage</button><button class="btn" id="manageModules">Install Critter Index Modules</button><button class="btn" id="centerDone">Leave</button></div>');
 $('manageParty').onclick=manageParty;$('manageModules').onclick=manageModules;$('centerDone').onclick=close
}
// Center-only storage browser. Filters are ephemeral UI state, not save data.
let centerStorageSearch='',centerStorageSort='recent',centerStoragePage=0,centerSwapSlot=0;
const CENTER_STORAGE_PAGE_SIZE=16;
// Commit party transfers as a single saved change. A failed storage write
// must not leave the UI showing a transfer that will disappear on reload.
function commitCenterPartyChange(change){
 if(!s||battle)return false;
 const party=s.party.slice(),storage=s.storage.slice();
 change();
 if(save())return true;
 s.party=party;s.storage=storage;
 return false;
}
function manageParty(){
 const partyCount=s.party.length;
 const regularCount=s.party.filter(p=>!isEgg(p)).length;
 if(isEgg(s.party[centerSwapSlot]))centerSwapSlot=Math.max(0,s.party.findIndex(p=>!isEgg(p)));
 centerSwapSlot=Math.max(0,Math.min(centerSwapSlot,partyCount-1));
 const list=s.party.map((p,i)=>isEgg(p)?'<div class="centerPartyRow">Slot '+(i+1)+' · Egg (transfer at home terminal)</div>':'<div class="centerPartyRow"><b>Slot '+(i+1)+': '+escapeHtml(p.name||p.type)+critterGenderLabel(p)+' · Lv '+p.level+'</b> <small>'+escapeHtml(defendTypes(p).join('/'))+' · HP '+p.hp+'/'+p.maxHp+'</small> '
  +'<button class="btn" data-party-up="'+i+'" '+(!i?'disabled':'')+'>↑</button> '
  +'<button class="btn" data-party-down="'+i+'" '+(i===partyCount-1?'disabled':'')+'>↓</button> '
  +'<button class="btn" data-store="'+i+'" '+(regularCount<=1?'disabled':'')+'>Send Home</button></div>').join('');
 const term=centerStorageSearch.trim().toLowerCase();
 const matching=s.storage.map((p,i)=>({p,i})).filter(({p})=>!isEgg(p)).filter(({p})=>!term||
  (p.name||p.type||'').toLowerCase().includes(term)||defendTypes(p).some(t=>t.toLowerCase().includes(term))||
  String(p.level).includes(term));
 if(centerStorageSort==='name')matching.sort((a,b)=>(a.p.name||a.p.type).localeCompare(b.p.name||b.p.type)||a.i-b.i);
 if(centerStorageSort==='level')matching.sort((a,b)=>b.p.level-a.p.level||a.i-b.i);
 const pages=Math.max(1,Math.ceil(matching.length/CENTER_STORAGE_PAGE_SIZE));
 centerStoragePage=Math.max(0,Math.min(centerStoragePage,pages-1));
 const selected=matching.slice(centerStoragePage*CENTER_STORAGE_PAGE_SIZE,(centerStoragePage+1)*CENTER_STORAGE_PAGE_SIZE);
 const stored=selected.map(({p,i})=>'<div class="centerPartyRow"><b>'+escapeHtml(p.name||p.type)+critterGenderLabel(p)+' · Lv '+p.level+'</b> <small>'+escapeHtml(defendTypes(p).join('/'))+' · HP '+p.hp+'/'+p.maxHp+'</small> '
  +'<button class="btn" data-retrieve="'+i+'" '+(partyCount>=PARTY_LIMIT?'disabled':'')+'>Add to Party</button> '
  +'<button class="btn" data-swap-storage="'+i+'" '+(!partyCount?'disabled':'')+'>Swap</button></div>').join('')
  ||'<p class="muted">No stored Critters match your search.</p>';
 const partySlots=s.party.map((p,i)=>isEgg(p)?'':'<option value="'+i+'" '+(i===centerSwapSlot?'selected':'')+'>Slot '+(i+1)+': '+escapeHtml(p.name||p.type)+'</option>').join('');
 open('Critter Center · Party Maintenance','<p>Active party ('+partyCount+'/'+PARTY_LIMIT+') · Home storage ('+s.storage.length+')</p>'
  +'<p class="muted">Reorder with ↑/↓. Send and retrieve Critters here, or swap directly even when all eight slots are full. The watch remains read-only outside Centers.</p>'
  +'<div class="options">'+list+'</div><h3>Home Storage</h3>'
  +'<div class="centerStorageControls"><label>Search name, type or level <input id="centerStorageSearch" type="search" placeholder="Find a stored Critter" value="'+escapeHtml(centerStorageSearch)+'"></label> '
  +'<button class="btn" id="centerStorageFind">Search</button> '
  +'<label>Sort <select id="centerStorageSort"><option value="recent" '+(centerStorageSort==='recent'?'selected':'')+'>Stored order</option><option value="name" '+(centerStorageSort==='name'?'selected':'')+'>Name</option><option value="level" '+(centerStorageSort==='level'?'selected':'')+'>Highest level</option></select></label></div>'
  +'<p>Swap with <select id="centerSwapSlot">'+partySlots+'</select></p>'
  +'<p class="muted">Showing '+selected.length+' of '+matching.length+' matching stored Critters (page '+(centerStoragePage+1)+'/'+pages+')</p>'
  +'<div class="options">'+stored+'</div>'
  +'<div><button class="btn" id="centerStoragePrev" '+(!centerStoragePage?'disabled':'')+'>Previous</button> '
  +'<button class="btn" id="centerStorageNext" '+(centerStoragePage>=pages-1?'disabled':'')+'>Next</button></div>'
  +'<button class="btn" id="partyBack">Back</button>');
 const applySearch=()=>{centerStorageSearch=$('centerStorageSearch').value;centerStoragePage=0;manageParty()};
 $('centerStorageFind').onclick=applySearch;
 $('centerStorageSearch').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();applySearch()}};
 $('centerStorageSort').onchange=e=>{centerStorageSort=e.target.value;centerStoragePage=0;manageParty()};
 $('centerSwapSlot').onchange=e=>{centerSwapSlot=Number(e.target.value)};
 $('centerStoragePrev').onclick=()=>{centerStoragePage--;manageParty()};
 $('centerStorageNext').onclick=()=>{centerStoragePage++;manageParty()};
 document.querySelectorAll('[data-party-up],[data-party-down]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.partyUp??b.dataset.partyDown),j=b.hasAttribute('data-party-up')?i-1:i+1;
  if(i<0||j<0||i>=s.party.length||j>=s.party.length)return;
  commitCenterPartyChange(()=>{[s.party[i],s.party[j]]=[s.party[j],s.party[i]]});manageParty();
 });
 document.querySelectorAll('[data-store]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.store);if(s.party.length<=1||i<0||i>=s.party.length||isEgg(s.party[i])||s.party.filter(p=>!isEgg(p)).length<=1)return;
  const p=s.party[i];if(commitCenterPartyChange(()=>{s.storage.push(s.party.splice(i,1)[0])}))indexNotice((p.name||p.type)+' sent to home storage.');manageParty()
 });
 document.querySelectorAll('[data-retrieve]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.retrieve);if(s.party.length>=PARTY_LIMIT||i<0||i>=s.storage.length||isEgg(s.storage[i]))return;
  const p=s.storage[i];if(commitCenterPartyChange(()=>{s.party.push(s.storage.splice(i,1)[0])}))indexNotice((p.name||p.type)+' added to your party.');manageParty()
 });
 document.querySelectorAll('[data-swap-storage]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.swapStorage),slot=centerSwapSlot;
  if(!Number.isInteger(i)||!Number.isInteger(slot)||!s.storage[i]||!s.party[slot]||isEgg(s.party[slot])||isEgg(s.storage[i]))return;
  if(commitCenterPartyChange(()=>{[s.party[slot],s.storage[i]]=[s.storage[i],s.party[slot]]}))indexNotice((s.party[slot].name||s.party[slot].type)+' joined your party; '+(s.storage[i].name||s.storage[i].type)+' sent home.');manageParty();
 });
 $('partyBack').onclick=center
}
function manageModules(){
 const names=['Power Coil','Guard Plate','Weakening Field'];
 const descriptions={
  'Power Coil':'Increases your team’s attack damage.',
  'Guard Plate':'Reduces incoming damage to your team.',
  'Weakening Field':'Improves your team’s damage output.'
 };
 let list='<p>Technicians maintain your Critter Index here. Equipped modules apply automatically in combat; four sockets are available.</p>';
 names.forEach(n=>{
  const owned=s.modules.filter(m=>m===n).length,installed=s.installed.filter(m=>m===n).length;
  list+='<div class="centerPartyRow"><b>'+escapeHtml(n)+'</b> · owned '+owned+', equipped '+installed
   +'<small>'+escapeHtml(descriptions[n])+'</small> '
   +'<button class="btn" data-install="'+escapeHtml(n)+'" '+(owned<=installed||s.installed.length>=4?'disabled':'')+'>Install</button></div>'
 });
 list+='<h3>Watch module sockets ('+s.installed.length+'/4)</h3>'
  +Array.from({length:4},(_,i)=>'<div class="centerPartyRow"><b>Socket '+(i+1)+': '+escapeHtml(s.installed[i]||'Empty')+'</b> '
   +(s.installed[i]?'<button class="btn" data-remove="'+i+'">Remove</button>':'<small>Available for an owned module</small>')+'</div>').join('');
 open('Critter Index · Module Maintenance','<div class="options">'+list+'</div><button class="btn" id="modulesBack">Back</button>');
 document.querySelectorAll('[data-install]').forEach(b=>b.onclick=()=>{
  const n=b.dataset.install;
  if(!names.includes(n)||s.installed.length>=4||s.modules.filter(m=>m===n).length<=s.installed.filter(m=>m===n).length)return;
  s.installed.push(n);save();indexNotice(n+' installed.');manageModules();
 });
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.remove);if(!Number.isInteger(i)||i<0||i>=s.installed.length)return;
  const removed=s.installed.splice(i,1)[0];save();indexNotice(removed+' removed.');manageModules()
 });
 $('modulesBack').onclick=center
}
function shop(){
 if(!shopIsOpen()){
  open('Critter Shop · After hours','<p>Regular shop hours: 07:00–20:00. Emergency capture-beam charging remains available.</p>'+beamShopHTML()+'<p class="muted">You can wait until morning to browse supplies. Critter Centers remain open all night.</p><button class="btn" id="shopWaitMorning">Wait until 07:00</button>');
  const upgrade=$('beamUpgrade');if(upgrade)upgrade.disabled=true;
  $('beamRecharge').onclick=()=>{if(rechargeBeam(s)){save();indexNotice('Capture Beam fully recharged.');shop()}};
  $('shopWaitMorning').onclick=()=>{if(worldHour()>=20)s.worldDay=(s.worldDay||1)+1;s.worldMinutes=420;save();shop()};
  return;
 }
 const supplies=[['Potion',30],['PP Potion',45],['Revive',90]];
 const growth=[['Bloom Berry',1200]];
 const modules=[['Power Coil',120],['Guard Plate',120],['Weakening Field',150]];
 // Shops sell stones directly into the Critter Index bag, not module sockets.
 const stones=EVOLUTION_STONE_TYPES.map(type=>[type+' Stone',220]);
 const training=Object.entries(TRAINING_ITEMS).map(([name,item])=>[name,item.price]);
 const remedies=Object.entries(STATUS_REMEDIES).map(([name,item])=>[name,item.price]);
 const heldGoods=[[NATURE_STONE,500]],battleGear=Object.entries(HELD_EQUIPMENT).map(([name,item])=>[name,item.price]);
 const goods=[...supplies,...remedies,...modules,...stones,...training,...growth,...heldGoods,...battleGear];
 const section=(title,items)=>'<h3>'+title+'</h3><div class="options">'
  +items.map(([name,price])=>'<button class="btn" data-buy="'+escapeHtml(name)+'" '+(s.money<price?'disabled':'')+'>'
   +itemIconHTML(name,modules.some(g=>g[0]===name)?'index-module':'inventory')+escapeHtml(name)+' — '+price+' ◇'+(name==='Bloom Berry'||EVOLUTION_STONES[name]||trainingItemDefinition(name)||statusRemedy(name)||equippableHeldItem(name)?' · Owned '+(s.inventory[name]||0):'')+(trainingItemDefinition(name)?' · '+escapeHtml(trainingItemDescription(name)):statusRemedy(name)?' · '+escapeHtml(statusRemedy(name).description):heldEquipment(name)?' · '+escapeHtml(heldEquipment(name).description):'')+'</button>').join('')+'</div>';
 open('Critter Shop','<p>Open 07:00–20:00 · Money: '+s.money+' ◇</p>'
  +beamShopHTML()+'<h3>Travel equipment</h3><p>Reusable saddle: ride a Water-type Critter from your active party across water.</p><button class="btn" id="buySaddle" '+(ownsSaddle()||s.money<SADDLE_PRICE?'disabled':'')+'>'+itemIconHTML('Saddle')+(ownsSaddle()?'Saddle · Owned':'Saddle — '+SADDLE_PRICE+' ◇')+'</button><h3>Critter Index watch designs</h3><p>Permanent cosmetic unlocks. Equip owned designs here or in Index Tools.</p>'+watchDesignCards(true)+section('Healing items',supplies)+section('Status remedies',remedies)+section('Index modules',modules)
  +section('Growth items',growth)+section('Breeding held items',heldGoods)+section('Held battle equipment',battleGear)+section('Evolution stones',stones)+section('Training vitamins',training.filter(([name])=>TRAINING_ITEMS[name].delta>0))+section('Training tonics',training.filter(([name])=>TRAINING_ITEMS[name].delta<0))
  +'<p class="muted">Evolution stones are used from the Critter Index Party screen after the required level is reached. Each successful stone evolution consumes one stone. Modules are installed at a Critter Center.</p>');
 const saddle=$('buySaddle');if(saddle)saddle.onclick=()=>{if(shopIsOpen()&&purchaseSaddle()){save();indexNotice('Purchased Saddle. You can now ride a Water-type party Critter across water.');shop()}};
 const recharge=$('beamRecharge');if(recharge)recharge.onclick=()=>{if(rechargeBeam(s)){save();indexNotice('Capture Beam fully recharged.');shop()}};
 const upgrade=$('beamUpgrade');if(upgrade)upgrade.onclick=()=>{if(upgradeBeam(s,beamStatus().tier+1)){save();indexNotice('Installed '+beamStatus().name+' — fully charged.');shop()}};
 document.querySelectorAll('[data-watch-purchase]').forEach(b=>b.onclick=()=>{if(shopIsOpen()&&purchaseWatchDesign(b.dataset.watchPurchase)){equipWatchDesign(b.dataset.watchPurchase);save();drawAtmosphereHUD();shop()}});
 document.querySelectorAll('[data-index-style]').forEach(b=>b.onclick=()=>{if(equipWatchDesign(b.dataset.indexStyle)){save();drawAtmosphereHUD();shop()}});
 document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{
  const name=b.dataset.buy,entry=goods.find(g=>g[0]===name);
  if(!entry||s.money<entry[1])return;
  s.money-=entry[1];
  if(modules.some(g=>g[0]===name))s.modules.push(name);
  else s.inventory[name]=(s.inventory[name]||0)+1;
  save();indexNotice('Purchased '+name+' for '+entry[1]+' money.');shop();
 });
}
const playerStyleSelection=window.CRITTERS_PLAYER_STYLES.mount(document);
$('new').onclick=()=>{playerStyleSelection.reset();$('playerName').value='';$('error').textContent='';show('selection')};
$('selectionBack').onclick=()=>{if(!openingSave)show('title')};
async function ensureStatCatalogReady(){
 if(await catalogLoadPromise)return true;
 catalogLoadPromise=loadCritterMoveData();
 if(await catalogLoadPromise)return true;
 alert('Critter data could not load. Check your connection and try again. Your save has not been changed.');
 return false;
}
let openingSave=false;
$('continue').onclick=async()=>{
 if(openingSave)return;openingSave=true;
 try{
  if(!await ensureStatCatalogReady())return;
  if(!backUpStatSaveBeforeMigration()){alert('Save backup could not be created. Your original save is unchanged. Free browser storage and try again.');return;}
  if(!backUpHoshinoSave()){alert('Hoshino save backup could not be created. Your original save is unchanged.');return;}
  backUpLegacySaveBeforeMigration();s=read();if(!s)return;
  editorTriggerStates.clear();editorTriggerArea=null;editorAnimationStarts.clear();
  migrate();build();if(!await enterHoshino(true)){s=null;alert('Hoshino could not load. Your saved adventure is unchanged. Try again.');return;}show('game');
 }finally{openingSave=false;}
};
$('begin').onclick=async()=>{if(openingSave)return;openingSave=true;try{if(!await ensureStatCatalogReady())return;const name=$('playerName').value.trim().replace(/\s+/g,' ');if(!name){$('error').textContent='Please enter a name.';return}
 s={name,gender:playerStyleSelection.gender,playerStyle:playerStyleSelection.style.id,area:'home',x:17,y:16,face:'down',steps:0,starter:null,party:[],storage:[],inventory:{Potion:4,Revive:1},modules:[],installed:[],badges:0,defeated:{},puzzles:{},money:250,version:4,statSchema:STAT_FORMULA_VERSION,movementMode:'run',equippedHandItem:null,beamBattery:{tier:0,charge:BEAM_BATTERIES[0].capacity}};
 build();if(!await enterHoshino(false,true)){s=null;alert('Hoshino could not load. No new save was created. Try again.');return;}show('game');say(['Welcome to Hoshino, '+name+'!','Touch and slide anywhere in the world to move. Double-tap the world to interact with the target ahead or use your equipped hand item. Tap nearby people and objects to interact. A yellow exclamation point appears when you face something usable.','Leave your home and visit the northeast laboratory to receive your starter and Critter Index.'])}finally{openingSave=false;}};

// Blocking dialogue owns the full overworld tap surface, not just the narrator.
function dialogueTapAllowed(screenName,isModal,inBattle,blocking){
 return screenName==='game'&&!isModal&&!inBattle&&blocking;
}
function bindWorldDialogueTap(){
 const surface=$('worldDialogueTap');if(!surface)return;
 let gesture=null,canceled=false;
 surface.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY};canceled=false;
  try{surface.setPointerCapture(e.pointerId)}catch{}
 });
 surface.addEventListener('pointermove',e=>{
  if(gesture?.id===e.pointerId&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>12)canceled=true;
 });
 surface.addEventListener('pointerup',e=>{
  if(gesture?.id===e.pointerId){
   if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>12)canceled=true;
   gesture=null;
  }
 });
 surface.addEventListener('pointercancel',()=>{gesture=null;canceled=true});
 surface.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  if(canceled&&e.detail!==0)return;
  if(dialogueTapAllowed(screen,modal,!!battle,narratorBlocking())){releaseMovement();advance()}
 });
}
bindWorldDialogueTap();bindWatchHUD();if($('talk'))$('talk').onclick=interact;$('dialog').onclick=advance;$('close').onclick=close;
window.addEventListener('keydown',e=>{if(window.CRITTERS_EVOLUTION_CINEMATIC?.isActive())return;if(playtestSession&&e.code==='F8'){e.preventDefault();playtestTools();return}if(playtestSession&&e.code==='F9'){e.preventDefault();finishPlaytest();return}if(mapEditor?.active)return;if((document.activeElement===$('index2')||document.activeElement===$('worldDialogueTap'))&&['Enter','Space'].includes(e.code))return;if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||document.activeElement?.isContentEditable)return;const d={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}[e.code];if(d){e.preventDefault();held[d]=true;if(Date.now()-last>movementStepInterval()){move(d);last=Date.now()}}else if(['KeyE','Enter','Space'].includes(e.code)&&!modal){e.preventDefault();interact()}else if(e.code==='KeyI'&&!modal)index();else if(e.code==='Escape'&&modal&&!battle)close()});
window.addEventListener('keyup',e=>{const d={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}[e.code];if(d)held[d]=false});// Mobile joystick uses a pointer captured by the joystick base; keyboard controls stay unchanged.
// Invisible, floating touch origin: each drag starts wherever the player touches.
const stick=C;
let stickPointer=null,stickDirection=null,stickActive=false,stickRepeatAt=0;
let touchStarted=0,touchStartX=0,touchStartY=0,touchDragged=false,lastWorldTap=null,pendingWorldTapTimer=null;
const WORLD_DOUBLE_TAP_MS=330,WORLD_DRAG_DEADZONE=12;
function endStick(pointerId){
 if(pointerId!==undefined&&stickPointer!==pointerId)return;
 const captured=stickPointer;stickPointer=null;stickDirection=null;stickActive=false;stickRepeatAt=0;
 if(captured!==null&&stick.hasPointerCapture?.(captured))try{stick.releasePointerCapture(captured)}catch{}
}
function clearWorldTap(){clearTimeout(pendingWorldTapTimer);pendingWorldTapTimer=null;lastWorldTap=null}
function releaseMovement(){held={};endStick();clearWorldTap()}
function touchDirection(dx,dy){
 if(Math.hypot(dx,dy)<WORLD_DRAG_DEADZONE)return null;
 return Math.abs(dx)>=Math.abs(dy)?(dx>=0?'right':'left'):(dy>=0?'down':'up');
}
// A captured world gesture always passes through the Index watch, even during its fade.
function worldDragHitsControl(target){
 if(target?.closest('#index2'))return false;
 return !!target?.closest('button,input,select,textarea,#dialog,#shade,a');
}
function aimStick(e){
 if(stickPointer!==e.pointerId)return;
 const dx=e.clientX-touchStartX,dy=e.clientY-touchStartY;
 const next=touchDirection(dx,dy);
 if(next){touchDragged=true;clearWorldTap()}
 if(next!==stickDirection){stickDirection=next;stickRepeatAt=0}
}
stick.addEventListener('pointerdown',e=>{
 if(screen!=='game'||modal||watchGesture||narratorBlocking()||doorTransition||worldTransitionBusy||trainerApproachLocked()||stickPointer!==null)return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 e.preventDefault();stickPointer=e.pointerId;stickActive=true;stickRepeatAt=0;
 touchStarted=performance.now();touchStartX=e.clientX;touchStartY=e.clientY;touchDragged=false;
 try{stick.setPointerCapture(e.pointerId)}catch{}
});
stick.addEventListener('pointermove',e=>{
 if(stickPointer!==e.pointerId)return;
 e.preventDefault();
 // Other controls stop movement; the watch is transparent to existing world gestures.
 const target=document.elementFromPoint(e.clientX,e.clientY);
 if(worldDragHitsControl(target)){clearWorldTap();endStick(e.pointerId);return}
 aimStick(e);
});
stick.addEventListener('pointerup',e=>{
 if(stickPointer!==e.pointerId)return;
 e.preventDefault();
 const now=performance.now(),distance=Math.hypot(e.clientX-touchStartX,e.clientY-touchStartY);
 const target=document.elementFromPoint(e.clientX,e.clientY);
 if(!touchDragged&&distance<WORLD_DRAG_DEADZONE&&now-touchStarted<=240&&target===stick&&!modal&&!narratorBlocking()){
  // A double tap anywhere on the world takes priority over a single direct tap.
  if(lastWorldTap&&now-lastWorldTap.time<=WORLD_DOUBLE_TAP_MS){
   clearWorldTap();endStick(e.pointerId);handleWorldDoubleTap();return;
  }
  clearWorldTap();
  const first={time:now,x:e.clientX,y:e.clientY,state:s,area:s.area,px:s.x,py:s.y,target:worldTapTarget(e.clientX,e.clientY)};
  lastWorldTap=first;
  if(first.target)pendingWorldTapTimer=setTimeout(()=>{
   pendingWorldTapTimer=null;
   if(lastWorldTap!==first)return;
   lastWorldTap=null;
   if(stickPointer!==null||s!==first.state||s.area!==first.area||s.x!==first.px||s.y!==first.py||!worldInteractionAllowed())return;
   const current=worldTapTarget(first.x,first.y);
   if(current&&current.face===first.target.face&&current.target.kind===first.target.target.kind&&current.target.id===first.target.target.id)tapWorldInteraction(first.x,first.y);
  },WORLD_DOUBLE_TAP_MS);
 }else clearWorldTap();
 endStick(e.pointerId);
});
for(const event of ['pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if(stickPointer===e.pointerId){clearWorldTap();endStick(e.pointerId)}});
stick.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('pointerup',e=>endStick(e.pointerId));
window.addEventListener('pointercancel',e=>endStick(e.pointerId));
window.addEventListener('blur',releaseMovement);
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseMovement();if(s&&screen==='game')save()}});
window.addEventListener('pagehide',()=>{releaseMovement();if(s&&screen==='game')save()});

document.addEventListener('touchmove',e=>{
 if(screen==='game'&&!e.target.closest('#shade,#crittersMapEditor'))e.preventDefault();
},{passive:false});
document.addEventListener('gesturestart',e=>{if(screen==='game')e.preventDefault()},{passive:false});
window.addEventListener('resize',()=>{canvasSizeDirty=true;releaseMovement()});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{canvasSizeDirty=true}).observe(C);
if(window.visualViewport)window.visualViewport.addEventListener('resize',()=>{canvasSizeDirty=true});
if(read()?.name)$('continue').hidden=false;
// Adaptive presentation pacing only; input and NPC simulation remain on every animation callback.
let lastWorldRender=-Infinity,renderCostAverage=0,renderInterval=1000/60;
function renderWorldFrame(now){
 if(!canvasSizeDirty&&now-lastWorldRender<renderInterval-1)return;
 const start=performance.now();draw();trimArtworkCache();lastWorldRender=now;
 renderCostAverage=renderCostAverage*.92+(performance.now()-start)*.08;
 if(renderCostAverage>19)renderInterval=1000/30;
 else if(renderCostAverage<10)renderInterval=1000/60;
}
// Keep the frame pump alive even if a transient simulation/rendering error occurs.
// Log the actual exception; do not hide it or reset the player's save.
let lastWorldFrameError='',lastWorldFrameErrorAt=-Infinity;
function loop(now=performance.now()){
 try{
  if(typeof window!=='undefined'&&window.CRITTERS_EVOLUTION_CINEMATIC?.isActive())return;
  if(mapEditor?.active){mapEditor.tick(now);return}
  tickAmbient();
  if(screen==='game'&&!document.hidden){
   if(typeof window!=='undefined'&&window.CRITTERS_EVOLUTION_CINEMATIC&&!modal&&!battle&&!narratorBlocking()&&!doorTransition&&!worldTransitionBusy&&startEvolutionCinematics(close))return;
   finishDoorAnimation();if(!hoshinoActive()){tickStoryScenes();tickNpcRoutines();tickEditorTriggers(now);}else tickHoshinoPopulation(now);
   if(snowSlideTick(now)){}else if(stickActive&&stickDirection&&!modal&&!narratorBlocking()&&Date.now()>=stickRepeatAt){move(stickDirection);stickRepeatAt=Date.now()+movementStepInterval();last=Date.now()}
   else if(!stickActive){for(const d of ['up','down','left','right'])if(held[d]&&Date.now()-last>movementStepInterval()){move(d);last=Date.now();break}}
   if(!battle)renderWorldFrame(now);else{atmospherePreviousFrame=0;lastWorldRender=-Infinity}
  }else{atmospherePreviousFrame=0;lastWorldRender=-Infinity}
  lastWorldFrameError='';
 }catch(error){
  const message=String(error?.stack||error);
  if(message!==lastWorldFrameError||now-lastWorldFrameErrorAt>=5000){console.error('Critters world frame failed:',error);lastWorldFrameError=message;lastWorldFrameErrorAt=now;}
  // Clear transient render caches so the next frame can draw a fresh scene.
  lastWorldRender=-Infinity;canvasSizeDirty=true;atmospherePreviousFrame=0;
 }finally{requestAnimationFrame(loop)}
}
// --- Temporary map editor bridge (remove UI separately from map patches) ---
const editorChunks=new Map();
const editorBaseObjects=EXPLORATION_OBJECTS.map(o=>({...o})),editorBaseRouteSites=ROUTE1_SITES.map(o=>({...o}));
const editorNpcRef=p=>'npc:'+(p.id||((p.homeX??p.x)+','+(p.homeY??p.y)));
const editorBuildingRef=(b,ext=false)=>'building:'+(ext?'ext:':'')+b.x+','+b.y;
const editorSolidTiles=new Set(Object.values(T).filter(terrainSolid));

// Editor animation presets use the same uploaded artwork and wind field as the world.
const editorAnimationDefs=new Map((window.CRITTERS_EDITOR_ANIMATIONS||[]).map(a=>[a.id,a]));
const editorAnimationStarts=new Map(),editorTriggerStates=new Map();
let editorTriggerLast=-Infinity,editorTriggerArea=null;
function editorRule(o){
 const a=editorAnimationFor(o);if(!a)return null;
 const r=a.outdoorGate&&o.type==='sign'?{trigger:'interaction',playback:'hold',speed:o.animRule?.speed||1,passable:true,autoClose:o.animRule?.autoClose!==false}:o.animRule;if(!r)return null;
 return {...r,ms:Math.max(50,Math.min(2000,Math.round(a.ms/(r.speed||1))))};
}
function editorTriggerCondition(r,state=s){
 if(r.trigger==='conditional'){const phase=worldPhase().toLowerCase();return r.condition==='night'?phase==='night':r.condition==='day'?phase==='day':r.condition==='dusk'?phase==='dusk':phase==='dawn'}
 if(r.trigger==='event')return r.condition==='champion'?!!state.paragonProgress?.championDefeated:r.condition==='badge'?state.badges>=1:!!state.introComplete;
 return false;
}
function editorTriggerKey(area,o){return area+':'+o.id}
function editorTriggerState(area,o,now){
 const k=editorTriggerKey(area,o);let st=editorTriggerStates.get(k);
 if(!st){st={start:null,active:false,inside:false,opened:false,closeAt:0};editorTriggerStates.set(k,st)}
 return st;
}
function editorTriggerDuration(a,r){return Math.max(2,a.frames.length)*r.ms}
function editorTriggerDistance(o,x,y){return Math.max(o.x-x,0,x-(o.x+o.w-1))+Math.max(o.y-y,0,y-(o.y+o.h-1))}
// Passable doors and outdoor gates use the same clock for art and collision.
function editorPassageFrame(a,r,st,now,reduce=false){
 const last=a.frames.length-1;if(!st)return 0;
 if(reduce)return st.opened?last:0;
 const elapsed=Math.max(0,now-st.start),step=Math.floor(elapsed/r.ms);
 return st.closing?Math.max(0,last-step):st.opened?Math.min(last,step):0;
}
function editorPassageOccupied(o,now=performance.now()){
 if(editorTriggerDistance(o,s.x,s.y)===0||npcs.some(p=>!p.indoors&&editorTriggerDistance(o,p.x,p.y)===0))return true;
 // The logical player may have left while the visible sprite is still crossing.
 return !!visual.ready&&now<visual.start+visual.duration&&editorTriggerDistance(o,visual.fromX,visual.fromY)===0;
}
function editorDoorOpen(o,area=s.area,now=performance.now()){
 const r=editorRule(o),a=editorAnimationFor(o);if(!r?.passable||a?.kind!=='door'||o.type!=='sign')return false;
 const st=editorTriggerStates.get(editorTriggerKey(area,o));
 // Fail closed when the open artwork has not loaded. Never cross into other solid terrain.
 return !!st?.opened&&!st.closing&&editorPassageFrame(a,r,st,now,reducedWorldMotion())===a.frames.length-1&&!!uploadedArt(a.frames[a.frames.length-1]);
}
function tickEditorTriggers(now=performance.now(),force=false){
 if(!s||!mapEditor||mapEditor.active||screen!=='game')return;
 if(editorTriggerArea!==s.area){editorTriggerStates.clear();editorTriggerArea=s.area;editorTriggerLast=-Infinity}
 if(!force&&now-editorTriggerLast<80)return;editorTriggerLast=now;
 let persist=false;
 for(const o of mapEditor.added(s.area)){
  const r=editorRule(o),a=editorAnimationFor(o);if(!r||!a||o.type==='chest'||['continuous','ambient'].includes(r.trigger))continue;
  const st=editorTriggerState(s.area,o,now),dist=editorTriggerDistance(o,s.x,s.y),saved=!!s.editorAnimationEvents?.[o.id];
  if(r.trigger==='interaction'){
   if(st.opened&&r.passable&&r.autoClose&&now>=st.closeAt&&dist>0&&!editorPassageOccupied(o,now)){
    st.opened=false;st.start=now;st.closing=true;
   }
   continue;
  }
  const active=r.trigger==='contact'?dist===0:r.trigger==='proximity'?dist<=r.radius:editorTriggerCondition(r);
  if(active&&!st.inside){
   if(!(r.trigger==='event'&&r.persistent&&saved)){st.start=now;st.active=true;st.closing=false;if(r.trigger==='event'&&r.persistent){(s.editorAnimationEvents||(s.editorAnimationEvents={}))[o.id]=true;persist=true}}
  }
  if(!active&&st.inside&&(r.playback==='loop'||r.trigger==='conditional')){st.active=false;st.start=null}
  st.inside=active;
 }
 if(persist)save();
}
function editorRuleFrame(o,a,r,now,area,preview=false,reduce=false){
 const n=a.frames.length,offset=(o.x*83+o.y*47)%1000,st=editorTriggerStates.get(editorTriggerKey(area,o));
 if(preview||['continuous','ambient'].includes(r.trigger)){const time=reduce?0:now+(r.trigger==='ambient'?offset:0);return {i:n>1?Math.floor(time/r.ms)%n:0,motion:true,time:time*(r.speed||1)}}
 if(o.type==='chest')return null;
 if(r.passable&&a.kind==='door'){
  return {i:editorPassageFrame(a,r,st,now,reduce),motion:false,time:0}
 }
 if(r.trigger==='event'&&r.persistent&&s.editorAnimationEvents?.[o.id]&&!st?.active)return {i:r.playback==='hold'?n-1:0,motion:false,time:0};
 if(!st?.active||st.start===null)return {i:0,motion:false,time:0};
 const elapsed=Math.max(0,now-st.start),step=Math.floor(elapsed/r.ms),duration=Math.max(2,n),ended=step>=duration;
 let i=0,motion=true;
 if(r.playback==='loop'){i=step%n}
 else if(r.playback==='reverse'){const cycle=Math.max(2,2*(n-1));i=step>=cycle?0:step<n?step:cycle-step;motion=step<cycle}
 else{i=ended?(r.playback==='hold'?n-1:0):Math.min(n-1,step);motion=!ended}
 return {i:reduce?0:Math.max(0,i),motion,time:elapsed};
}
function editorAnimationFor(o){const a=editorAnimationDefs.get(o.animation);return a&&a.frames[0]===o.art?a:null}
function editorAnimationFrame(a,now,offset=0,preview=false,opened=false,transition=null,reduce=false){
 if(a.frames.length<=1)return 0;
 if(a.kind==='door'||a.kind==='open'){
  if(preview)return reduce?0:[0,0,1,2,3,3,2,1][Math.floor((now+offset)/a.ms)%8];
  if(reduce||!transition)return opened?3:0;
  const i=Math.max(0,Math.min(3,Math.floor((now-transition.start)/a.ms)));
  return transition.open?i:3-i;
 }
 return reduce?0:Math.floor((now+offset)/a.ms)%a.frames.length;
}
function editorToggleAnimation(o,open){
 const a=editorAnimationFor(o);if(!a||!['door','open'].includes(a.kind))return;
 warmFrames(a.frames);editorAnimationStarts.set(s.area+':'+o.id,{start:performance.now(),open});
}
function editorDrawAnimated(o,x,y,w,h,now,area=s.area){
 const a=editorAnimationFor(o);if(!a)return drawUploadedFit(o.art,x,y,w,h);
 const offset=(o.x*83+o.y*47)%1000,preview=!!mapEditor?.active,reduce=reducedWorldMotion();
 const key=area+':'+o.id;let transition=editorAnimationStarts.get(key);
 if(transition&&now-transition.start>=a.ms*4){editorAnimationStarts.delete(key);transition=null}
 const opened=!!s.discoveries?.[o.id],r=editorRule(o),custom=r&&editorRuleFrame(o,a,r,now,area,preview,reduce),i=custom?custom.i:editorAnimationFrame(a,now,offset,preview,opened,transition,reduce);
 if(a.kind==='sway'){
  const bend=reduce||custom&&!custom.motion?0:custom&&!['continuous','ambient'].includes(r.trigger)&&!preview?Math.sin(custom.time/Math.max(50,r.ms)*Math.PI)*.18:windAt(o.x,o.y,custom?custom.time:now)*.028;
  ctx.save();ctx.translate(x+w/2,y+h);ctx.rotate(bend);const ok=drawUploadedFit(o.art,-w/2,-h,w,h);ctx.restore();return ok;
 }
 if(a.kind==='water'){
  const ok=drawUploadedArt(o.art,x,y,w,h);if(!ok)return false;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.strokeStyle='rgba(208,242,235,.35)';ctx.lineWidth=1.1;
  const phase=reduce||custom&&!custom.motion?0:(((custom?custom.time*(['continuous','ambient'].includes(r.trigger)?1:r.speed||1):now)*.019+offset)%S+S)%S;
  for(let yy=5;yy<h;yy+=15)for(let xx=-S;xx<w;xx+=S){const px=x+xx+phase,py=y+yy;ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo(px+5,py-2,px+11,py);ctx.stroke()}
  ctx.restore();return true;
 }
 warmFrames(a.frames);return drawUploadedFit(a.frames[i],x,y,w,h)||drawUploadedFit(a.frames[0],x,y,w,h);
}

function editorPlacedAt(area,x,y,solidOnly){
 if(!mapEditor)return null;
 return mapEditor.added(area).find(o=>o.type!=='npc'&&(solidOnly?o.type!=='decoration'&&!editorDoorOpen(o,area):['sign','chest'].includes(o.type))&&x>=o.x&&y>=o.y&&x<o.x+o.w&&y<o.y+o.h)||null;
}
function inspectEditorPlaced(o){
 const a=editorAnimationFor(o);
 if(o.type==='chest'){
  if(s.discoveries?.[o.id])return notifyWorld('This supply chest is empty.');
  editorToggleAnimation(o,true);s.discoveries=s.discoveries||{};s.discoveries[o.id]=true;s.inventory.Potion=(s.inventory.Potion||0)+1;save();
  return notifyWorld([o.text||'You open the supply chest.','Found Potion ×1!']);
 }
 const r=editorRule(o);
 if(r?.trigger==='interaction'&&a){const now=performance.now(),st=editorTriggerState(s.area,o,now);warmFrames(a.frames);if(r.passable&&a.kind==='door'){
 const label=a.outdoorGate?'gate':'door',last=a.frames.length-1,frame=editorPassageFrame(a,r,st,now,reducedWorldMotion());
 if(st.opened){if(frame<last)return notifyWorld('The '+label+' is opening.');if(r.autoClose)return notifyWorld('The '+label+' is open.');if(editorPassageOccupied(o,now))return notifyWorld('The passage is occupied.');st.opened=false;st.closing=true;st.start=now;return notifyWorld('The '+label+' closes.')}
 if(st.closing&&frame>0)return notifyWorld('The '+label+' is closing.');
 st.opened=true;st.closing=false;st.start=now;st.closeAt=now+editorTriggerDuration(a,r)+1800;return notifyWorld(o.text||'The '+label+' opens.')}st.active=true;st.start=now;return notifyWorld(o.text||'You activate it.');}
 if(r)return notifyWorld(o.text||'An interesting object.');
 if(a&&['door','open'].includes(a.kind)){
  s.discoveries=s.discoveries||{};const opened=!s.discoveries[o.id];editorToggleAnimation(o,opened);s.discoveries[o.id]=opened;save();
  return notifyWorld(o.text||(opened?'You open it.':'You close it.'));
 }
 return notifyWorld(o.text||'An interesting object.');
}
function editorVillageProps(){
 const props=[],add=(kind,x,y,name)=>props.push({kind,x,y,w:1,h:1,name,solid:true,ref:'public:village-'+kind+':'+x+','+y});
 for(const [a,y,b] of VILLAGE_FENCES)for(let x=a;x<b;x++)if(!buildingSceneryReserved('village',x,y))add('fence',x,y,'outdoor-fence-1-082');
 for(const [x,y] of VILLAGE_STONES)if(tiles[y]?.[x]!==T.path&&!buildingSceneryReserved('village',x,y))add('stone',x,y,OUTDOOR_SCENERY.rocks[naturalSeed(x,y)%3]);
 for(const [x,y] of VILLAGE_LANTERNS)if(!buildingSceneryReserved('village',x,y))add('lantern',x,y,'stone-lantern-idle');
 return props;
}
function editorVillageChange(kind,x,y){return mapEditor?.nativeChange('village','public:village-'+kind+':'+x+','+y)}
function drawEditorVillageOverrides(ox,oy,vw,vh){
 if(!mapEditor?.hasEdits('village'))return;
 for(const o of editorVillageProps()){
  const p=mapEditor.nativeChange('village',o.ref);if(!p||p.deleted)continue;
  const x=(p.x??o.x)*S-ox,y=(p.y??o.y)*S-oy;
  if(x+S<0||y+S<0||x>vw||y>vh)continue;
  queueSolarShadow(x+S/2,y+S,S,22);
  drawUploadedFit(p.art||o.name,x,y,S,S);
 }
}
function editorNaturalBase(area,x,y,actors,yard,publicProps){
 const t=tiles[y]?.[x];if((t!==T.grass&&t!==T.water)||buildingSceneryReserved(area,x,y)||yard.has(key(x,y))||publicProps.some(o=>yardContains(o,x,y)))return null;
 if(actors.has(key(x,y))||(area==='village'&&villageObstacles.has(key(x,y)))||(area==='route1'&&route1Blocked.has(key(x,y))))return null;
 const neighbors=[tiles[y-1]?.[x],tiles[y+1]?.[x],tiles[y]?.[x-1],tiles[y]?.[x+1]];
 if(neighbors.some(v=>v===T.door||v===T.path||v===T.stone)||explorationSiteAt(area,x,y)||explorationObjectAt(area,x,y)||secretEntranceAt(area,x,y))return null;
 return naturalDecoration(area,naturalSeed(x,y),t,neighbors.includes(T.tree));
}
function editorNaturalDetails(area){
 if(!OUTDOOR_GRID[area]||area==='homestead')return [];
 const props=[],yard=yardFootprint(area).occupied,publicProps=settlementPublicProps(area),actors=new Set(npcs.filter(p=>!p.indoors).map(p=>key(p.x,p.y)));
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const name=editorNaturalBase(area,x,y,actors,yard,publicProps);if(!name)continue;
  props.push({x,y,w:1,h:1,name,solid:false,ref:'public:natural:'+x+','+y});
 }
 return props;
}
function drawEditorNaturalOverrides(area,ox,oy,vw,vh){
 if(!mapEditor?.hasEdits(area))return;
 for(const [ref,p] of Object.entries(mapEditor.areaPatch(area).native)){
  if(!ref.startsWith('public:natural:')||p.deleted||!p.art)continue;
  const [a,b]=ref.slice('public:natural:'.length).split(',').map(Number),x=(p.x??a)*S-ox,y=(p.y??b)*S-oy;
  if(x+S<0||y+S<0||x>vw||y>vh)continue;
  drawUploadedFit(p.art,x+4,y+7,S-8,S-10);
 }
}
function editorExtendedBuildings(area){
 const list=extendedTownLots(area);
 if(!mapEditor)return list.filter(exteriorFootprintIntact);
 return mapEditor.patchList(area,list,b=>editorBuildingRef(b,true)).filter(exteriorFootprintIntact);
}
function editorTownBuildings(area){return [...(TOWN_EXTERIORS[area]||[]),...editorExtendedBuildings(area)]}
function editorDrawBuildingReplacement(area,b,ox,oy){
 const art=b.editorArt||mapEditor?.nativeChange(area,editorBuildingRef(b))?.art;
 if(!art||!uploadedArt(art))return false;
 const x=b.x*S-ox,y=b.y*S-oy,w=b.w*S,h=(b.h+2)*S;
 queueSolarShadow(x+w/2,y+h,w,h,'building');
 sceneryLayer(area+':editor-building:'+b.x+','+b.y,x,y,w,h,y+h,()=>drawUploadedFit(art,x,y,w,h));
 return true;
}
function applyEditorBuild(area){
 if(!mapEditor?.hasEdits(area))return;
 const patch=mapEditor.areaPatch(area);
 if(area==='village')for(const o of editorVillageProps()){
  const p=mapEditor.nativeChange(area,o.ref);if(!p)continue;
  if(p.deleted||p.x!==undefined){villageObstacles.delete(key(o.x,o.y));if(!p.deleted)villageCollider(p.x,p.y)}
 }
 // Extension houses have no room or door dependency; move their whole footprint.
 for(const b of extendedTownLots(area)){
  const p=mapEditor.nativeChange(area,editorBuildingRef(b,true));if(!p||!exteriorFootprintIntact(b))continue;
  if(p.deleted||p.x!==undefined){
   rect(b.x,b.y,b.w,b.h+2,T.grass);
   if(!p.deleted&&p.x+b.w<=W&&p.y+b.h+2<=H){rect(p.x,p.y,b.w,b.h,T.roof);rect(p.x,p.y+b.h,b.w,2,T.wall)}
  }
 }
 mapEditor.applyTilePatch(area,tiles);
 // Remove stale auxiliary blockers on explicitly painted cells; doors and
 // hard-wired story architecture are still handled by the original game.
 for(const k of Object.keys(patch.tiles)){villageObstacles.delete(k);route1Blocked.delete(k);interiorBlocked.delete(k)}
 // NPC references preserve authored quest, trainer and story IDs.
 npcs=mapEditor.patchList(area,npcs,editorNpcRef).map(p=>{
  const edit=mapEditor.nativeChange(area,p.editorRef);
  if(edit?.x!==undefined){
   const dx=p.x-(p.homeX??p.x),dy=p.y-(p.homeY??p.y);
   p.homeX=p.x;p.homeY=p.y;p.fromX=p.x;p.fromY=p.y;p.walking=false;
   if(p.patrol)p.patrol=p.patrol.map(([x,y])=>[x+dx,y+dy]);
   if(p.workPoints)p.workPoints=p.workPoints.map(([x,y])=>[x+dx,y+dy]);
   // Residence coordinates refer to real buildings, not to the NPC's starting position.
  }return p;
 });
 for(const o of interiorObjects){const b=interiorFootprint(o);for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)interiorBlocked.delete(key(x,y))}
 interiorObjects=mapEditor.patchList(area,interiorObjects,o=>'interior:'+o.id);
 for(const o of interiorObjects){const b=interiorFootprint(o);for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)interiorBlocked.add(key(x,y))}
 for(const o of patch.added)if(o.type==='npc'){
  npc(o.x,o.y,[o.text||'Hello, traveler!'],'editor-npc',o.id);const p=npcs[npcs.length-1];p.editorArt=o.art;p.editorRef='npc:'+o.id;p.editorAdded=true;
 }
}
function drawEditorInteriorTiles(ox,oy,vw,vh){
 if(!mapEditor)return;
 for(const [k,t] of Object.entries(mapEditor.areaPatch(s.area).tiles)){
  const [x,y]=k.split(',').map(Number),px=x*S-ox,py=y*S-oy;
  if(px+S<0||py+S<0||px>vw||py>vh)continue;
  drawTile(t,px,py,x,y);
 }
}
function drawEditorPlaced(ox,oy,vw,vh){
 if(!mapEditor)return;
 const now=performance.now(),area=s.area;for(const o of mapEditor.added(area)){
  if(o.type==='npc'||!editorLayerVisible(editorPlacedLayer(o))||(o.animation&&!editorLayerVisible('animated')))continue;
  const x=o.x*S-ox,y=o.y*S-oy,w=o.w*S,h=o.h*S;
  if(x+w<0||y+h<0||x>vw||y>vh)continue;
  const draw=()=>{if(!editorDrawAnimated(o,x,y,w,h,now,area)){ctx.fillStyle='#897862';ctx.fillRect(x+2,y+2,w-4,h-4)}};
  if(o.type==='decoration')draw();else{queueSolarShadow(x+w/2,y+h,w,Math.min(h,45));queueWorldActor(y+h,draw)}
 }
}

function buildEditorLand(preview){
 const {w,h}=outdoorSize(s.area);W=w;H=h;
 tiles=Array.from({length:h},()=>Array(w).fill(T.void));npcs=[];villageObstacles=new Set();route1Blocked=new Set();interiorObjects=[];interiorBlocked=new Set();
 if(mapEditor)applyEditorBuild(s.area);
 assignNpcLifestyles(s.area,npcs);
 if(!preview){
  // A deleted or reset land patch must not strand a saved player in the void.
  if(solidAt(s.x,s.y,true)||npcs.some(p=>p.x===s.x&&p.y===s.y)){
   let cell=null;for(let y=0;y<H&&!cell;y++)for(let x=0;x<W;x++)if(!solidAt(x,y)&&!npcs.some(p=>p.x===x&&p.y===y)){cell=[x,y];break}
   if(!cell){s.area=editorLandAnchor(s.area)||'village';s.x=17;s.y=13;return build(false)}
   [s.x,s.y]=cell;
  }
  snapVisual();rememberOutdoorChunk(s.area,{tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H});
 }
}
function tryEditorLandExit(d,x,y){
 const origin=outdoorOrigin(s.area),worldX=origin.x+x,worldY=origin.y+y;
 const q=editorResolveWorld(worldX,worldY);if(!q||!OUTDOOR_GRID[q.area]||q.area===s.area)return true;
 const from=s.area,a=editorLandSlot(from),b=editorLandSlot(q.area);
 if(!a&&!b)return true; // authored transitions remain exclusively controlled by OUTDOOR_LINKS
 if(editorLandAnchor(from)!==editorLandAnchor(q.area))return true; // no shortcuts around story gates
 if(from==='village'&&!s.introComplete)return true;
 const chunk=outdoorChunk(q.area),target=chunk.tiles[q.y]?.[q.x];
 if((terrainSolid(target)&&!playerWaterPassable(q.area,target))||!elevationStepAllowed(tiles[s.y]?.[s.x],target,d)||!stairAllows(target,d)||editorPlacedAt(q.area,q.x,q.y,true)||chunk.npcs.some(p=>!p.indoors&&p.x===q.x&&p.y===q.y)||chunk.villageObstacles.has(key(q.x,q.y))||chunk.route1Blocked.has(key(q.x,q.y)))return true;
 recordWalkingStep();region(q.area,q.x,q.y);return true;
}
function refreshEditorLandGrid(){
 for(const [id,g] of Object.entries(EDITOR_LAND_SLOTS)){
  const p=mapEditor.areaPatch(id),hasLand=Object.values(p.tiles).some(t=>t!==T.void);
  if(hasLand||p.added.length||s?.area===id)OUTDOOR_GRID[id]=g;else delete OUTDOOR_GRID[id];
 }
 for(let i=REGION_MAP_PLACES.length-1;i>=0;i--)if(editorLandSlot(REGION_MAP_PLACES[i].id)&&!OUTDOOR_GRID[REGION_MAP_PLACES[i].id])REGION_MAP_PLACES.splice(i,1);
 for(const id of Object.keys(EDITOR_LAND_SLOTS))if(OUTDOOR_GRID[id]&&!REGION_MAP_PLACES.some(p=>p.id===id))REGION_MAP_PLACES.push({id,name:editorLandName(id),kind:'wild',...atlasPlacePoint(id)});
}

function editorRefresh(){
 editorTriggerStates.clear();editorTriggerArea=null;editorAnimationStarts.clear();refreshEditorLandGrid();
 for(const p of REGION_MAP_PLACES)Object.assign(p,atlasPlacePoint(p.id));
 // Keep existing interactable lookup, drawing, reward IDs and actions in sync.
 EXPLORATION_OBJECTS.splice(0,EXPLORATION_OBJECTS.length,...editorBaseObjects.flatMap(o=>mapEditor.patchList(o.area,[o],p=>'object:'+p.id)));
 ROUTE1_SITES.splice(0,ROUTE1_SITES.length,...mapEditor.patchList('route1',editorBaseRouteSites,o=>'route:'+o.id));
 editorChunks.clear();outdoorChunks.clear();atlasTerrainCache.clear();
}
function editorAreas(){
 const out=new Map(REGION_MAP_PLACES.map(p=>[p.id,{id:p.id,label:p.name}]));
 for(const p of REGION_MAP_INTERIORS)if(!out.has(p.id))out.set(p.id,{id:p.id,label:p.name+' (interior)'});
 for(const [id,d] of Object.entries(SECRET_AREAS))if(!out.has(id))out.set(id,{id,label:d.name+' (interior)'});
 for(const id of Object.keys(EDITOR_LAND_SLOTS))if(!out.has(id))out.set(id,{id,label:editorLandName(id)+' (empty construction area)'});
 return [{id:'@world',label:'Entire overworld'},...out.values()];
}
function editorAreaSize(area){if(area==='@world'){const b=outdoorWorldBounds();return {w:b.width,h:b.height}}return outdoorSize(area)}
function editorResolveWorld(x,y){for(const area of [...Object.keys(AUTHORED_OUTDOOR_GRID),...Object.keys(EDITOR_LAND_SLOTS)]){const o=outdoorOrigin(area),b=outdoorSize(area);if(x>=o.x&&x<o.x+b.w&&y>=o.y&&y<o.y+b.h)return {area,x:x-o.x,y:y-o.y}}return null}
function editorCaptureArea(area){
 if(editorChunks.has(area))return editorChunks.get(area);
 const original={area:s.area,x:s.x,y:s.y,tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H};
 try{
  s.area=area;s.x=17;s.y=13;build(true);
  for(const p of npcs)if(p.indoors){p.x=p.homeX;p.y=p.homeY;p.indoors=false;p.walking=false}
  const chunk={tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H};
  editorChunks.set(area,chunk);return chunk;
 }finally{Object.assign(s,{area:original.area,x:original.x,y:original.y});({tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked}=original);W=original.w;H=original.h}
}
function editorWithArea(area,fn){
 const chunk=editorCaptureArea(area),original={area:s.area,tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H};
 try{s.area=area;({tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked}=chunk);W=chunk.w;H=chunk.h;return fn(chunk)}
 finally{s.area=original.area;({tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked}=original);W=original.w;H=original.h}
}
// Independent one-pixel-per-tile navigation thumbnails. Never resize the
// gameplay canvas or alter active layer settings while building the minimap.
function editorOverviewAreas(){
 const names=new Map(editorAreas().map(a=>[a.id,a.label]));
 return [...Object.keys(AUTHORED_OUTDOOR_GRID),...Object.keys(EDITOR_LAND_SLOTS)].map(id=>({id,label:names.get(id)||id,...outdoorOrigin(id),...outdoorSize(id),developed:!!OUTDOOR_GRID[id]}));
}
function editorOverviewThumbnail(area){
 if(!editorGridPosition(area)||!OUTDOOR_GRID[area])return null;
 const chunk=editorCaptureArea(area),canvas=document.createElement('canvas');
 canvas.width=chunk.w;canvas.height=chunk.h;const c=canvas.getContext('2d');if(!c)return null;
 for(let y=0;y<chunk.h;y++)for(let x=0;x<chunk.w;){
  const t=chunk.tiles[y][x];let end=x+1;while(end<chunk.w&&chunk.tiles[y][end]===t)end++;
  c.fillStyle=atlasTerrainColor(area,t);c.fillRect(x,y,end-x,1);x=end;
 }
 for(const o of mapEditor.added(area)){c.fillStyle=o.type==='npc'?'#ffe1a4':'#be8a66';c.fillRect(o.x,o.y,o.w,o.h)}
 return canvas;
}
// Static traversal graph: reuse gameplay terrain, object and elevation rules.

 // Phase 19: authored directional transitions, with gates evaluated against the
 // current adventure. Previewing never enters a region or advances the story.
 function editorWorldConnections(){
  const links=[],point=(area,x,y)=>({area,x,y});
  const link=(from,to,kind,label,gate='',direction=null)=>links.push({from,to,kind,label,gate,direction});
  const sidePoint=(area,side,n)=>{const b=outdoorSize(area);return point(area,side==='left'?0:side==='right'?b.w-1:n,side==='up'?0:side==='down'?b.h-1:n)};
  const opposite={left:'right',right:'left',up:'down',down:'up'};
  function borderGate(from,to){
   const shortcut=regionalShortcutGate(from,to);if(shortcut)return shortcut;
   if((to==='victoryRoad'||to==='leagueGrounds')&&!leagueEligible()&&(to==='leagueGrounds'||!['leagueGrounds','victoryRoad'].includes(from)))return 'Eight Gym badges required';
   if(from==='garden'&&to==='coastRoute'&&s.badges<1)return 'First Gym badge required';
   if(from==='village'&&!s.introComplete)return 'Laboratory tutorial required';
   if((to==='cave'||from==='forest'&&to==='route2'||from==='route2'&&to==='forest')&&!s.cut)return 'Vegetation cutter required';
   return '';
  }
  for(const [area,grid] of Object.entries(OUTDOOR_GRID)){
   const b=outdoorSize(area),origin=outdoorOrigin(area);
   for(const side of ['up','right','down','left']){
    const authored=OUTDOOR_LINKS[area]?.[side];
    if(authored){const [dest,lo,hi]=authored;for(let n=lo;n<=hi;n++){const from=sidePoint(area,side,n),to=dest==='cave'?point(dest,17,23):sidePoint(dest,opposite[side],n);link(from,to,'border',area+' → '+dest,borderGate(area,dest),side)}continue}
    const count=side==='up'||side==='down'?b.w:b.h;
    for(let n=0;n<count;n++){const from=sidePoint(area,side,n),v=dirs[side],q=editorResolveWorld(origin.x+from.x+v[0],origin.y+from.y+v[1]);
     if(!q||!OUTDOOR_GRID[q.area]||q.area===area||!editorLandSlot(area)&&!editorLandSlot(q.area)||editorLandAnchor(area)!==editorLandAnchor(q.area))continue;
     link(from,q,'land',area+' → '+q.area,borderGate(area,q.area),side);
    }
   }
  }
  function door(parent,cell,room,spawn,exit,returnAt,gate='',interactionOnly=false){
   link(point(parent,...cell),point(room,...spawn),interactionOnly?'interact':'door',parent+' → '+room,gate);
   link(point(room,...exit),point(parent,...returnAt),'door',room+' → '+parent);
  }
  for(const [id,d] of Object.entries(TOWN_ROOMS)){
   const [x,y]=roomExit(id),gate=d.kind==='championship'&&!leagueEligible()?'Eight Gym badges required':d.kind==='eclipse'&&!eclipseHQPrerequisites(s)?'Veil story prerequisites required':'';
   door(d.parent,d.door,id,[x,y-2],[x,y],[d.door[0],d.door[1]+1],gate);
  }
  for(const h of VILLAGE_HOUSES)door('village',[h.door,h.y+h.h+1],h.kind,[17,23],[17,25],[h.door,h.y+h.h+2]);
  door('homestead',[9,9],'homesteadHome',[17,23],[17,25],[9,10],s.homestead?.owned?'':'Homestead ownership required');
  door('garden',[24,10],'gym',[17,23],[17,25],[24,12],s.rivalPassed?'':'Rival encounter required');
  for(const [id,d] of Object.entries(SECRET_AREAS))door(d.parent,d.entrance,id,d.spawn,[17,25],d.returnAt,!s.introComplete?'Laboratory tutorial required':s.badges<d.badge?d.badge+' Gym badge(s) required':'',true);
  const cave=outdoorSize('cave');for(let x=15;x<=18;x++)link(point('cave',x,cave.h-2),point('route3',outdoorSize('route3').w-3,20),'step','cave → route3','','down');
  return links;
 }

function editorTraversal(area,swim=false){
 return editorWithArea(area,chunk=>{
  const w=chunk.w,h=chunk.h,n=w*h,walkable=new Uint8Array(n),edges=new Uint8Array(n),terrain=new Uint8Array(n);
  const directions=[['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]];
  const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){walkable[y*w+x]=!solidAt(x,y,false,swim);terrain[y*w+x]=tiles[y][x]}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,from=tiles[y][x];if(!walkable[i])continue;
   for(let d=0;d<4;d++){
    const [dir,dx,dy]=directions[d],nx=x+dx,ny=y+dy;if(!inside(nx,ny)||!stairAllows(from,dir))continue;
    const to=tiles[ny][nx];
    if(terrainIsLedge(to)){
     const lx=nx+dx,ly=ny+dy;if(!ledgeAllows(to,dir)||!inside(lx,ly))continue;
     const landing=tiles[ly][lx];if(!elevationHopAllowed(from,landing)||landing===T.door||!stairAllows(landing,dir)||solidAt(lx,ly))continue;
     edges[i]|=1<<(d+4);
    }else if(walkable[ny*w+nx]&&elevationStepAllowed(from,to,dir))edges[i]|=1<<d;
   }
  }
  return {w,h,walkable,edges,terrain};
 });
}
function editorSnapshot(area){
 return editorWithArea(area,chunk=>{
  const entities=[],add=(o,kind,ref,label,art,priority=3,extra={})=>entities.push({kind,ref,label,art:art?uploadedArtPath(art):null,x:o.x,y:o.y,w:o.w||1,h:o.h||1,priority,solid:o.solid!==false,...extra});
  for(const p of npcs)if(!p.editorAdded)add(p,'native',p.editorRef||editorNpcRef(p),p.id||p.kind||'NPC',p.editorArt||uploadedNpcName(p,area)||'assets/npc-characters.svg',10);
  for(const o of interiorObjects)add(o,'native',o.editorRef||'interior:'+o.id,o.title||o.id,interiorArtPlan(area,o)[0],7);
  for(const o of EXPLORATION_OBJECTS)if(o.area===area)add(o,'native',o.editorRef||'object:'+o.id,o.title||o.id,o.art||(o.kind==='chest'?'wooden-chest-closed':o.kind==='sign'?'ruin-inscription':'rubble-02'),9);
  if(area==='route1')for(const o of ROUTE1_SITES)add(o,'native',o.editorRef||'route:'+o.id,o.title||o.id,o.art||(o.kind==='chest'?'supply-crate-closed':routeSiteArt(o.kind)),9);
  for(const o of buildingYardLayout(area))add(o,'native',o.editorRef||'yard:'+o.x+','+o.y+':'+o.name,o.name,o.name,5);
  for(const o of settlementPublicProps(area))add(o,'native',o.editorRef||'public:'+o.x+','+o.y+':'+o.name,o.name,o.name,5);
  if(area==='village')for(const o of mapEditor.patchList(area,editorVillageProps(),p=>p.ref))add(o,'native',o.editorRef||o.ref,o.kind,o.editorArt||o.name,6);
  const details=editorNaturalDetails(area),detailRefs=new Set(details.map(o=>o.ref));
  for(const o of mapEditor.patchList(area,details,p=>p.ref))add(o,'native',o.editorRef||o.ref,'Natural detail',o.editorArt||o.name,4);
  for(const [ref,p] of Object.entries(mapEditor.areaPatch(area).native))if(ref.startsWith('public:natural:')&&!p.deleted&&p.art&&!detailRefs.has(ref)){const [x,y]=ref.slice('public:natural:'.length).split(',').map(Number);add({x:p.x??x,y:p.y??y,w:1,h:1,solid:false},'native',ref,'Natural detail',p.art,4)}
  const core=area==='village'?VILLAGE_HOUSES:TOWN_EXTERIORS[area]||[];
  for(const b of core){const ref=editorBuildingRef(b),art=mapEditor.nativeChange(area,ref)?.art||b.art||VILLAGE_EXTERIOR_ART[b.kind]||(b.label==='GRASS GYM'?'grass-gym-closed':'critter-center-closed');add({...b,h:b.h+2},'native',ref,b.label||b.kind||'Building',art,2,{locked:true})}
  for(const b of editorExtendedBuildings(area))add({...b,h:b.h+2},'native',b.editorRef||editorBuildingRef(b,true),'Neighborhood house',b.editorArt||b.art,2);
  for(const o of mapEditor.added(area))add(o,'added',o.id,o.type+': '+o.art.split('/').pop(),o.art,11,{id:o.id,type:o.type,layer:editorPlacedLayer(o),solid:o.type!=='decoration',animation:o.animation,animRule:o.animRule});
  return {w:W,h:H,tiles:chunk.tiles,entities};
 });
}
// Visibility is an editor-only presentation filter; no tile, collision, quest or save data is mutated.
function editorLayerVisible(id){return !mapEditor?.active||mapEditor.layerVisible?.(id)!==false}
function editorTileLayer(t){
 if(t===T.raisedGrass||t>=17&&t<=28)return 'elevation';
 if([T.roof,T.wall,T.door].includes(t))return 'buildings';
 if([T.tree,T.rock,T.hedge,T.gate,T.desk,T.mat,T.fence].includes(t))return 'scenery';return 'terrain';
}
function editorPlacedLayer(o){return o.type==='npc'?'npcs':['sign','chest'].includes(o.type)?'interactables':o.animation?'animated':'scenery'}
function regionalEncounterPool(area){return REGIONAL_EXPANSION[area]?.pool||({route4:'route2',ridge:'route3'}[area])||SECRET_AREAS[area]?.parent||area}
function legacyEncounterTile(area,t){
 if(regionalEncounterPool(area)!==area&&['route4','ridge','gardenApproach','saltmarshTrail','highlandWood'].includes(area))return t===T.tall;
 return (['route1','route2','route3','forest','cave','grotto','cavern'].includes(area)&&[T.tall,T.rice,T.stone].includes(t))||(area==='garden'&&t===T.flower)||!!(REGIONAL_EXPANSION[area]&&WILD_AREA_BALANCE[area]&&t===T.tall);
}
const aquaticPoolCache=new Map();let aquaticPoolStamp='';
function aquaticPool(area){
 const stamp=speciesRegistry.size+':'+(s?.badges||0);if(stamp!==aquaticPoolStamp){aquaticPoolCache.clear();aquaticPoolStamp=stamp}
 const parent=SECRET_AREAS[area]?.parent||editorLandAnchor(area)||area;if(aquaticPoolCache.has(parent))return aquaticPoolCache.get(parent);
 const eligible=id=>Object.hasOwn(WILD_AREA_BALANCE,id)&&[...speciesRegistry.values()].some(sp=>sp.types?.includes('Water')&&![DRAGON_LEGEND.speciesId,PRIMORDIAL_LEGEND.speciesId,BEAST_LEGEND.speciesId].includes(sp.speciesId)&&effectiveWildHabitat(sp,id));
 const pool=eligible(parent)?parent:['route1','route2','coastRoute','marshRoute'].find(eligible)||'route1';aquaticPoolCache.set(parent,pool);return pool;
}
function wildZoneAt(area,x,y,t){
 const rule=mapEditor?.encounterAt?.(area,x,y),parent=regionalEncounterPool(area),aquatic=swimmableWater(area,t);
 if(rule){if(rule.off||(!aquatic&&terrainSolid(t))||t===T.door)return null;const pool=rule.pool||(aquatic?aquaticPool(area):parent);if(!Object.hasOwn(WILD_AREA_BALANCE,pool))return null;return {...rule,pool,...(aquatic?{aquatic:true}:{})};}
 if(aquatic)return {pool:aquaticPool(area),aquatic:true,legacy:true};
 return legacyEncounterTile(area,t)?{pool:parent,legacy:true}:null;
}
function editorEncounterPools(){return Object.entries(WILD_AREA_BALANCE).map(([id,c])=>({id,rate:c.stepRate,levels:c.levels,species:[...speciesRegistry.values()].filter(sp=>![DRAGON_LEGEND.speciesId,PRIMORDIAL_LEGEND.speciesId,BEAST_LEGEND.speciesId].includes(sp.speciesId)&&sp.habitats?.some(h=>h.areaId===id)).map(sp=>({id:sp.speciesId,name:sp.name,water:sp.types?.includes('Water')===true}))}));}
function editorEncounterDefaultPool(area){const id=regionalEncounterPool(area);return WILD_AREA_BALANCE[id]?id:null;}
function editorRenderChunk(area,ox,oy,vw,vh,detail){
 editorWithArea(area,()=>{
  const x0=Math.max(0,Math.floor(ox/S)),x1=Math.min(W,Math.ceil((ox+vw)/S)),y0=Math.max(0,Math.floor(oy/S)),y1=Math.min(H,Math.ceil((oy+vh)/S));
  if(!detail){
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;){const t=tiles[y][x];let n=x+1;while(n<x1&&tiles[y][n]===t)n++;if(editorLayerVisible(editorTileLayer(t))){ctx.fillStyle=atlasTerrainColor(area,t);ctx.fillRect(x*S-ox,y*S-oy,(n-x)*S,S)}x=n}
   for(const o of mapEditor.added(area)){if(!editorLayerVisible(editorPlacedLayer(o))||(o.animation&&!editorLayerVisible('animated')))continue;ctx.fillStyle=o.type==='npc'?'#f4e5a0':'#c28a60';ctx.fillRect(o.x*S-ox,o.y*S-oy,o.w*S,o.h*S)}
   return;
  }
  startSceneryLayer(-10000,-10000);
  if(!isInterior(area))for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)drawTile(tiles[y][x],x*S-ox,y*S-oy,x,y);
  if(area==='village')drawVillageDetails(ox,oy,vw,vh);
  if(area==='route1')drawRoute1Details(ox,oy,vw,vh);
  if(TOWN_EXTERIORS[area]&&editorLayerVisible('buildings'))drawTownExteriors(ox,oy,vw,vh);
  if(SETTLEMENT_PLANS[area]&&editorLayerVisible('scenery'))drawSettlementPublicSpace(ox,oy,vw,vh);
  if(area==='homestead'){if(editorLayerVisible('buildings')){drawHomesteadConstruction(ox,oy);drawEstateExterior(ox,oy);drawHomesteadBuildingExteriors(ox,oy)}if(editorLayerVisible('scenery'))drawFarmGrounds(ox,oy)}
  if(OUTDOOR_GRID[area]&&editorLayerVisible('scenery')){drawBuildingYards(ox,oy,vw,vh);drawNaturalDetails(ox,oy,vw,vh)}
  if(isInterior(area)){if(editorLayerVisible('terrain'))drawInteriorDetails(ox,oy,vw,vh);drawEditorInteriorTiles(ox,oy,vw,vh)}
  if(area==='gym'&&editorLayerVisible('scenery'))drawGymDecor(ox,oy);
  if(editorLayerVisible('scenery')){drawCinematicTrees(ox,oy,vw,vh,performance.now());drawEnvironmentalDetails(ox,oy,vw,vh)}if(editorLayerVisible('interactables'))drawExplorationSites(ox,oy);drawEditorPlaced(ox,oy,vw,vh);
  if(editorLayerVisible('terrain')&&editorLayerVisible('scenery'))drawAtmosphericMotion(ox,oy,vw,vh,performance.now());
  if(editorLayerVisible('npcs'))for(const p of npcs){const x=p.x*S+16-ox,y=p.y*S+32-oy;if(x< -45||y< -65||x>vw+45||y>vh+65)continue;queueWorldActor(y,()=>drawNpc(p,x,y,area))}
  finishSceneryLayer();
  if(editorLayerVisible('collision')||editorLayerVisible('encounters')){
   const showCollision=editorLayerVisible('collision'),showEncounters=editorLayerVisible('encounters');ctx.save();
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const px=x*S-ox,py=y*S-oy,t=tiles[y]?.[x];
    if(showEncounters){const rule=mapEditor?.encounterAt?.(area,x,y),zone=wildZoneAt(area,x,y,t);if(rule||zone){ctx.fillStyle=rule?.off?'#a77bce55':zone?rule?'#68d9ae66':'#ffe05b55':'#ed777755';ctx.fillRect(px,py,S,S);ctx.strokeStyle=rule?.off?'#cba5ee99':zone?rule?'#9beec799':'#ffe05b99':'#ffaaa099';ctx.lineWidth=1;ctx.strokeRect(px+.5,py+.5,S-1,S-1)}}
    if(showCollision&&(solidAt(x,y)||npcs.some(p=>!p.indoors&&p.x===x&&p.y===y))){ctx.fillStyle='#f5686855';ctx.fillRect(px,py,S,S);ctx.strokeStyle='#ff979799';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px+6,py+6);ctx.lineTo(px+S-6,py+S-6);ctx.moveTo(px+S-6,py+6);ctx.lineTo(px+6,py+S-6);ctx.stroke()}
   }ctx.restore();
  }
 });
}
function editorRender(area,canvas,camera){
 resetTerrainFrame();
 // Use the actual game renderer at normal zoom, and live terrain at overview scale.
 if(C.width!==canvas.width||C.height!==canvas.height){C.width=canvas.width;C.height=canvas.height}
 ctx.imageSmoothingEnabled=false;
 const zoom=camera.z/S,vw=C.width/zoom,vh=C.height/zoom,ox=camera.x*S,oy=camera.y*S;
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#20352e';ctx.fillRect(0,0,C.width,C.height);ctx.setTransform(zoom,0,0,zoom,0,0);
 if(area==='@world'){
  for(const id of [...Object.keys(AUTHORED_OUTDOOR_GRID),...Object.keys(EDITOR_LAND_SLOTS)]){
   const o=outdoorOrigin(id),b=outdoorSize(id),px=o.x*S,py=o.y*S;
   if(px>ox+vw||py>oy+vh||px+b.w*S<ox||py+b.h*S<oy)continue;
   ctx.save();try{ctx.beginPath();ctx.rect(px-ox,py-oy,b.w*S,b.h*S);ctx.clip();if(OUTDOOR_GRID[id])editorRenderChunk(id,ox-px,oy-py,vw,vh,camera.z>=8);else{ctx.fillStyle='#23342f';ctx.fillRect(px-ox,py-oy,b.w*S,b.h*S);ctx.strokeStyle='#5e7766';ctx.lineWidth=Math.max(1,S/camera.z);ctx.strokeRect(px-ox,py-oy,b.w*S,b.h*S)}}finally{ctx.restore()}
  }
 }else editorRenderChunk(area,ox,oy,vw,vh,camera.z>=8);
 ctx.setTransform(1,0,0,1,0,0);
 const preview=canvas.getContext('2d');preview.imageSmoothingEnabled=false;preview.clearRect(0,0,canvas.width,canvas.height);preview.drawImage(C,0,0);
}
// Preserve the original generated geometry and add only the explicit editor strips.
function extendEditorOutdoor(area){
 if(!AUTHORED_OUTDOOR_GRID[area])return;
 const {w,h}=outdoorSize(area);if(w===W&&h===H)return;
 const old=tiles,oldW=W,oldH=H;W=w;H=h;
 tiles=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x<oldW&&y<oldH?old[y][x]:T.void));
}
function editorExtensionPortalCell(area,x,y,layout=mapEditor?.layout){
 const base=baseOutdoorSize(area),size=editorSizeForLayout(area,layout),links=OUTDOOR_LINKS[area]||{};
 const right=links.right,down=links.down;
 return !!((right&&size.w>base.w&&x>=base.w-1&&x<size.w&&y>=right[1]&&y<=right[2])||(down&&size.h>base.h&&y>=base.h-1&&y<size.h&&x>=down[1]&&x<=down[2]));
}
function restoreEditorExtensionPortals(area){
 if(!AUTHORED_OUTDOOR_GRID[area])return;
 const base=baseOutdoorSize(area),links=OUTDOOR_LINKS[area]||{};
 const right=links.right,down=links.down;
 if(right&&W>base.w)for(let y=right[1];y<=right[2];y++)for(let x=base.w-1;x<W;x++){tiles[y][x]=T.path;villageObstacles.delete(key(x,y));route1Blocked.delete(key(x,y))}
 if(down&&H>base.h)for(let x=down[1];x<=down[2];x++)for(let y=base.h-1;y<H;y++){tiles[y][x]=T.path;villageObstacles.delete(key(x,y));route1Blocked.delete(key(x,y))}
}
function editorProtected(area,x,y,w,h){
 for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(editorExtensionPortalCell(area,xx,yy))return true;
 const inside=(a,b)=>a>=x&&a<x+w&&b>=y&&b<y+h;
 if(area===s.area&&inside(s.x,s.y))return true;
 for(const d of Object.values(TOWN_ROOMS))if(d.parent===area&&inside(...d.door))return true;
 if(area==='village'&&VILLAGE_HOUSES.some(b=>inside(b.door,b.y+b.h+1)))return true;
 if(area==='garden'&&inside(24,10))return true;
 const size=outdoorSize(area);
 for(const [side,[dest,a,b]] of Object.entries(OUTDOOR_LINKS[area]||{}))for(let n=a;n<=b;n++){
  if(inside(side==='left'?0:side==='right'?size.w-1:n,side==='up'?0:side==='down'?size.h-1:n))return true;
 }
 if(!OUTDOOR_GRID[area]&&!editorLandSlot(area)){const [ex,ey]=TOWN_ROOMS[area]?roomExit(area):[17,25];if(inside(ex,ey))return true}
 return false;
}

 // Phase 20: in-memory adventure fork. Never write test progress to browser saves.

 // Phase 21: live developer controls are available only inside the save-isolated fork.
 function playtestInteger(value,min,max,label){
  if(String(value).trim()===''||!Number.isInteger(Number(value))||Number(value)<min||Number(value)>max)throw Error(label+' must be a whole number from '+min+' to '+max+'.');
  return Number(value);
 }
 function playtestProgress(state,minBadges,stage){
  if(!playtestSession||state!==s)throw Error('Playtest only.');
  if(stage!=='current'){state.introComplete=true;state.rivalPassed=true;}
  const count=Math.max(state.badges||0,minBadges,stage==='eclipse'?6:stage==='league'?8:0);
  state.badges=count;normalizeGymProgress(state);
  state.defeated=state.defeated||{};
  for(const g of GYM_CHALLENGES)if(g.number<=count){
   state.gymProgress.earned[g.id]=true;state.defeated[g.leaderId]=true;
   for(const id of g.trainerIds)state.defeated[id]=true;
   if(g.number===1)state.puzzles.gate=true;else state.gymProgress.puzzles[g.id]=true;
  }
  normalizeStoryState(state);
  if(stage==='eclipse'){
   // Explicit synthetic prerequisites, not actual legendary captures.
   for(const id of ['eclipseIntroduced','eclipseOperationsComplete','regionalHistoryRevealed','dragonStoryComplete','primordialStoryComplete','beastStoryComplete'])state.story.flags[id]=true;
  }
  normalizeStoryState(state);
 }
 function playtestLevel(p,level){
  if(!playtestSession||!s.party.includes(p)||isEgg(p))throw Error('Select a regular party Critter.');
  p.level=level;p.xp=0;refreshSpeciesMetadata(p);normalizeMoves(p);p.hp=p.maxHp;cureMajorStatus(p);refillMovePP(p);
 }
 function playtestTools(){
  if(!playtestSession)return;
  if(battle||worldTransitionBusy||doorTransition||trainerApproachLocked()||narratorBlocking()||modal){if(!battle&&!modal)notifyWorld('Finish the current interaction before opening playtest tools.');return;}
  const p=playtestSession,options=(list,selected)=>list.map(([v,l])=>'<option value="'+escapeHtml(v)+'" '+(String(v)===String(selected)?'selected':'')+'>'+escapeHtml(l)+'</option>').join('');
  const items=[...new Set(['Potion','PP Potion','Revive','Bloom Berry',SADDLE_NAME,...Object.keys(STATUS_REMEDIES),...Object.keys(EVOLUTION_STONES),...Object.keys(TRAINING_ITEMS),NATURE_STONE,...Object.keys(HELD_EQUIPMENT)])];
  const party=s.party.map((q,i)=>[i,(i+1)+'. '+q.name+' · Lv '+q.level]).filter(([i])=>!isEgg(s.party[i]));
  const species=[...speciesRegistry.values()].filter(q=>q.speciesId).sort((a,b)=>a.name.localeCompare(b.name)).map(q=>[q.speciesId,q.name+' · '+q.types.join('/')]);
  open('Playtest tools — temporary',
   '<p>Changes apply to this test only. Return to the editor to discard them.</p><p id="ptMessage" role="status"></p>'+
   '<h3>Environment</h3><label>Time <input id="ptTime" type="time" value="'+String(Math.floor(worldHour())).padStart(2,'0')+':'+String(Math.floor(s.worldMinutes||0)%60).padStart(2,'0')+'"></label><label> <input id="ptFreeze" type="checkbox" '+(p.freezeTime?'checked':'')+'> Freeze clock</label><label>Weather <select id="ptWeather">'+options([['','Regional default'],...WEATHER_NAMES.map(v=>[v,WEATHER_LABELS[v]])],p.weather||'')+'</select></label><button class="btn" id="ptEnvironment">Apply environment</button>'+
   '<h3>Progression</h3><label>Minimum badges <input id="ptBadges" type="number" min="0" max="8" value="'+s.badges+'"></label><label>Preset <select id="ptStage">'+options([['current','Keep story'],['tutorial','Tutorial + garden rival cleared'],['league','League access (8 badges)'],['eclipse','Eclipse HQ prerequisites (synthetic)']],'current')+'</select></label><p>Progression only adds unlocks; earned Gyms count as cleared. Presets do not replay or complete the actual story.</p><button class="btn" id="ptProgress">Apply progression</button>'+
   '<h3>Inventory</h3><label>Item <select id="ptItem">'+options(items.map(v=>[v,v+' ('+(s.inventory[v]||0)+')']),'Potion')+'</select></label><label>Quantity <input id="ptQty" type="number" min="0" max="999" value="10"></label><button class="btn" id="ptInventory">Set quantity</button><label>Money <input id="ptMoney" type="number" min="0" max="9999999" value="'+s.money+'"></label><button class="btn" id="ptCash">Set money</button><button class="btn" id="ptBeam">Recharge capture beam</button>'+
   '<h3>Party</h3><label>Critter <select id="ptParty">'+options(party,party[0]?.[0])+'</select></label><label>Level <input id="ptLevel" type="number" min="1" max="100" value="'+(party.length?s.party[party[0][0]].level:1)+'"></label><button class="btn" id="ptSetLevel" '+(!party.length?'disabled':'')+'>Set level + heal</button><button class="btn" id="ptHeal">Heal party</button>'+
   '<h3>Encounters</h3><label>Natural encounters <select id="ptEncounterMode">'+options([['normal','Normal'],['force','Every eligible step'],['off','Disabled']],p.encounters||'normal')+'</select></label><button class="btn" id="ptEncounterModeApply">Apply encounter mode</button><button class="btn" id="ptLocalWild">Test current tile encounter</button><label>Species <select id="ptSpecies">'+options(species,species[0]?.[0])+'</select></label><label>Opponent level <input id="ptWildLevel" type="number" min="1" max="100" value="5"></label><button class="btn" id="ptCustomWild">Start custom wild battle</button><p>Custom battles bypass habitat and story encounter rules; they do not test legendary story scripts.</p>');
  const msg=t=>{$('ptMessage').textContent=t};
  const action=(id,fn)=>{$(id).onclick=()=>{if(playtestSession!==p||battle||!modal)return;try{fn()}catch(e){msg(e.message)}}};
  action('ptEnvironment',()=>{const [h,m]=$('ptTime').value.split(':').map(Number);if(!Number.isInteger(h)||h<0||h>23||!Number.isInteger(m)||m<0||m>59)throw Error('Choose a valid time.');s.worldMinutes=h*60+m;p.freezeTime=$('ptFreeze').checked;p.weather=WEATHER_NAMES.includes($('ptWeather').value)?$('ptWeather').value:'';weatherCache.clear();outdoorChunks.clear();editorChunks.clear();drawAtmosphereHUD();msg('Environment applied.')});
  action('ptProgress',()=>{const n=playtestInteger($('ptBadges').value,0,8,'Badges'),stage=$('ptStage').value,backup=JSON.parse(JSON.stringify(s));if(!['current','tutorial','league','eclipse'].includes(stage))throw Error('Unknown preset.');
   try{playtestProgress(s,n,stage);editorChunks.clear();outdoorChunks.clear();atlasTerrainCache.clear();build(true);if(solidAt(s.x,s.y,true)||npcs.some(q=>!q.indoors&&q.x===s.x&&q.y===s.y))throw Error('New progression blocks your tile. Move elsewhere and retry.');snapVisual();msg('Progression applied · '+s.badges+' badges.');$('ptBadges').value=s.badges}
   catch(e){s=backup;editorChunks.clear();outdoorChunks.clear();build(true);throw e}
  });
  action('ptInventory',()=>{const item=$('ptItem').value;if(!items.includes(item))throw Error('Unknown item.');const n=playtestInteger($('ptQty').value,0,item===SADDLE_NAME?1:999,'Quantity');if(item===SADDLE_NAME&&n===0&&swimmingNow())throw Error('Return to land before removing the Saddle.');s.inventory[item]=n;const o=$('ptItem').selectedOptions[0];o.textContent=item+' ('+n+')';msg(item+' ×'+n+' set.')});
  action('ptCash',()=>{s.money=playtestInteger($('ptMoney').value,0,9999999,'Money');msg('Money set.')});
  action('ptBeam',()=>{const b=normalizeBeamBattery(s);b.charge=BEAM_BATTERIES[b.tier].capacity;msg('Capture beam recharged.')});
  $('ptParty').onchange=()=>{const q=s.party[Number($('ptParty').value)];if(q)$('ptLevel').value=q.level};
  action('ptSetLevel',()=>{const i=playtestInteger($('ptParty').value,0,PARTY_LIMIT-1,'Party slot'),q=s.party[i];playtestLevel(q,playtestInteger($('ptLevel').value,1,100,'Level'));$('ptParty').selectedOptions[0].textContent=(i+1)+'. '+q.name+' · Lv '+q.level;msg('Level updated; HP and PP restored. Evolution is not forced.')});
  action('ptHeal',()=>{for(const q of s.party)if(!isEgg(q)){q.hp=q.maxHp;cureMajorStatus(q);refillMovePP(q)}msg('Party healed.')});
  action('ptEncounterModeApply',()=>{p.encounters=['normal','force','off'].includes($('ptEncounterMode').value)?$('ptEncounterMode').value:'normal';msg('Encounter mode applied.')});
  action('ptLocalWild',()=>{if(firstAlive()<0)throw Error('A healthy party Critter is required.');const zone=wildZoneAt(s.area,s.x,s.y,tiles[s.y]?.[s.x]);if(!s.introComplete||!zone||!encounterConditionsAllow({times:zone.times},s.area)||!chooseWildSpecies(zone.pool,.5,zone))throw Error('No eligible encounter on this tile at the current time/weather.');close();startWild(zone.legacy&&!zone.aquatic?null:zone)});
  action('ptCustomWild',()=>{if(firstAlive()<0)throw Error('A healthy party Critter is required.');const sp=speciesRegistry.get($('ptSpecies').value);if(!sp)throw Error('Choose a registered species.');const level=playtestInteger($('ptWildLevel').value,1,100,'Opponent level');close();startBattle({kind:'wild',enemies:[critter(sp.speciesId,level)],name:'Playtest Wild Critter',award:0},'A wild '+sp.name+' appeared!')});
 }

 function playtestResetRuntime(){
  clearTimeout(worldFadeTimer);worldFadeTimer=null;worldTransitionBusy=false;$('worldFade')?.classList.remove('active');
  doorTransition=null;clearCombatNarrator();battle=null;finishWatchGesture(false);cancelTrainerApproach();
  clearWorldNarrator();close();releaseMovement();snowSlideDirection=null;npcResidenceDoor=null;
  editorChunks.clear();outdoorChunks.clear();atlasTerrainCache.clear();pastureActors.clear();propAnimations.clear();
  editorTriggerStates.clear();editorAnimationStarts.clear();editorTriggerArea=null;editorTriggerLast=-Infinity;
 }
 function playtestSpawn(point,options={}){
  if(playtestSession||!s||!mapEditor?.active||battle||worldTransitionBusy||doorTransition||!point||!editorAreas().some(a=>a.id===point.area&&a.id!=='@world'))return {ok:false,reason:'Playtest is not available right now.'};
  const original=s,volume=ambientVolume,originalContinue=$('continue').hidden;
  try{
   const test=JSON.parse(JSON.stringify(original));playtestSession={original,volume,originalContinue};
   s=test;playtestResetRuntime();
   if(options.swim){s.inventory=s.inventory||{};s.inventory[SADDLE_NAME]=Math.max(1,s.inventory[SADDLE_NAME]||0);
    if(!waterMount(s)){const id=[...speciesRegistry.values()].find(p=>p.types?.includes('Water')&&p.speciesId&&p.speciesId!==DRAGON_LEGEND.speciesId&&p.speciesId!==PRIMORDIAL_LEGEND.speciesId&&p.speciesId!==BEAST_LEGEND.speciesId)?.speciesId;
     if(!id)throw Error('No Water-type species is available.');if(s.party.length>=PARTY_LIMIT)s.party[PARTY_LIMIT-1]=critter(id,5);else s.party.push(critter(id,5));}
   }
   if(options.heal)for(const p of s.party||[])if(!isEgg(p)){p.hp=p.maxHp;cureMajorStatus(p);refillMovePP(p)}
   if(editorLandSlot(point.area)&&!OUTDOOR_GRID[point.area])throw Error('This construction area has no playable land.');
   s.area=point.area;s.x=point.x;s.y=point.y;s.face='down';build(true);
   if(!Number.isInteger(point.x)||!Number.isInteger(point.y)||solidAt(point.x,point.y,true)||npcs.some(p=>!p.indoors&&p.x===point.x&&p.y===point.y))throw Error('Choose an unoccupied, walkable spawn tile. Water also requires a completed tutorial.');
   s.x=point.x;s.y=point.y;show('game');ensureMapDiscovery();
   const bar=document.createElement('div');bar.id='crittersPlaytestBar';bar.style.cssText='position:fixed;z-index:2147483000;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:8px;align-items:center;background:#1b3029;color:#fff;border:1px solid #e9c774;border-radius:8px;padding:5px 8px;font:12px system-ui;white-space:nowrap;box-shadow:0 2px 8px #0008;touch-action:manipulation';
   const label=document.createElement('strong');label.textContent='PLAYTEST · NOT SAVED';const button=document.createElement('button');button.type='button';button.textContent='Return to editor';button.style.cssText='background:#e9c774;color:#15221d;border:0;border-radius:5px;padding:8px;font:600 12px system-ui;cursor:pointer';button.onclick=finishPlaytest;const tools=document.createElement('button');tools.type='button';tools.textContent='Tools';tools.style.cssText=button.style.cssText;tools.onclick=playtestTools;bar.append(label,tools,button);document.body.append(bar);
   return {ok:true};
  }catch(e){restorePlaytestAdventure();return {ok:false,reason:e.message}}
 }
 function restorePlaytestAdventure(){
  const p=playtestSession;if(!p)return false;
  playtestResetRuntime();$('crittersPlaytestBar')?.remove();s=p.original;ambientVolume=p.volume;$('continue').hidden=p.originalContinue;
  // Rebuild only in preview mode; do not normalize or save the real adventure.
  try{build(true);show('game')}finally{playtestSession=null}
  return true;
 }
 function finishPlaytest(){
  if(!playtestSession)return;
  try{restorePlaytestAdventure()}finally{mapEditor?.resumePlaytest?.()}
 }

function editorBegin(){
 if(hoshinoActive())return null; // legacy editor cannot alter the authoritative region
 if(!s||screen!=='game'||battle||doorTransition||worldTransitionBusy||trainerApproachLocked())return null;
 const session={area:s.area,x:s.x,y:s.y,face:s.face};close();releaseMovement();editorChunks.clear();return session;
}
function editorEnd(session){
 if(!session||!s)return;Object.assign(s,session);releaseMovement();editorChunks.clear();outdoorChunks.clear();atlasTerrainCache.clear();
 build(true);Object.assign(s,session);if(editorLandSlot(s.area)&&solidAt(s.x,s.y,true))buildEditorLand(false);snapVisual();resetOutdoorCamera();canvasSizeDirty=true;atmospherePreviousFrame=0;lastWorldRender=-Infinity;
 if(OUTDOOR_GRID[s.area])rememberOutdoorChunk(s.area,{tiles,npcs,villageObstacles,route1Blocked,interiorObjects,interiorBlocked,w:W,h:H,constructionKey:s.area==='homestead'?homesteadGeometryKey():null});
}
{
 const mapApi={
  tileTypes:T,tileColor:t=>palette[t],artPath:uploadedArtPath,areas:editorAreas,size:editorAreaSize,resolve:editorResolveWorld,origin:outdoorOrigin,isOutdoor:area=>!!OUTDOOR_GRID[area],floorTile:area=>editorLandSlot(area)?T.void:isInterior(area)?T.wood:T.grass,solidTile:t=>editorSolidTiles.has(t),
  encounterPools:editorEncounterPools,encounterDefaultPool:editorEncounterDefaultPool,encounterWaterPool:aquaticPool,encounterWaterAllowed:area=>swimmableWater(area,T.water),encounterPoolValid:id=>Object.hasOwn(WILD_AREA_BALANCE,id),overviewAreas:editorOverviewAreas,overviewThumbnail:editorOverviewThumbnail,layoutBase:editorBaseLayout,layoutBand:editorLayoutBand,sizeForLayout:editorSizeForLayout,layoutPortal:editorExtensionPortalCell,layoutPlayer:()=>s?{area:s.area,x:s.x,y:s.y}:null,
  protected:editorProtected,canReset:area=>!(editorLandSlot(area)&&s?.area===area),refresh:editorRefresh,snapshot:editorSnapshot,traversal:editorTraversal,worldConnections:editorWorldConnections,render:editorRender,canEnter:()=>!hoshinoActive()&&!playtestSession&&!!s&&screen==='game'&&!battle&&!doorTransition&&!worldTransitionBusy&&!trainerApproachLocked(),begin:editorBegin,end:editorEnd,playtest:playtestSpawn
 };
 if(window.CRITTERS_WORLD_MAP){
  const codec=window.CRITTERS_WORLD_MAP.createCodec(mapApi);
  if(window.CRITTERS_ENABLE_MAP_EDITOR!==false&&typeof window.createCrittersMapEditor==='function'){
   try{mapEditor=window.createCrittersMapEditor(mapApi)}catch(e){console.error('Map editor initialization failed; using published map.',e)}
  }
  if(!mapEditor){
   let patch=codec.blank();
   try{patch=codec.published().patch}catch(e){console.error('Published map rejected; original authored map loaded.',e)}
   mapEditor=window.CRITTERS_WORLD_MAP.reader(()=>patch);
  }
 }else if(typeof window.createCrittersMapEditor==='function'&&window.CRITTERS_ENABLE_MAP_EDITOR!==false){
  try{mapEditor=window.createCrittersMapEditor(mapApi)}catch(e){console.error('Map data module unavailable.',e)}
 }
 if(mapEditor)editorRefresh();
}
// --- End temporary editor bridge ---

let catalogLoadPromise=loadCritterMoveData();
requestAnimationFrame(loop);
})();
