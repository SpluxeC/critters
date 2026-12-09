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
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,canvas.width,canvas.height);
  const k=Math.max(1,Math.floor(Math.min(canvas.width/32,canvas.height/48)));
  ctx.drawImage(im,0,0,32,48,Math.floor((canvas.width-32*k)/2),Math.floor((canvas.height-48*k)/2),32*k,48*k);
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
const api=Object.freeze({CATALOG,stylesFor,resolve,model,mount,imageFor,frameRect,animationFor,normalizeAppearance});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.CRITTERS_PLAYER_STYLES=api;
})(typeof globalThis!=='undefined'?globalThis:this);
