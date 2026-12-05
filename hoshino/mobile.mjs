// Phase 10.19: host-neutral runtime assembly, bounded mobile frame scheduling and stable controls.
import {HoshinoWorld} from './world.mjs';
import {ProgressionWorld} from './progression.mjs';
import {RouteWorld} from './routes.mjs';
import {ChampionshipWorld} from './championship.mjs';
import {WildWorld} from './encounters.mjs';
import {ServiceWorld} from './services.mjs';
import {EnvironmentWorld} from './environment.mjs';
export const MOBILE_LIMITS=Object.freeze({tileCache:32,sourceCache:16,rasterCache:96,width:480,height:640,environmentMs:160,npcMs:250,holdMs:110});
// Build the complete dependency graph before publishing it to a host. A failed load leaves the old session intact.
export function createRuntime(pack){const world=new HoshinoWorld(pack,{tileCache:MOBILE_LIMITS.tileCache,sourceCache:MOBILE_LIMITS.sourceCache}),collision=new ProgressionWorld(world),routes=new RouteWorld(world,collision),npcs=new ChampionshipWorld(world,collision,routes),wild=new WildWorld(world,collision,npcs),services=new ServiceWorld(world,collision,npcs,wild),environment=new EnvironmentWorld(world,routes,collision);return {world,collision,routes,npcs,wild,services,environment}}
export class MobileClock{
 constructor(){this.reset();this.frames=0;this.environmentTicks=0;this.npcTicks=0;this.holdTicks=0}
 reset(now=0){this.lastEnvironment=now;this.lastNPC=now;this.lastHold=now;this.dirty=false}
 invalidate(){this.dirty=true}
 poll(now,{visible=true,environment=false,npc=false,hold=false}={}){if(!visible){this.reset(now);return {environment:false,npc:false,hold:false,draw:false}}const e=environment&&now-this.lastEnvironment>=MOBILE_LIMITS.environmentMs,n=npc&&now-this.lastNPC>=MOBILE_LIMITS.npcMs,h=hold&&now-this.lastHold>=MOBILE_LIMITS.holdMs;if(e){this.lastEnvironment=now;this.environmentTicks++}if(n){this.lastNPC=now;this.npcTicks++}if(h){this.lastHold=now;this.holdTicks++}const draw=this.dirty||e||n||h;this.dirty=false;if(draw)this.frames++;return {environment:e,npc:n,hold:h,draw}}
}
// Preserve focus and selection if the option list did not change; avoid layout churn on ambient frames.
const signatures=new WeakMap();
export function stableOptions(select,items){const sig=JSON.stringify(items);if(signatures.get(select)===sig)return false;const old=select.value,doc=select.ownerDocument;select.replaceChildren(...items.map(([value,label])=>{const o=doc.createElement('option');o.value=value;o.textContent=label;return o}));if(items.some(([v])=>v===old))select.value=old;signatures.set(select,sig);return true}
