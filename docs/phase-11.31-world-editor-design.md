# Phase 11.31 — Critters World Editor (proposed design)

2026-12-14. Owner requested a PC-only map editor; this is a planning specification, not implemented or owner-approved UI. Existing 11.30.9 baseline is 718/718 regression tests passing; full mobile and separate 11.18 acceptance remain pending.

## Owner requirements
- Pan and zoom the entire continuous Hoshino overworld, not isolated route screens.
- Select, place, move and delete one or many assets; edit ground tiles independently.
- Paint onto eligible empty asset footprints without replacing existing assets by default.
- Placed animated assets retain native in-game animations.
- Line tools for seamlessly connected fences, cliffs and ledges.
- Forest boundary painting using selectable constituent production assets.

## Proposed workflow and architecture
Local PC browser editor (localhost only), separate from GitHub Pages player UI; optional desktop packaging later. Reuse native index/game rendering and world data via a shared adapter; inspect actual map construction/derived passes before choosing persistence schema. No duplicate hand-maintained map and no placeholder scenery. 32-unit logical grid, game-native sprite anchors, elevation, depth, collision, terrain transitions, animation definitions and stable IDs. Show entire-world overview and chunked detailed rendering, minimap, pan, zoom, grid, coordinate and location search. Interiors/caves can be separate workspaces. Searchable asset library with approved catalog metadata, categories, previews and native animations. Separate logical layers for terrain, elevation, vegetation, structures, decoration, NPCs, encounter regions, collision, warps and triggers, respecting native world representation.

Tools: single/multi select, rectangle/lasso, select-by-type/area, group move, erase, copy/paste/duplicate, stamp library, brush, eyedropper, fill, terrain replacement, line/polyline, rectangle, elevation brush, explicit replace mode. Default empty-only uses actual multi-tile occupancy and compatible terrain; skip blocked cells and show preview. Collision footprint differs from canopy/roof extents; allow explicit compatible overlays only. Lock/hide/filter layers; protected doors, story objects, entrances, progression and routes. Moves are atomic or reject conflicts; moving linked structures updates dependent doors/warps/yard links, otherwise block. Undo/redo grouped by gesture, autosave local draft and backup, reset/revert, inspect diff before export; no automatic push or public editor deployment.

Native auto-connect: use adjacency/edge topology and existing brown post/white picket kits, corner/end/gate/junction variants; recalculate neighbors after add/move/delete, including chunk and region seams. Separate styles unless an approved transition exists. Cliff heights/facing and ledge jump direction are semantic records, not merely image strips. Derive correct edges, corners and stairs with native navigation; preview and reject unsupported combinations rather than drawing invented art. Extend to supported water, shore, bridge and terrain transitions. Lines support cardinal turns and multiple waypoints; rectangle enclosures. Forest brush selectable native tree/bush/understory variants, weighted seeded density, brush size, irregular edge, safe canopy overlap, path/door exclusions, thinning, decorative vs blocking boundary modes. Boundary mode creates native blocking semantics and checks for gaps without hiding arbitrary invisible walls; don't place into occupied footprints. Presets and repeatable stamps.

Animation: use native timing, frame anchors, selective motion, shadows and environmental/interaction triggers, preview pause/day/night/weather and player test where applicable. Static assets remain static. View toggle for collision, traversal/elevation, warps, encounter and depth. No changes to player saves for editing; separate test session.

Save/export: local drafts distinct from game save; versioned patch against specific source revision; validated deterministic compiler/adapter into native source data, stable IDs, exact no-op roundtrip, review diff and backup, explicit application to working tree. Reject stale/conflicting patches. Do not write main or publish automatically. Validate overlaps, map bounds, door and warp reciprocity, route continuity, forest escape gaps, progression, ledge direction, cliff/stair height, fence connectivity, unreachable required destinations, protected objects and save recovery. Warnings vs blocking errors; click to navigate. Playtest in a separate local session with spawn at cursor and existing gameplay, isolated saves. Benchmark Hinode and Route 1 before broader adoption.

## Proposed implementation sequence (not authorized beyond design)
| Phase | Scope |
| --- | --- |
| 11.31.1 | Native world/asset/schema audit; no-op roundtrip and read-only full world |
| 11.31.2 | PC workspace, zoom/pan, minimap, layer and asset catalog with native animation |
| 11.31.3 | Selection, bulk move/delete, non-destructive asset and terrain painting, undo/redo |
| 11.31.4 | Modular lines, fences/gates, elevation/cliffs/ledges and terrain transitions |
| 11.31.5 | Mixed forest brush, presets, density, thinning and boundary validation |
| 11.31.6 | Linked gameplay objects, collision/warp/encounter overlays and validation |
| 11.31.7 | Local drafts, source-versioned export/diff, isolated playtest |
| 11.31.8 | Hinode/Route 1 benchmark, seam tests, full regression, PC usability/performance and owner review |

No game source changes in this specification. Exact source adapter design, catalog coverage, and full-world performance need audit and testing. Do not mark implementation, visual or owner acceptance complete without evidence.
