/* Critters evolution cinematic — original procedural effects; no external artwork or audio. */
(function(root){
'use strict';
const palettes={Fire:'#ff9c61',Water:'#6bd6ff',Grass:'#a9ef89',Electric:'#ffe183',Ice:'#b5edff',Rock:'#dfbf88',Ground:'#d4ac73',Flying:'#b8d7ff',Psychic:'#eeaaff',Shadow:'#ba9bf1',Ghost:'#b4a5ff',Venom:'#c5a0ee',Fighting:'#ffb28e',Steel:'#c7e3ec',Dragon:'#99c0ff',Primordial:'#f7d291',Beast:'#ffcc86',Normal:'#ded8bd'};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
function frameAt(ms,reduced=false){
 const t=clamp(Number(ms)||0,0,reduced?1200:8400);
 if(reduced)return {phase:t<500?'arrival':t<1000?'reveal':'complete',mix:t>=500?1:0,energy:.25,scale:1,white:0,revealed:t>=500,done:t>=1000};
 const phase=t<1300?'arrival':t<3100?'gather':t<5700?'transform':t<6800?'release':t<8400?'reveal':'complete';
 const mix=smooth((t-4100)/1600),energy=phase==='arrival'?.12+.15*smooth(t/1300):phase==='gather'?.27+.48*smooth((t-1300)/1800):phase==='transform'?.75+.25*smooth((t-3100)/2600):phase==='release'?1-.58*smooth((t-5700)/1100):.42-.25*smooth((t-6800)/1600);
 return {phase,mix,energy,scale:1+.08*Math.sin(Math.PI*smooth((t-1300)/5500)),white:smooth((t-2600)/1200)*(1-smooth((t-5700)/1000)),revealed:t>=6800,done:t>=8400};
}
let active=false;
function play(record,complete){
 if(active||!root.document?.body)return false;
 const doc=root.document,reduce=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const accent=palettes[record.type]||'#9ee5dc';
 const overlay=doc.createElement('section');overlay.className='critEvolution';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Critter evolution');overlay.style.setProperty('--evoAccent',accent);
 overlay.innerHTML='<div class="ceBackdrop"></div><canvas class="ceParticles" width="360" height="640" aria-hidden="true"></canvas><div class="ceHeader"><span>CRITTERS</span><span class="ceStage">EVOLUTION</span></div><div class="ceScene"><div class="ceHalo"></div><div class="ceOrbit ceOrbitA"></div><div class="ceOrbit ceOrbitB"></div><div class="cePlatform"></div><div class="ceSprite ceOld"><span class="ceFallback">◇</span><img alt="" /></div><div class="ceSprite ceNew"><span class="ceFallback">◇</span><img alt="" /></div><div class="ceCore"></div></div><div class="ceCopy"><div class="ceLabel"></div><h2></h2><p aria-live="polite"></p></div><div class="ceFooter"><span class="ceTrack"><i></i></span><button type="button" class="ceButton">Skip animation</button></div>';
 const q=s=>overlay.querySelector(s),old=q('.ceOld'),next=q('.ceNew'),heading=q('h2'),message=q('.ceCopy p'),label=q('.ceLabel'),button=q('button'),canvas=q('canvas'),ctx=canvas.getContext('2d');
 const oldFocus=doc.activeElement;
 function sprite(node,src){const img=node.querySelector('img');if(!src){img.remove();return;}img.addEventListener('load',()=>node.classList.add('ceLoaded'),{once:true});img.addEventListener('error',()=>img.remove(),{once:true});img.src=src;if(img.complete&&img.naturalWidth)node.classList.add('ceLoaded');}
 sprite(old,record.fromSprite);sprite(next,record.toSprite);
 const count=reduce?18:72,particles=Array.from({length:count},(_,i)=>({a:i*2.3999632297,r:34+(i*73%144),v:.35+(i*13%17)/15,size:1+(i%5===0?2:0),seed:i*47%101/101}));
 let raf=0,elapsed=0,last=null,phase='',finished=false;
 function paint(f){
  if(!ctx)return;const w=360,h=640,cx=180,cy=275;
  ctx.clearRect(0,0,w,h);const t=reduce?0:elapsed/1000;
  for(const p of particles){const a=p.a+t*p.v*(.35+f.energy),orbit=p.r*(1-.45*f.energy)+Math.sin(t*1.3+p.seed*8)*9;const burst=f.phase==='release'||f.revealed?Math.min(120,Math.max(0,(elapsed-5700)/12)):0;const x=cx+Math.cos(a)*(orbit+burst),y=cy+Math.sin(a)*(orbit+burst)*1.38;ctx.globalAlpha=Math.min(.85,.12+f.energy*.63)*(.55+p.seed*.45);ctx.fillStyle=p.size>1?'#f4fff8':accent;ctx.fillRect(Math.round(x),Math.round(y),p.size,p.size);if(p.size>1){ctx.fillRect(Math.round(x)-2,Math.round(y)+1,7,1);ctx.fillRect(Math.round(x)+1,Math.round(y)-2,1,7);}}
  if(!reduce&&f.energy>.5){const power=(f.energy-.5)*2;for(let i=0;i<16;i++){const a=i*Math.PI/8+t*.12,start=52+12*Math.sin(t+i),end=start+power*(44+((i*19)%36));ctx.strokeStyle=accent;ctx.lineWidth=i%4===0?1.8:.7;ctx.globalAlpha=power*.24;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*start,cy+Math.sin(a)*start);ctx.lineTo(cx+Math.cos(a)*end,cy+Math.sin(a)*end);ctx.stroke();}}ctx.globalAlpha=1;
 }
 function render(){
  const f=frameAt(elapsed,reduce);overlay.dataset.phase=f.phase;overlay.style.setProperty('--evoEnergy',f.energy.toFixed(3));overlay.style.setProperty('--evoGlow',String(.2+f.energy*.55));overlay.style.setProperty('--evoScale',String(f.scale));overlay.style.setProperty('--evoWhite',String(f.white));old.style.opacity=String(1-f.mix);next.style.opacity=String(f.mix);q('.ceTrack i').style.width=(100*Math.min(1,elapsed/(reduce?1000:8400)))+'%';
  if(f.phase!==phase){phase=f.phase;
   if(f.revealed){label.textContent='EVOLUTION COMPLETE';heading.textContent=record.to;message.textContent=record.from+' evolved into '+record.to+'!';if(record.level)message.textContent+=' · Lv '+record.level;}
   else{label.textContent='A NEW FORM AWAKENS';heading.textContent=record.from;message.textContent=phase==='arrival'?record.from+' is evolving!':phase==='gather'?'Energy is gathering…':phase==='transform'?'A transformation is taking shape…':'A new form emerges…';}
  }
  button.textContent=f.done?'Continue':'Skip animation';paint(f);return f.done;
 }
 function tick(now){if(last!==null&&!doc.hidden)elapsed+=Math.min(50,Math.max(0,now-last));last=now;if(!render())raf=root.requestAnimationFrame(tick);}
 function finish(){if(finished)return;finished=true;root.cancelAnimationFrame(raf);overlay.remove();active=false;complete();}
 button.addEventListener('click',()=>{if(frameAt(elapsed,reduce).done)return finish();root.cancelAnimationFrame(raf);elapsed=reduce?1200:8400;render();});
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();}else if(e.key==='Tab'){e.preventDefault();button.focus();}});
 const background=Array.from(doc.body.children).filter(el=>!el.matches('script,style,link'));const previous=background.map(el=>[el,el.inert]);for(const [el] of previous)el.inert=true;
 const done=complete;complete=()=>{for(const [el,value] of previous)el.inert=value;if(oldFocus?.isConnected)oldFocus.focus?.({preventScroll:true});done();};
 active=true;doc.body.append(overlay);button.focus({preventScroll:true});render();raf=root.requestAnimationFrame(tick);return true;
}
root.CRITTERS_EVOLUTION_CINEMATIC=Object.freeze({play,frameAt,isActive:()=>active});
})(globalThis);
