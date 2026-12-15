'use strict';
// Local checkout launcher. No installation, source edits, save writes or public binding.
const fs=require('node:fs/promises'),path=require('node:path'),{spawn}=require('node:child_process');
const {createServer,baseline,instrumentGame,instrumentIndex}=require('./server.cjs');
const root=path.resolve(__dirname,'../..'),port=4179,url='http://127.0.0.1:'+port+'/';
async function preflight(){
 if(Number(process.versions.node.split('.')[0])<22)throw Error('Install Node.js 22 or newer and reopen this terminal.');
 const [game,index,bridge]=await Promise.all(['game.js','index.html','tools/world-editor/runtime-bridge.js'].map(f=>fs.readFile(path.join(root,f),'utf8')));
 try{instrumentGame(game,bridge);instrumentIndex(index)}catch(e){throw Error('Native source preflight failed. Use an up-to-date Git checkout with original LF line endings; do not rewrite local edits. '+e.message)}
 const b=await baseline(root);
 if(!b.byteExact)throw Error('Native source roundtrip failed.');
 return b;
}
async function main(args=process.argv.slice(2)){
 if(args.some(a=>!['--check','--no-open'].includes(a)))throw Error('Usage: node tools/world-editor/launch.cjs [--check | --no-open]');
 const b=await preflight();
 console.log('Preflight OK: '+b.region.w*b.region.scale+' × '+b.region.h*b.region.scale+' native tiles; '+b.details+' detail maps; revision '+b.revision.slice(0,12));
 if(args.includes('--check'))return;
 const server=createServer(root,port);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)}).catch(e=>{throw Error(e.code==='EADDRINUSE'?'Port 4179 is already occupied. Close the existing editor or other process; the fixed address preserves access to browser drafts.':e.message)});
 console.log('Critters World Editor ready: '+url);
 console.log('Keep this terminal open. Ctrl+C stops the local server. Export draft backups before updating the checkout.');
 if(process.platform==='win32'&&!args.includes('--no-open')){
  // Fixed URL, no user-controlled shell arguments.
  const child=spawn('cmd.exe',['/d','/c','start','',url],{stdio:'ignore',windowsHide:true});
  child.on('error',()=>console.log('Open the printed URL manually in Edge or Chrome.'));
  child.on('exit',code=>{if(code!==0)console.log('Open the printed URL manually in Edge or Chrome.')});
 }
 const stop=()=>{server.close(()=>process.exit(0));server.closeAllConnections?.()};
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
if(require.main===module)main().catch(e=>{console.error('World Editor: '+e.message);process.exitCode=1});
module.exports={preflight,main};
