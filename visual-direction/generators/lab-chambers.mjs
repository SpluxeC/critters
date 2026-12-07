export function chamberPng(kind,id,w,h){
 const pal=["000000","344b51","58777b","8aa5a4","c3d6cc","e2e9dd","315c6a","467f8b","6eabb2","a8d9d0","d8eee1","72508a","a17bb9","d2b0e6","41664b","679b5b","a5c777","e4d9ab","bca984","d3ac5e"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h),m=Math.floor(w/2);const r=(x,y,a,b,c)=>{for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)for(let i=Math.max(0,x);i<Math.min(w,x+a);i++)p[j*w+i]=c;};
 // Fixed housing, restrained glass highlights and separate internal specimen.
 r(4,4,w-8,5,1);r(5,3,w-10,2,3);r(2,9,w-4,6,1);r(4,9,w-8,3,4);r(3,15,w-6,34,1);r(5,15,w-10,34,6);r(7,17,w-14,30,7);r(8,18,w-16,1,8);
 r(6,18,2,28,8);r(w-8,18,1,28,9);r(8,44,w-16,3,6);
 if(kind==="crystal"){
  const dx=(id-214)%3-1,xx=m+dx;
  for(let y=23;y<43;y++){const d=y<30?Math.ceil((30-y)/2):y>38?Math.ceil((y-38)/2):0;r(xx-6+d,y,12-2*d,1,11);r(xx-4+d,y,5-d,1,12);r(xx+1,y,2,1,13);}
  r(xx-2,28,2,5,13);r(xx-7,43,14,2,1);
 }else if(kind==="egg"&&id!==206){
  const xx=m+(id===207?1:0);for(let y=24;y<44;y++){const d=y<29?Math.ceil((29-y)/2):y>40?Math.ceil((y-40)/2):0;r(xx-6+d,y,12-2*d,1,18);r(xx-5+d,y,10-2*d,1,17);}
  for(const [x,y] of [[xx-3,31],[xx+2,36],[xx-2,40]])r(x,y,2,2,id===205?15:12);
  r(xx-4,29,2,4,5);
 }else if(kind==="seed"&&id!==209){
  const xx=m+(id===210?1:0);r(xx-5,35,10,7,14);r(xx-3,32,7,9,15);r(xx-2,33,3,4,16);r(xx+2,31,2,4,16);
 }else if(kind==="plant"){
  r(m-5,40,10,5,18);r(m-1,25,2,15,14);for(const [dx,dy] of [[-5,28],[1,32],[-4,36]]){r(m+dx,dy,5,3,15);r(m+dx+1,dy,3,1,16);}r(m-2,22+(id-211),4,5,16);
 }
 // Empty incubators still retain the tray and fixed housing.
 r(7,46,w-14,2,3);r(2,49,w-4,5,1);r(4,49,w-8,2,4);r(4,54,w-8,6,2);r(6,55,4,2,9);r(w-10,55,4,2,id%2?19:8);r(2,60,w-4,2,1);
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const chamberSources=[["assets2/laboratory/lab-crystal-chamber-214.png","crystal",214,77,154,32,64],["assets2/laboratory/lab-crystal-chamber-215.png","crystal",215,75,154,32,64],["assets2/laboratory/lab-crystal-chamber-216.png","crystal",216,71,153,28,64],["assets2/laboratory/lab-crystal-chamber-217.png","crystal",217,74,153,32,64],["assets2/laboratory/lab-egg-incubator-205.png","egg",205,102,188,36,64],["assets2/laboratory/lab-egg-incubator-206.png","egg",206,67,177,24,64],["assets2/laboratory/lab-egg-incubator-207.png","egg",207,94,188,32,64],["assets2/laboratory/lab-seed-incubator-208.png","seed",208,76,159,32,64],["assets2/laboratory/lab-seed-incubator-209.png","seed",209,59,163,24,64],["assets2/laboratory/lab-seed-incubator-210.png","seed",210,78,163,32,64],["assets2/laboratory/lab-plant-chamber-211.png","plant",211,77,152,32,64],["assets2/laboratory/lab-plant-chamber-212.png","plant",212,63,149,28,64],["assets2/laboratory/lab-plant-chamber-213.png","plant",213,75,153,32,64]];
