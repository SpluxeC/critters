// Review-only procedural design studies. Original map images are never modified.
// Native canvas dimensions and frame counts retained; module/animation alpha is unchanged.
// Version is part of the review fingerprint: changing this scheme invalidates votes.
import {HISTORICAL_DESIGNS} from './map-asset-review-history.mjs?v=ae78d9e';
import {ORIGINAL_DESIGNS} from './map-review-originals.mjs';
export function hasOriginalDesign(card){return card?.paths?.length===1&&Object.hasOwn(ORIGINAL_DESIGNS,card.paths[0]);}
export const VARIANT_VERSION = 'pixel-design-studies-v3-ae78d9e';
export const VARIANT_LABELS = ['Current game art','Classic arcade','Natural / handcrafted','Graphic / angular'];
export const VARIANT_DESCRIPTIONS = [
  'Exact current asset, unchanged',
  'Simplified, bolder pixel clusters and a compact, warm palette',
  'Organic proportions, richer materials and handcrafted pixel detail',
  'Tapered geometry where appropriate, bolder outlines and cool, precise detailing'
];

export function hasHistoricalDesign(card){
  return !!card?.paths?.length && card.paths.every(path=>Object.hasOwn(HISTORICAL_DESIGNS,path));
}
export function variantRevisionKey(card){
  const base=hasHistoricalDesign(card)?VARIANT_VERSION+'|'+card.paths.map(path=>HISTORICAL_DESIGNS[path].sha).join('|'):VARIANT_VERSION;
  return hasOriginalDesign(card)?base+'|original:'+ORIGINAL_DESIGNS[card.paths[0]].sha:base;
}
export function variantLabels(card){
  const labels=VARIANT_LABELS.slice();
  if(hasHistoricalDesign(card))labels[1]='Earlier game design';
  if(hasOriginalDesign(card))labels[2]='New original artwork';
  return labels;
}
export function variantDescriptions(card){
  const descriptions=VARIANT_DESCRIPTIONS.slice();
  if(hasHistoricalDesign(card))descriptions[1]='Previous repository artwork, fitted to current dimensions for comparison';
  if(hasOriginalDesign(card))descriptions[2]='New original pixel art, created from scratch for Critters; review proposal only';
  return descriptions;
}
const clamp = n => Math.min(255,Math.max(0,Math.round(n)));
const luminance = (r,g,b) => (r*54+g*183+b*19)/256;
const q = (v,step) => clamp(Math.round(v/step)*step);
const colorDistance = (d,a,b) => Math.abs(d[a]-d[b])+Math.abs(d[a+1]-d[b+1])+Math.abs(d[a+2]-d[b+2]);
function seedFor(s){let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);return n>>>0;}
function hash(x,y,s){let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^s;n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;}

// Alternate silhouette studies for standalone props. No resizing of the canvas,
// and never reshape a module, tile, opaque background, or animation frame.
// Bottom-foot pixel alignment and the original bounding footprint are retained.
function reshape(src,w,h,kind,category,id){
  if(kind===1||category==='Animated scenery'||category==='Terrain & paths'||/water|pipe|wall|roof|floor|fence|gate|shore|cliff|door|bridge|deck|stair|corner|ledge|window|path|horizontal|vertical|slope|join|edge|junction/i.test(id))return src;
  let l=w,t=h,r=-1,b=-1,opaque=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(src[(y*w+x)*4+3]>180){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);opaque++;}
  if(r-l<8||b-t<8||opaque>w*h*.88)return src;
  const out=new Uint8ClampedArray(src.length),cx=(l+r)/2;
  for(let y=t;y<=b;y++){
    const depth=(y-t)/Math.max(1,b-t);
    const weight=Math.sin(Math.PI*depth);
    // One variant has a fuller, rounder upper form; the other is a leaner,
    // more upright silhouette with a wider lower middle. Both settle at the base.
    const widthScale=kind===2?1+weight*(.22-.34*depth):1+weight*(-.29+.44*depth);
    const newY=depth+(kind===2?-.055:.07)*Math.sin(2*Math.PI*depth);
    const sy=Math.min(b,Math.max(t,Math.round(t+newY*(b-t))));
    for(let x=l;x<=r;x++){
      const sx=Math.round(cx+(x-cx)/widthScale);
      if(sx<l||sx>r)continue;
      const i=(y*w+x)*4,j=(sy*w+sx)*4;
      out.set(src.subarray(j,j+4),i);
    }
  }
  // Preserve exact very bottom contact row to keep the object grounded.
  out.set(src.subarray(b*w*4,(b+1)*w*4),b*w*4);
  return out;
}

