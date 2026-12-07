export function labArchPng(kind,id,w,h){
 const pal=["000000","43575b","627b80","91a8a6","c6d9d4","e5eae1","2c505c","407b8b","67aeb5","a1d9d5","d9f2e5","d3ae60","9a655e","527a5e","83b696","aec7bc"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h);const r=(x,y,a,b,c)=>{for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)for(let i=Math.max(0,x);i<Math.min(w,x+a);i++)p[j*w+i]=c;};
 const m=Math.floor(w/2);
 if(kind==="door"){
  r(2,2,w-4,h-4,1);r(4,4,w-8,h-8,3);r(6,6,w-12,4,5);r(6,10,w-12,h-14,2);
  r(8,11,w-16,h-15,6);r(9,12,m-10,h-17,7);r(m+1,12,m-10,h-17,7);
  for(const x of [11,m+3]){r(x,14,m-14,h-22,8);r(x+1,15,m-16,2,9);r(x+1,h-9,m-16,2,6);}
  r(m-1,12,2,h-16,1);r(m-4,h/2,2,5,4);r(m+2,h/2,2,5,4);
  r(4,h-5,w-8,3,4);r(6,7,4,2,id===135?9:11);r(w-10,7,4,2,9);
 }else{
  r(2,3,w-4,h-6,1);r(3,4,w-6,h-8,3);r(5,6,w-10,h-12,6);r(6,7,w-12,h-14,7);
  r(6,7,w-12,1,8);r(6,h-8,w-12,1,1);
  for(let x=8;x<w-8;x+=6)r(x,9,1,h-19,6);
  for(let y=10;y<h-9;y+=5)r(7,y,w-14,1,6);
  if(id===112||id===113){
   const wave=id===112?[0,0,0,-3,4,-6,3,0,0,2,-2,0]:[0,2,3,1,-4,-3,0,3,5,1,-3,0];
   let py=Math.floor(h/2);for(let x=8;x<w-8;x++){const y=Math.floor(h/2)+wave[(x-8)%wave.length];r(x,Math.min(y,py),1,Math.abs(y-py)+1,id===112?9:10);py=y;}
  }else if(id===114){
   r(m-1,8,2,h-16,1);r(10,13,m-20,2,9);r(12,17,m-24,7,8);r(15,14,7,3,9);r(11,24,3,4,8);r(m-15,24,3,4,8);
   for(let y=10;y<h-10;y++){const q=(y-10)%12,d=q<6?q:12-q;r(m+8+d,y,2,1,10);r(w-10-d,y,2,1,9);if(y%4===0)r(m+10+d,y,w-20-2*d-m,1,8);}
  }else{
   r(9,11,w-18,2,9);for(let y=17;y<h-10;y+=6){r(10,y,4,3,10);r(17,y,w-26-(y%3)*4,2,8);}
  }
  r(7,h-5,3,1,9);r(12,h-5,3,1,11);
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const labArchSources=[["assets2/laboratory/lab-security-door-135.png","door",135,76,90,40,48],["assets2/laboratory/lab-security-door-136.png","door",136,72,87,40,48],["assets2/laboratory/lab-wall-monitor-112.png","monitor",112,72,57,40,32],["assets2/laboratory/lab-wall-monitor-113.png","monitor",113,80,62,40,32],["assets2/laboratory/lab-wall-monitor-114.png","monitor",114,141,72,64,32],["assets2/laboratory/lab-wall-monitor-115.png","monitor",115,112,67,56,32]];
