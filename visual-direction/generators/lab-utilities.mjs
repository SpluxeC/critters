export function labUtilityPng(kind,id,w,h){
 const pal=["000000","384b50","67797d","9aa9a9","c7d4d0","e4e8dc","385a6a","4a8492","86bdc0","a3d6b3","427b56","af6255","e39379","dbb658","6e6257","b4a59a"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h),m=Math.floor(w/2);const r=(x,y,a,b,c)=>{for(let j=Math.max(1,y);j<Math.min(h-1,y+b);j++)for(let i=Math.max(1,x);i<Math.min(w-1,x+a);i++)p[j*w+i]=c;};
 const caseBox=(x,y,a,b)=>{r(x,y,a,b,1);r(x+1,y+1,a-2,b-2,2);r(x+2,y+2,a-4,2,4);r(x+2,y+4,a-4,b-6,3);r(x+2,y+b-2,a-4,1,1);};
 const screen=(x,y,a,b,c)=>{r(x,y,a,b,1);r(x+1,y+1,a-2,b-2,c);r(x+2,y+2,a-4,1,8);};
 if(kind==="tank"){
  r(4,4,w-8,5,1);r(6,3,w-12,2,3);caseBox(2,8,w-4,50);r(4,10,w-8,16,4);r(6,12,w-12,2,5);r(4,27,w-8,2,1);
  if(id===190){r(4,30,4,22,6);r(5,31,2,20,8);r(10,30,w-14,22,2);r(w-7,31,2,20,3);}
  else if(id===192){screen(5,30,w-10,12,6);r(8,34,w-16,1,8);r(8,37,4,2,9);for(let x=6;x<w-5;x+=5)r(x,46,3,3,x%2?13:11);}
  else{r(5,30,w-10,23,2);r(6,31,1,21,3);r(w-7,31,1,21,1);r(m-1,32,2,18,1);}
  r(3,54,w-6,4,1);if(id!==193)for(let x=4;x<w-4;x++)r(x,55,1,2,Math.floor(x/3)%2?13:2);
  r(5,58,4,4,1);r(w-9,58,4,4,1);
 }else{
  const b=Math.min(w-8,Math.max(12,Math.floor(w*.65))),x=Math.floor((w-b)/2);
  if([104,106,108].includes(id)){r(3,10,3,42,14);r(3,49,w-6,3,14);r(w-6,22,3,30,14);r(4,11,1,39,15);}
  if(id===107||id===109){for(const xx of [x+2,x+b-5]){r(xx,40,3,18,id===107?11:14);r(xx-1,55,5,3,1);}}
  if(id===105){r(m-2,22,4,20,14);caseBox(x,6,b,19);caseBox(x,39,b,19);r(x+4,12,b-8,3,8);r(x+4,45,b-8,3,9);}
  else{
   const y=id===111?12:14,hh=id===111?36:29;caseBox(x,y,b,hh);
   if(id===104){r(m,y+6,3,9,13);r(m-4,y+12,8,3,13);r(m-3,y+15,3,8,13);}
   else if(id===106){screen(x+3,y+5,b-6,15,6);r(m-1,y+6,3,13,4);r(m-5,y+11,10,3,4);}
   else if([107,108,109].includes(id)){screen(x+3,y+5,b-6,11,10);r(x+5,y+8,b-10,2,9);r(m-2,y+20,4,3,id===107?11:13);}
   else if(id===110){r(x+4,y+6,b-8,10,11);r(x+5,y+7,b-10,3,12);r(m-2,y+21,4,2,13);}
   else if(id===111){screen(x+3,y+5,b-6,8,6);for(let yy=y+16;yy<y+30;yy+=5)for(let xx=x+4;xx<x+b-4;xx+=5)r(xx,yy,3,3,4);}
  }
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const labUtilitySources=[["assets2/laboratory/lab-examination-tank-190.png","tank",190,74,130,36,64],["assets2/laboratory/lab-examination-tank-192.png","tank",192,64,117,36,64],["assets2/laboratory/lab-examination-tank-193.png","tank",193,58,126,28,64],["assets2/laboratory/lab-electrical-control-104.png","control",104,85,106,52,64],["assets2/laboratory/lab-electrical-control-105.png","control",105,61,104,36,64],["assets2/laboratory/lab-electrical-control-106.png","control",106,65,98,44,64],["assets2/laboratory/lab-electrical-control-107.png","control",107,40,84,32,64],["assets2/laboratory/lab-electrical-control-108.png","control",108,40,78,32,64],["assets2/laboratory/lab-electrical-control-109.png","control",109,57,74,48,64],["assets2/laboratory/lab-electrical-control-110.png","control",110,47,85,36,64],["assets2/laboratory/lab-electrical-control-111.png","control",111,70,70,64,64]];
