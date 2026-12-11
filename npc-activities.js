/* Ambient NPC tasks: visual-only, deterministic poses and handheld props. */
(function(root){
'use strict';
const hash=value=>{let h=2166136261;for(const c of String(value)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;};
const names=new WeakMap();
const role=(n={})=>{
 const type=String(n.type||n.kind||'').toLowerCase(),name=String(n.name||'').toLowerCase();
 if(n.legendarySpeciesId||/legendary|trainer|rival|leader|champion|paragon/.test(type)||/\btrainer\b|\brival\b/.test(name))return null;
 if(type==='healer'||type==='center'||/nurse|center attendant/.test(name))return 'medical';
 if(type==='shopkeeper'||type==='shop'||/shop attendant|merchant|vendor/.test(name))return 'stock';
 if(/researcher|surveyor|foreman|clerk|registrar|instructor|guide|custodian|archive|observer|survey|specialist|attendant/.test(name))return /watcher|observer/.test(name)?'observe':'notes';
 if(/garden|orchard|rice grower|farmer|irrigation/.test(name))return 'water';
 if(/basket|weaver|kite maker|artisan|glassworker|carver|boatwright/.test(name))return 'craft';
 if(/dock worker|supply runner|messenger|harbor worker/.test(name))return 'carry';
 if(/lantern keeper/.test(name))return 'lantern';
 if(/caretaker|waykeeper|snow patrol/.test(name))return 'sweep';
 if(/fisher/.test(name))return 'tackle';
 if(/family member|mother|\bmom\b/.test(name))return 'home';
 if(/elder|lake watcher|spectator/.test(name))return 'observe';
 if(type==='resident'){
  const seed=Number.isFinite(n.seed)?n.seed:hash(n.id||name);
  if(/walker|stroller|visitor/.test(name))return ['observe','read','carry'][seed%3];
  return ['read','home','carry','sweep','notes'][seed%5];
 }
 return null;
};
function task(n,now=0,reduced=false,blocked=false){
 if(!n||blocked||n.alertUntil>now||n.pauseUntil>now)return null;
 const key=n.source||n;let kind=names.get(key);
 if(kind===undefined){kind=role(key);names.set(key,kind);}
 if(!kind)return null;
 const seed=Number.isFinite(n.seed)?n.seed:hash(n.id||n.name||kind),moving=!!n.walking;
 // Only carried items remain visible during an existing walking animation.
 const carry=['carry','stock','lantern','tackle','water'].includes(kind);
 if(moving&&!carry)return null;
 const period=5200+seed%2600,clock=((now+seed%9973)%period+period)%period;
 if(!moving&&clock>period*.81&&!reduced)return null;
 const wave=reduced?0:Math.sin((now+seed%1700)*Math.PI*2/860);
 return {kind,moving,beat:reduced?0:Math.round(wave*2),step:reduced?0:Math.floor((now+seed%1400)/230)%4};
}
// All coordinates are local to the sprite's feet. Props and hands use the
// same small-pixel scale as the existing HD NPCs, not text or status icons.
function draw(ctx,t,face,p){
 if(!t)return false;
 const ink='#423b37',skin=p?.skin?.[0]||'#e0ad87',shade=p?.skin?.[1]||'#aa785a',
 shirt=p?.shirt?.[0]||'#7c8580',light=p?.shirt?.[1]||'#a8b6a9';
 const side=face==='left'||face==='right',back=face==='up',flip=face==='left'?-1:1,b=t.beat;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.scale(flip,1);
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
 const line=(x,y,u,v,c,w=2)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();};
 const fx=side?7:back?10:0,fy=-15+(t.moving?b:0),x=fx,y=fy;
 // A bent forearm follows the prop; feet and hitboxes are untouched.
 const hand=(hx,hy)=>{const shoulder=side?1:back?9:9;line(shoulder,-19,hx,hy,ink,6);line(shoulder,-19,hx,hy,shirt,4);r(hx-2,hy-2,4,4,shade);r(hx-2,hy-2,3,3,skin);};
 const book=(medical=false)=>{const yy=y-5;hand(x+5,yy+4+b*.5);r(x-7,yy-2,14,11,ink);r(x-6,yy-1,12,9,medical?'#d3e7e3':'#c19b6a');r(x-5,yy,5,7,'#f2e8cd');r(x+1,yy,4,7,'#e6dbc1');r(x,yy,1,7,'#a98e67');r(x-4,yy+2,3,1,'#a7a28e');r(x+2,yy+4,3,1,'#a7a28e');if(medical){r(x-2,yy-3,4,2,'#729f91');r(x+2,yy+2,3,1,'#b66c67');}if(t.kind==='notes'||medical){line(x+7,yy-4+b,x+3,yy+3+b,'#544637',1);r(x+6,yy-5+b,2,2,'#e5c47e');}};
 switch(t.kind){
 case 'notes':case 'read':case 'medical':book(t.kind==='medical');break;
 case 'water':{
  const u=x+7,v=y+2+b*.5;hand(u-2,v-5);r(u-5,v-4,10,9,ink);r(u-4,v-3,8,7,'#638b8b');r(u-3,v-3,5,2,'#a2c0b9');r(u-4,v-7,7,2,ink);r(u-4,v-6,2,3,ink);line(u+4,v,u+11,v-4+(t.moving?0:b),'#456c70',3);r(u+10,v-5+(t.moving?0:b),3,3,'#a4c4c3');
  if(!t.moving&&t.step>0){for(let j=0;j<3;j++){const k=(j+t.step)%3;r(u+11+k*2,v+1+k*4,1,3,'#85c4d1');}}break;}
 case 'sweep':{
  const u=x+8+b*2;hand(x+5,y-4);line(x+4,y-9,u,0,'#6a4b32',2);line(x+4,y-9,u,0,'#b58d55',1);r(u-4,-3,9,5,ink);r(u-3,-2,7,4,'#c6ac70');for(let j=0;j<3;j++)r(u-3+j*3,0,1,2,'#8f7445');break;}
 case 'carry':case 'stock':{
  const yy=y-2;hand(x+7,yy+4);r(x-7,yy-4,15,12,ink);r(x-6,yy-3,13,10,'#b58b54');r(x-5,yy-2,11,2,'#d5b784');r(x-1,yy-3,3,10,'#e5cd9b');r(x+2,yy+2,4,3,'#eee0ba');if(t.kind==='stock'&&!t.moving){r(x-5,yy-6,4,3,'#719f8d');r(x+3,yy-7+b*.5,4,4,'#b76d65');}break;}
 case 'craft':case 'tackle':{
  hand(x+5,y-2);r(x-7,y-3,13,9,ink);r(x-6,y-2,11,7,'#ae8754');for(let j=0;j<3;j++)r(x-5+j*4,y,1,5,'#e1c395');r(x-5,y-6,9,2,'#7e633d');if(!t.moving){line(x+8,y-7+b,x+3,y+1,'#765b3d',2);r(x+6,y-9+b,5,3,t.kind==='craft'?'#aeb3af':'#91afac');}break;}
 case 'lantern':{
  hand(x+8,y-4);r(x+5,y-4,7,2,ink);r(x+4,y-2,9,12,ink);r(x+5,y,7,8,'#c18b50');r(x+6,y+1,5,6,t.step%2?'#f0c879':'#e9b760');r(x+8,y+2,1,4,'#fff0b5');r(x+5,y+8,7,2,'#76563a');break;}
 case 'home':{
  hand(x+5,y-4);r(x-6,y-3,10,8,ink);r(x-5,y-2,8,6,'#c6d1c8');r(x-4,y-2,6,2,'#e7eee0');r(x+3,y-1,3,4,'#6d827c');r(x+3,y,2,2,'#c6d1c8');if(!t.moving&&t.step===0){r(x-2,y-7,1,3,'#e5e8d7');}break;}
 case 'observe':{
  const yy=-23+b*.5;hand(x+4,yy+1);r(x-7,yy-3,6,7,ink);r(x+1,yy-3,6,7,ink);r(x-1,yy-1,2,3,ink);r(x-6,yy-2,4,4,'#7897a0');r(x+2,yy-2,4,4,'#7897a0');r(x-5,yy-2,2,1,'#d2e0db');r(x+3,yy-2,2,1,'#d2e0db');break;}
 }
 ctx.restore();return true;
}
const api=Object.freeze({role,task,draw});if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_NPC_ACTIVITIES=api;
})(typeof globalThis!=='undefined'?globalThis:this);
