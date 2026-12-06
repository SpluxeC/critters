# Phase B — asset audit
Baseline: 7e503d7a40f3266f9d57726a1a362e805d56ef1c, 2026-12-06. Status: manifest inventory and targeted diagnostic audit complete; exhaustive visual/provenance audit blocked. No asset approved or deleted.
## Scope and evidence
data/map-editor-assets.js lists 1,584 distinct assets (1,564 PNG, 20 SVG): general root 318, outdoor scenery 594, residential furniture 107, trees 3, editor terrain 13, Center 85, Shop 79, Gym 65, animated 92, laboratory 228. See asset-inventory.csv for every manifest entry and provisional family triage. Manifest is not the entire repository: game.js and index.html additionally reference player/NPC sprites, Critter fronts/backs and eight battle scene SVGs. Repository tree enumeration and local clone were unavailable; code search returned no matches. No claim of exhaustive file or visual review. Twelve representative files were fetched; four PNGs displayed for direct inspection (grass, cobblestone, male, closed home); other dimensions read from PNG headers or SVG source. No live browser capture, full image review, provenance verification or runtime tests were performed. Root LICENSE and assets/README.md were not found at baseline; this does not establish that any artwork is unlicensed.
## Verified samples
| Path | Dimensions | Decision |
|---|---|---|
| assets/grass-plain.png | 32x32 | replace bordered tile for production terrain; preserve source |
| assets/cobblestone.png | 32x32 | replace bordered tile with seamless material |
| assets/male.png | 128x128 | provisionally retain original character; verify scale |
| assets/female.png | 128x96 | validate distinct sheet convention |
| assets/npc-researcher.png | 128x128 | verify four-direction frame anchors |
| assets2/interactive-animated/building-doors/family-home-closed.png | 260x216 | replace high-detail illustration-like facade with cohesive pixel art |
| assets2/interactive-animated/building-doors/family-home-open.png | 258x220 | correct frame canvas/anchor consistency |
| assets/outdoor-scenery/outdoor-bamboo-3-059.png | 45x71 | review scale and palette |
| assets/residential-furniture/armchair-front.png | 57x77 | review scale and palette |
| assets/critters/starters/water.png | 96x96 | preserve species identity; verify visual style and rear pair |
| assets/editor-terrain/stairs-north.svg | 32x32 | replace or refine into terrain-integrated directional art |
| assets/battle-scenes/rice-fields.svg | 1280x720 | embedded JPEG; review and replace if incompatible |
## Renderer audit (game.js)
- S=32 runtime grid; 16x16 authoring grid remains proposed, not approved. Preserve runtime collision geometry. Use a consistent integer art-to-world scale.
- HOSHINO_GROUND_ART maps grass/forest/snow/swamp to grass-plain and multiple rock biomes to cliff art. Cached 240px world-aligned procedural surfaces override many mapped assets. hoshinoSurfaceKey aliases yard/grass, stone/road, beach/sand, bridge/wood, door/wood. Preserve shared world sampling and native terrain rasterization but replace noise and gradient boundaries with designed pixel clusters and authored corners/edges. Existing shore, grass, path and water variants are candidates, not approved.
- drawHoshinoGround uses 4px linear-gradient material edges; hoshinoGroundSurface uses translucent random marks. These are concrete departures from the proposed hard-edged pixel grammar. Do not undo seam fixes.
- hoshinoElevationAsset selects directional SVG stairs/cliffs; fallback uses flat procedural shapes. Create terrain-specific connecting cliff faces, corners, stairs and one-way ledge art; visually match collisions.
- hoshinoDoorBase recognizes six facade families: family home, neighbor house, lab, center, shop, Grass Gym. Manifest has 24 frames (four each). Other seven gyms lack this dedicated mapping; add compatible door art for actual entrances, never outdoor boundaries. Normalize all animation frames to shared canvas and threshold anchor; 90ms/frame currently used, verify in play.
- hoshinoFurnitureAsset uses regex name mappings, sometimes generic stand-ins. Keep existing interactive IDs; curate purpose-specific furniture and footprints.
- index.html references eight habitat battle-scene SVGs; only rice-fields source inspected. Audit all backgrounds, UI and Critter front/back pairs separately before replacement.
- Existing code has shared viewport sampling, motion interpolation, depth sorting and nearest-neighbor rendering. Retain these mechanisms; verify actual portrait output. No runtime performance claims.
## Phase C priority
P0: establish one approved candidate palette and logical scale; create seamless grass/dirt/stone/water materials with corner/edge variants, land-only tall grass, shoreline animation, directional cliffs/stairs/ledges; normalize home facade and door frames. P1: curate vegetation, residential and institutional furniture, character anchors and building families; add missing gym doors. P2: habitat battle backgrounds, creature pair review, UI/Index map visual consistency. Keep legacy sources and compatibility; no mass deletion or geography changes. Candidate assets must have provenance, dimensions, anchors, frame metadata, contact sheets and benchmark screenshots before approval.
## Completion gate
Manifest-level triage and representative findings recorded. Remaining: enumerate full repo tree, inspect every image (contact sheets grouped by family), verify provenance and dimensions, identify runtime use for each entry, capture repeat grids and mobile benchmark. Do not mark Phase B fully verified until these are complete. CSV decisions are provisional rules, not individual visual judgments.

## Follow-up
Full tree inventory limitation resolved; see [follow-up](ASSET_AUDIT_FOLLOWUP.md) and [full inventory](full-asset-inventory.csv). Individual review remains pending.
