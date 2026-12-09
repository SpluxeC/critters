/* 11.27.2: reusable boundary-design contract. No automatic terrain mutation. */
(function(root){
'use strict';
const WIDTHS=Object.freeze({main:[3,6],narrow:[2,3],clearing:[8,15]});
const MATERIALS=Object.freeze({grass:'forest',forest:'forest',rice:'forest',snow:'cliff',mountain:'cliff',rock:'cliff',volcanic:'cliff',desert:'cliff',beach:'cliff',swamp:'pond',water:'reef'});
const PROTECTED=['connector','entrance','gate','patrol','actor','prop','spawn','story','stairs','ledgeLanding','bridge','mainCorridor','requiredHabitat','authoredRestriction','cutter','returnPath'];
function boundaryMaterial(biome){return MATERIALS[biome]||null;}
function mayPlace(tile={},flags={}){
 if(!boundaryMaterial(tile.terrain)||tile.overlay||tile.bridge||tile.connectorIds?.length||tile.ledgeDirection||tile.restriction||tile.cutter||['stairs','cliff'].includes(tile.elevationKind))return false;
 return !PROTECTED.some(k=>flags[k]);
}
function validWidth(kind,width){const range=WIDTHS[kind];return !!range&&Number.isInteger(width)&&width>=range[0]&&width<=range[1];}
// A seam is valid only if both charts agree about the same world-space edge.
// A blocked edge requires matching visible obstacle evidence on at least one side.
function seamIssue(a,b){
 if(!a||!b)return 'missing-edge';
 if(!!a.open!==!!b.open)return 'asymmetric-seam';
 if(!a.open&&!a.visibleBoundary&&!b.visibleBoundary)return 'invisible-boundary';
 return null;
}
// Review a proposed local mask against the protected cells and required links.
// This is a design-time check, not a replacement for navigation or story gates.
function reviewMask({width,height,blocked,protectedCells=[],connections=[]}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||blocked.length!==width*height)throw Error('Invalid boundary mask');
 const inside=p=>Number.isInteger(p?.x)&&Number.isInteger(p?.y)&&p.x>=0&&p.y>=0&&p.x<width&&p.y<height;
 const index=p=>p.y*width+p.x,open=p=>inside(p)&&!blocked[index(p)];
 const issues=[];
 for(const p of protectedCells)if(!open(p))issues.push({kind:'protected-cell-blocked',point:p});
 for(const [from,to] of connections){
  if(!open(from)||!open(to)){issues.push({kind:'connection-end-blocked',from,to});continue;}
  const seen=new Uint8Array(width*height),queue=[from];seen[index(from)]=1;
  for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const q={x:p.x+dx,y:p.y+dy};if(open(q)&&!seen[index(q)]){seen[index(q)]=1;queue.push(q);}}}
  if(!seen[index(to)])issues.push({kind:'connection-severed',from,to});
 }
 return issues;
}
const api=Object.freeze({WIDTHS,MATERIALS,PROTECTED:Object.freeze(PROTECTED),boundaryMaterial,mayPlace,validWidth,seamIssue,reviewMask});
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_BOUNDARY_STANDARDS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
