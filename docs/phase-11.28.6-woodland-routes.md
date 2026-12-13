# Phase 11.28.6 — Woodland and grassland route decoration
Date: 2026-12-13. Base 6fe2585fe8fa5899b6d2bc24b6554499750dd82c. Source implementation; live visual review pending.

Routes 2, 3, 5, 6, 7, 9, 10, 11, 13, 18, 22, 25, 26, 39, 40, 57 selected using authored route raster and terrain: opening meadows, southern groves, eastern forest, woodland switchbacks, Aonagi/canopy and optional homestead meadow. Routes 18 and 26 are mixed-biome; only grass/forest tiles are eligible. Route 1 retains the benchmark. Coastal landing/shore, alpine, rocky, volcanic, agricultural, wind and sanctuary routes remain for 11.28.7. Mixed intersections with any unselected route are excluded.

Existing v1 artwork: fern, wildflower grass, flower cluster, moss rock, fallen log, leafy shrub and neutral signboard. No new artwork, drawn decoration or collision. Sparse deterministic six-tile clusters on safe path/forest margins; original artwork replaces eligible exposed forest understory without changing canopy plan. Existing regional signs and containers within scope use matching atlas art when ready, retaining existing state and fallback. Hidden objects remain hidden. No changes to terrain, route IDs, gates, navigation, encounters, player/NPC mechanics, saves or fences. No new solid props on walkable tiles. Runtime guard checks projected lots, entrances, props, actors for solid art, navigation, encounter grass and connector overrides. Authored marker/patrol cells, locked cutter zones, cliffs/stairs, ledges, paths and restrictions are excluded. Flat elevated high terraces are eligible, preserving their existing height tint; authored cutter-route motifs become eligible only after the existing cutter capability check passes.

## Source raster coverage
With cutter unlocked and all badges, 721 unique ground candidates and 25888 unique exposed forest-edge candidates were identified. Counts are eligible ground placements after terrain passability and exposed forest-edge candidates before runtime forest understory selection, projection/occupancy and atlas readiness; shared selected routes may count the same cell. They are not live draw counts.

| Route | Ground candidates | Forest-edge candidates |
| --- | ---: | ---: |
| Route 2 | 57 | 3293 |
| Route 3 | 94 | 2587 |
| Route 5 | 10 | 397 |
| Route 6 | 81 | 2682 |
| Route 7 | 51 | 2703 |
| Route 9 | 24 | 1444 |
| Route 10 | 13 | 226 |
| Route 11 | 40 | 730 |
| Route 13 | 57 | 2176 |
| Route 18 | 40 | 724 |
| Route 22 | 35 | 1634 |
| Route 25 | 0 | 137 |
| Route 26 | 64 | 1916 |
| Route 39 | 86 | 1652 |
| Route 40 | 55 | 3177 |
| Route 57 | 14 | 460 |

## Verification
Parsed updated game and route module; executed focused guard/determinism test. Verified locked cutter exclusion and flat high terrace handling. Scanned actual authored terrain for selected route cells using current boundary and terrain modules; checked ground/edge safety and unchanged serialized blueprint. Actual browser/mobile, runtime draw trace, playthrough and owner visual acceptance remain pending. No new mushroom/stump artwork introduced: current reviewed atlas has no such dedicated frames, and older unapproved art was not promoted. Next: 11.28.7 remaining biome-specific routes.
