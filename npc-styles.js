/* Phase 11.24.5: native 16x24 human NPC art, presentation only. */
(function(root){
'use strict';
const W=16,H=24,ANCHOR=22,SCALE=2;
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
function pixels(p,d='down',phase=0){
 const a=Array.from({length:H},()=>Array(W).fill(null)),side=d==='left'||d==='right',back=d==='up',step=[0,1,0,-1][((phase%4)+4)%4],ink='#292a36';
 const c={o:ink,h:p.hair[0],l:p.hair[1],s:p.skin[0],d:p.skin[1],c:p.shirt[0],L:p.shirt[1],n:'#434957',f:'#534638',w:'#eadfbd',b:'#805e3c',B:'#c49a65'};
 const put=(x,y,v)=>{if(x>=0&&x<W&&y>=0&&y<H)a[y][x]=v;};
 const stamp=(x,y,rows)=>rows.forEach((row,j)=>[...row].forEach((k,i)=>{if(k!=='.')put(x+i,y+j,c[k])}));
 const leg=(x,y)=>stamp(x,y,['.oo.','onn.','onno','offo','oooo']);
 if(side){leg(step<0?3:8,step?16:17);leg(step>0?4:6,17);}
 else{leg(3,step<0?16:17);leg(9,step>0?16:17);}
 if(p.pack&&side)stamp(10,12,['.ooo.','oBBbo','oBbbo','obbbo','obbbo','.ooo.']);
 stamp(3,12,['..oooooo..','.ocLLLLco.','occcccccco','.occcccco.','..occcco..','..onnnno..']);
 if(p.apron&&!back&&!side)stamp(5,13,['owwwwo','owwwwo','owwwwo','.oooo.']);
 if(p.pack&&back)stamp(4,12,['.oooooo.','oBBBBBbo','oBbbbBbo','obbwwbbo','obbbbbbo','.oooooo.']);
 if(p.pack&&!back&&!side){put(4,13,c.b);put(4,14,c.b);put(11,13,c.b);put(11,14,c.b);}
 const arm=(x,y)=>stamp(x,y,['.oo','oco','oco','oso','.o.']);
 if(side)arm(6+(step>0?1:step<0?-1:0),13+(step<0?1:0));else{arm(1,13+(step>0?1:0));arm(12,13+(step<0?1:0));}
 const top=3;
 const face=back?['...oooooo...','..ohllllho..','.ohllhhhhho.','ohhhhhhhhhho','ohhhhhhhhhho','ohhhhhhhhhho','.ohhhhhhhho.','..ohhhhhho..','...oooooo...']:
 side?['...oooooo...','..ohllllho..','.ohllhhhhho.','.osshhhhhho.','.osssshhhho.','osossossshho','.osssshhhho.','..ossshhho..','...oooooo...']:
 ['...oooooo...','..ohllllho..','.ohllhhhhho.','ohhssshhhhho','ohssssssshho','ohosssosssho','.osssssssso.','..odssssso..','...oooooo...'];
 stamp(2,top,face);
 if(!back){put(side?4:5,top+5,c.o);if(!side)put(10,top+5,c.o);}
 if(p.long){if(!side){stamp(1,8,['.oo.','ohho','ohho','.oo.']);stamp(11,8,['.oo.','ohho','ohho','.oo.']);}else stamp(10,8,['.ooo.','ohhho','ohhho','.ooo.']);}
 if(p.hat){stamp(2,2,['...oooooo...','..oLLLLLLo..','.oLLLLLLLLo.']);stamp(side?0:2,5,side?['.occcccccco...','.oooooooo.....']:['occcccccccco','.oooooooooo.']);}
 if(p.glasses&&!back){put(4,8,c.o);put(5,8,c.o);if(!side){put(6,8,c.o);put(9,8,c.o);put(10,8,c.o);put(11,8,c.o);put(7,8,c.l);put(8,8,c.l);}}
 return d==='right'?a.map(row=>row.slice().reverse()):a;
}
const cache=new Map(),LIMIT=384;
function canvasFor(p,d,phase){
 const key=JSON.stringify([p.role,p.shirt,p.skin,p.hair,p.long,p.hat,p.pack,p.apron,p.glasses,d,phase]);
 if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v;}
 const canvas=root.document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 const rows=pixels(p,d,phase);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(rows[y][x]){ctx.fillStyle=rows[y][x];ctx.fillRect(x,y,1,1);}
 cache.set(key,canvas);if(cache.size>LIMIT)cache.delete(cache.keys().next().value);return canvas;
}
function draw(ctx,n,x,y,area='',now=0){
 const p=profile(n,area),d=['down','up','left','right'].includes(n.face)?n.face:'down';
 const phase=n.walking?1+Math.floor(Math.max(0,now-(n.walkStart||0))/85)%3:0;
 const im=canvasFor(p,d,phase);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x-W*SCALE/2,y-ANCHOR*SCALE,W*SCALE,H*SCALE);ctx.restore();return true;
}
function fit(w,h){const k=Math.min(32/w,40/h);return {w:w*k,h:h*k,scale:k};}
const api=Object.freeze({profile,pixels,draw,fit,W,H,ANCHOR,SCALE});
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_NPC_STYLES=api;
})(typeof globalThis!=='undefined'?globalThis:this);
