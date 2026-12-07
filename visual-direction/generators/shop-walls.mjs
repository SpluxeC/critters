export function shopWallPng(kind,id,w,h){
 const pal=["000000","eadfc1","d5c6a6","f6e9cc","654c38","8d6849","b5895c","d2a879","777d73","a2a69a","c4c4b0","4c7478","90b6b6","cce0cd","4a7650","80a45e","d27e83","e7bc63"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h);const r=(x,y,a,b,c)=>{for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)for(let i=Math.max(0,x);i<Math.min(w,x+a);i++)p[j*w+i]=c;};
 const baseY=h*3/4,wood=id===72||id===79||id===75||kind==="column";
 if(kind==="panel"||kind==="column"){
  r(0,0,w,h,id===72?6:1);r(0,0,w,2,4);r(0,2,w,2,7);r(0,4,w,1,wood?5:3);
  if(id===72){for(let x=0;x<w;x+=8){r(x,5,1,baseY-5,5);r(x+1,5,1,baseY-5,7);r(x+4,9,1,3,5);}}
  else if(kind==="column"){r(2,5,3,baseY-5,5);r(5,5,2,baseY-5,7);r(w-5,5,3,baseY-5,5);}
  else if(id===74||id===75){const x=id===74?w-5:0;r(x,5,5,baseY-5,5);r(x+1,5,1,baseY-5,7);}
  else{for(let x=4;x<w;x+=12)r(x,9,2,1,2);}
  r(0,baseY,w,1,4);r(0,baseY+1,w,1,wood?7:10);
  const start=baseY+2,end=h-2,step=wood?(w%8===0?8:w%6===0?6:4):(w%12===0?12:13);
  for(let y=start;y<end;y+=wood?end-start:4){const bh=Math.min(wood?end-start:4,end-y);r(0,y,w,bh,wood?6:9);if(!wood)r(0,y,w,1,8);for(let x=0;x<w;x+=step){const xx=(x+(wood?0:((y-start)/4%2)*Math.floor(step/2)))%w;r(xx,y,1,bh,wood?5:8);if(bh>1)r((xx+1)%w,y+1,Math.min(step-1,w-(xx+1)%w),1,wood?7:10);}}
  r(0,h-2,w,2,4);
 }else{
  // Transparent mounted window with a stepped arch and stable lower sill.
  const x=Math.floor(w/4),ww=w-2*x,top=8,bottom=h-12;
  for(let y=top;y<bottom;y++){const inset=y<top+3?6:y<top+6?3:0;r(x+inset,y,ww-2*inset,1,4);if(y>=top+2&&y<bottom-2)r(x+inset+2,y,ww-2*inset-4,1,y<bottom-10?12:11);}
  r(Math.floor(w/2)-1,top+4,2,bottom-top-6,4);r(x+2,Math.floor((top+bottom)/2),ww-4,2,4);r(x-2,bottom-2,ww+4,3,7);r(x-2,bottom+1,ww+4,2,4);
  if(id===76){r(x-4,bottom+3,ww+8,6,5);r(x-3,bottom+3,ww+6,2,7);for(let i=0;i<ww+4;i+=5){r(x-2+i,bottom-1,3,4,14);r(x-2+i,bottom-3,3,2,i%2?16:17);}}
  if(id===77){for(const side of [x-9,x+ww+2]){r(side,top+6,7,bottom-top-8,5);r(side+1,top+7,5,bottom-top-10,6);for(let y=top+8;y<bottom-3;y+=4)r(side+1,y,5,1,4);}}
  if(id===78){for(let y=top+4;y<bottom+2;y+=5){r(x-3+(y%2),y,3,5,14);r(x+ww,y,3,5,14);r(x-5,y,3,2,15);r(x+ww+2,y+2,3,2,15);}}
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const shopWallSources=[["assets2/critter-shop/critter-shop-wall-column-080.png","column",80,55,183,20,64],["assets2/critter-shop/critter-shop-wall-panel-072.png","panel",72,129,84,48,32],["assets2/critter-shop/critter-shop-wall-panel-073.png","panel",73,120,82,48,32],["assets2/critter-shop/critter-shop-wall-panel-074.png","panel",74,130,83,52,32],["assets2/critter-shop/critter-shop-wall-panel-075.png","panel",75,124,81,48,32],["assets2/critter-shop/critter-shop-wall-panel-079.png","panel",79,101,173,36,64],["assets2/critter-shop/critter-shop-window-076.png","window",76,120,142,48,56],["assets2/critter-shop/critter-shop-window-077.png","window",77,150,137,56,52],["assets2/critter-shop/critter-shop-window-078.png","window",78,150,141,56,52]];
