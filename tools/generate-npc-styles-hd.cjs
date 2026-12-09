const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),api=require('../npc-styles-hd.js');
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,crc])}
function png(pixels,w,h){const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;const raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const col=pixels[y][x];if(col){const n=parseInt(col.slice(1),16),i=y*(w*4+1)+1+x*4;raw[i]=n>>16;raw[i+1]=n>>8;raw[i+2]=n;raw[i+3]=255}}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}

const out=path.resolve(__dirname,'../assets/npc-styles-hd');fs.mkdirSync(out,{recursive:true});for(const e of api.catalog)fs.writeFileSync(path.join(out,e.id+'.png'),png(api.sheet(e),160,192));console.log('Generated '+api.catalog.length+' NPC sheets');
