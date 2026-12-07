export function ventilationPng(kind,id,w,h){
 const pal=["000000","343d49","596571","84939b","b0bdc1","e0e6df","414e5a","72818a","96a5ac","28343e","caa65b","edca70","aa5148","e18469","487c85","8cc9c2"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h),m=Math.floor(w/2),n=Math.floor(h/2);
 const r=(x,y,a,b,c)=>{for(let j=Math.max(1,y);j<Math.min(h-1,y+b);j++)for(let i=Math.max(1,x);i<Math.min(w-1,x+a);i++)p[j*w+i]=c;};
 const frame=(x,y,a,b)=>{r(x+2,y,a-4,b,1);r(x,y+2,a,b-4,1);r(x+2,y+1,a-4,b-2,2);r(x+1,y+2,a-2,b-4,2);r(x+3,y+3,a-6,b-6,3);r(x+3,y+3,a-6,1,5);r(x+2,y+4,1,b-8,4);r(x+4,y+b-4,a-8,1,1);};
 const elbow=(haz)=>{let z=Math.max(8,Math.min(16,Math.floor(w*.21)*2)),x=w-z-2,y=2; r(2,n-z/2,w-z/2-2,z,1);r(x,y,z,h-4,1);r(3,n-z/2+1,w-z/2-3,z-2,2);r(x+1,y+1,z-2,h-6,3);r(x+2,y+2,2,h-8,4);r(3,n-z/2+2,x-3,2,5);r(x+1,h-5,z-2,2,1);if(haz){for(let j=6;j<h-6;j++)r(x+Math.floor(z/2)-2,j,4,1,Math.floor(j/3)%2?11:9);}else{r(4,n-3,Math.max(4,x-6),7,9);r(6,n-1,3,2,10);}};
 if(kind==="duct"){
  const z=16,x=w-z-2,y=4; r(2,y,w-4,z,1);r(x,y,z,h-6,1);r(3,y+1,w-6,z-2,2);r(x+1,y+1,z-2,h-8,2);r(4,y+2,w-8,3,4);r(4,y+3,w-8,1,5);r(x+2,y+z,3,h-y-z-4,4);r(x+z-4,y+z,2,h-y-z-4,6);
  r(3,y+z-3,w-z-4,2,6);r(x+1,h-6,z-2,2,4);r(3,y+1,3,z-2,3);if(id===103)r(Math.floor(x/2),y+1,3,z-2,3);r(x+1,y+z-1,z-2,2,3);
 }else if(kind==="fixture"){
  if([120,121,126].includes(id))elbow(id!==126);
  else if(id===125){frame(2,3,w-4,h-6);r(7,9,w-14,h-18,9);r(8,10,w-16,2,14);for(let i=9;i<w-8;i+=5)r(i,n+((i%3)-1),3,2,15);}
  else{if(id!==124){r(m-4,2,8,h-4,1);r(m-2,3,4,h-6,3);r(m-1,4,1,8,5);}else{r(m-4,h-11,8,8,1);r(m-2,h-10,4,6,2);}frame(3,Math.floor(h/4),w-6,Math.floor(h/2));if(id===124){r(7,12,w-14,10,12);r(8,13,w-16,2,13);r(m-4,n+4,8,5,9);r(m-2,n+5,3,2,11);}else{r(m-5,n-4,10,9,4);r(m-3,n-2,6,5,9);r(m-1,n-2,2,3,id===122?10:15);}}
 }else if([99,132,226].includes(id)){
  const rad=Math.floor(Math.min(w,h)/2)-3;
  if(id!==99)frame(2,2,w-4,h-4);
  for(let y=n-rad;y<=n+rad;y++)for(let x=m-rad;x<=m+rad;x++){const dx=x-m,dy=y-n,d=dx*dx+dy*dy;if(d>rad*rad)continue;let c=d>(rad-2)**2?1:d>(rad-4)**2?4:9;if(d<(rad-5)**2&&d>12){const a=Math.atan2(dy,dx),t=((a+Math.PI*2+Math.PI/4)%(Math.PI/2));if(t<0.55+Math.sqrt(d)*.015)c=2;if(t<.15)c=3;}r(x,y,1,1,c);}
  r(m-3,n-3,6,6,1);r(m-2,n-2,4,4,4);r(m-1,n-1,2,2,5);
  if(id===132)for(const [x,y] of [[5,5],[w-7,5],[5,h-7],[w-7,h-7]])r(x,y,2,2,5);
 }else{
  frame(2,2,w-4,h-4);r(7,7,w-14,h-14,9);const vertical=[98,127].includes(id);
  const count={97:4,98:5,100:4,101:5,127:6,128:2,129:3,130:3,131:3,133:4}[id];
  if(vertical){for(let j=0;j<count;j++){const x=8+Math.floor((w-16)*j/count);r(x,8,2,h-16,2);r(x,8,1,h-16,4);}}
  else{for(let j=0;j<count;j++){const y=8+Math.floor((h-16)*j/count);r(8,y,w-16,2,2);r(8,y,w-16,1,4);}}
  if(id===130||id===133)r(w-7,h-6,2,1,8);
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const ventilationSources=[["assets2/laboratory/lab-duct-102.png","duct",102,86,90,46,48],["assets2/laboratory/lab-duct-103.png","duct",103,125,90,66,48],["assets2/laboratory/lab-electrical-fixture-120.png","fixture",120,42,71,18,32],["assets2/laboratory/lab-electrical-fixture-121.png","fixture",121,50,74,22,32],["assets2/laboratory/lab-electrical-fixture-122.png","fixture",122,38,65,18,32],["assets2/laboratory/lab-electrical-fixture-123.png","fixture",123,36,65,18,32],["assets2/laboratory/lab-electrical-fixture-124.png","fixture",124,40,60,22,32],["assets2/laboratory/lab-electrical-fixture-125.png","fixture",125,65,55,38,32],["assets2/laboratory/lab-electrical-fixture-126.png","fixture",126,55,61,28,32],["assets2/laboratory/lab-vent-097.png","vent",97,67,60,36,32],["assets2/laboratory/lab-vent-098.png","vent",98,60,62,30,32],["assets2/laboratory/lab-vent-099.png","vent",99,67,67,32,32],["assets2/laboratory/lab-vent-100.png","vent",100,79,65,38,32],["assets2/laboratory/lab-vent-101.png","vent",101,73,65,36,32],["assets2/laboratory/lab-vent-127.png","vent",127,64,44,46,32],["assets2/laboratory/lab-vent-128.png","vent",128,68,46,48,32],["assets2/laboratory/lab-vent-129.png","vent",129,69,48,46,32],["assets2/laboratory/lab-vent-130.png","vent",130,67,45,48,32],["assets2/laboratory/lab-vent-131.png","vent",131,62,51,38,32],["assets2/laboratory/lab-vent-132.png","vent",132,68,60,36,32],["assets2/laboratory/lab-vent-133.png","vent",133,65,58,36,32],["assets2/laboratory/lab-vent-fan-226.png","vent",226,67,69,32,32]];