// Exported to test without decoding images. Source stays immutable.
export function designPixels(src,w,h,kind,category='',id=''){
  if(![1,2,3].includes(kind)||src.length!==w*h*4)throw Error('Invalid pixel design request');
  src=reshape(src,w,h,kind,category,id);
  const dst=new Uint8ClampedArray(src.length);
  const tile=category==='Terrain & paths'||/water|pipe|wall|roof|floor|fence|gate|shore|cliff|door|bridge|deck|stair/i.test(id);
  const seed=seedFor(category+'|'+id);
  const scale=Math.max(1,Math.round(Math.min(w,h)/38));
  const pos=(x,y)=>(y*w+x)*4;
  const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h?pos(x,y):-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=pos(x,y),a=src[i+3];dst[i+3]=a;
    if(!a)continue;
    let r=src[i],g=src[i+1],b=src[i+2];
    const neighbors=[at(x-scale,y),at(x+scale,y),at(x,y-scale),at(x,y+scale)].filter(j=>j>=0);
    const solid=neighbors.filter(j=>src[j+3]>180);
    const opaque=a>180;
    const edge=opaque&&solid.length<neighbors.length;
    const boundary=solid.some(j=>colorDistance(src,i,j)>72);
    const nearBorder=x<scale||y<scale||x>=w-scale||y>=h-scale;
    const safeInterior=opaque&&!edge&&!boundary&&!(tile&&nearBorder)&&solid.length===4;
    const l=luminance(r,g,b);
    const warmth=Math.max(0,(r-b)/255),green=Math.max(0,(g-Math.max(r,b))/255);
    const blue=Math.max(0,(b-r)/255);
    if(kind===1){
      // Flatten tiny isolated color details, preserving the material boundaries.
      if(safeInterior){
        const close=solid.filter(j=>colorDistance(src,i,j)<44);
        if(close.length===4){
          r=(r+close.reduce((v,j)=>v+src[j],0))/5;
          g=(g+close.reduce((v,j)=>v+src[j+1],0))/5;
          b=(b+close.reduce((v,j)=>v+src[j+2],0))/5;
        }
      }
      const shade=(l-128)*.09;
      r=q(r+9+shade+warmth*7,24);g=q(g+4+shade,24);b=q(b-7+shade,24);
      if(edge&&!tile&&l<150){r*=.83;g*=.83;b*=.83;}
    }else if(kind===2){
      // Handcrafted surfaces: subtle grouped grain, brighter sunny highlights and warm earth tones.
      const light=(180-l)*.08;
      r=r+13+warmth*25+light;g=g+9+green*32+light;b=b-20-blue*7+light;
      if(safeInterior&&l>44&&l<222){
        const xx=Math.floor(x/scale),yy=Math.floor(y/scale);
        // Two- or three-pixel clusters, not individual random speckles.
        const cell=hash(Math.floor(xx/3),Math.floor(yy/2),tile?seedFor(category):seed)%23;
        const shade=(cell===3?-20:cell===7||cell===8?16:0);
        const grain=(xx+Math.floor(yy/2)*3)%7===0?shade:0;
        r+=grain;g+=grain;b+=grain*.75;
      }
      if(!tile&&edge&&l>75&&l<220){r-=7;g-=6;b-=5;}
      r=q(r,12);g=q(g,12);b=q(b,12);
    }else{
      // Deliberate contrast at material boundaries creates a more precise beveled treatment.
      const shade=(l-128)*.18;
      r=r-12+shade;g=g+5+shade;b=b+24+shade+blue*22;
      if(opaque&&!nearBorder&&boundary){
        const top=at(x,y-scale),left=at(x-scale,y),bottom=at(x,y+scale),right=at(x+scale,y);
        const lighter=j=>j>=0&&src[j+3]>180&&l-luminance(src[j],src[j+1],src[j+2])>25;
        const highlight=lighter(top)||lighter(left);
        const shadow=lighter(bottom)||lighter(right);
        const delta=highlight?18:shadow?-13:0;
        r+=delta;g+=delta;b+=delta;
      }
      if(!tile&&edge&&l<190){r-=19;g-=15;b-=7;}
      if(safeInterior&&l>100&&l<230&&Math.floor(y/scale)%9===2&&hash(Math.floor(x/scale/4),Math.floor(y/scale/9),seed)%11===0){
        r+=7;g+=10;b+=12;
      }
      r=q(r,16);g=q(g,16);b=q(b,16);
    }
    // Even black/white, flat-color images yield distinct treatments; alpha is identical.
    dst[i]=clamp(r);dst[i+1]=clamp(g);dst[i+2]=clamp(b);
  }
  return dst;
}
async function decode(blob){
  if(typeof createImageBitmap==='function'){
    try {return await createImageBitmap(blob);}catch{/* SVG fallback */}
  }
  const url=URL.createObjectURL(blob);
  try{const img=new Image();img.src=url;await img.decode();return img;}
  finally{URL.revokeObjectURL(url);}
}
const pngBlob=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not render candidate')),'image/png'));
export async function createVariantFrames(blobs,card){
  if(!Array.isArray(blobs)||!blobs.length)throw Error('No source frames');
  const result=[blobs.slice(),[],[],[]];
  const historic=hasHistoricalDesign(card);
  for(const [frameIndex,blob] of blobs.entries()){
    const img=await decode(blob);
    const w=img.width,h=img.height;
    if(!w||!h||w*h>16000000){img.close?.();throw Error('Unsupported source dimensions');}
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,0,0);img.close?.();
    const source=ctx.getImageData(0,0,w,h);
    for(let k=1;k<4;k++){
      if((k===1&&historic)||(k===2&&hasOriginalDesign(card))){
        const record=k===1?HISTORICAL_DESIGNS[card.paths[frameIndex]]:ORIGINAL_DESIGNS[card.paths[frameIndex]];
        // Pinned local repository art; do not silently substitute a different design on errors.
        const response=await fetch(new URL(record.path,import.meta.url),{cache:'force-cache'});
        if(!response.ok)throw Error('Candidate artwork unavailable: '+card.paths[frameIndex]);
        const prior=await response.blob(),oldBytes=new Uint8Array(await prior.arrayBuffer());
        const header=new TextEncoder().encode('blob '+oldBytes.length+'\0');
        const gitBytes=new Uint8Array(header.length+oldBytes.length);
        gitBytes.set(header);gitBytes.set(oldBytes,header.length);
        const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',gitBytes)),b=>b.toString(16).padStart(2,'0')).join('');
        if(sha!==record.sha)throw Error('Candidate artwork revision mismatch');
        const previous=await decode(prior);
        if(previous.width!==record.size[0]||previous.height!==record.size[1]){
          previous.close?.();throw Error('Candidate artwork has unexpected dimensions');
        }
        if(previous.width===w&&previous.height===h)result[k].push(prior);
        else{
          // Thumbnail/PNG fitted to current native footprint. This is a design study,
          // not an approved drop-in replacement; keep aspect ratio and bottom anchor.
          ctx.clearRect(0,0,w,h);
          const factor=Math.min(w/previous.width,h/previous.height);
          const dw=Math.max(1,Math.round(previous.width*factor)),dh=Math.max(1,Math.round(previous.height*factor));
          ctx.drawImage(previous,Math.floor((w-dw)/2),h-dh,dw,dh);
          result[k].push(await pngBlob(c));
        }
        previous.close?.();continue;
      }
      const pixels=designPixels(source.data,w,h,k,card.category,card.id);
      ctx.putImageData(new ImageData(pixels,w,h),0,0);
      result[k].push(await pngBlob(c));
    }
  }
  return result;
}
