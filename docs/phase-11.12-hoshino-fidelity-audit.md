# Phase 11.12 — Hoshino source fidelity audit

Audit date: 2026-12-06. Runtime baseline: e3081102696deb48a41fbd5cb0deaee5c33bf106.
Status: audit complete; corrective implementation and visual acceptance remain open (11.13–11.18).

## Authoritative source and preservation contract

Use `data/hoshino-world-design-09.critters.json` as the sole geographic source. Its Git blob is `f067a898232b6352c19f6a71a9206c9b43a0af59`, unchanged since upload commit `3f3d1e3e8edfcd700acb7afec9099b564c4d9bf8`. The existing source validator pins SHA-256 `6ef529d7fc4ac997c3e41a4f79a9a63e6eac825f58505c13dbe31a2fba1745f2`. Do not edit source geography, move locations or replace the map with inferred geography. The source notes distinguish authored regional geography from provisional finer-scale sketches and suggested content; resolve necessary runtime refinements in a separate explicit, reviewable overlay. Do not silently promote such adjustments to source edits.

| Inventory | Count |
| --- | ---: |
| Regional planner size | 200 × 200 cells |
| Runtime scale | 25 × 25 tiles per cell; 5000 × 5000 overall |
| Regional terrain cells | 40,000 |
| Elevation entries | 11,221 |
| Movement restrictions | 16,232 (15,872 water, 341 boundary, 19 land) |
| Progression zones | 21,384 |
| Cutter zone entries | 45 |
| Encounter paint / configurations | 4,435 each |
| Routes | 66 (31 path, 15 wilderness, 7 tunnel, 8 water, 5 bridge) |
| Regional place markers | 40 |
| Regional gates / cave portal links | 21 / 7 |
| Regional NPCs / objects | 51 / 41 |
| Standalone detailed maps | 34 |
| Nested interior maps | 102 |
| Local maps including nested interiors | 136 |
| Local terrain cells | 100,204 |
| Local restrictions / elevation entries | 22,224 / 3,468 |
| Local encounter paint / configurations | 1,758 each |
| Local NPCs / objects / gates | 231 / 786 / 21 |

All 136 detailed map IDs are unique; terrain lengths, coordinate keys, NPC/object/gate positions and building footprints checked in this audit are within their own map bounds. Six regional cave endpoints intentionally share another endpoint's detailed map; they are not missing interiors. Preserve all 40 regional markers, 66 routes, the eight-Gym order, and the three legendary markers: Drakoryn (36,40), Feralune (169,103), Eonolith (157,30), all level 70.

## Findings and remediation register

