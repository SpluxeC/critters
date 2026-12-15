'use strict';
// Test the actual Pages subdirectory, without loopback virtual editor endpoints.
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),{safeFile}=require('./server.cjs');
const root=path.resolve(__dirname,'../..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav'};
module.exports=()=>http.createServer(async(req,res)=>{
 if(req.method!=='GET'){res.writeHead(405);return res.end()}
 try{
  const u=new URL(req.url,'http://127.0.0.1');if(!u.pathname.startsWith('/critters/'))throw Error('Outside project prefix');
  let name=u.pathname.slice('/critters'.length);if(name.endsWith('/'))name+='index.html';
  const p=await safeFile(root,name);res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(await fs.readFile(p));
 }catch{res.writeHead(404);res.end('Not found')}
});
