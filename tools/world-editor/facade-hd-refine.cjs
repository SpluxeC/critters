// Source-preserving HD facade retouch. Pure JS, no dependencies.
// PNG decoder supports non-interlaced 8-bit RGBA/RGB/indexed/grayscale.
function decode64(s){const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",map=Object.fromEntries([...abc].map((c,i)=>[c,i]));let n=0,bits=0,a=[];for(const c of s){if(map[c]===undefined)continue;n=(n<<6)|map[c];bits+=6;if(bits>=8){bits-=8;a.push(n>>>bits&255)}}return Uint8Array.from(a)}
function encode64(a){const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let s="";for(let i=0;i<a.length;i+=3){let n=(a[i]<<16)|((a[i+1]||0)<<8)|(a[i+2]||0);s+=abc[n>>>18]+abc[n>>>12&63]+(i+1<a.length?abc[n>>>6&63]:"=")+(i+2<a.length?abc[n&63]:"=")}return s}
const u32=(a,i)=>(a[i]*16777216+(a[i+1]<<16)+(a[i+2]<<8)+a[i+3])>>>0;
const bytes32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
const rev=(v,n)=>{let r=0;while(n--)r=r*2+(v&1),v>>>=1;return r};
const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
function inflate(z,size){let pos=2,buf=0,bits=0,o=0;const out=new Uint8Array(size);const get=n=>{while(bits<n){if(pos>=z.length)throw Error("truncated deflate");buf|=z[pos++]<<bits;bits+=8}let v=buf&((1<<n)-1);buf>>>=n;bits-=n;return v};
 function tree(lens){let count=new Array(16).fill(0),next=new Array(16).fill(0),map=new Map();for(let l of lens)if(l)count[l]++;let code=0;for(let i=1;i<=15;i++){code=(code+count[i-1])*2;next[i]=code}lens.forEach((l,i)=>{if(l)map.set((1<<l)|rev(next[l]++,l),i)});return map}
 const symbol=t=>{let v=0;for(let l=1;l<=15;l++){v|=get(1)<<(l-1);let s=t.get((1<<l)|v);if(s!==undefined)return s}throw Error("invalid huffman")};let last;
 do{last=get(1);let type=get(2);if(type===0){buf=bits=0;let len=z[pos]|z[pos+1]<<8;pos+=4;out.set(z.subarray(pos,pos+len),o);o+=len;pos+=len;continue}let lt,dt;if(type===1){lt=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));dt=tree(Array(32).fill(5))}else if(type===2){let nl=get(5)+257,nd=get(5)+1,nc=get(4)+4,cl=Array(19).fill(0),order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];for(let i=0;i<nc;i++)cl[order[i]]=get(3);let ct=tree(cl),lens=[];while(lens.length<nl+nd){let s=symbol(ct);if(s<16)lens.push(s);else{let count=s===16?get(2)+3:s===17?get(3)+3:get(7)+11,v=s===16?lens.at(-1):0;while(count--)lens.push(v)}}lt=tree(lens.slice(0,nl));dt=tree(lens.slice(nl))}else throw Error("bad deflate block");while(true){let s=symbol(lt);if(s===256)break;if(s<256){out[o++]=s;continue}let len=LB[s-257]+get(LE[s-257]),d=symbol(dt),dist=DB[d]+get(DE[d]);if(!dist||dist>o||o+len>size)throw Error("bad match");while(len--){out[o]=out[o-dist];o++}}}while(!last);if(o!==size)throw Error("PNG inflate size "+o+" / "+size);return out}
