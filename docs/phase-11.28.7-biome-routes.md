# Phase 11.28.7 — Remaining biome-specific routes
Date: 2026-12-13. Base 7efc836f947bea62642015a1b0a0f7a94eae1f98. Source implementation; live visual approval pending.

44 surface route profiles, including mixed-biome portions of Routes 18/26, bridge approaches and water routes. Route 1 and the preceding woodland scope take precedence; tunnel interiors and approved local settlements are unchanged. Use actual tile terrain to select palette. All art uses existing original 11.28.3 atlas crop definitions; no new procedural decoration silhouettes.

- Coast: low shore debris and flowers on dry margins; bridge deck and water remain clear.
- Wetland: ferns on safe banks; cattails and lilies only on already blocked pond/forest edges, never open swim water or encounter grass.
- Alpine: snow shrubs and boulders on existing blocked cold edges, not walking snow or stair treads. Green transitions use ordinary greenery; Route 61 summit is treated as bare rock.
- Quarry/thermal: sparse mineral and masonry clusters on blocked rocky shoulders; cliff rendering remains beneath any accent.
- Agriculture/wind: wildflowers on grass verges and open wind clearing corners, sparse hay and sacks on blocked margins; existing rice terrain and planted rows retained, no new crop states or interactions.
- Arid: sparse masonry on blocked shoulders; no lush plants on sand. No dedicated matching dry shrub/cactus/dune-debris sprite in current atlas, so these are deferred rather than promoting unreviewed legacy artwork. Open sand keeps existing ground material.
- Existing regional signs/containers use neutral art and state-aware chest frames where available. No new mechanics. No water/reef overlays on navigable water, no bridge deck clutter; existing structural reef, canopy, cliffs, rice rows, paths and weather remain unchanged.

Source guard uses woodland safety checks, existing navigation, projected lot/prop/entrance/actor checks for solid art, habitat masks, adjacency, flat height and bridge clearance. Optional artwork omitted if unavailable; legacy structural/fallback visuals retained where necessary. No new solid collision or map data changes. No approved fence changes.

## Source raster audit
343 unique eligible ground cells and 14059 blocked decoration candidates after terrain passability and forest understory selection. These are not live draws; projection/occupancy, capability state, asset readiness and chart overrides may reduce them. Open water and bridge-only sections can correctly have zero candidates. Shared route membership may duplicate row counts.

| Route | Ground candidates | Blocked candidates |
| --- | ---: | ---: |
| Route 8 | 0 | 0 |
| Route 12 | 6 | 32 |
| Route 14 | 1 | 0 |
| Route 15 | 7 | 85 |
| Route 16 | 2 | 2 |
| Route 17 | 0 | 0 |
| Route 18 | 8 | 36 |
| Route 19 | 23 | 458 |
| Route 20 | 0 | 0 |
| Route 21 | 36 | 978 |
| Route 23 | 30 | 1297 |
| Route 24 | 13 | 294 |
| Route 26 | 0 | 156 |
| Route 27 | 0 | 478 |
| Route 28 | 0 | 522 |
| Route 29 | 0 | 90 |
| Route 31 | 0 | 95 |
| Route 33 | 0 | 459 |
| Route 34 | 0 | 374 |
| Route 35 | 0 | 422 |
| Route 37 | 0 | 576 |
| Route 38 | 0 | 0 |
| Route 42 | 0 | 186 |
| Route 43 | 0 | 295 |
| Route 44 | 0 | 558 |
| Route 45 | 20 | 1050 |
| Route 46 | 30 | 1294 |
| Route 47 | 0 | 0 |
| Route 48 | 0 | 0 |
| Route 49 | 33 | 1381 |
| Route 50 | 7 | 324 |
| Route 51 | 0 | 0 |
| Route 52 | 5 | 0 |
| Route 54 | 0 | 29 |
| Route 55 | 0 | 221 |
| Ascension Pass | 41 | 840 |
| Route 58 | 0 | 0 |
| Route 59 | 0 | 0 |
| Route 60 | 77 | 1403 |
| Route 61 | 0 | 262 |
| Route 62 | 0 | 51 |
| Route 63 | 0 | 0 |
| Route 64 | 5 | 16 |
| Route 60 channel bridge | 0 | 0 |

## Verification
Parsed game and module; ran focused biome and previous woodland guard tests. Scanned authored terrain using existing boundary, terrain and forest selection modules, checked atlas IDs, passability and unchanged serialized blueprint. Mock-canvas draw bounds passed for 18 selected sprite IDs including sign and both chest states. No browser/device screenshot, CI or owner acceptance claimed. No new artwork generated. Next: 11.28.8 selective environmental decoration animations.
