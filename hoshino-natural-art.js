// 11.30.6: dedicated scenery sprites, not new terrain or interaction objects.
// Existing production decoration atlases remain the visual reference.
(function(root){
'use strict';
const BASE='assets/hoshino-decoration/v';
const RICE='assets/hoshino-natural-art/v1/rice-plants.png';
const CRYSTAL='assets/item-icons/v1/materials-treasures/blue-crystal.png';
const SPRITES=Object.freeze({
 'flower-cluster':[1,5,98,30,18],'leafy-shrub':[1,45,93,29,23],
 'vegetable-bed':[1,83,91,34,25],'moss-rock':[1,5,134,29,22],
 'fern-cluster':[1,85,134,29,22],'wildflower-grass':[1,125,134,30,22],
 'cattails':[2,45,128,30,29],'lily-cluster':[2,83,134,34,23],
 'shore-debris':[2,122,131,35,26],'snow-shrub':[3,3,3,34,34],
 'snow-boulder':[3,42,6,35,31],'mineral-outcrop':[3,42,48,35,29],
 'stone-lantern':[3,4,122,31,35],'memorial-stone':[3,43,126,33,31],
 'crop-seedling':[4,2,103,36,14],'crop-ripe':[4,42,99,36,18]
});
const mod=(v,n)=>((v%n)+n)%n;
function source(id){
 if(id==='rice')return {path:RICE,rect:[0,0,32,32],dimensions:[32,32]};
 if(id==='cave-crystal')return {path:CRYSTAL,rect:[28,25,68,78],dimensions:[128,128]};
 const a=SPRITES[id];return a?{path:BASE+a[0]+'/atlas.png',rect:a.slice(1),dimensions:[160,160]}:null;
}
function fit(sw,sh,cx,foot,maxW,maxH){
 const scale=Math.min(maxW/sw,maxH/sh),w=Math.max(1,Math.round(sw*scale)),h=Math.max(1,Math.round(sh*scale));
 return {x:Math.max(0,Math.min(32-w,Math.round(cx-w/2))),y:Math.max(0,Math.min(32-h,Math.round(foot-h))),w,h};
}
function draw(target,load,id,sx,sy,opts={}){
 const p=source(id);if(!p||typeof load!=='function')return false;
 const im=load(p.path);if(!im||im.naturalWidth!==p.dimensions[0]||im.naturalHeight!==p.dimensions[1])return false;
 const [u,v,sw,sh]=p.rect;
 const q=fit(sw,sh,opts.cx??16,opts.foot??31,Math.min(32,opts.w??30),Math.min(32,opts.h??24));
 target.save();target.imageSmoothingEnabled=false;target.drawImage(im,u,v,sw,sh,sx+q.x,sy+q.y,q.w,q.h);target.restore();return true;
}
function rice(target,load,sx,sy){return draw(target,load,'rice',sx,sy,{cx:16,foot:32,w:32,h:32});}
function tuft(target,load,sx,sy,seed,flower=false,kind='grass'){
 const id=kind==='rice'?'rice':kind==='swamp'?'cattails':flower?'flower-cluster':mod(seed,2)?'wildflower-grass':'fern-cluster';
 return id==='rice'?rice(target,load,sx,sy):draw(target,load,id,sx,sy,{cx:13+mod(seed,7),foot:27,w:kind==='swamp'?15:19,h:kind==='swamp'?12:10});
}
function resource(target,load,sx,sy,o){
 // A resource remains the same authored pickup, with a visually distinct larger sprite.
 const label=String(o?.item||'')+' '+String(o?.name||'');
 const id=/crystal|ore|mineral/i.test(label)?'cave-crystal':/berry|herb|garden|seed/i.test(label)?'flower-cluster':'wildflower-grass';
 return draw(target,load,id,sx,sy,{w:28,h:22,foot:30});
}
function rockId(kind,seed,inside=false){
 if(inside&&kind==='cavewall')return mod(seed,3)===0?'cave-crystal':'mineral-outcrop';
 if(kind==='snow')return 'snow-boulder';
 if(['rock','mountain','volcanic','cavewall'].includes(kind))return mod(seed,3)===0||kind==='volcanic'?'mineral-outcrop':'moss-rock';
 return 'moss-rock';
}
function solidId(theme){return ({quarry:'mineral-outcrop',thermal:'mineral-outcrop',memorial:'memorial-stone',alpine:'snow-boulder'})[theme]||null;}
function understory(target,load,sx,sy,p,biome){
 const id=biome==='snow'?(p.shrub?'snow-shrub':'snow-boulder'):p.shrub?'leafy-shrub':mod(p.seed,2)?'fern-cluster':'wildflower-grass';
 return draw(target,load,id,sx,sy,{w:p.shrub?30:18,h:p.shrub?23:10,foot:30});
}
function detailId(type){return ({flower:'flower-cluster',leaf:'fern-cluster',reed:'cattails',shell:'shore-debris',snow:'snow-boulder',mineral:'mineral-outcrop',emberstone:'mineral-outcrop',pebble:'moss-rock'})[type]||null;}
function detail(target,load,sx,sy,p,sway=0){
 if(!p)return false;const id=detailId(p.type);if(!id)return false;
 return draw(target,load,id,sx,sy,{cx:p.u+(['flower','reed','leaf'].includes(p.type)?sway:0),foot:p.v+5,w:12,h:9});
}
function pond(target,load,sx,sy,side,seed){
 const centers=[[16,12],[25,22],[16,30],[7,22]],q=centers[side];if(!q)return false;
 return draw(target,load,mod(seed+side,7)===0?'lily-cluster':'cattails',sx,sy,{cx:q[0],foot:q[1],w:12,h:12});
}
function caveAccent(kind,inside,blocked,seed,neighbors){
 return inside&&kind==='cavewall'&&blocked&&mod(seed,13)===0&&neighbors.includes('cavefloor');
}
root.CRITTERS_NATURAL_ART=Object.freeze({SPRITES,RICE,CRYSTAL,source,fit,draw,rice,tuft,resource,rockId,solidId,understory,detailId,detail,pond,caveAccent});
})(typeof window!=='undefined'?window:globalThis);
