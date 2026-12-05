// Phase 10.1: deliberately isolated from game.js and its save system.
const MANIFEST = Object.freeze({
  "phase": "10.1",
  "source": "hoshino-world-design-09.critters.json",
  "sha256": "6ef529d7fc4ac997c3e41a4f79a9a63e6eac825f58505c13dbe31a2fba1745f2",
  "bytes": 5508096,
  "baseline": "cb082054d4477c1f89ca738623951dfd5f5487c9",
  "format": "critters-region-blueprint",
  "version": 4,
  "name": "Hoshino",
  "width": 200,
  "height": 200,
  "tileScale": 25,
  "routes": 66,
  "maps": 137,
  "legendary": {
    "legendaryDrakoryn": {
      "x": 36,
      "y": 40,
      "team": "Drakoryn Lv. 70"
    },
    "legendaryEonolith": {
      "x": 157,
      "y": 30,
      "team": "Eonolith Lv. 70"
    },
    "legendaryFeralune": {
      "x": 169,
      "y": 103,
      "team": "Feralune Lv. 70"
    }
  }
});
function inspectBlueprint(p,m){
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 require(p&&p.format===m.format&&p.version===m.version&&p.name===m.name,"Incorrect blueprint format, version or name.");
 require(p.tileScale===m.tileScale,"Unexpected tile scale.");
 const r=p.region;
 require(r&&r.w===m.width&&r.h===m.height,"Unexpected region dimensions.");
 require(Array.isArray(r.routes)&&r.routes.length===m.routes,"Unexpected regional route count.");
 require(p.details&&typeof p.details==="object"&&!Array.isArray(p.details),"Missing detail maps.");
 let maps=0;
 const visit=(map,label,depth=0)=>{
  require(depth<=20,"Unexpected interior nesting: "+label);
  require(map&&Number.isInteger(map.w)&&Number.isInteger(map.h)&&map.w>0&&map.h>0&&map.w<=200&&map.h<=200,"Invalid dimensions: "+label);
  require(Array.isArray(map.terrain)&&map.terrain.length===map.w*map.h&&map.terrain.every(x=>typeof x==="string"),"Invalid terrain: "+label);
  for(const layer of ["routes","places","gates","npcs","interactive"])require(Array.isArray(map[layer]),"Missing "+layer+": "+label);
  maps++;
  for(const place of map.places)if(place.interior)visit(place.interior,label+"/"+place.id,depth+1);
 };
 visit(r,"region");
 for(const [id,map] of Object.entries(p.details))visit(map,id);
 require(maps===m.maps,"Unexpected total map count: "+maps);
 const legends=r.npcs.filter(n=>String(n.type).startsWith("legendary"));
 require(legends.length===Object.keys(m.legendary).length,"Unexpected legendary marker count.");
 for(const [type,expected] of Object.entries(m.legendary)){
  const match=legends.filter(n=>n.type===type);
  require(match.length===1&&match[0].x===expected.x&&match[0].y===expected.y&&match[0].team===expected.team,"Legendary mismatch: "+type);
 }
 return {maps,routes:r.routes.length,regionCells:r.w*r.h,worldTiles:r.w*p.tileScale*r.h*p.tileScale,legendaries:legends.map(n=>({name:n.name,x:n.x,y:n.y,team:n.team}))};
}
async function verifyFile(file){
 if(file.size!==MANIFEST.bytes)throw Error("Wrong file size. Select the exact Phase 9 master JSON.");
 if(!globalThis.crypto?.subtle)throw Error("SHA-256 is unavailable. Open this page over HTTPS or localhost.");
 const bytes=await file.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 if(digest!==MANIFEST.sha256)throw Error("Source checksum mismatch. No data accepted.");
 const project=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
 return {sha256:digest,...inspectBlueprint(project,MANIFEST)};
}
const input=document.getElementById("source"),status=document.getElementById("status");
let generation=0;
input.addEventListener("change",async()=>{
 const current=++generation;status.textContent="";const file=input.files[0];if(!file)return;
 status.textContent="Checking source…";
 try{const result=await verifyFile(file);if(current!==generation)return;status.textContent="Verified Phase 9 master.\n"+JSON.stringify(result,null,2);}
 catch(error){if(current===generation)status.textContent="Rejected: "+error.message;}
});