| ID | Severity | Evidence in current implementation | Required correction / phase |
| --- | --- | --- | --- |
| H01 | Critical | game.js begin handler creates a legacy village save at (17,16). Hoshino initializes only after a qualifying legacy village exit and begins at the first settlement portal. A new adventure never starts in the authored 40×30 home. | 11.13: start at a validated tile in the actual Starting home, connect to its village exterior, and complete lab/starter/rival flow on authored maps before Route 1. |
| H02 | Critical | game.js continue restores Hoshino only if hoshinoPosition already exists. enterHoshino adds a Return to original town button; Escape and leaveHoshino remove the Hoshino position. | 11.13: migrate legacy saves with backup, preserve party/items/story/badges, use explicit safe authored spawn mapping; remove production legacy exit and prevent accidental legacy navigation. |
| H03 | Critical | REGION_MAP_PLACES, atlasDraw, atlasPlayerPoint, indexRegionMap and fastTravelToCenter are legacy OUTDOOR_GRID/TOWN_ROOMS based; the UI literally says THE VALLEY REGION. | 11.14: render Hoshino's actual 200×200 layout, layer route/landmark data and map player coordinates correctly across regional, settlement and interior positions. Discovery and fast travel must use Hoshino IDs and valid destinations, not old areas. |
| H04 | High | hoshino-terrain.js preserves base terrain and restriction values but expands each regional cell as a uniform 25×25 block. Any path/bridge route marks the whole cell as an overlay; renderer fills that whole block as trail or bridge. | 11.15: rasterize a walkable trail/bridge footprint from the authored centerline, retaining base terrain outside it and physically enforcing water boundaries and route access. All source routes have width 1 at planner scale; document game-tile interpretation separately. |
| H05 | High | Terrain cell() overrides authored north-facing stairs at (151,31) and (151,32) to south; heights unchanged. drawHoshino does not depict elevation/restriction layers or oriented stairs/cliffs. Local navigation only rejects cliff cells, without directional height transitions. | 11.15: implement visibly correct elevation, slopes, cliffs, oriented stairs, and local traversal. Record the existing Route 64 two-stair override as a proposed exception, justify against authored geometry, and obtain approval before changing source. |
| H06 | High | Regional runtime does not consume cutterZones (45 cells), route oneWay/width metadata or portalLinks directly; caveSpecs and settlement SPECS are separate hard-coded coordinate tables. Gates and progression zones are partly enforced already. | 11.15: bind authored portal links and explicit route metadata, implement cutter-zone effects and prove no boundary/gate bypass at each progression stage. Current routes are not one-way; support or explicitly reject future one-way data. |
| H07 | High | drawHoshino draws solid-color terrain, sparse hashed scenery, basic doors/gates and fallback geometric buildings; only certain building types and furniture names use existing assets. No full equivalent of legacy art/render layers. | 11.16/11.17: preserve local terrain/footprints/doors, restore rich terrain transitions, elevation art, authentic building/interior assets, collision-safe scenery and depth ordering. No invented layout changes. |
| H08 | High | hoshino-population.js offsets regional NPC positions within their authored cell and shifts objects by (-4,+2) from cell center. Actor fallback can choose a tile without a final passability check; local footprints only include interior-bearing buildings, Gyms and player home. | 11.16: retain authored marker cells and local coordinates, document fine-scale offsets, verify passability and interaction reach, ensure all non-enterable footprints and authored object placements are represented. |
| H09 | High | hoshinoEncounterZone reads encounter paint and progression stage but selects old HOSHINO_LAND_POOLS/HOSHINO_WATER_POOLS and WILD_AREA_BALANCE; it does not read encounterConfig species/levels/weights/rates. | 11.15/11.16: use authored habitat configuration, validate species IDs and levels against catalog, enforce Water Critter + Saddle, verify no encounters on safe terrain. |
| H10 | High | configureHoshinoGyms and configureHoshinoStory mutate parsed runtime blueprint: canonical actor IDs, additional controls, runes, Paragon seal and veteran rival. These are not edits to disk, but layout differences are implicit. | 11.16: separate additions into documented overlays keyed by stable source IDs, verify every added coordinate and preserve existing puzzle/battle logic. |
| H11 | High | hoshinoInteraction skips furniture; the home blueprint labels Critter storage access as furniture. hoshinoStoryObject handles only selected special names; other objects default to notification, and several existing functions still rely on legacy s.area. | 11.13/11.16: explicitly integrate home storage and all authored services, quests, items, resource interactions, optional homestead and story progression. Verify real UI interactions, including rival battle completion even on loss as source specifies. |
| H12 | High | Existing regression tests cover cells, portals and selected story setup; mobile test seeds an already-complete tutorial and injects enterHoshino(), samples three scene types per device. Legacy mobile scenes still dominate the old test. No pixel/layout reference comparison or real Hoshino opening playthrough. | 11.18: add UI-driven fresh-save and migrated-save walkthroughs, visual reference comparisons for region/settlements/interiors, progression gates and all eight Gyms/story/legends, mobile emulation and eventual physical testing. |

## Completion gates by phase

- **11.13:** Fresh adventure opens the authored home; home, village, lab and rival use authored doors/NPCs; Route 1 is blocked until starter + rival battle completion. No normal UI path returns to legacy world. Existing saves migrate without loss or corruption.
- **11.14:** Map is named Hoshino; all authored positions and route geometry match source coordinates. Show the user's position in every map type, support existing discovery behavior, and ensure fast travel never targets legacy IDs or bypasses requirements.
- **11.15:** Compare all 40,000 terrain cells, all restriction/elevation/zone entries and all route/portal geometry; test boundaries with and without mount/cutter/badges, including alternate paths and Route 64/65. Preserve exact source data and document all derived tile geometry.
- **11.16:** Inventory all 136 maps; audit every footprint, door, NPC, interactive object, terrain tile and local layer. Exercise authored gameplay rather than merely displaying objects. Explain and review every additional runtime overlay.
- **11.17:** Reuse approved art; eliminate placeholder terrain/buildings where approved assets exist; track missing assets explicitly. Render visually coherent boundaries, interiors, terrain transitions, day/night effects and depth ordering without moving source coordinates.
- **11.18:** Compare planner and game overview and representative local maps side by side, record screenshots and geometric checks, run full regression and real UI gameplay tests on both mobile emulation profiles. Keep existing performance thresholds. Physical device tests remain deferred by owner; no physical-device claim until performed.

## Limits and decisions

This is a repository/source audit, not pixel-level comparison against a separately opened copy of the original planner or a physical device. The historical upload is verified through the unchanged repository blob and existing checksum contract; the original attachment was not independently re-opened in this chat. No source geography or production gameplay was edited. The audit distinguishes confirmed defects from unverified gameplay paths, and does not declare the region visually accurate or release-ready. Phase 11.11's prior green checks are functional evidence only. The next work is 11.13, followed by the remaining corrections; do not close them until their acceptance criteria pass.
