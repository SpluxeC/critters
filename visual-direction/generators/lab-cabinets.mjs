export function cabinetPng(kind,id,w,h){
 const pal=["000000","394e51","667c7d","9eafab","c9d4c9","e7e9d8","365e6c","518c98","87bfc0","b5dcd0","b55d53","d99079","d8ba66","8b7855","62865c","a1b778","777088","e5dbb7","8e9d92","55686d"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h),m=Math.floor(w/2);const r=(x,y,a,b,c)=>{for(let j=Math.max(1,y);j<Math.min(h-1,y+b);j++)for(let i=Math.max(1,x);i<Math.min(w-1,x+a);i++)p[j*w+i]=c;};
 const glass=kind==="glass"&&[167,168,170,171].includes(id)||kind==="specimen"&&![41,44].includes(id);
 const open=kind==="supply"&&![176,179,184].includes(id);
 const side=kind==="specimen"&&[41,44].includes(id)||kind==="hazard"&&id===61;
 const base=kind==="emergency"?10:2,face=kind==="emergency"?11:3;
 r(3,3,w-6,57,1);r(4,4,w-8,55,base);r(5,5,w-10,3,4);r(2,8,w-4,4,1);r(3,8,w-6,2,5);r(5,12,w-10,44,face);
 const drawer=glass&&[167,168,39,42,171].includes(id);
 const end=drawer?44:54;
 if(glass||open){
  r(6,13,w-12,end-13,1);r(7,14,w-14,end-15,glass?6:19);
  const shelves=[167,168,36,39,42,43].includes(id)?2:3;
  for(let s=0;s<shelves;s++){const y=14+Math.floor((end-14)*(s+1)/shelves)-2,prev=14+Math.floor((end-14)*s/shelves);
   for(let x=8,j=0;x<w-9;x+=7,j++){const c=[7,12,14,16,17][(id+s*3+j)%5],b=4+((id+s+j)%3);
    if(open&&(id+j+s)%3===0){r(x,y-b,6,b,c);r(x+1,y-b+1,4,1,17);}
    else{r(x+1,y-b-2,3,2,4);r(x,y-b,5,b,c);r(x+1,y-b+1,1,b-1,9);}
   }r(6,y,w-12,2,3);
  }
  if(glass){r(7,14,1,end-14,9);r(w-8,14,1,end-14,8);if(w>=32){r(m-1,13,2,end-13,1);r(m-4,Math.floor((end+13)/2),2,4,4);r(m+2,Math.floor((end+13)/2),2,4,4);}else r(w-10,32,2,4,4);}
  if(drawer){r(6,45,w-12,10,2);r(7,46,w-14,8,3);if([167,168,171].includes(id))r(m-1,46,2,8,1);r(m-3,49,6,2,1);}
 }else if(kind==="control"){
  if(id===201){r(7,14,w-14,39,2);r(8,15,w-16,2,4);for(let y=19;y<30;y+=4)r(w-10,y,3,2,y%3?14:12);r(w-9,38,2,6,1);}
  else for(let y=14,s=0;y<53;y+=13,s++){r(6,y,w-12,11,1);r(7,y+1,w-14,9,2);r(8,y+2,w-16,3,id===199?6:19);for(let x=8;x<w-8;x+=4)r(x,y+6,2,2,(x+s+id)%3?14:12);}
 }else{
  r(6,13,w-12,42,base);r(7,14,w-14,40,face);r(7,14,w-14,1,4);
  if(side){r(7,16,2,35,4);r(w-8,16,1,35,1);if(id===44)r(8,43,w-16,2,2);}
  else if([172,173,184].includes(id)){r(w-9,32,2,5,1);if(id===173||id===184)r(7,42,w-14,1,1);if(id===184)r(7,24,w-14,1,1);}
  else{r(m-1,14,2,40,1);r(m-5,32,2,5,1);r(m+3,32,2,5,1);}
  if(id===179)r(7,46,w-14,2,2);
  if(kind==="medical"){r(m-2,20,4,12,14);r(m-6,24,12,4,14);if(id===68)r(7,45,w-14,2,2);}
  if(kind==="emergency"){r(m-2,19,4,12,5);r(m-6,23,12,4,5);}
  if(kind==="hazard"){if(!side){for(let y=19;y<30;y++){let d=Math.floor((y-19)/2);r(m-d,y,d*2+1,1,12);}r(m,24,1,3,1);r(m,28,1,1,1);}for(let x=6;x<w-6;x++)r(x,49,1,3,Math.floor(x/3)%2?12:1);}
 }
 r(3,56,w-6,4,1);r(4,56,w-8,2,3);r(4,60,4,2,1);r(w-8,60,4,2,1);
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const cabinetSources=[["assets2/laboratory/lab-control-cabinet-199.png","control",199,55,121,28,64],["assets2/laboratory/lab-control-cabinet-200.png","control",200,54,121,28,64],["assets2/laboratory/lab-control-cabinet-201.png","control",201,55,121,28,64],["assets2/laboratory/lab-emergency-cabinet-066.png","emergency",66,60,97,40,64],["assets2/laboratory/lab-glass-cabinet-167.png","glass",167,94,138,44,64],["assets2/laboratory/lab-glass-cabinet-168.png","glass",168,67,138,32,64],["assets2/laboratory/lab-glass-cabinet-169.png","glass",169,56,134,28,64],["assets2/laboratory/lab-glass-cabinet-170.png","glass",170,76,133,36,64],["assets2/laboratory/lab-glass-cabinet-171.png","glass",171,71,133,36,64],["assets2/laboratory/lab-glass-cabinet-172.png","glass",172,48,133,24,64],["assets2/laboratory/lab-glass-cabinet-173.png","glass",173,46,133,24,64],["assets2/laboratory/lab-hazard-cabinet-061.png","hazard",61,36,116,20,64],["assets2/laboratory/lab-hazard-cabinet-062.png","hazard",62,71,113,40,64],["assets2/laboratory/lab-hazard-cabinet-063.png","hazard",63,89,113,52,64],["assets2/laboratory/lab-medical-cabinet-067.png","medical",67,67,96,44,64],["assets2/laboratory/lab-medical-cabinet-068.png","medical",68,50,96,32,64],["assets2/laboratory/lab-specimen-cabinet-036.png","specimen",36,132,121,68,64],["assets2/laboratory/lab-specimen-cabinet-038.png","specimen",38,108,121,56,64],["assets2/laboratory/lab-specimen-cabinet-039.png","specimen",39,92,121,48,64],["assets2/laboratory/lab-specimen-cabinet-041.png","specimen",41,44,127,24,64],["assets2/laboratory/lab-specimen-cabinet-042.png","specimen",42,94,128,48,64],["assets2/laboratory/lab-specimen-cabinet-043.png","specimen",43,66,129,32,64],["assets2/laboratory/lab-specimen-cabinet-044.png","specimen",44,45,130,24,64],["assets2/laboratory/lab-supply-cabinet-174.png","supply",174,80,126,40,64],["assets2/laboratory/lab-supply-cabinet-175.png","supply",175,80,126,40,64],["assets2/laboratory/lab-supply-cabinet-176.png","supply",176,49,126,24,64],["assets2/laboratory/lab-supply-cabinet-177.png","supply",177,81,125,40,64],["assets2/laboratory/lab-supply-cabinet-178.png","supply",178,66,125,32,64],["assets2/laboratory/lab-supply-cabinet-179.png","supply",179,62,133,28,64],["assets2/laboratory/lab-supply-cabinet-180.png","supply",180,75,132,36,64],["assets2/laboratory/lab-supply-cabinet-181.png","supply",181,78,132,36,64],["assets2/laboratory/lab-supply-cabinet-182.png","supply",182,51,121,28,64],["assets2/laboratory/lab-supply-cabinet-183.png","supply",183,50,123,28,64],["assets2/laboratory/lab-supply-cabinet-184.png","supply",184,51,126,24,64]];
