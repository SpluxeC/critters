# Phase 11.28.1 — outdoor decoration source audit

Date: 2026-12-13. Source: [ba5b58f](https://github.com/SpluxeC/critters/commit/ba5b58f4d066fe755a4ae0dd50af65bcd0ea8569). Complete source inventory of the outdoor-scenery pack, catalog, explicit game references, native Hoshino renderer paths and authored outdoor anchors. This is not a visual approval or a live render trace.

## Results

| Metric | Count |
| --- | ---: |
| Pack PNG files | 594 |
| Distinct Git blobs | 590 |
| Extra byte-identical paths | 4 |
| Filename families | 49 |
| Editor catalog registered | 594 |
| Animation-registered files | 83 |
| Explicit source references | 39 |
| Referenced and animation-registered | 4 |
| Native conditional/fallback references identified | 4 |
| No explicit reference in audited modules | 555 |
| Prior inventory entries | 594 |
| Historical review with current matching SHA | 0 |
| Current hash matched in two outdoor correction registers | 535 |
| Individual owner approvals verified | Not established |

The 39 explicit references are not live placements. Most are in legacy outdoor routines (drawOutdoorWorld, drawBuildingYards, naturalDecoration, drawSettlementPublicSpace, discovery art). Native Hoshino returns to drawHoshino first. drawUnderstory uses three shrub files conditionally for non-snow omitted forest canopies; hoshinoFurnitureAsset maps one bench file as a fallback but drawHoshinoProp normally draws outdoor benches procedurally first. Neither proves actual visibility. Dynamic references, runtime conditions and future overrides are possible; no explicit reference does not prove absolute non-use.

Editor is disabled in data/published-world.js with empty published patch. Catalog/animation registration is not placement. Browser-local drafts and review votes are not available in Git. Preserve all originals and approved art; duplicate blobs may serve intentional aliases.

## Pack breakdown

| Family | Files | Explicit refs | Animation files | Native conditional/fallback | Exact correction matches |
| --- | ---: | ---: | ---: | ---: | ---: |
| bamboo | 4 | 1 | 4 | 0 | 3 |
| banner | 3 | 0 | 0 | 0 | 3 |
| barrel | 16 | 1 | 0 | 0 | 15 |
| basket | 7 | 1 | 0 | 0 | 6 |
| bench | 14 | 2 | 0 | 1 | 12 |
| bridge | 27 | 1 | 0 | 0 | 26 |
| cart | 10 | 0 | 0 | 0 | 10 |
| cliff | 16 | 0 | 0 | 0 | 16 |
| clothesline | 5 | 1 | 0 | 0 | 4 |
| crate | 13 | 2 | 0 | 0 | 11 |
| deck | 7 | 0 | 0 | 0 | 7 |
| deck-segment | 4 | 0 | 0 | 0 | 4 |
| fence | 16 | 1 | 0 | 0 | 15 |
| fence-gate | 9 | 0 | 0 | 0 | 9 |
| flowers-grass | 29 | 3 | 0 | 0 | 26 |
| foliage | 7 | 0 | 0 | 0 | 7 |
| fountain | 3 | 1 | 2 | 0 | 2 |
| garden-bed | 10 | 2 | 0 | 0 | 8 |
| gate | 10 | 0 | 0 | 0 | 10 |
| grass | 9 | 0 | 0 | 0 | 0 |
| hay | 5 | 0 | 0 | 0 | 5 |
| jar | 4 | 0 | 0 | 0 | 4 |
| lantern | 35 | 0 | 0 | 0 | 35 |
| log | 19 | 1 | 0 | 0 | 18 |
| market-stall | 8 | 1 | 0 | 0 | 7 |
| noticeboard | 10 | 2 | 0 | 0 | 8 |
| path | 14 | 0 | 0 | 0 | 3 |
| path-edge | 2 | 0 | 0 | 0 | 2 |
| path-segment | 12 | 0 | 0 | 0 | 12 |
| planter | 13 | 3 | 0 | 0 | 10 |
| pond | 6 | 0 | 6 | 0 | 6 |
| rock | 38 | 3 | 0 | 0 | 35 |
| sack | 9 | 1 | 0 | 0 | 8 |
| shrine | 3 | 1 | 0 | 0 | 2 |
| shrub | 44 | 3 | 0 | 3 | 41 |
| sign | 3 | 0 | 0 | 0 | 3 |
| signpost | 12 | 1 | 0 | 0 | 11 |
| stairs | 4 | 0 | 0 | 0 | 4 |
| stone-lantern | 4 | 1 | 0 | 0 | 3 |
| stone-wall-gate | 10 | 0 | 0 | 0 | 10 |
| stump | 14 | 1 | 0 | 0 | 13 |
| torii | 3 | 0 | 0 | 0 | 3 |
| tree | 51 | 3 | 51 | 0 | 48 |
| trellis | 3 | 1 | 0 | 0 | 2 |
| trough | 11 | 0 | 9 | 0 | 11 |
| wall | 9 | 0 | 0 | 0 | 9 |
| water-edge | 8 | 0 | 0 | 0 | 8 |
| well | 11 | 0 | 11 | 0 | 11 |
| woodpile | 10 | 1 | 0 | 0 | 9 |

## Native placement audit

hoshinoRenderView gathers projected map places, endpoints, interactive furniture, population props and actors. drawHoshino uses procedural ground details, themed tree art, cliffs, signs, chests and prop mappings. drawHoshinoApprovedGround and drawHoshinoApprovedSolid provide themed terrain. drawHoshinoProp generally renders procedural props before image fallbacks. Native asset integration and purposeful placement are the main opportunity, not architecture redesign.

Counts below are original blueprint non-door interactive anchors (includes hidden/resource/gameplay objects, not every decorative tile); runtime transforms may add or relocate anchors. 66 authored regional routes share the regional map; this is not a live route-by-route visual review.

| Map | Non-door anchors | Original NPCs |
| --- | ---: | ---: |
| Hoshino regional map | 30 | 51 |
| Village | 2 | 4 |
| Town | 3 | 4 |
| Reedbank Village | 3 | 4 |
| Mizuhama City | 7 | 7 |
| Kirisawa Town | 9 | 7 |
| Ishimine City | 9 | 7 |
| Akebana City | 9 | 6 |
| Yukimine City | 4 | 5 |
| Aonagi Town | 3 | 3 |
| Inaho Village | 3 | 3 |
| Kawanami Village | 3 | 2 |
| Kazehara Village | 5 | 5 |
| Kagehara Town | 6 | 4 |
| Takamine City | 6 | 5 |

## Approval and provenance

Historical inventory and correction registers provide prior review notes and exact revision evidence, not owner approval or current visual acceptance. Preserve historical notes even when SHA changed. The approved-assets directory has no individual approval records. Swiping votes are local unless exported/imported. Confirm approval and provenance before promoting new art; keep existing approved architecture and established native artwork. No assets deleted or replaced.

## Reuse candidates for 11.28.2

- Vegetation: shrubs, flower/grass clusters, trees, bamboo and foliage; separate HD encounter grass.
- Borders: fences, fence gates, gates, walls and stone-wall gates; confirm collision.
- Public: benches, lanterns, fountains, signs, noticeboards and planters; adjacent mailbox animations.
- Rural and commercial: crates, barrels, baskets, carts, sacks, clotheslines, gardens, hay, logs, stumps, woodpiles, trellises and stalls.
- Waterfront: bridges, decks, ponds, wells, troughs and water edges; supplemental lily pads and water features.
- Cultural and biome: shrine, torii, stone lanterns, rocks/cliffs, themed kits. Evaluate ferns, fishing nets/anchors/boats, wind equipment, mining/kiln props, snow decor and distinct bicycle racks/mailboxes before producing missing art. These are candidate gaps, not confirmed missing counts.

## Deliverables and validation

- [Per-file inventory](phase-11.28.1-outdoor-assets.csv): 594 paths with SHA, family, duplicate counts, registration, animations, source references, review/correction evidence and approval status.
- [Authored anchors](phase-11.28.1-outdoor-anchors.csv): 102 non-door records across 15 maps with original coordinates and renderer category.
- [Adjacent inventory](phase-11.28.1-adjacent-assets.csv): 461 candidate files from root, themed kits, terrain, tree/HD grass and selected animated folders; includes indoor/structural candidates for screening.

Validation: non-truncated Git tree, unique paths, distinct SHA count, full editor registration, reconciled family totals and exact SHA comparisons. No game code, art, collision or layouts modified. Phase 11.28.1 source inventory complete. Fresh per-image visual inspection, actual draw tracing, approval exports and device QA are outstanding. Next: 11.28.2 gap analysis and placement standards, with owner approval before new art and placement work.
