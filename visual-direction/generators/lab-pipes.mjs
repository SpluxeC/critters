export function pipeGeometry(id,w,h){
 const m=w/2,n=h/2,a=7,b=w-7,c=7,d=h-7;
 const line=(...points)=>points;
 switch(id){
 case 92:return [line([w,c],[a,c],[a,h])];
 case 93:return [line([m,0],[m,h])];
 case 94:return [line([0,c],[b,c],[b,h])];
 case 95:case 96:case 223:return [line([0,n],[w,n]),line([m,0],[m,h])];
 case 218:case 219:return [line([0,n],[w,n])];
 case 220:return [line([0,c],[w,c]),line([m,c],[m,d]),line([a+3,d],[b-3,d])];
 case 221:return [line([b,0],[b,h]),line([b,n],[a,n],[a,h-6])];
 case 222:return [line([a,0],[a,n],[b,n],[b,h])];
 case 224:return [line([a,h-6],[a,c],[b,c],[b,h-6]),line([m,c],[m,h])];
 case 225:case 235:return [line([a,h],[a,c],[b,c],[b,h])];
 case 236:return [line([w,c],[a,c],[a,h])];
 case 237:case 238:return [line([0,c],[w,c]),line([m,c],[m,h])];
 default:throw Error("Unknown pipe "+id);
 }
}
export function pipePorts(id,w,h){
 const paths=pipeGeometry(id,w,h),out=[];
 for(const path of paths)for(const [x,y] of [path[0],path.at(-1)]){
  if(x===0||x===w)out.push([x===0?"left":"right",y]);
  else if(y===0||y===h)out.push([y===0?"top":"bottom",x]);
 }
 return out;
}
export function pipePng(id,w,h){
 const pal=["000000","36414a","596773","8797a0","b5c2c5","e1e7df","6c7b84","41505a","d3ab54","f0d182","853c37","b9584b","e98c71","4e5860"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h),paths=pipeGeometry(id,w,h),segments=paths.flatMap(path=>path.slice(1).map((b,i)=>[path[i],b]));
 const profile=[1,2,4,5,4,3,3,6,2,1],collar=[1,2,3,4,5,4,3,3,6,2,2,1];
 const r=(x,y,a,b,c)=>{for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)for(let i=Math.max(0,x);i<Math.min(w,x+a);i++)p[j*w+i]=c;};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let best=Infinity,c=0;
  for(const [[ax,ay],[bx,by]] of segments){
   const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/(dx*dx+dy*dy)));
   const xx=ax+t*dx,yy=ay+t*dy,dist=Math.hypot(x+.5-xx,y+.5-yy);
   if(dist<5&&dist<best){best=dist;let off=Math.floor((dx===0?x+.5-xx:y+.5-yy)+5);c=profile[Math.max(0,Math.min(9,off))];}
  }p[y*w+x]=c;
 }
 // Common 12-pixel collars at exposed ends; terminal faces have identical cross sections.
 for(const [side,axis] of pipePorts(id,w,h))for(let j=0;j<4;j++)for(let i=0;i<12;i++){
  const k=axis-6+i,c=j===3&&i>0&&i<11?2:collar[i];
  if(side==="left")r(j,k,1,1,c);if(side==="right")r(w-1-j,k,1,1,c);if(side==="top")r(k,j,1,1,c);if(side==="bottom")r(k,h-1-j,1,1,c);
 }
 if([95,96,223].includes(id)){const x=w/2,y=h/2;r(x-2,y-2,4,4,id===96?6:3);if(id===223)r(x-1,y-1,2,2,4);}
 if(id===219)r(Math.floor(w/2)-1,h/2-3,2,6,6);
 if(id===221||id===225||id===238){const x=id===221?Math.floor(w/2):id===238?w-11:10,y=id===221?h/2:7;r(x,y-3,2,6,8);r(x,y-2,1,3,9);}
 if(id===225){r(w-12,4,2,6,8);r(w-12,5,1,3,9);}
 if(id===235||id===237){const x=id===235?w/2:12,y=8;
  for(let yy=y-7;yy<=y+7;yy++)for(let xx=x-7;xx<=x+7;xx++){let d=Math.hypot(xx-x,yy-y);if(d>=4&&d<=7)r(xx,yy,1,1,d>6?10:11);}
  r(x-1,y-5,2,10,11);r(x-5,y-1,10,2,11);r(x-2,y-2,4,4,10);r(x-1,y-1,2,2,12);
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const pipeSources=[["assets2/laboratory/lab-pipe-092.png",92,84,76,42,38],["assets2/laboratory/lab-pipe-093.png",93,25,70,14,36],["assets2/laboratory/lab-pipe-094.png",94,76,70,38,36],["assets2/laboratory/lab-pipe-095.png",95,69,72,34,36],["assets2/laboratory/lab-pipe-096.png",96,78,72,40,36],["assets2/laboratory/lab-pipe-218.png",218,90,29,46,14],["assets2/laboratory/lab-pipe-219.png",219,90,28,46,14],["assets2/laboratory/lab-pipe-220.png",220,92,58,46,30],["assets2/laboratory/lab-pipe-221.png",221,77,69,38,34],["assets2/laboratory/lab-pipe-222.png",222,47,65,24,32],["assets2/laboratory/lab-pipe-223.png",223,57,60,28,30],["assets2/laboratory/lab-pipe-224.png",224,98,59,50,30],["assets2/laboratory/lab-pipe-225.png",225,104,68,52,34],["assets2/laboratory/lab-pipe-235.png",235,90,54,46,28],["assets2/laboratory/lab-pipe-236.png",236,66,59,34,30],["assets2/laboratory/lab-pipe-237.png",237,89,60,44,30],["assets2/laboratory/lab-pipe-238.png",238,96,57,48,28]];
