/* Phase 11.28.5 — guarded artwork-only settlement placements. */
(function settlementModule(root,plans,propMap){
 'use strict';
 const CARD=[[0,-1],[1,0],[0,1],[-1,0]],key=(x,y)=>x+','+y,ids=new Set(Object.keys(plans)),cache=new WeakMap();
 const terrainAt=(m,x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h?m.terrain[y*m.w+x]:null;
 function allowed(m,x,y,layer){
  if(!m||x<3||y<3||x>=m.w-3||y>=m.h-3)return false;
  const k=key(x,y),t=terrainAt(m,x,y);
  if(m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.restrictions?.[k])return false;
  if((m.places||[]).some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h))return false;
  const reserved=[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]).filter(n=>!root.CRITTERS_NPC_DECOR_SCENES?.exception(n,x,y)),...(m.npcs||[]).flatMap(n=>n.patrol||[])];
  if(reserved.some(o=>Math.abs(o.x-x)+Math.abs(o.y-y)<=2))return false;
  if(layer==='ground')return ['yard','grass','sand'].includes(t);
  if(layer!=='depth'||!['forest','rock'].includes(t))return false;
  return CARD.some(([dx,dy])=>['grass','yard','snow','sand','wood','stone','plaza'].includes(terrainAt(m,x+dx,y+dy)));
 }
 function plan(map,m){const out=new Map();if(!ids.has(map)||!m?.approvedLayout)return out;for(const p of plans[map].placements)if(allowed(m,p.x,p.y,p.layer)&&(!p.style||terrainAt(m,p.x,p.y)==='forest'))out.set(key(p.x,p.y),p);return out;}
 function placement(map,m,x,y){if(!m||!ids.has(map))return null;let record=cache.get(m);if(!record||record.map!==map){record={map,plan:plan(map,m)};cache.set(m,record);}return record.plan.get(key(x,y))||null;}
 function scope(q,m){return ids.has(q?.map)&&!!m?.approvedLayout;}
 function fenceMask(map,m,x,y,ok=()=>true){const p=placement(map,m,x,y);return !p?.style||!ok(x,y)?0:CARD.reduce((a,[dx,dy],i)=>a|(placement(map,m,x+dx,y+dy)?.style===p.style&&ok(x+dx,y+dy)?1<<i:0),0);}
 function prop(o,frame=0,found=false){if(!o||!ids.has(o.sourceMap)||o.type==='hidden')return null;if(o.type==='sign')return 'neutral-signboard';if(o.type==='container')return frame>=2?'chest-open':'chest-closed';if(o.type==='resource')return !found&&o.item==='Bloom Berry'?'crop-ripe':null;return propMap[o.sourceMap]?.[o.id]||null;}
 const api=Object.freeze({scope,allowed,plan,placement,fenceMask,prop,plans,propMap});if(typeof module==='object'&&module.exports)module.exports=api;root.CRITTERS_SETTLEMENT_DECOR=api;
})(typeof globalThis!=='undefined'?globalThis:this,{
  "29076a8a-1935-4865-9855-e466f7af7305": {
    "name": "Komorebi Town",
    "theme": "garden-market",
    "placements": [
      {
        "id": "market-stall",
        "x": 3,
        "y": 14,
        "layer": "depth",
        "anchor": "Market house"
      },
      {
        "id": "stacked-crates",
        "x": 3,
        "y": 15,
        "layer": "depth",
        "anchor": "Market house"
      },
      {
        "id": "produce-basket",
        "x": 3,
        "y": 16,
        "layer": "depth",
        "anchor": "Market house"
      },
      {
        "id": "flower-cluster",
        "x": 5,
        "y": 10,
        "layer": "ground",
        "anchor": "Market house"
      },
      {
        "id": "wildflower-grass",
        "x": 6,
        "y": 10,
        "layer": "ground",
        "anchor": "Market house"
      },
      {
        "id": "fountain",
        "x": 53,
        "y": 32,
        "layer": "depth",
        "anchor": "Botanical garden"
      },
      {
        "id": "stone-flower-planter",
        "x": 53,
        "y": 31,
        "layer": "depth",
        "anchor": "Botanical garden"
      },
      {
        "id": "flower-cluster",
        "x": 46,
        "y": 33,
        "layer": "ground",
        "anchor": "Botanical garden"
      },
      {
        "id": "fern-cluster",
        "x": 47,
        "y": 33,
        "layer": "ground",
        "anchor": "Botanical garden"
      },
      {
        "id": "flower-cluster",
        "x": 48,
        "y": 33,
        "layer": "ground",
        "anchor": "Botanical garden"
      },
      {
        "id": "bicycle-rack",
        "x": 47,
        "y": 3,
        "layer": "depth",
        "anchor": "Townhouse"
      },
      {
        "id": "flower-planter",
        "x": 48,
        "y": 3,
        "layer": "depth",
        "anchor": "Townhouse"
      },
      {
        "id": "flower-cluster",
        "x": 46,
        "y": 4,
        "layer": "ground",
        "anchor": "Townhouse"
      },
      {
        "id": "wildflower-grass",
        "x": 47,
        "y": 4,
        "layer": "ground",
        "anchor": "Townhouse"
      },
      {
        "id": "white-fence",
        "style": "white",
        "x": 38,
        "y": 37,
        "layer": "depth",
        "anchor": "Botanical garden"
      },
      {
        "id": "white-fence",
        "style": "white",
        "x": 39,
        "y": 37,
        "layer": "depth",
        "anchor": "Botanical garden"
      },
      {
        "id": "white-fence",
        "style": "white",
        "x": 40,
        "y": 37,
        "layer": "depth",
        "anchor": "Botanical garden"
      }
    ]
  },
  "86dd4d8e-d8fe-4d06-aa44-2547d549c552": {
    "name": "Mizuhama City",
    "theme": "harbor",
    "placements": [
      {
        "id": "rope-coil",
        "x": 45,
        "y": 18,
        "layer": "ground",
        "anchor": "Harbor office"
      },
      {
        "id": "rowboat",
        "x": 72,
        "y": 41,
        "layer": "depth",
        "anchor": "Ferry worker house"
      },
      {
        "id": "anchor",
        "x": 71,
        "y": 42,
        "layer": "depth",
        "anchor": "Ferry worker house"
      },
      {
        "id": "mooring-post",
        "x": 71,
        "y": 43,
        "layer": "depth",
        "anchor": "Ferry worker house"
      },
      {
        "id": "rope-coil",
        "x": 71,
        "y": 37,
        "layer": "ground",
        "anchor": "Ferry worker house"
      },
      {
        "id": "handcart",
        "x": 5,
        "y": 35,
        "layer": "depth",
        "anchor": "Market residence"
      },
      {
        "id": "flower-cluster",
        "x": 15,
        "y": 32,
        "layer": "ground",
        "anchor": "Market residence"
      }
    ]
  },
  "80d152d3-6b3f-4ed1-af5b-6cb7871f6a15": {
    "name": "Kagehara Town",
    "theme": "memorial",
    "placements": [
      {
        "id": "flower-cluster",
        "x": 23,
        "y": 29,
        "layer": "ground",
        "anchor": "Memorial archive"
      },
      {
        "id": "fern-cluster",
        "x": 23,
        "y": 30,
        "layer": "ground",
        "anchor": "Memorial archive"
      },
      {
        "id": "stone-flower-planter",
        "x": 8,
        "y": 44,
        "layer": "depth",
        "anchor": "Courtyard home"
      },
      {
        "id": "flower-cluster",
        "x": 16,
        "y": 38,
        "layer": "ground",
        "anchor": "Courtyard home"
      },
      {
        "id": "stone-lantern",
        "x": 46,
        "y": 44,
        "layer": "depth",
        "anchor": "Lantern keeper home"
      },
      {
        "id": "woodpile",
        "x": 47,
        "y": 44,
        "layer": "depth",
        "anchor": "Lantern keeper home"
      },
      {
        "id": "wildflower-grass",
        "x": 35,
        "y": 39,
        "layer": "ground",
        "anchor": "Lantern keeper home"
      }
    ]
  },
  "7e3ceebf-05df-429e-b454-045a5ed23e3e": {
    "name": "Kirisawa Town",
    "theme": "wetland",
    "placements": [
      {
        "id": "produce-basket",
        "x": 11,
        "y": 4,
        "layer": "depth",
        "anchor": "Wetland field station"
      },
      {
        "id": "fern-cluster",
        "x": 19,
        "y": 3,
        "layer": "ground",
        "anchor": "Wetland field station"
      },
      {
        "id": "wildflower-grass",
        "x": 19,
        "y": 4,
        "layer": "ground",
        "anchor": "Wetland field station"
      },
      {
        "id": "vegetable-bed",
        "x": 19,
        "y": 41,
        "layer": "depth",
        "anchor": "Herbalist cottage"
      },
      {
        "id": "flower-planter",
        "x": 20,
        "y": 41,
        "layer": "depth",
        "anchor": "Herbalist cottage"
      },
      {
        "id": "flower-cluster",
        "x": 19,
        "y": 39,
        "layer": "ground",
        "anchor": "Herbalist cottage"
      },
      {
        "id": "fern-cluster",
        "x": 20,
        "y": 39,
        "layer": "ground",
        "anchor": "Herbalist cottage"
      },
      {
        "id": "fern-cluster",
        "x": 49,
        "y": 24,
        "layer": "ground",
        "anchor": "Raised garden house"
      },
      {
        "id": "wildflower-grass",
        "x": 50,
        "y": 24,
        "layer": "ground",
        "anchor": "Raised garden house"
      }
    ]
  },
  "56646d5d-5fc1-4863-a1ea-86b03661953b": {
    "name": "Kazehara Village",
    "theme": "wind-garden",
    "placements": [
      {
        "id": "windmill",
        "x": 33,
        "y": 39,
        "layer": "depth",
        "anchor": "Wind observatory"
      },
      {
        "id": "wind-vane",
        "x": 34,
        "y": 39,
        "layer": "depth",
        "anchor": "Wind observatory"
      },
      {
        "id": "wildflower-grass",
        "x": 27,
        "y": 22,
        "layer": "ground",
        "anchor": "Wind observatory"
      },
      {
        "id": "woodpile",
        "x": 5,
        "y": 29,
        "layer": "depth",
        "anchor": "Kite maker home"
      },
      {
        "id": "flower-planter",
        "x": 5,
        "y": 30,
        "layer": "depth",
        "anchor": "Kite maker home"
      },
      {
        "id": "flower-cluster",
        "x": 18,
        "y": 29,
        "layer": "ground",
        "anchor": "Kite maker home"
      },
      {
        "id": "wildflower-grass",
        "x": 18,
        "y": 30,
        "layer": "ground",
        "anchor": "Kite maker home"
      },
      {
        "id": "training-equipment",
        "x": 21,
        "y": 3,
        "layer": "depth",
        "anchor": "Flying Gym"
      },
      {
        "id": "civic-banner",
        "x": 21,
        "y": 4,
        "layer": "depth",
        "anchor": "Flying Gym"
      },
      {
        "id": "flower-cluster",
        "x": 22,
        "y": 3,
        "layer": "ground",
        "anchor": "Flying Gym"
      }
    ]
  },
  "b4e75aa5-d4a1-4b90-b065-807a1ea1209e": {
    "name": "Reedbank Village",
    "theme": "woodland",
    "placements": [
      {
        "id": "woodpile",
        "x": 37,
        "y": 14,
        "layer": "depth",
        "anchor": "Woodworker cottage"
      },
      {
        "id": "fallen-log",
        "x": 36,
        "y": 15,
        "layer": "depth",
        "anchor": "Woodworker cottage"
      },
      {
        "id": "handcart",
        "x": 36,
        "y": 16,
        "layer": "depth",
        "anchor": "Woodworker cottage"
      },
      {
        "id": "fern-cluster",
        "x": 27,
        "y": 7,
        "layer": "ground",
        "anchor": "Woodworker cottage"
      },
      {
        "id": "wildflower-grass",
        "x": 31,
        "y": 8,
        "layer": "ground",
        "anchor": "Woodworker cottage"
      },
      {
        "id": "vegetable-bed",
        "x": 3,
        "y": 20,
        "layer": "depth",
        "anchor": "Orchard cottage"
      },
      {
        "id": "flower-planter",
        "x": 3,
        "y": 21,
        "layer": "depth",
        "anchor": "Orchard cottage"
      },
      {
        "id": "flower-cluster",
        "x": 9,
        "y": 14,
        "layer": "ground",
        "anchor": "Orchard cottage"
      },
      {
        "id": "fern-cluster",
        "x": 10,
        "y": 14,
        "layer": "ground",
        "anchor": "Orchard cottage"
      },
      {
        "id": "stacked-crates",
        "x": 37,
        "y": 23,
        "layer": "depth",
        "anchor": "Trail supply shop"
      },
      {
        "id": "village-well",
        "x": 37,
        "y": 22,
        "layer": "depth",
        "anchor": "Trail supply shop"
      },
      {
        "id": "wildflower-grass",
        "x": 23,
        "y": 23,
        "layer": "ground",
        "anchor": "Trail supply shop"
      }
    ]
  },
  "1ccfcb26-8c0a-41af-8738-1b76077ce233": {
    "name": "Ishimine City",
    "theme": "quarry",
    "placements": [
      {
        "id": "ore-cart",
        "x": 67,
        "y": 18,
        "layer": "depth",
        "anchor": "Quarry survey hall"
      },
      {
        "id": "mineral-outcrop",
        "x": 67,
        "y": 19,
        "layer": "depth",
        "anchor": "Quarry survey hall"
      },
      {
        "id": "stone-blocks",
        "x": 67,
        "y": 20,
        "layer": "depth",
        "anchor": "Quarry survey hall"
      },
      {
        "id": "stonecutting-bench",
        "x": 26,
        "y": 46,
        "layer": "depth",
        "anchor": "Lapidary workshop"
      },
      {
        "id": "stone-blocks",
        "x": 26,
        "y": 47,
        "layer": "depth",
        "anchor": "Lapidary workshop"
      },
      {
        "id": "mineral-outcrop",
        "x": 26,
        "y": 48,
        "layer": "depth",
        "anchor": "Lapidary workshop"
      },
      {
        "id": "stone-flower-planter",
        "x": 43,
        "y": 47,
        "layer": "depth",
        "anchor": "Carver residence"
      },
      {
        "id": "stonecutting-bench",
        "x": 42,
        "y": 47,
        "layer": "depth",
        "anchor": "Carver residence"
      },
      {
        "id": "flower-cluster",
        "x": 43,
        "y": 33,
        "layer": "ground",
        "anchor": "Carver residence"
      }
    ]
  },
  "a9360319-fcb5-4454-a8b7-f291ce58f951": {
    "name": "Yukimine City",
    "theme": "alpine",
    "placements": [
      {
        "id": "snow-woodpile",
        "x": 46,
        "y": 51,
        "layer": "depth",
        "anchor": "Weaver home"
      },
      {
        "id": "snow-shrub",
        "x": 47,
        "y": 51,
        "layer": "depth",
        "anchor": "Weaver home"
      }
    ]
  },
  "ae9d4f83-e181-4cf5-a29a-add4f42aced4": {
    "name": "Inaho Village",
    "theme": "rice-basin",
    "placements": [
      {
        "id": "hay-bales",
        "x": 23,
        "y": 4,
        "layer": "depth",
        "anchor": "Rice cooperative"
      },
      {
        "id": "grain-sacks",
        "x": 23,
        "y": 5,
        "layer": "depth",
        "anchor": "Rice cooperative"
      },
      {
        "id": "handcart",
        "x": 23,
        "y": 3,
        "layer": "depth",
        "anchor": "Rice cooperative"
      },
      {
        "id": "wildflower-grass",
        "x": 30,
        "y": 3,
        "layer": "ground",
        "anchor": "Rice cooperative"
      },
      {
        "id": "produce-basket",
        "x": 4,
        "y": 25,
        "layer": "depth",
        "anchor": "Rice grower home"
      },
      {
        "id": "village-well",
        "x": 5,
        "y": 25,
        "layer": "depth",
        "anchor": "Rice grower home"
      },
      {
        "id": "vegetable-bed",
        "x": 3,
        "y": 25,
        "layer": "depth",
        "anchor": "Rice grower home"
      },
      {
        "id": "flower-cluster",
        "x": 4,
        "y": 17,
        "layer": "ground",
        "anchor": "Rice grower home"
      },
      {
        "id": "wildflower-grass",
        "x": 5,
        "y": 17,
        "layer": "ground",
        "anchor": "Rice grower home"
      },
      {
        "id": "hay-bales",
        "x": 10,
        "y": 3,
        "layer": "depth",
        "anchor": "Mill cottage"
      },
      {
        "id": "wildflower-grass",
        "x": 11,
        "y": 4,
        "layer": "ground",
        "anchor": "Mill cottage"
      }
    ]
  },
  "f0fc34ec-9f6c-4124-84c0-b97826d91927": {
    "name": "Kawanami Village",
    "theme": "canal",
    "placements": [
      {
        "id": "rowboat",
        "x": 4,
        "y": 11,
        "layer": "depth",
        "anchor": "Boatwright cottage"
      },
      {
        "id": "water-barrel",
        "x": 3,
        "y": 14,
        "layer": "depth",
        "anchor": "Boatwright cottage"
      },
      {
        "id": "rope-coil",
        "x": 4,
        "y": 17,
        "layer": "ground",
        "anchor": "Boatwright cottage"
      },
      {
        "id": "rope-coil",
        "x": 20,
        "y": 3,
        "layer": "ground",
        "anchor": "Crossing office"
      },
      {
        "id": "wood-bench",
        "x": 20,
        "y": 26,
        "layer": "depth",
        "anchor": "Canal family home"
      },
      {
        "id": "flower-planter",
        "x": 19,
        "y": 26,
        "layer": "depth",
        "anchor": "Canal family home"
      },
      {
        "id": "flower-cluster",
        "x": 23,
        "y": 17,
        "layer": "ground",
        "anchor": "Canal family home"
      }
    ]
  },
  "9b1db008-8861-4a7d-9300-1f28efe4c09f": {
    "name": "Akebana City",
    "theme": "thermal",
    "placements": [
      {
        "id": "brick-kiln",
        "x": 3,
        "y": 39,
        "layer": "depth",
        "anchor": "Kiln workshop"
      },
      {
        "id": "pottery-display",
        "x": 3,
        "y": 40,
        "layer": "depth",
        "anchor": "Kiln workshop"
      },
      {
        "id": "woodpile",
        "x": 4,
        "y": 41,
        "layer": "depth",
        "anchor": "Kiln workshop"
      },
      {
        "id": "wildflower-grass",
        "x": 45,
        "y": 47,
        "layer": "ground",
        "anchor": "Glassworker home"
      },
      {
        "id": "basalt-planter",
        "x": 19,
        "y": 3,
        "layer": "depth",
        "anchor": "Thermal research station"
      },
      {
        "id": "mineral-outcrop",
        "x": 20,
        "y": 3,
        "layer": "depth",
        "anchor": "Thermal research station"
      }
    ]
  },
  "01f27797-42c4-4f2b-ad2a-34a47240ef8a": {
    "name": "Takamine City",
    "theme": "championship",
    "placements": [
      {
        "id": "training-equipment",
        "x": 18,
        "y": 17,
        "layer": "depth",
        "anchor": "Training pavilion"
      },
      {
        "id": "civic-banner",
        "x": 18,
        "y": 18,
        "layer": "depth",
        "anchor": "Training pavilion"
      },
      {
        "id": "wood-bench",
        "x": 18,
        "y": 19,
        "layer": "depth",
        "anchor": "Training pavilion"
      },
      {
        "id": "civic-banner",
        "x": 29,
        "y": 17,
        "layer": "depth",
        "anchor": "Championship information hall"
      },
      {
        "id": "stone-flower-planter",
        "x": 30,
        "y": 17,
        "layer": "depth",
        "anchor": "Championship information hall"
      },
      {
        "id": "fountain",
        "x": 31,
        "y": 17,
        "layer": "depth",
        "anchor": "Championship information hall"
      },
      {
        "id": "bicycle-rack",
        "x": 59,
        "y": 17,
        "layer": "depth",
        "anchor": "Visitor lodge"
      },
      {
        "id": "wood-bench",
        "x": 59,
        "y": 18,
        "layer": "depth",
        "anchor": "Visitor lodge"
      },
      {
        "id": "stone-flower-planter",
        "x": 59,
        "y": 19,
        "layer": "depth",
        "anchor": "Visitor lodge"
      }
    ]
  },
  "73066aae-5fdb-4f35-ac41-ec8cd5d6dc5e": {
    "name": "Aonagi Town",
    "theme": "lakeside",
    "placements": [
      {
        "id": "wood-bench",
        "x": 5,
        "y": 24,
        "layer": "depth",
        "anchor": "Lake station"
      },
      {
        "id": "stone-flower-planter",
        "x": 5,
        "y": 25,
        "layer": "depth",
        "anchor": "Lake station"
      },
      {
        "id": "fountain",
        "x": 5,
        "y": 26,
        "layer": "depth",
        "anchor": "Lake station"
      },
      {
        "id": "flower-cluster",
        "x": 15,
        "y": 23,
        "layer": "ground",
        "anchor": "Lake station"
      },
      {
        "id": "fern-cluster",
        "x": 16,
        "y": 23,
        "layer": "ground",
        "anchor": "Lake station"
      },
      {
        "id": "water-barrel",
        "x": 12,
        "y": 37,
        "layer": "depth",
        "anchor": "Fisher cottage"
      },
      {
        "id": "wildflower-grass",
        "x": 12,
        "y": 30,
        "layer": "ground",
        "anchor": "Fisher cottage"
      },
      {
        "id": "flower-planter",
        "x": 52,
        "y": 25,
        "layer": "depth",
        "anchor": "Ranger home"
      },
      {
        "id": "woodpile",
        "x": 52,
        "y": 24,
        "layer": "depth",
        "anchor": "Ranger home"
      },
      {
        "id": "flower-cluster",
        "x": 42,
        "y": 32,
        "layer": "ground",
        "anchor": "Ranger home"
      },
      {
        "id": "fern-cluster",
        "x": 42,
        "y": 33,
        "layer": "ground",
        "anchor": "Ranger home"
      },
      {
        "id": "white-fence",
        "style": "white",
        "x": 4,
        "y": 34,
        "layer": "depth",
        "anchor": "Fisher cottage"
      },
      {
        "id": "white-fence",
        "style": "white",
        "x": 4,
        "y": 35,
        "layer": "depth",
        "anchor": "Fisher cottage"
      },
      {
        "id": "white-fence",
        "style": "white",
        "x": 4,
        "y": 36,
        "layer": "depth",
        "anchor": "Fisher cottage"
      }
    ]
  }
},{
  "29076a8a-1935-4865-9855-e466f7af7305": {
    "ambient-scene:hoshino-2b9f9e4a0db4505ba54e": "produce-basket",
    "ambient-scene:hoshino-fdad422cf7085c599808": "flower-planter"
  },
  "86dd4d8e-d8fe-4d06-aa44-2547d549c552": {
    "hoshino-rp3-70acf5b43c4c5b41be29": "wood-bench",
    "hoshino-rp3-372ccb49f00f5ada988b": "noticeboard",
    "ambient-scene:hoshino-rp3-e0a95950a23359a49570": "flower-planter"
  },
  "80d152d3-6b3f-4ed1-af5b-6cb7871f6a15": {
    "hoshino-rp7-dc1b8480623654aca6bf": "stone-lantern",
    "hoshino-rp7-00932a8029d45222b3d9": "stone-lantern",
    "ambient-scene:hoshino-rp7-5224d8a5ecfa57c59818": "stone-lantern"
  },
  "7e3ceebf-05df-429e-b454-045a5ed23e3e": {
    "hoshino-rp4-34c93f88a4ee5bdfaf61": "wood-bench",
    "hoshino-rp4-9344c571dc2959999a97": "wood-bench",
    "hoshino-rp4-ed8102390b3b5435984c": "noticeboard"
  },
  "56646d5d-5fc1-4863-a1ea-86b03661953b": {
    "hoshino-rp6-b5604553ddad5e939a31": "wind-vane",
    "hoshino-rp6-56f67b38148b53bea878": "wood-bench",
    "ambient-scene:hoshino-rp6-118370d53b01580a9dd1": "wood-bench"
  },
  "b4e75aa5-d4a1-4b90-b065-807a1ea1209e": {},
  "1ccfcb26-8c0a-41af-8738-1b76077ce233": {
    "hoshino-rp5-9a6b3c8c5e015eeda5a3": "stone-flower-planter",
    "hoshino-rp5-a33fdce8dcb35a129621": "wood-bench",
    "hoshino-rp5-cfef779588405b908676": "ore-cart",
    "hoshino-rp5-a08c9eee9c295ce28485": "vegetable-bed",
    "ambient-scene:hoshino-rp5-1f129664880e5266958d": "stone-flower-planter"
  },
  "a9360319-fcb5-4454-a8b7-f291ce58f951": {
    "hoshino-rp6-3e4429bc98085c9b92d5": "snow-bench",
    "ambient-scene:hoshino-rp6-28b09f19509b5697ad95": "noticeboard",
    "ambient-scene:hoshino-rp6-8bc1822db8e85f1aace6": "produce-basket"
  },
  "ae9d4f83-e181-4cf5-a29a-add4f42aced4": {
    "hoshino-rp6-72e10ecd79f65bee8328": "produce-basket"
  },
  "f0fc34ec-9f6c-4124-84c0-b97826d91927": {
    "hoshino-rp6-12f2bee39d5c52bf9403": "mooring-post"
  },
  "9b1db008-8861-4a7d-9300-1f28efe4c09f": {
    "hoshino-rp5-ec7d91addf465930a950": "glass-sculpture",
    "hoshino-rp5-65d221e69e6b56d39757": "basalt-planter",
    "hoshino-rp5-93e24851952a5835afc9": "brick-kiln",
    "ambient-scene:hoshino-rp5-caf4acd90a3458e6b392": "brick-kiln",
    "ambient-scene:hoshino-rp5-1ef942d920d95fc0b18f": "neutral-signboard",
    "ambient-scene:hoshino-rp5-c2effea550555da6b8bf": "glass-sculpture"
  },
  "01f27797-42c4-4f2b-ad2a-34a47240ef8a": {
    "hoshino-rp7-9d168d928ffa581a9faa": "wood-bench",
    "hoshino-rp7-d4256e07ac8958879093": "wood-bench"
  },
  "73066aae-5fdb-4f35-ac41-ec8cd5d6dc5e": {
    "hoshino-rp6-49d0ad3f71215cfd825f": "wood-bench",
    "ambient-scene:hoshino-rp6-2302f9fd6fc75652837d": "produce-basket"
  }
});
