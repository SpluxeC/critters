// Phase 11.30.7: sprite-only interactive props; state is read, never modified.
(function(root){
'use strict';
const ATLAS='assets/hoshino-interactive-art/v1/mechanisms.png',DECOR='assets/hoshino-decoration/v';
const ROWS=Object.freeze({seal:0,valve:1,bridge:2,weight:3,regulator:4,beacon:5,vane:6,glyph:7,resonance:8});
const DECORS=Object.freeze({'trail-sign':[1,8,4,24,32],'noticeboard':[1,42,1,36,35],'wood-bench':[1,82,11,36,25],'flower-planter':[1,124,14,32,22],'chest-closed':[1,6,52,28,24],'chest-open':[1,46,45,28,31],'vegetable-bed':[1,83,91,34,25],'produce-basket':[2,46,11,28,26],'mooring-post':[2,50,97,20,20],'ore-cart':[3,3,44,33,33],'brick-kiln':[3,2,83,35,34],'wind-vane':[3,85,83,30,34],'stone-lantern':[3,4,122,31,35],'memorial-stone':[3,43,126,33,31],'neutral-signboard':[4,2,129,35,28],'stone-flower-planter':[4,42,53,36,24],'basalt-planter':[4,82,48,36,29],'glass-sculpture':[4,124,42,32,35]});
const state3=(v,fallback=0)=>[0,1,2].includes(v)?v:fallback;
function control(o,state={},gym={},shutdown=false){
 const name=String(o?.name||''),id=o?.gymAction,p=state.gymProgress||{},n=gym.number||0,done=!!(p.earned?.[gym.id]||p.puzzles?.[gym.id]||n===1&&(state.puzzles?.gate||state.badges>=1));
 if(o?.type==='beacon')return {row:ROWS.beacon,col:p.snowBeacons?.[id]?1:0};
 if(/resonance device terminal/i.test(name))return {row:ROWS.resonance,col:shutdown?1:0};
 if(id==='seal')return {row:ROWS.seal,col:done?1:0};
 if(n===2)return {row:ROWS.valve,col:done||Array.isArray(p.harborSequence)&&p.harborSequence.includes(id)?1:0};
 if(n===3)return {row:ROWS.bridge,col:done||p.marshBridges?.[id]?1:0};
 if(n===4)return {row:ROWS.weight,col:done||((p.canyonWeights||0)&(id==='west'?1:id==='east'?2:0))?1:0};
 if(n===5){const i=['A','B','C','D'].indexOf(id);return {row:ROWS.regulator,col:i<0?0:state3(p.thermalSettings?.[i],[0,0,1,2][i])};}
 if(n===7){const i=['west','east','summit'].indexOf(id);return {row:ROWS.vane,col:i<0?0:state3(p.highlandWind?.[i])};}
 if(n===8)return {row:ROWS.glyph,col:done||Array.isArray(p.ancientGlyphs)&&p.ancientGlyphs.includes(id)?1:0};
 return {row:ROWS.seal,col:done?1:0};
}
function mechanism(ctx,load,o,state,gym,shutdown,x,y){
 const im=load(ATLAS);if(!im||im.naturalWidth!==128||im.naturalHeight!==288)return false;
 const p=control(o,state,gym,shutdown);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,p.col*32,p.row*32,32,32,x,y,32,32);ctx.restore();return true;
}
function decor(ctx,load,id,x,y,maxW=30,maxH=36){
 const r=DECORS[id];if(!r)return false;const [v,u,w,sw,sh]=r,im=load(DECOR+v+'/atlas.png');if(!im||im.naturalWidth!==160||im.naturalHeight!==160)return false;
 const k=Math.min(maxW/sw,maxH/sh),dw=Math.max(1,Math.round(sw*k)),dh=Math.max(1,Math.round(sh*k));ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,u,w,sw,sh,x+Math.floor((32-dw)/2),y+31-dh,dw,dh);ctx.restore();return true;
}
function signId(name){return /directory|notice|board|rules|instructions|plaque|memorial/i.test(name||'')?'neutral-signboard':/trail|route|crossing|direction|junction|landing|wayfinding/i.test(name||'')?'trail-sign':'noticeboard';}
function chestFrame(frame){return Math.max(0,Math.min(3,Math.floor(Number(frame)||0)));}
function chest(ctx,load,x,y,frame){
 const f=chestFrame(frame),im=load(DECOR+'1/atlas.png');
 if(!im||im.naturalWidth!==160||im.naturalHeight!==160)return false;
 if(f===0||f===3)return decor(ctx,load,f===0?'chest-closed':'chest-open',x,y,28,31);
 // Source-art-only intermediate lid frames: preserve the bottom 15 pixels at
 // the same foot anchor; reveal the open lid progressively from its source art.
 const [v,u,w,sw,sh]=DECORS['chest-open'],body=15,top=sh-body,dh=f===1?10:13;
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(im,u,w+top,sw,body,x+2,y+31-body,28,body);
 ctx.drawImage(im,u,w,sw,top,x+2,y+31-body-dh,28,dh);
 ctx.restore();return true;
}
function outdoorId(name){
 const n=String(name||'').toLowerCase();
 if(/basalt.*planter|heat-resistant planter/.test(n))return 'basalt-planter';
 if(/stone planter/.test(n))return 'stone-flower-planter';
 if(/planter|potted plant/.test(n))return 'flower-planter';
 if(/ore cart/.test(n))return 'ore-cart';
 if(/kiln display/.test(n))return 'brick-kiln';
 if(/glass sculpture/.test(n))return 'glass-sculpture';
 if(/community garden/.test(n))return 'vegetable-bed';
 if(/bench/.test(n))return 'wood-bench';
 if(/basket/.test(n))return 'produce-basket';
 if(/mooring post/.test(n))return 'mooring-post';
 if(/wind vane/.test(n))return 'wind-vane';
 if(/memorial altar/.test(n))return 'memorial-stone';
 if(/lantern/.test(n))return 'stone-lantern';
 if(/notice board|survey board|survey marker|home plot|sanctuary surveys/.test(n))return 'neutral-signboard';
 return null;
}
root.CRITTERS_INTERACTIVE_ART=Object.freeze({ATLAS,ROWS,DECORS,control,mechanism,decor,signId,chestFrame,chest,outdoorId});
})(typeof window!=='undefined'?window:globalThis);
