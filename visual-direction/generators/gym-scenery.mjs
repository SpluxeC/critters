export function gymSceneryPng(kind,id,w,h){
 const pal=["000000","354333","59624e","8e9580","bbb9a1","dbd7bd","3d633e","5d8743","85a64d","adc86b","d3df91","715039","a47748","d3aa6d","edca8d","f3e9cb","d78291","f0b2bc","f1d16c","577b73","83b2a0","a9d8b7","466245","c5a173"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h),m=Math.floor(w/2),n=Math.floor(h/2);
 const r=(x,y,a,b,c)=>{for(let j=Math.max(1,Math.floor(y));j<Math.min(h-1,Math.floor(y+b));j++)for(let i=Math.max(1,Math.floor(x));i<Math.min(w-1,Math.floor(x+a));i++)p[j*w+i]=c;};
 const ellipse=(x,y,rx,ry,c)=>{if(rx<=0||ry<=0)return;for(let yy=Math.floor(y-ry);yy<=y+ry;yy++)for(let xx=Math.floor(x-rx);xx<=x+rx;xx++)if(((xx-x)/rx)**2+((yy-y)/ry)**2<=1)r(xx,yy,1,1,c);};
 const round=(x,y,a,b,c)=>{r(x+2,y,a-4,b,c);r(x,y+2,a,b-4,c);r(x+1,y+1,a-2,b-2,c);};
 const line=(x,y,xx,yy,c,t=1)=>{let len=Math.max(Math.abs(xx-x),Math.abs(yy-y),1);for(let j=0;j<=len;j++)r(Math.round(x+(xx-x)*j/len),Math.round(y+(yy-y)*j/len),t,t,c);};
 const leaf=(x,y,xx,yy,size,c=8)=>{let dx=xx-x,dy=yy-y,L=Math.hypot(dx,dy);if(!L)return;for(let j=0;j<=L;j++){let t=j/L,b=Math.max(1,Math.sin(t*Math.PI)*size);for(let k=-b;k<=b;k++)r(x+dx*t-dy/L*k,y+dy*t+dx/L*k,1,1,Math.abs(k)>b-1?6:c);}line(x,y,xx,yy,7);};
 const flower=(x,y,c)=>{for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]])ellipse(x+dx,y+dy,2,2,c);r(x-1,y-1,3,3,18);};
 const rock=(x,y,a,b)=>{for(let yy=0;yy<b;yy++){let d=yy<5?5-yy:yy>b-4?yy-b+4:0;r(x+d,y+yy,a-2*d,1,1);r(x+d+1,y+yy,a-2*d-2,1,yy<b*.55?4:3);}r(x+3,y+4,Math.floor(a*.45),3,5);r(x+Math.floor(a*.65),y+Math.floor(b*.5),Math.floor(a*.25),3,8);line(x+Math.floor(a*.62),y+5,x+Math.floor(a*.48),y+b-4,2);};
 const wood=(x,y,a,b)=>{round(x,y,a,b,1);round(x+1,y+1,a-2,b-2,12);r(x+3,y+3,a-6,2,14);for(let yy=y+7;yy<y+b-3;yy+=6)r(x+3,yy,a-6,1,11);};
 const emblem=(cx,cy)=>{leaf(cx-10,cy+5,cx+10,cy-5,6,10);line(cx-11,cy+7,cx+5,cy-2,7);};
 if(kind.startsWith("hedge-")){
  const b=22,xl=2,xr=w-b-2,yt=2,yb=h-b-7,xc=Math.floor((w-b)/2);let boxes=[];
  if(kind==="hedge-straight"||kind==="hedge-flower")boxes=[[xc,yt,b,h-4]];
  else if(kind==="hedge-ring")boxes=[[xl,yt,w-4,b],[xl,yb,w-4,b+5],[xl,yt,b,h-4],[xr,yt,b,h-4]];
  else if(kind==="hedge-cross")boxes=[[xl,yt,w-4,b],[xl,yb,w-4,b+5],[xc,yt,b,h-4]];
  else if(kind==="hedge-tee")boxes=[[xl,yt,w-4,b],[xc,yt,b,h-4]];
  else {let right=kind==="hedge-flower-corner"||[1,6].includes(id),bottom=kind==="hedge-corner"&&id===4;boxes=[[xl,bottom?yb:yt,w-4,b+4],[right?xr:xl,yt,b,h-4]];}
  const mask=(x,y)=>boxes.some(([a,c,ww,hh])=>x>=a&&x<a+ww&&y>=c&&y<c+hh);
  const canopy=(x,y)=>mask(x,y)&&mask(x,y+5);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(mask(x,y)){let edge=!mask(x-1,y)||!mask(x+1,y)||!mask(x,y-1)||!mask(x,y+1);p[y*w+x]=edge?1:(canopy(x,y)?6:3);}
  let seed=id*37+w*71+h*17;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let y=4;y<h-3;y+=3)for(let x=4;x<w-3;x+=3){const xx=x+Math.floor(rand()*3)-1,yy=y+Math.floor(rand()*3)-1;if(!canopy(xx-1,yy-1)||!canopy(xx+2,yy+2))continue;const c=!canopy(xx,yy+7)?7:rand()<.35?9:8;ellipse(xx,yy,2,2,c);if(rand()<.5)r(xx-1,yy-1,2,1,canopy(xx,yy+7)?10:8);}
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++)if(p[y*w+x]===3&&x%8===0)p[y*w+x]=2;
  if(kind.includes("flower"))for(let y=9;y<h-10;y+=12)for(let x=9;x<w-7;x+=13)if(canopy(x-3,y-3)&&canopy(x+3,y+3))flower(x,y,((x+y+id)%2)?15:17);
 }else if(kind==="flower-bush"){
  ellipse(m,n,m-2,n-2,1);ellipse(m,n-1,m-4,n-4,6);for(let y=6;y<h-5;y+=6)for(let x=6;x<w-5;x+=6)if(((x-m)/(m-5))**2+((y-n)/(n-5))**2<1){ellipse(x,y,4,3,7);ellipse(x-1,y-1,3,2,9);if((x*3+y*7+id)%13<3+(id===2?4:0))flower(x,y,id===1?15:17);}
 }else if(kind==="leaf-plant"||kind==="potted-plant"){
  const pot=kind==="potted-plant",cy=pot?h-24:h-5;
  if(pot){round(m-9,h-20,18,15,1);round(m-7,h-19,14,12,id===1?12:3);r(m-8,h-20,16,3,id===1?14:5);r(m-2,n,4,h-n-19,11);if(id===2){r(m-9,h-6,5,4,11);r(m+4,h-6,5,4,11);}}
  const by=pot?Math.floor(h*.35):cy;
  for(let j=0;j<7;j++){let ang=(j/6)*Math.PI,xx=m+Math.round(Math.cos(ang)*(m-4)),yy=pot?Math.floor(h*.27-Math.sin(ang)*h*.16):Math.floor(cy-Math.sin(ang)*(h-8));leaf(m,by,xx,Math.max(3,yy),id>=3?6:4,j%2?9:8);}
  if(pot){ellipse(m,Math.floor(h*.27),m-3,Math.floor(h*.21),6);for(let j=0;j<7;j++){let a=j*Math.PI*2/7;const x=m+Math.round(Math.cos(a)*(m-6)*.7),y=Math.floor(h*.27+Math.sin(a)*h*.12);ellipse(x,y,Math.max(3,m*.38),5,j%2?8:9);r(x-1,y-2,2,2,10);}}
 }else if(kind==="leaf-platform"||kind==="lily-pad"){
  const rx=m-3,ry=n-6,cy=n-2,lily=kind==="lily-pad";
  ellipse(m,cy+5,rx,ry,1);ellipse(m,cy+4,rx-1,ry-1,lily?3:id===5?12:3);ellipse(m,cy,rx,ry,1);ellipse(m,cy,rx-1,ry-1,lily?7:5);ellipse(m,cy,rx-(lily?3:5),ry-(lily?2:5),8);
  if(lily){line(4,cy,w-5,cy,7);line(m,cy,Math.floor(w*.7),cy-ry+2,7);line(m,cy,Math.floor(w*.7),cy+ry-2,7);if(id===2)line(m,cy,5,cy-4,9);}
  else{emblem(m,cy-1);if(id!==5)for(let j=0;j<10;j++){let a=j*Math.PI/5,x=m+Math.round(Math.cos(a)*(rx-2)),y=cy+Math.round(Math.sin(a)*(ry-2));r(x,y,2,2,2);}if(id===2)for(const x of [4,w-12]){wood(x,cy+3,9,ry+2);}if(id===4)r(m-4,h-7,8,3,23);}
 }else if(kind==="leaf-switch"){
  round(2,3,w-4,h-6,1);round(4,4,w-8,h-9,3);round(5,5,w-10,h-13,5);ellipse(m,n-2,m-10,n-10,6);ellipse(m,n-3,m-12,n-12,8);emblem(m,n-3);r(5,h-7,w-10,2,2);
 }else if(kind==="crystal-pedestal"){
  round(2,h-19,w-4,16,1);round(4,h-18,w-8,13,3);r(5,h-17,w-10,2,5);r(m-4,h-25,8,13,2);for(let y=3;y<h-23;y++){let d=Math.min(7,Math.floor(Math.min(y-2,h-22-y)*.75));r(m-d,y,2*d,1,6);r(m-d+1,y,d,1,10);r(m+1,y,d-2,1,8);r(m-1,y,1,1,21);}
 }else if(kind==="bench"){wood(5,8,5,n-3);wood(w-10,8,5,n-3);wood(2,2,w-4,11);wood(3,n,w-6,h-n-5);round(8,n,w-16,h-n-9,7);round(9,n+1,w-18,h-n-12,9);r(10,n+2,w-20,2,10);wood(2,n-3,7,h-n+1);wood(w-9,n-3,7,h-n+1);r(5,h-7,5,4,11);r(w-10,h-7,5,4,11);}
 else if(kind==="rock"){const big=id===2?Math.floor(w*.5):Math.floor(w*.56);rock(m-Math.floor(big/2),2,big,Math.floor(h*.72));rock(2,n,Math.floor(w*.42),h-n-3);rock(w-Math.floor(w*.43)-2,n+1,Math.floor(w*.43),h-n-4);}
 else if(kind==="stump-cluster"||kind==="stool"){
  let count=kind==="stool"?1:3,a=Math.floor((w-4)/count);
  for(let j=0;j<count;j++){let x=2+j*a,cx=x+a/2,y=count===1?3:j===1?2:6,ry=Math.min(7,Math.floor(a*.3));round(x,y+ry,a-1,h-y-ry-3,11);for(let xx=x+3;xx<x+a-2;xx+=4)r(xx,y+ry+2,1,h-y-ry-7,12);ellipse(cx,y+ry,a/2-1,ry,1);ellipse(cx,y+ry,a/2-2,ry-1,14);ellipse(cx,y+ry,a/2-4,ry-3,12);ellipse(cx,y+ry,a/2-5,ry-4,14);}
 }else if(kind==="table"){wood(6,n,6,h-n-3);wood(w-12,n,6,h-n-3);round(2,3,w-4,h-14,1);round(4,4,w-8,h-18,12);r(6,6,w-12,2,14);for(let y=11;y<h-17;y+=6)r(5,y,w-10,1,11);}
 else if(kind==="vine-trellis"){for(let x=4;x<w-3;x+=10)wood(x,3,5,h-6);for(let y=8;y<h-5;y+=12)wood(3,y,w-6,4);for(let y=5;y<h-6;y+=7)for(let x=6;x<w-7;x+=9){if((x+y)%4!==0){leaf(x,y+5,x+4,y,3,8);leaf(x+3,y+6,x-2,y+2,3,9);}}}
 else throw Error(kind);
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const gymScenerySources=[["assets2/grass-gym/gym-bench-01.png","bench",1,112,72,56,36],["assets2/grass-gym/gym-bench-02.png","bench",2,135,75,68,38],["assets2/grass-gym/gym-crystal-pedestal-02.png","crystal-pedestal",2,49,88,24,44],["assets2/grass-gym/gym-flower-bush-01.png","flower-bush",1,100,89,50,44],["assets2/grass-gym/gym-flower-bush-02.png","flower-bush",2,100,89,50,44],["assets2/grass-gym/gym-hedge-corner-01.png","hedge-corner",1,110,122,56,62],["assets2/grass-gym/gym-hedge-corner-02.png","hedge-corner",2,119,121,60,60],["assets2/grass-gym/gym-hedge-corner-03.png","hedge-corner",3,120,122,60,62],["assets2/grass-gym/gym-hedge-corner-04.png","hedge-corner",4,110,117,56,58],["assets2/grass-gym/gym-hedge-corner-05.png","hedge-corner",5,125,120,62,60],["assets2/grass-gym/gym-hedge-corner-06.png","hedge-corner",6,89,118,44,60],["assets2/grass-gym/gym-hedge-cross-01.png","hedge-cross",1,128,122,64,62],["assets2/grass-gym/gym-hedge-flower-01.png","hedge-flower",1,57,115,28,58],["assets2/grass-gym/gym-hedge-flower-corner-01.png","hedge-flower-corner",1,87,119,44,60],["assets2/grass-gym/gym-hedge-flower-corner-02.png","hedge-flower-corner",2,115,113,58,56],["assets2/grass-gym/gym-hedge-ring-01.png","hedge-ring",1,119,122,60,62],["assets2/grass-gym/gym-hedge-straight-01.png","hedge-straight",1,54,118,28,60],["assets2/grass-gym/gym-hedge-tee-01.png","hedge-tee",1,133,122,66,62],["assets2/grass-gym/gym-leaf-plant-01.png","leaf-plant",1,87,79,44,40],["assets2/grass-gym/gym-leaf-plant-02.png","leaf-plant",2,81,70,40,36],["assets2/grass-gym/gym-leaf-plant-03.png","leaf-plant",3,112,90,56,46],["assets2/grass-gym/gym-leaf-plant-04.png","leaf-plant",4,118,84,60,42],["assets2/grass-gym/gym-leaf-platform-01.png","leaf-platform",1,116,94,58,48],["assets2/grass-gym/gym-leaf-platform-02.png","leaf-platform",2,151,94,76,48],["assets2/grass-gym/gym-leaf-platform-03.png","leaf-platform",3,98,76,50,38],["assets2/grass-gym/gym-leaf-platform-04.png","leaf-platform",4,96,76,48,38],["assets2/grass-gym/gym-leaf-platform-05.png","leaf-platform",5,95,72,48,36],["assets2/grass-gym/gym-leaf-switch-01.png","leaf-switch",1,80,67,40,34],["assets2/grass-gym/gym-lily-pad-01.png","lily-pad",1,63,47,32,24],["assets2/grass-gym/gym-lily-pad-02.png","lily-pad",2,60,46,30,24],["assets2/grass-gym/gym-potted-plant-01.png","potted-plant",1,41,96,20,48],["assets2/grass-gym/gym-potted-plant-02.png","potted-plant",2,62,114,32,58],["assets2/grass-gym/gym-rock-02.png","rock",2,72,64,36,32],["assets2/grass-gym/gym-rock-03.png","rock",3,88,57,44,28],["assets2/grass-gym/gym-stool-01.png","stool",1,36,43,20,24],["assets2/grass-gym/gym-stump-cluster-01.png","stump-cluster",1,112,57,56,28],["assets2/grass-gym/gym-table-01.png","table",1,84,76,42,38],["assets2/grass-gym/gym-vine-trellis-03.png","vine-trellis",3,89,101,44,50]];
