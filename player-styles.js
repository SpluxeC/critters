/* Phase 11.24.3: original player style catalog and character creation UI. */
(function(root){
'use strict';
const GENDERS=Object.freeze(['male','female']);
const VARIANTS=Object.freeze([{key:'a',name:'Classic Adventurer'},{key:'b',name:'Modern Explorer'},{key:'c',name:'Hoshino Traveler'}].map(Object.freeze));
const CATALOG=Object.freeze(GENDERS.flatMap(gender=>VARIANTS.map(v=>Object.freeze({id:gender+'-'+v.key,gender,key:v.key,name:v.name,src:'assets/player-styles-hd/'+gender+'-'+v.key+'.png?v=11.25.2',fallbackSrc:'assets/player-styles/'+gender+'-'+v.key+'.png?v=11.24.2'}))));
const genderOf=value=>value==='female'?'female':'male';
const stylesFor=gender=>CATALOG.filter(v=>v.gender===genderOf(gender));
const resolve=(gender,id)=>stylesFor(gender).find(v=>v.id===id)||stylesFor(gender)[0];
function model(){
 let gender='male';const choices={male:'male-a',female:'female-a'};
 return {get gender(){return gender},get style(){return resolve(gender,choices[gender])},choiceFor(g){return resolve(g,choices[genderOf(g)])},chooseGender(g){if(GENDERS.includes(g))gender=g;return this.style},chooseStyle(id){if(stylesFor(gender).some(v=>v.id===id))choices[gender]=id;return this.style},reset(){gender='male';choices.male='male-a';choices.female='female-a';return this.style}};
}
// The production atlas uses distance-driven land poses, seated water poses and a short interaction pose.
const ROWS=Object.freeze({down:0,left:1,right:2,up:3});
const ANIMATIONS=Object.freeze({idle:[0],walk:[1,2,3,4],run:[5,6,7,8],water:[9,10],interact:[11]});
function frameRect(direction,animation='idle',phase=0,hd=true){
 const seq=ANIMATIONS[animation]||ANIMATIONS.idle;
 const i=Number.isFinite(phase)?Math.floor(phase):0;
 const col=seq[((i%seq.length)+seq.length)%seq.length],row=ROWS[direction]??0;
 const k=hd?2:1;return {col,row,sx:col*16*k,sy:row*24*k,sw:16*k,sh:24*k,anchorX:8*k,anchorY:(animation==='water'?21:22)*k,scale:hd?1:2};
}
function animationFor({moving=false,mode='run',phase=0,water=false,interacting=false,hop=false,reduced=false,now=0}={}){
 if(water)return {animation:'water',phase:reduced?0:Math.floor(now/180)%2};
 if(interacting&&!moving&&!hop)return {animation:'interact',phase:0};
 if(!moving||hop)return {animation:'idle',phase:0};
 return {animation:mode==='walk'?'walk':'run',phase};
}
// Continuous distance phase preserves the authored four-pose atlas while adding
// subpixel body motion between poses. All transforms pivot at the feet.
function stridePhase(distance,mode='walk'){
 const cycle=mode==='walk'?2:1.5;
 return ((Number.isFinite(distance)?distance:0)/cycle*4%4+4)%4;
}
function stridePose(animation,phase,direction,reduced=false){
 if(reduced||!['walk','run'].includes(animation))return {lift:0,tilt:0};
 const t=((Number.isFinite(phase)?phase:0)%4+4)%4*Math.PI/2;
 const run=animation==='run',side=direction==='left'?-1:direction==='right'?1:0;
 return {lift:(run?1.15:.65)*Math.sin(t)**2,tilt:side*(run?.027:.014)*Math.sin(t)**2};
}
// Isolate frames from the atlas before filtering: neighboring poses must never
// bleed into a player's outline. Cache a diagonal-aware 2x rendering per pose.
const smoothFrames=new WeakMap();
function smoothFrame(image,q,doc=root.document){
 if(!image||!doc?.createElement)return null;
 let cache=smoothFrames.get(image);if(!cache){cache=new Map();smoothFrames.set(image,cache);}
 const key=q.sx+':'+q.sy+':'+q.sw+':'+q.sh;
 if(cache.has(key))return cache.get(key);
 const w=q.sw,h=q.sh,source=doc.createElement('canvas');source.width=w;source.height=h;
 const g=source.getContext('2d',{willReadFrequently:true});if(!g)return null;
 g.imageSmoothingEnabled=false;g.drawImage(image,q.sx,q.sy,w,h,0,0,w,h);
 try{
  const pixels=g.getImageData(0,0,w,h).data;
  const result=doc.createElement('canvas');result.width=w*2;result.height=h*2;
  const out=result.getContext('2d');if(!out)return source;
  const data=out.createImageData(w*2,h*2);
  const at=(x,y)=>(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*4;
  const eq=(a,b)=>pixels[a+3]===pixels[b+3]&&(pixels[a+3]===0||(pixels[a]===pixels[b]&&pixels[a+1]===pixels[b+1]&&pixels[a+2]===pixels[b+2]));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const e=at(x,y),b=at(x,y-1),d=at(x-1,y),f=at(x+1,y),h2=at(x,y+1);
   const corners=!eq(b,h2)&&!eq(d,f)?[eq(d,b)?d:e,eq(b,f)?f:e,eq(d,h2)?d:e,eq(h2,f)?f:e]:[e,e,e,e];
   for(let i=0;i<4;i++){const dst=((y*2+(i>>1))*w*2+x*2+(i&1))*4;data.data.set(pixels.subarray(corners[i],corners[i]+4),dst);}
  }
  out.putImageData(data,0,0);cache.set(key,result);return result;
 }catch(_){cache.set(key,source);return source;}
}
function normalizeAppearance(state){
 if(!state)return state;
 state.gender=genderOf(state.gender);state.playerStyle=resolve(state.gender,state.playerStyle).id;return state;
}
const images=new Map(),fallbackImages=new Map();
function imageFor(id,hd=true){
 const style=CATALOG.find(v=>v.id===id);
 if(!style||typeof root.Image!=='function')return null;
 const cache=hd?images:fallbackImages;if(!cache.has(id)){const im=new root.Image();cache.set(id,im);im.src=hd?style.src:style.fallbackSrc;}
 return cache.get(id);
}
function preview(canvas,id){
 const im=imageFor(id);if(!canvas||!im)return;
 canvas.dataset.previewStyle=id;
 function draw(){
  if(canvas.dataset.previewStyle!==id||!im.complete||im.naturalWidth!==384||im.naturalHeight!==192)return;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.clearRect(0,0,canvas.width,canvas.height);
  const k=Math.min(canvas.width/32,canvas.height/48),q=frameRect('down','idle',0,true),frame=smoothFrame(im,q,canvas.ownerDocument);
  const x=(canvas.width-32*k)/2,y=(canvas.height-48*k)/2;
  if(frame)ctx.drawImage(frame,x,y,32*k,48*k);else ctx.drawImage(im,0,0,32,48,x,y,32*k,48*k);
  canvas.dataset.renderedStyle=id;
 }
 delete canvas.dataset.renderedStyle;canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
 function fallback(){const low=imageFor(id,false);const paint=()=>{if(canvas.dataset.previewStyle!==id||!low.complete||low.naturalWidth!==192||low.naturalHeight!==96)return;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(low,0,0,16,24,Math.floor((canvas.width-32)/2),Math.floor((canvas.height-48)/2),32,48);canvas.dataset.renderedStyle=id;};if(low.complete)paint();else low.addEventListener('load',paint,{once:true});}
 if(im.complete){if(im.naturalWidth===384)draw();else fallback();}else{im.addEventListener('load',draw,{once:true});im.addEventListener('error',fallback,{once:true});}
}
function mount(doc){
 const state=model(),group=doc.getElementById('playerStyles'),summary=doc.getElementById('styleSummary');
 const genders=Array.from(doc.querySelectorAll('#selection .character[data-gender]'));
 const cards=new Map();
 // Retain the same buttons for keyboard focus and update the three gender-filtered choices.
 for(const variant of VARIANTS){
  const button=doc.createElement('button');button.type='button';button.className='styleChoice';
  const canvas=doc.createElement('canvas');canvas.width=64;canvas.height=72;canvas.setAttribute('aria-hidden','true');
  const name=doc.createElement('b');name.textContent=variant.name;
  const letter=doc.createElement('small');letter.textContent='Style '+variant.key.toUpperCase();
  button.append(canvas,name,letter);group.append(button);cards.set(variant.key,{button,canvas});
  button.addEventListener('click',()=>{state.chooseStyle(button.dataset.style);sync()});
 }
 function sync(){
  for(const b of genders){const active=b.dataset.gender===state.gender;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));}
  for(const g of GENDERS){const canvas=doc.getElementById(g+'Preview'),id=state.choiceFor(g).id;if(canvas.dataset.previewStyle!==id)preview(canvas,id);}
  for(const style of stylesFor(state.gender)){const {button,canvas}=cards.get(style.key);button.dataset.style=style.id;button.setAttribute('aria-pressed',String(style.id===state.style.id));if(canvas.dataset.previewStyle!==style.id)preview(canvas,style.id);}
  summary.textContent='Selected: '+state.style.name+' · Backpack included';
 }
 for(const b of genders)b.addEventListener('click',()=>{state.chooseGender(b.dataset.gender);sync()});
 for(const style of CATALOG)imageFor(style.id);
 sync();
 return {get gender(){return state.gender},get style(){return state.style},reset(){state.reset();sync()}};
}
const api=Object.freeze({CATALOG,stylesFor,resolve,model,mount,imageFor,frameRect,animationFor,stridePhase,stridePose,smoothFrame,normalizeAppearance});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.CRITTERS_PLAYER_STYLES=api;
})(typeof globalThis!=='undefined'?globalThis:this);
