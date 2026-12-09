import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
const api=createRequire(import.meta.url)('../tools/generate-player-styles-hd.cjs');
const base=new URL('../assets/player-styles-hd/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',base),'utf8'));
function decode(b){
 assert.deepEqual([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);const w=b.readUInt32BE(16),h=b.readUInt32BE(20);assert.equal(w,384);assert.equal(h,192);assert.deepEqual([...b.subarray(24,29)],[8,6,0,0,0]);
 const parts=[];let p=8;while(p<b.length){const n=b.readUInt32BE(p),type=b.toString('ascii',p+4,p+8);if(type==='IDAT')parts.push(b.subarray(p+8,p+8+n));p+=12+n;}
 return inflateSync(Buffer.concat(parts));
}
test('HD atlas manifest and all 288 production frame slots',()=>{
 assert.equal(manifest.frameWidth,32);assert.equal(manifest.frameHeight,48);assert.equal(manifest.worldScale,1);assert.deepEqual(manifest.footAnchor,{x:16,y:44});assert.deepEqual(manifest.waterAnchor,{x:16,y:42});assert.equal(manifest.styles.length,6);
 for(const [i,style] of manifest.styles.entries()){
 const raw=decode(readFileSync(new URL(style.file,base)));assert.equal(raw.length,192*(384*4+1));
 for(const [row,d] of manifest.directions.entries())for(let col=0;col<12;col++){
  const pixels=api.frame(api.styles[i],d,col);
  const ys=pixels.map((r,y)=>r.some(Boolean)?y:-1).filter(y=>y>=0);assert(ys.length);
  if(col===0)assert(ys.at(-1)-ys[0]+1>=38&&ys.at(-1)-ys[0]+1<=40);
  if(col!==9&&col!==10)assert.equal(ys.at(-1),43);else assert(ys.at(-1)<=41);
  for(let y=0;y<48;y++){const off=(row*48+y)*(384*4+1);assert.equal(raw[off],0);for(let x=0;x<32;x++){const n=pixels[y][x]?parseInt(pixels[y][x].slice(1),16):0,j=off+1+(col*32+x)*4;assert.equal(raw[j],n>>>16);assert.equal(raw[j+1],(n>>>8)&255);assert.equal(raw[j+2],n&255);assert.equal(raw[j+3],pixels[y][x]?255:0);}}
 }
 for(const d of manifest.directions)for(const [a,b] of [[1,3],[5,7],[9,10],[0,11]])assert.notDeepEqual(api.frame(api.styles[i],d,a),api.frame(api.styles[i],d,b));
 }
});
test('HD artwork is not a doubled low-resolution bitmap',()=>{
 for(const s of api.styles){const p=api.frame(s,'down',0);let asymmetric=0;for(let y=0;y<48;y+=2)for(let x=0;x<32;x+=2)if(new Set([p[y][x],p[y][x+1],p[y+1][x],p[y+1][x+1]]).size>1)asymmetric++;assert(asymmetric>40);}
});
