import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HoshinoWorld} from './world.mjs';
import {SettlementWorld} from './settlements.mjs';
import {RouteWorld} from './routes.mjs';
const pack=JSON.parse(readFileSync(new URL('./hoshino-world-v1.json',import.meta.url))),before=JSON.stringify(pack),world=new HoshinoWorld(pack),s=new SettlementWorld(world),routes=new RouteWorld(world,s),gear={badges:8,tutorialComplete:true,vegetationCutter:true,hasWaterCritter:true,hasSaddle:true};
let buildings=0,solids=0,doors=0,reachable=0,exits=0;const issues=[];
for(const [id,t] of s.settlements){buildings+=t.buildings.length;for(const [k,b] of t.occupied){const [x,y]=k.split(',').map(Number);assert.equal(s.inspect(id,x,y,gear).ok,false,b.name);solids++}
 const links=s.links.filter(l=>l.local.map===id),start=links[0].local,queue=[start],seen=new Set([start.x+','+start.y]);for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const r=s.step(id,queue[i],dx,dy,gear);if(r.ok){const k=r.position.x+','+r.position.y;if(!seen.has(k)){seen.add(k);queue.push(r.position)}}}
 for(const l of links){assert.ok(seen.has(l.local.x+','+l.local.y),l.name+' '+l.door);exits++}
 for(const o of t.doors){doors++;if(seen.has(o.x+','+o.y))reachable++;else issues.push([t.name,o.destination,o.x,o.y]);}
}
for(const l of s.links){for(const [a,b] of [[l.region,l.local],[l.local,l.region]]){const r=s.transition(a.map,a,gear);assert.equal(r.ok,true,l.name);assert.deepEqual(r.position,{x:b.x,y:b.y});assert.equal(r.map,b.map);if(l.minBadges>0)assert.equal(s.transition(a.map,a,{...gear,badges:l.minBadges-1}).ok,false);if(l.tutorial)assert.equal(s.transition(a.map,a,{...gear,tutorialComplete:false}).ok,false);assert.equal(routes.endpoint(a.map,a),null)}const a=world.worldToAuthored(l.region.map,l.region.x,l.region.y);const t=s.settlements.get(l.local.map);assert.deepEqual([a.x,a.y],[t.anchor.x,t.anchor.y])}
assert.equal(s.settlements.size,14);assert.equal(buildings,109);assert.equal(s.links.length,29);assert.equal(reachable,doors);assert.equal(JSON.stringify(pack),before);console.log(JSON.stringify({settlements:s.settlements.size,buildings,solidFootprintTiles:solids,doors,reachable,exits,portalDirections:s.ends.size,issues},null,2));
