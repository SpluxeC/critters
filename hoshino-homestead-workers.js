/* Construction worker presentation, no collision or save changes. */
(function(root){
'use strict';
const plans={
foreman:['npc-job-gate-attendant',0,3,0,[[550,0,-17,0],[240,1,-19,-8],[240,1,-17,5],[650,0,-17,0]]],
mason:['npc-job-stone-carver',0,0,1,[[250,0,-14,-25],[230,3,-12,-10],[180,7,-9,12],[460,0,-14,-25]]],
carpenter:['npc-job-boatwright',1,3,2,[[220,0,-16,-25],[210,2,-26,-55],[150,5,-20,-25],[140,7,-10,40],[440,0,-16,-25]]],
roofer:['npc-job-workshop-specialist',2,2,3,[[250,0,-16,0],[250,2,-20,-12],[240,5,-22,-7],[500,0,-16,0]]],
laborer:['npc-job-quarry-worker',0,3,4,[[400,0,-15,0],[220,1,-14,0],[230,2,-12,0],[500,0,-15,0]]],
landscaper:['npc-rice-farmer',3,3,5,[[240,0,-15,-20],[260,5,-15,-40],[260,8,-13,-30],[260,4,-12,10],[450,0,-15,-20]]]};
const imgs=new Map(),dirs=['down','left','right','up'];
function image(src){if(!root.Image)return null;if(!imgs.has(src)){const i=new root.Image();i.src=src;imgs.set(src,i)}return imgs.get(src)}
function select(n,now=0,o={}){const prefix='homestead-construction-';if(!n?.id?.startsWith(prefix))return null;const role=n.id.slice(prefix.length);if(!Object.hasOwn(plans,role))return null;const [art,min,max,tool,frames]=plans[role];if(n.editorArt!==art||!Number.isInteger(o.stage)||o.stage<min||o.stage>max||n.walking&&role!=='laborer')return null;const face=dirs.includes(n.face)?n.face:'down';let index=0;const total=frames.reduce((s,f)=>s+f[0],0);if(!o.reduced&&!o.blocked&&!n.walking){let t=((now+(Number(n.seed)||0))%total+total)%total;while(index<frames.length-1&&t>=frames[index][0])t-=frames[index++][0]}return {role,art,tool,face,row:dirs.indexOf(face),frame:frames[index],walk:n.walking&&!o.reduced&&!o.blocked?1+Math.floor(now/140)%4:0}}
function draw(ctx,n,x,y,now,o){const p=select(n,now,o);if(!p)return false;const im=image('assets/npc-styles-hd/'+p.art+'.png'),tools=image('assets/hoshino-homestead/v1/workers/hand-tools.png');if(!im?.complete||im.naturalWidth!==160||im.naturalHeight!==192||!tools?.complete||tools.naturalWidth!==96||tools.naturalHeight!==16)return false;const sx=p.walk*32,sy=p.row*48,flip=p.face==='left'?-1:1,side=p.face==='left'||p.face==='right';const [,reach,height,angle]=p.frame;root.CRITTERS_ACTOR_VISUALS?.shadow(ctx,x,y);ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.drawImage(im,sx,sy,32,48,-16,-44,32,48);ctx.translate(side?flip*(8+reach):8+reach,height);ctx.scale(side?flip:1,1);ctx.rotate(angle*Math.PI/180);ctx.drawImage(tools,p.tool*16,0,16,16,-8,p.tool===4?-5:p.tool===0||p.tool===3?-9:-13,16,16);ctx.restore();return true}
const api={select,draw,plans};if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_HOMESTEAD_WORKERS=api;
})(globalThis);