function decodePNG(a){let w=u32(a,16),h=u32(a,20),depth=a[24],type=a[25],interlace=a[28],channels=({0:1,2:3,3:1,4:2,6:4})[type];if(depth!==8||interlace||!channels||w*h>10000000)throw Error("Unsupported PNG "+[w,h,depth,type,interlace]);let parts=[],pal=null,alpha=null;for(let i=8;i<a.length;){let len=u32(a,i),name=String.fromCharCode(...a.subarray(i+4,i+8)),v=a.subarray(i+8,i+8+len);if(name==="IDAT")parts.push(v);if(name==="PLTE")pal=v;if(name==="tRNS")alpha=v;i+=12+len}let z=new Uint8Array(parts.reduce((n,p)=>n+p.length,0)),off=0;for(let p of parts){z.set(p,off);off+=p.length}let stride=w*channels,raw=inflate(z,(stride+1)*h),data=new Uint8Array(stride*h);const paeth=(a,b,c)=>{let p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};for(let y=0;y<h;y++){let f=raw[y*(stride+1)];for(let x=0;x<stride;x++){let i=y*stride+x,l=x>=channels?data[i-channels]:0,t=y?data[i-stride]:0,tl=y&&x>=channels?data[i-stride-channels]:0;data[i]=(raw[y*(stride+1)+1+x]+(f===0?0:f===1?l:f===2?t:f===3?(l+t)>>1:paeth(l,t,tl)))&255}}let rgba=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++){let j=i*channels,k=i*4;if(type===6)rgba.set(data.subarray(j,j+4),k);else if(type===2){rgba.set(data.subarray(j,j+3),k);rgba[k+3]=255}else if(type===3){rgba.set(pal.subarray(data[j]*3,data[j]*3+3),k);rgba[k+3]=alpha?.[data[j]]??255}else{rgba[k]=rgba[k+1]=rgba[k+2]=data[j];rgba[k+3]=type===4?data[j+1]:255}}return {w,h,rgba}}
function deflate(raw,stride){const z=[0x78,0x01];let buf=0,bits=0;const put=(v,n)=>{buf|=v<<bits;bits+=n;while(bits>=8){z.push(buf&255);buf>>>=8;bits-=8}};const sym=n=>{let v,l;if(n<144){v=0x30+n;l=8}else if(n<256){v=0x190+n-144;l=9}else if(n<280){v=n-256;l=7}else{v=0xc0+n-280;l=8}put(rev(v,l),l)};const match=(len,dist)=>{let i=LB.length-1;while(LB[i]>len)i--;sym(257+i);put(len-LB[i],LE[i]);let d=DB.length-1;while(DB[d]>dist)d--;put(rev(d,5),5);put(dist-DB[d],DE[d])};let head=new Int32Array(65536).fill(-1),prev=new Int32Array(32768).fill(-1);const hash=i=>((raw[i]*251+raw[i+1])*251+raw[i+2])&65535;const add=i=>{if(i+2>=raw.length)return;let h=hash(i);prev[i&32767]=head[h];head[h]=i};put(1,1);put(1,2);for(let i=0;i<raw.length;){let best=0,dist=0;if(i+3<raw.length){let h=hash(i),j=head[h],tries=0;while(j>=0&&i-j<=32768&&tries++<10){let n=0;while(n<258&&i+n<raw.length&&raw[j+n]===raw[i+n])n++;if(n>best){best=n;dist=i-j;if(n===258)break}let p=prev[j&32767];if(p>=j)break;j=p}for(let d of [4,stride,2*stride])if(i>=d&&d<=32768){let n=0;while(n<258&&i+n<raw.length&&raw[i+n]===raw[i+n-d])n++;if(n>best){best=n;dist=d}}}if(best>=4){match(best,dist);for(let k=0;k<best;k++)add(i+k);i+=best}else{sym(raw[i]);add(i++)}}sym(256);if(bits)z.push(buf&255);let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521}z.push(...bytes32((b<<16|a)>>>0));return Uint8Array.from(z)}
const CT=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i&1?0xedb88320:0)^(i>>>1);return i>>>0});
function encodePNG(w,h,rgba){const stride=w*4+1,raw=new Uint8Array(stride*h);for(let y=0;y<h;y++){raw[y*stride]=1;for(let x=0;x<w*4;x++)raw[y*stride+x+1]=(rgba[y*w*4+x]-(x>=4?rgba[y*w*4+x-4]:0))&255}const z=deflate(raw,stride),out=[137,80,78,71,13,10,26,10];function chunk(name,data){let t=[...name].map(c=>c.charCodeAt(0)),c=0xffffffff;out.push(...bytes32(data.length),...t);for(let v of t)c=CT[(c^v)&255]^(c>>>8);for(let v of data){out.push(v);c=CT[(c^v)&255]^(c>>>8)}out.push(...bytes32((c^0xffffffff)>>>0))}chunk("IHDR",[...bytes32(w),...bytes32(h),8,6,0,0,0]);chunk("IDAT",z);chunk("IEND",[]);return Uint8Array.from(out)}
// Retain every source alpha pixel exactly as an integer-scale block.
// Only add subpixel bevels and fine material detail in opaque interiors;
// do not interpolate across contrasting material boundaries, trim or door sockets.
function retouch(src,role){
 const {w,h,rgba}=src,scale=Math.max(4,Math.ceil(384/Math.min(w,h))),W=w*scale,H=h*scale,out=new Uint8Array(W*H*4);
 const at=(x,y)=>(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*4;
 const lum=i=>.299*rgba[i]+.587*rgba[i+1]+.114*rgba[i+2],dist=(a,b)=>Math.abs(rgba[a]-rgba[b])+Math.abs(rgba[a+1]-rgba[b+1])+Math.abs(rgba[a+2]-rgba[b+2]),clamp=n=>Math.max(0,Math.min(255,Math.round(n)));
 // Joint-bilateral directional reconstruction: follow existing edges instead of
 // laying an invented grid or texture over the building. Preserve original alpha.
 let detailed=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=at(x,y),a=rgba[i+3],door=role!=="farmhouse"&&y>h*.62&&Math.abs(x-w/2)<w*.25;
  const neighbors=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const j=at(x+dx,y+dy);if(rgba[j+3]!==255)continue;neighbors.push({dx,dy,j,d:dist(i,j),Y:lum(j)})}
  const l=at(x-1,y),r=at(x+1,y),t=at(x,y-1),b=at(x,y+1);
  const gx=lum(r)-lum(l),gy=lum(b)-lum(t),g=Math.hypot(gx,gy),nx=g>4?gx/g:0,ny=g>4?gy/g:0;
  const eligible=a===255&&!door&&neighbors.length>=5;
  let mean=[0,0,0],mw=0;for(const q of neighbors){const weight=1/(1+(q.d/58)**2);mw+=weight;for(let c=0;c<3;c++)mean[c]+=rgba[q.j+c]*weight}if(mw)mean=mean.map(n=>n/mw);
  if(eligible)detailed++;
  for(let v=0;v<scale;v++)for(let u=0;u<scale;u++){
   const o=((y*scale+v)*W+x*scale+u)*4,du=(u+.5)/scale-.5,dv=(v+.5)/scale-.5;
   if(!eligible){out.set(rgba.subarray(i,i+4),o);continue;}
   let sum=[0,0,0],weightSum=0,min=[255,255,255],max=[0,0,0];
   for(const q of neighbors){
    const px=q.dx-du,py=q.dy-dv,along=px*nx+py*ny,across=px*ny-py*nx;
    const spatial=g>14?Math.exp(-2.8*along*along-1.25*across*across):Math.exp(-1.9*(px*px+py*py));
    const colorWeight=1/(1+(q.d/(g>24?45:78))**2),weight=spatial*colorWeight;
    weightSum+=weight;for(let c=0;c<3;c++){const v=rgba[q.j+c];sum[c]+=v*weight;if(q.d<100){min[c]=Math.min(min[c],v);max[c]=Math.max(max[c],v)}}
   }
   // Luminance-only local contrast, capped to prevent halos or palette drift.
   const hi=Math.max(-9,Math.min(9,(lum(i)-(.299*mean[0]+.587*mean[1]+.114*mean[2]))*.46));
   for(let c=0;c<3;c++){const reconstructed=sum[c]/weightSum,blend=g>35?.55:.78,value=rgba[i+c]*(1-blend)+reconstructed*blend+hi;out[o+c]=clamp(Math.max(min[c]-2,Math.min(max[c]+2,value)));}
   out[o+3]=a;
  }
 }
 return {w:W,h:H,rgba:out,scale,detailed};
}
function build(content,role){const source=decodePNG(decode64(content)),hd=retouch(source,role),png=encodePNG(hd.w,hd.h,hd.rgba),check=decodePNG(png);if(check.w!==hd.w||check.h!==hd.h)throw Error("roundtrip dimensions");for(let y=0;y<hd.h;y++)for(let x=0;x<hd.w;x++){let i=(y*hd.w+x)*4;if(check.rgba[i+3]!==source.rgba[(Math.floor(y/hd.scale)*source.w+Math.floor(x/hd.scale))*4+3])throw Error("alpha parity");if(check.rgba[i]!==hd.rgba[i]||check.rgba[i+1]!==hd.rgba[i+1]||check.rgba[i+2]!==hd.rgba[i+2])throw Error("RGB roundtrip");}return {content:encode64(png),width:hd.w,height:hd.h,sourceWidth:source.w,sourceHeight:source.h,scale:hd.scale,detailPixels:hd.detailed,bytes:png.length}}

if(typeof module==='object')module.exports={build,decodePNG,encodePNG,retouch};
