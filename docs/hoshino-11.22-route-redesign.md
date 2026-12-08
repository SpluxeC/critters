# Hoshino 11.22 — Emerald-inspired route design reference library

Status: 11.22.16 full 66-entry baseline visual review complete; visual corrections committed and regression verified; corrected-build screenshot acceptance pending.
Source: `data/hoshino-world-design-09.critters.json` (v4; 200 × 200 planner cells; 25 game tiles per cell; 66 route records). Design guidance is original to Critters. The external maps remain references, not distributable game assets; do not copy tiles, maps, sprites or other protected artwork into the game.

## Reference library

Catalog: [Emerald GBA maps, BetterVGMaps / Jaromaru](https://vgmaps.de/maps/gba/pokemon-emerald-version). The catalog includes all Routes 101–134 and numerous cave and settlement layouts. The entries below are specific inspection targets, not a claim that every image has already been visually reviewed.

| ID | Reference | Study focus |
|---|---|---|
| E01 | [Route 101](https://vgmaps.de/maps/view?m=23384) | Compact starting route; irregular grass pockets and recognizable forest openings. |
| E02 | [Route 102](https://vgmaps.de/maps/view?m=23385) | Grass patches, pond, trainers, ledges and alternate movement. |
| E03 | [Route 104](https://vgmaps.de/maps/view?m=23387) | Coastal forest boundaries, ledges, paths and bridge approaches. |
| E04 | [Petalburg Woods](https://vgmaps.de/maps/view?m=23481) | Dense forest walls, small clearings, grass pockets and return ledges. |
| E05 | [Route 111](https://vgmaps.de/maps/view?m=23395) | Arid terrain, distinct landforms and cliffs. |
| E06 | [Route 115](https://vgmaps.de/maps/view?m=23399) | Coastal elevation, stairs and cliff-constrained routes. |
| E07 | [Route 119](https://vgmaps.de/maps/view?m=23403) | Long forest route, winding channels, encounter grass and crossings. |
| E08 | [Route 120](https://vgmaps.de/maps/view?m=23404) | Ponds, forest masses, grass shapes and elevated bridge approaches. |
| E09 | [Route 123](https://vgmaps.de/maps/view?m=23407) | Directional ledge chains, forks and grass bypasses. |
| E10 | [Jagged Pass](https://vgmaps.de/maps/view?m=23456) | Terraced slopes and downhill route design. |
| E11 | [Rusturf Tunnel](https://vgmaps.de/maps/view?m=23483) | Cave entrances, enclosed passages and rocks; no encounter grass. |
| E12 | [Sky Pillar exterior](https://vgmaps.de/maps/view?m=23516) | Distinct island landing and sanctuary approach. |

Additional reference images and descriptions:
- [Emerald Route 104 map (Pokébip)](https://www.pokebip.com/pokedex/emeraude/localisations/hoenn/route-104): coastal forest, staggered grass, ledges and paths.
- [Emerald Petalburg Woods (PKMN.NET)](https://pkmn.net/?action=dex&game=13&location=155&page=gamelocation): dense tree walls, open clearings, grass and ledges.
- [Route 120 regional map (Pokébip)](https://www.pokebip.com/pages/jeuxvideo/rse/map_hoenn/map_hoenn.html): reference for mixed water, raised terrain and forest borders (R/S/E map collection).
- [Route 102 design description](https://bulbapedia.bulbagarden.net/wiki/Hoenn_Route_102), [Route 104](https://bulbapedia.bulbagarden.net/wiki/Hoenn_Route_104), [Route 123](https://bulbapedia.bulbagarden.net/wiki/Route_123): corroboration of ledges, grass, path choices.

## Runtime baseline and technical gaps

- `hoshino-terrain.js` expands each planner cell into a 25×25 tile chunk with a uniform five-tile road/bridge footprint; the original biome fills the rest. No irregular tile-resolution encounter mask is present. Every eligible non-overlay land encounter tile inherits its cell's rule.
- `game.js` uses `hoshinoHabitatRule` for both encounter eligibility and `hoshinoTallGrassTile`; preserve this shared source of truth when adding a deterministic mask. Cave interiors must continue to have no tall grass; water encounters remain aquatic.
- Forest tiles are not inherently impassable in the regional terrain rules. The renderer currently adds sparse trees only on tiles rejected by navigation; dense forest borders must be represented by real tile-level collision plus visible tree art, not decoration alone.
- Regional elevation movement accepts only equal heights or an authored staircase one-level change; it does not yet implement a tile-scale one-way ledge. Do not change a whole route's direction flag. Use directed, validated downhill edges while preserving bidirectional required progression.
- `hoshino-world-surface.js` owns the baked continuous connector overlays. These, chart boundaries, cave mouths, existing actor/prop placements, progression zones and settlement/interior links must be protected from any new obstacles or grass.
- The coarse authored planner blueprint stays unchanged; detail overrides must be deterministic, tile-resolution, and share the renderer, encounter and collision sources. Do not randomly reroll geography on reload.

## Required visual and gameplay acceptance

1. Irregular contiguous grass clusters with varied outlines, narrow strips and clear gaps; no full 25×25 carpet or isolated random noise. Mandatory grass only on selected authorized wilderness passages; safe roads must still work.
2. Use dense, nonwalkable forest masses, cliff faces, rock walls or water to shape corridors, forks and dead ends. Preserve biome identity. Natural borders must be visibly blocked and collision must match art.
3. One-way ledges visually distinguish top/bottom; require legal downhill hop and landing, reject uphill approach; preserve a legal return route and never skip a badge gate. Retain authored stairs and heights.
4. No grass on paths, bridges, water, caves, protected interaction cells, or blocked terrain. Keep the existing encounter roster and rates on eligible tiles; assess encounter frequency through playtesting rather than changing tables.
5. Preserve original geography, route IDs, entrances, badge and story restrictions, three level-70 legendary encounters, authored water limits and Water Critter + saddle swimming prerequisites. Walking bridges remain walking bridges.
6. Keep outdoors seamless; doors only for actual interiors/caves. Retain saved coordinates or explicitly migrate invalid legacy positions safely.
7. Preview the opening Routes 1–5 in portrait before scaling design across Hoshino. For every route, capture in-game screenshots, check all authorized entrances/exits, verify blockers and ledges, and record QA results.

## Route-specific baseline and checklist

Counts are unique rasterized planner centerline cells (Bresenham); not game tiles or proposed coverage. For tunnels, counts describe the illustrative surface polyline only, not walkable tunnel terrain. Requirements shown are route fields only; all existing gates, zones, portal-specific requirements and swimming checks still apply. All entries are pending implementation.

| Route | Batch | Type | Biome cells | Encounter cells | Elevation cells | Route requirement | Reference IDs | Required design correction |
|---|---|---|---|---|---|---|---|---|
| Route 1 | A | path | grass 3 | — | — | Starter received and rival battle completed | E01/E02/E04 | Preserve starter/rival gate; short forest-framed path with staggered openings and clear ground. |
| Route 2 | A | wilderness | grass 40 | land 38 | — | — | E01/E02/E04 | Connected irregular grass pockets, wooded barriers, required grass crossing, reversible main route and downhill return option. |
| Route 3 | A | path | grass 39, forest 1 | — | — | — | E01/E02/E04 | Meandering path, forest pockets and route-side clearings; reserve return shortcut only where legal. |
| Route 4 | A | tunnel | grass 12 | — | — | Vegetation cutter learned | E11 | Retain both gated cave mouths; frame rock and vegetation; cave interior rocks and no grass. |
| Route 5 | A | wilderness | forest 7 | land 4 | — | — | E01/E02/E04 | Enclosed woodland with grass openings and hidden-clearing approach; retain Badge 1 access to secret. |
| Route 6 | B | path | grass 34, forest 11 | — | — | Badge 1 | E03/E04/E06 | Forest-framed southern road, bends and side pockets; preserve Badge 1 exit. |
| Route 7 | B | wilderness | forest 41 | land 39 | high 22, stairs 2 | — | E03/E04/E06 | Terraced forest, stairs, grass patches and optional downhill returns. |
| Route 8 | B | water | water 3 | water 3 | high 3 | Water Critter + saddle | E03/E06/E12 | Rocky shores and forest banks; preserve swimming capability and water limits. |
| Route 9 | B | wilderness | forest 20 | land 20 | high 20 | — | E03/E04/E06 | Elevated woodland with encounter clearings and narrow winding passages. |
| Route 10 | B | path | forest 10 | — | high 10 | — | E03/E04/E06 | Reedbank approach with trees, terrace edges and open settlement access. |
| Route 11 | B | path | grass 13, forest 1 | — | — | — | E03/E04/E06 | Forest-to-meadow road with staggered borders and exploration pockets. |
| Route 12 | B | bridge | grass 2, water 1 | water 1 | — | — | E03/E08 | Natural riverbank transition and walking bridge; no dry bypass through water. |
| Route 13 | B | path | grass 21, forest 8 | — | — | — | E03/E04/E06 | Forest corridors and open meadow; return ledges where elevation permits. |
| Route 14 | B | bridge | grass 2, water 1 | water 1 | — | — | E03/E08 | Coastal bridge approach with grass, sand and rocky shoreline. |
| Route 15 | B | path | beach 12, grass 1 | — | — | — | E03/E04/E06 | Mizuhama approach with dunes, coastal shrubs and variable road edges. |
| Route 16 | B | bridge | beach 2, water 1 | water 1 | — | — | E03/E08 | Coastal bridge integrated with the city; preserve crossing. |
| Route 17 | B | bridge | beach 3, water 1 | water 1 | — | — | E03/E08 | Walking pier to Water Gym; no saddle requirement. |
| Route 18 | B | path | forest 13, beach 5, grass 1 | — | — | — | E03/E04/E06 | Coastal-to-forest transition; progressively dense vegetation. |
| Route 19 | B | path | grass 11, beach 8 | — | — | — | E03/E04/E06 | Shoreline bends, rock formations and sheltered grass-side spaces. |
| Route 20 | C | water | water 46 | water 46 | — | Water Critter + saddle | E03/E06/E12 | Preserve Badge 2 crossing and saddle; visually define water boundaries. |
| Route 21 | C | path | grass 28 | — | — | — | E07/E08 | Shore landing with grassy clearings; safe entrance. |
| Route 22 | C | wilderness | forest 17, grass 11 | land 26 | high 3, stairs 2 | — | E07/E08 | Required grass passages, dense trees, raised ground and directional ledges. |
| Route 23 | C | path | swamp 18, grass 15 | — | — | — | E07/E08 | Grass-to-wetland transitions; dry paths framed by reeds, ponds and trees. |
| Route 24 | C | path | swamp 23 | — | — | — | E07/E08 | Swamp approach to Kirisawa; winding dry banks and water barriers. |
| Route 25 | D | wilderness | forest 8 | land 6 | — | Badge 3 | E05/E06/E10 | Forest encounter pockets; preserve Badge 3 gate beyond hidden clearing. |
| Route 26 | D | path | forest 28, rock 14 | — | high 13, stairs 1 | — | E05/E06/E10 | Woodland-to-rock transition, stairs, switchbacks and cliff-lined passages. |
| Route 27 | D | path | rock 22 | — | high 22 | — | E05/E06/E10 | Elevated rocky approach to Ishimine; boulders and legal return ledges. |
| Route 28 | D | path | rock 41 | — | high 40, stairs 1 | Badge 4 | E05/E06/E10 | Mountain path with layered cliffs and viewpoints; preserve Badge 4. |
| Route 29 | D | path | rock 5 | — | high 5 | — | E05/E06/E10 | Rock-framed cave entrance clearing; maintain portal coordinates. |
| Route 30 | D | tunnel | rock 34 | — | high 34 | — | E11 | Underground rock corridors and chambers; no surface tunnel road. |
| Route 31 | D | path | rock 5 | — | high 5 | — | E05/E06/E10 | Narrow mountain approach with cliff and rock borders. |
| Route 32 | D | tunnel | mountain 51, rock 1 | — | high 47, cliff 4, stairs 1 | — | E11 | Cave chambers, elevation and dead ends; preserve underground exits. |
| Route 33 | E | path | mountain 26 | — | high 26 | — | E05/E06/E10 | Mountain switchbacks, cliffs and optional drops. |
| Route 34 | E | path | volcanic 22, mountain 10 | — | high 30, stairs 2 | — | E05/E06/E10 | Volcanic terrain transition, original ash soil and rock clusters; preserve stairs. |
| Route 35 | E | path | mountain 30 | — | high 30 | Badge 5 | E05/E06/E10 | High mountain route; preserve Badge 5 access. |
| Route 36 | E | tunnel | mountain 44, rock 4 | — | high 33, cliff 15 | — | E11 | Underground branching chambers; preserve underground transition. |
| Route 37 | E | path | rock 43 | — | high 39, stairs 2 | — | E05/E06/E10 | Rocky descent with existing stairs, directional drops and shoreline landing. |
| Route 38 | E | water | water 63 | water 63 | — | Water Critter + saddle | E03/E06/E12 | Rocky shores and clear swimming limits. |
| Route 39 | E | path | forest 34 | — | — | — | E05/E06/E10 | Wooded Aonagi approach with bends and side clearings. |
| Route 40 | F | wilderness | forest 50, grass 5 | land 46 | high 33, stairs 6 | — | E07/E08/E10 | Multi-level forest, grass pockets, stairs, ledges and alternate paths. |
| Route 41 | F | tunnel | rock 22, mountain 11 | — | high 27, cliff 6 | — | E11 | Cave corridors with recognizable entrance/exit and no surface shortcut. |
| Route 42 | F | wilderness | mountain 15, snow 13 | land 25 | high 27, stairs 1 | — | E07/E08/E10 | Mountain-to-snow transition; original snowy encounter vegetation where authorized. |
| Route 43 | F | path | snow 37 | — | high 37 | — | E07/E08/E10 | Snowy Yukimine approach with boulders, snowbanks and evergreen edges. |
| Route 44 | F | path | snow 50 | — | high 50 | — | E07/E08/E10 | Elevated snowy terraces and return drops. |
| Route 45 | F | path | grass 19, rice 16, snow 13, rock 11, mountain 6 | — | high 52, stairs 13 | Badge 6 | E07/E08/E10 | Snow-to-rice descent with cliffs, stairs and biome changes; preserve Badge 6. |
| Route 46 | G | path | rice 47, grass 28 | — | high 65, stairs 8 | — | E07/E08/E09 | Terraced rice fields, dry banks, irrigation and winding pedestrian paths. |
| Route 47 | G | water | water 12 | water 12 | — | Badge 6 | E03/E06/E12 | Swimming crossing with distinct landings; keep Badge 6 and saddle. |
| Route 48 | G | water | water 21 | water 21 | — | Badge 6 | E03/E06/E12 | Optional basin swim shortcut; no bypass of gates. |
| Route 49 | G | path | grass 25, rice 24 | — | high 42, stairs 2 | — | E07/E08/E09 | Terraced grass/rice route, stairs and authorized grass pockets. |
| Route 50 | G | path | rice 22, grass 14 | — | high 36 | — | E07/E08/E09 | Elevated farmland around Kazehara with natural paths. |
| Route 51 | G | water | water 57 | water 57 | — | Badge 6 | E03/E06/E12 | Return swimming route; preserve Badge 6 and saddle. |
| Route 52 | G | wilderness | grass 4 | land 2 | — | — | E07/E08/E09 | Small irregular grass patches and cliff-framed cave mouth. |
| Route 53 | G | tunnel | grass 8 | — | high 8 | — | E11 | Underground passages and chambers; no grass or surface road. |
| Route 54 | H | wilderness | rock 8, desert 4 | land 11 | — | Badge 7 | E05/E09/E10 | Rock-to-desert encounter vegetation, boulders and narrow passages; preserve Badge 7. |
| Route 55 | H | path | desert 44 | — | — | — | E05/E09/E10 | Desert corridors, dunes and sandstone features; no new encounter authorization. |
| Ascension Pass | H | path | grass 33, desert 31 | — | high 48, stairs 3 | Badge 8 | E05/E09/E10 | Ascension Pass: final multi-level journey with cliffs, stairs and legal return ledges; preserve Badge 8. |
| Route 57 | I | wilderness | grass 11 | land 10 | — | — | E03/E06/E10/E12 | Optional coastal homestead branch; grass, trees, shoreline and peaceful home clearing. |
| Route 58 | I | water | water 61 | water 61 | — | Water Critter + saddle | E03/E06/E12 | Western shoreline swimming excursion; boundaries and original rocky shores. |
| Route 59 | I | wilderness | rock 4 | land 4 | — | — | E03/E06/E10/E12 | Rocky landing with authorized encounter vegetation and mountain entrance. |
| Route 60 | I | wilderness | forest 26, swamp 15, grass 13, water 2 | land 51, water 2 | high 27, stairs 1 | — | E03/E06/E10/E12 | Wetland sanctuary approach, dry grass pockets and preserved descending stairs; retain channel bridge. |
| Route 61 | I | path | mountain 43 | — | high 34, stairs 9 | — | E03/E06/E10/E12 | Summit ascent with authored stairs and elevation levels; preserve sanctuary. |
| Route 62 | I | wilderness | desert 14 | land 14 | — | — | E03/E06/E10/E12 | Ancient desert spur with dry encounter vegetation and rock formations. |
| Route 63 | I | water | water 28 | water 28 | — | Water Critter + saddle | E03/E06/E12 | Island swimming approach; keep Badge 8 and saddle access. |
| Route 64 | I | wilderness | beach 6 | — | stairs 1 | — | E03/E06/E10/E12 | Island beach landing with no new encounter authorization; preserve cave stairs. |
| Route 65 | I | tunnel | grass 43 | — | high 42, stairs 1 | Badge 8 | E11 | Island cave chambers and sanctuary exit; no surface road or grass. |
| Route 60 channel bridge | I | bridge | grass 2, water 2 | land 2, water 2 | high 4 | Badge 6 | E03/E08 | Preserve Badge 6 walking bridge and water below; connect both banks. |

## Implementation order

- [x] 11.22.1: linked reference catalog, runtime baseline and complete route checklist.
- [x] 11.22.2: deterministic irregular grass masks, shared encounters and visual cues; protected tile rules (implementation committed; CI and portrait visual acceptance pending).
- [x] 11.22.3: original forest/cliff border detail and collision; safe route connections (implementation committed; CI and visual acceptance pending).
- [x] 11.22.4: directional ledges, landing validation and hop animation; protect progression and return paths (implementation committed; visual acceptance and CI pending).
- [x] 11.22.5: Routes 1–5 redesign implemented; regression 440/440 passed. Targeted portrait screenshot workflow added; visual benchmark approval pending.
- [x] 11.22.6: Routes 6–19 terrain pass implemented; three targeted runtime cases passed; full CI and portrait acceptance pending.
- [x] 11.22.7: Routes 20–24 terrain and wetland renderer implemented; three targeted runtime cases passed; full CI and portrait acceptance pending.
- [x] 11.22.8: Routes 25–32 surface terrain and two cave interiors implemented; targeted runtime checks performed; CI and portrait visual acceptance pending.
- [x] 11.22.9: Routes 33–39 implemented; isolated runtime checks passed; full CI and portrait acceptance pending.
- [x] 11.22.10: Routes 40–45 implemented; isolated runtime checks passed; CI and portrait visual acceptance pending.
- [x] 11.22.11: Routes 46–53 implemented; isolated runtime checks passed; CI and portrait visual acceptance pending.
- [x] 11.22.12: Routes 54–56 (Ascension Pass) implemented; isolated runtime checks passed; full CI and portrait acceptance pending.
- [x] 11.22.13: Routes 57–65 and Route 60 channel bridge implemented; three isolated runtime cases passed; full CI and portrait acceptance pending.
- [x] 11.22.14: route seam, ledge, collision, connectivity and save audit implemented; five isolated regression cases passed; full CI and physical acceptance pending.
- [x] 11.22.15: encounter, progression and mobile performance tests implemented; isolated checks passed; expanded browser/CI acceptance pending.
- [ ] 11.22.16: all 66 baseline route entries visually reviewed on both portrait profiles; corrections committed and regression verified; final corrected-build screenshot acceptance pending.

Phase 11.20 remains paused for creator asset decisions. Phase 11.21 evolution and battle controls are not modified here.

## 11.22.2 implementation notes

- `hoshino-terrain.js` generates seeded, asymmetric contiguous grass stamps on a global 12×10 tile lattice, clipped into the existing lazy 25×25 chunks. Patterns are identical across reloads/cache eviction and can continue across chunk seams. No new biome or encounter cells are authored.
- The per-chunk `landGrass` mask excludes overlays, water, restrictions, stairs, cliffs, cutter zones, nonwalkable rock/mountain terrain and a clear 13×13 area around authored regional markers. Baked settlement connector tiles explicitly clear the mask.
- `hoshinoHabitatRule` reads the mask for regional land encounters and `hoshinoTallGrassTile` uses the same classification. Local authored outdoor encounter areas remain intact except protected/nonwalkable tiles; cave encounters and aquatic rules remain separate. Renderer no longer removes grass under moving NPCs solely because of occupancy.
- Existing map geometry, movement collision, route requirements, encounter tables and saved positions are unchanged. Effective encounter exposure is lower on regional land because clearings are safe; rate per eligible grass tile is unchanged. Coverage tuning and route-specific mandatory crossings remain future work.
- Tests: `tests/hoshino-grass-patches.test.mjs` covers stable patterns, cluster shape, cross-chunk continuity, collision/overlay protection, shared classification, actual blueprint and baked connectors. CI and physical/portrait visual acceptance must be checked separately.

## 11.22.3 implementation notes

- The terrain runtime adds deterministic, tapered forest and rock/cliff masses near authored surface routes. A nine-tile-wide cardinal cross and the original path/bridge footprint remain clear in each affected planner cell; obstacle masses occupy corners only. This conservative foundation avoids enclosed pockets and preserves centerline crossings. Route-specific winding corridors and variations are still required in 11.22.5–13.
- Settlement, cave, NPC, patrol, interaction and gate marker cells and their immediate neighbors are reserved. Existing restrictions, cutter cells, stairs, authored cliffs, water routes and bridge cells are untouched; baked connectors explicitly remove the natural-border overlay.
- The same tile-level naturalBorder classification controls collision, ground material and tree/cliff rendering. Solid forest masses use dense original trees; cliff masses render exposed faces instead of separate outlined squares. New blockers have no encounter grass. Authored geography, elevations, encounter tables, badge requirements and map IDs remain unchanged.
- Existing saves on newly blocked tiles can recover to a nearby legal tile within the same planner cell and elevation; the recovery must respect progression, terrain and settlement connector requirements. No new one-way movement is introduced yet.
- New regression suite: `tests/hoshino-natural-borders.test.mjs`. Tests cover deterministic boundaries, clear cardinal corridors, protected terrain, connector clearance, save recovery and shared rendering/encounter classification. Mobile visual acceptance remains pending.

## 11.22.4 implementation notes

- Regional terrain supports deterministic three-tile directional low ledge strips in all four orientations. These are local drops, not changes to authored coarse elevation. Candidate strips reserve clear approach/landing tiles and walk-around ends; original main routes remain bidirectional. Placement is a conservative initial pass, not the final handcrafted route redesign.
- Ordinary walking and NPC movement cannot enter the ledge. Player navigation validates direction, origin, intermediate tile, landing, same planner cell/elevation, terrain, gates, actors, props and entrances before a two-tile hop. Settlement chart and baked connector cells suppress complete strips to prevent partial ledges or shortcuts across progression boundaries.
- Original pixel-art rim and shaded downhill face are oriented to the ledge direction. The player follows a 260 ms minimum hop with an 18 px arc and ground shadow; reduced motion suppresses the arc. Movement and interactions are locked during the hop; walking/encounter events run on landing.
- Legacy saves on newly blocked ledge tiles use the existing same-cell legal-position recovery.
- Added `tests/hoshino-ledges.test.mjs` to exercise all directions, return reachability, blocked landings, protected connectors, save recovery and motion interpolation.
- Future route batches can place/refine ledges to create deliberate return shortcuts. In-game visual inspection and physical device testing remain pending.

## 11.22.5 implementation notes

- Authored route motifs at actual planner coordinates retain the underlying route IDs, authored elevation, entrance links, and progression gates. Route 1 remains encounter-free as authored; Route 2 alternates grass bends, meadow pockets, forest walls, forks and one-way ledges; Route 3 retains its connected road core with varied shoulders and forested stretches.
- Route 4 frames both portals and adds rock partitions only on unoccupied, non-encounter floor corners of the canonical shared cave. Both portals, the optional cache, the wayfinding marker and all 122 authored encounter tiles remain reachable.
- Route 5 adds sheltered woodland motifs and restores its authored land encounters after cutter access. Existing Badge 1 and cutter restrictions remain. Existing protected centers, seam connectors and main route lanes remain clear.
- The motif pass is intentionally conservative about collision: it does not yet guarantee mandatory grass crossings on every wilderness approach or eliminate all off-route wandering. Final route-specific density and visual refinements depend on portrait inspection and the later regional navigation audit.
- `tests/hoshino-opening-routes.test.mjs`: three new regression cases, all passed in the 440/440 suite on commit c79eb9bf0bf88f77c54e050754aa7ac4124f5eef. `tests/mobile-render.mjs` now captures the five real Hoshino route positions in a portrait viewport; screenshots and visual acceptance have not yet been inspected.

## 11.22.6 implementation notes

- Added distinct deterministic route profiles for all 14 southern routes, with forest masses, varied road shoulders, elevated forest/cliff details, coastal rock formations, and irregular authorized encounter patches. The actual authored blueprint and route metadata are unchanged.
- Routes 7 and 9 contain 6,139 and 3,603 land-grass tiles respectively in the raw terrain runtime. Route 7 and Route 13 have 18 directional ledge tiles each. Counts precede any settlement or connector overlays; they are not measurements of encounter frequency or visual density.
- Route 6 retains Badge 1; Route 8 retains Water Critter and saddle access; Routes 12, 14, 16 and 17 retain their original walking bridge footprints. Route 17's protected Gym approach is deliberately not altered. Authored stairs, water restrictions, protected actor/marker cells and settlement connectors remain protected.
- The pass retains the existing cardinal cross in every chunk and does not guarantee mandatory grass crossings or eliminate every off-route path. Dunes and reedbanks use existing native terrain/border art rather than new dedicated sprites; protected approaches remain conservative. Visual composition remains subject to review.
- Added tests/hoshino-southern-routes.test.mjs. All three test bodies passed against fetched runtime and blueprint using an isolated JavaScript harness; the full Node regression suite is not yet confirmed. Added 14 actual regional portrait positions to tests/mobile-render.mjs, including a saddle-equipped Route 8 save, and retained the opening-route captures. Browser screenshots and physical device approval remain pending.

## 11.22.7 implementation notes

- All 46 Route 20 water cells retain their original aquatic encounter rules, Badge 2 progression zone, water boundary restrictions and Water Critter plus saddle requirement. Dry bank detailing is limited to eligible unclaimed neighboring land. Route 21 retains its safe shoreline landing and road with irregular forest-framed clearings.
- Route 22 has 4,299 grass tiles and 15 directional ledge tiles in the raw terrain runtime. Three explicit straight sections (141,127; 136,128; 140,129) have full-width grass bands: opposite seam crossings within those chunks require grass. The regional loop and off-route alternatives remain; no claim is made that every route-wide detour is impossible. Both authored stairs are unchanged.
- Routes 23 and 24 use native swamp art, varied road shoulders, tree masses and 1,082 / 687 blocked pool tiles respectively. Pools render using water material and original pixel reed edges; they are not new aquatic encounter cells and cannot be swum through. Their underlying swamp terrain is retained to support same-cell legacy save recovery. Connectors clear the pool mask like other natural borders.
- Added three cases in tests/hoshino-eastern-routes.test.mjs; all passed in an isolated runtime harness against the actual repository files. Five regional portrait scenes added to tests/mobile-render.mjs; fixture installation moved after title reload to address a prior route-position failure, but browser confirmation is pending. Updated terrain/game script cache tags. Earlier cave comparison failure remains unresolved. Counts describe raw terrain before connector overlays; physical and portrait visual acceptance remain pending.

## 11.22.8 implementation notes

- Route 25 keeps Badge 3 and its original land habitat; Routes 26–29 and 31 use distinct forest, switchback, cliff, viewpoint and cave approach motifs. Route 28 retains Badge 4. Original planner terrain, stairs, route IDs and gates are untouched. All six surface routes retain the original road cores; side shoulders and local drops add optional exploration, not new through-routes.
- Route 27 uses optional path-overlay ledges only on designated rocky return spurs; their approaches and landings remain within the same planner cell and have a walk-around. The general ban on bridge/connector ledges and the original direction/elevation rules remain.
- Route 30 remains a single-entry mine with Badge 3; Route 32 remains a shared two-portal tunnel with Badge 4. Both gain small connected alcoves and rock wall accents, with no removal of former walkable floor or addition of encounter authorization. No surface tunnel road is created. Raw-runtime targeted checks found 655 land-grass tiles, 8,079 cliff-border tiles and nine Route 27 ledge tiles across the six surface routes; existing overlays may suppress some. The two caves gain 8 and 9 floor tiles respectively; all cave floor and portals remained connected in the isolated checks. These are not visual approvals.
- Added mountain-specific tests and eight portrait scenes, refreshed index script cache tags, and retained all previous route captures. Full CI, actual portrait inspection and owner approval remain pending. The previous Hoshino acceptance failure remains unresolved.

## 11.22.9 implementation notes

- Routes 33–35 and 37 retain the authored route cores, elevation, stairs and Badge 5 gate. Distinct high switchbacks, ash ridges, viewpoints, cliff shelves and descent shoulders use existing native art; volcanic cliffs now retain the existing volcanic palette. Optional local ledges on Routes 33 and 37 preserve walk-around returns and use the prior directional-hop constraints.
- Route 36 retains its two Badge 5-gated portals, original habitat and every former walkable tile. Added 14 connected floor tiles and 7 rock accents inside the existing cave, without a surface tunnel road or new encounter authorization.
- Route 38 retains all 63 aquatic route cells, water limits and Water Critter + saddle requirement. Only unclaimed, unprotected dry banks receive extra border detail. Route 39 uses forest masses, bends and side clearings with no new land encounters.
- Isolated checks counted 14499 cliff and 3572 forest border tiles on the six surface routes, 198 dry-bank border tiles, 39 legal directional ledge tiles. Counts precede chart/connector overlays. Added three targeted tests and seven portrait scenes; cache tags refreshed. Full CI, physical device checks, visual inspection and owner approval remain pending. Earlier Hoshino acceptance failure remains unresolved.

## 11.22.10 implementation notes

- Route 40 receives elevated forest borders, encounter pockets and optional drops. Route 42 uses an explicitly bounded nine-tile-wide cardinal trail cross within only its authored mountain wilderness cells; the remaining mountain terrain stays blocked and all existing elevation, restrictions and gates still apply. Cold grass uses the same land habitat mask, with an original pale-green palette. No new encounter authorization.
- Routes 43–44 use snow banks, snow-covered original pixel conifers, cliff borders and optional snow drops. Route 45 preserves Badge 6 and its thirteen authored stairs with terrain-specific shoulder/cliff details across snow, rock, grass and rice. All original surface route cores remain.
- Route 41 keeps both Badge 5 portals and the complete original cave floor and encounter configuration; 11 connected alcove floor tiles and 7 wall rock accents added. No underground route is drawn as a surface road.
- Raw-runtime checks counted 7971 Route 40 and 5450 Route 42 land-grass tiles (including 2931 mountain and 2519 snow tiles), 16963 cliff and 9923 forest border tiles, 45 legal directional ledge tiles. Counts precede settlement/connector overlays. Added six portrait scenes and three regression cases; full CI and actual visual/physical acceptance pending. Earlier Hoshino acceptance failure remains unresolved.

## 11.22.11 implementation notes

- Routes 46, 49 and 50 retain their authored road cores and stairs, with terraced field borders, dry shoulder flares, shallow non-swimmable irrigation pools and original planted rice rows. Route 52 retains its two authored encounter cells, with 190 verge grass tiles outside the protected trainer/sign centers and a protected cave approach. No new encounter authorization.
- Routes 47, 48 and 51 retain all 90 authored water-route cells and swimming requirements. Only unclaimed dry shoreline cells receive bank detail; shared earlier route junction behavior is unchanged.
- Route 53 retains both Badge 6 portals and all original cave floors, actors and encounter metadata. Added 18 connected alcove floors and 6 rock accents; no surface road.
- Isolated runtime checks passed for road cores, stairs, land grass, water gates, cave connectivity and original metadata. Added eight portrait fixtures (including saddle-equipped shoreline scenes) and two regression cases. Full CI and actual portrait/physical acceptance remain pending; earlier Hoshino acceptance failure remains unresolved.

## 11.22.12 implementation notes

- Route 54 retains Badge 7 and the 11 original habitat cells; original dry grass palette and irregular verge patches on rock and desert, with cliff-lined passages and protected interaction centers. Route 55 retains all road cores, no new encounter authorization, with sandstone cliff masses and cosmetic dune ripples.
- Ascension Pass retains Badge 8 and all three authored stairs; winding path shoulders, cliff edges and optional directional drops with walk-around returns. The authored name has a trailing space; matching trims it without changing source data.
- Isolated runtime checks counted 721 rock and 534 desert encounter grass tiles, 13112 cliff border tiles, and 24 legal directional ledge tiles, before connector/chart overlays. Added 7 portrait fixtures and two regression cases. Corrected stale prior grass-renderer regex and alpine baseline overlap test, plus a Route 44 fixture on a Badge 6 connector while testing with Badge 5. Full CI and visual/physical acceptance pending.

## 11.22.13 implementation notes

- Routes 57–60 and 62 now use irregular authorized land grass pockets, varied forest/cliff corners, wetland pools and legal optional drops; Route 59's protected rocky landing retains its original collision and clear approach, with encounter verge patches. The homestead and legendary interactions remain unchanged. Route 61 preserves nine authored mountain stairs with tapered cliff borders and road shoulders.
- Routes 58 and 63 retain all 89 original water-route cells, with dry-bank detail only in unclaimed adjacent cells. Route 60's four channel-bridge cells retain their original masks, including water under the bridge and Badge 6 walking access without saddle. Route 64 preserves its beach landing and stair, with no invented habitat.
- Route 65 keeps its Badge 8 two-way portals, existing cave encounters and interaction metadata; added 18 connected cavefloor alcove tiles and eight rock accents, with no surface road or tall grass.
- Isolated JavaScript checks passed for the new three-case regression suite (using the actual runtime source and equivalent assertions, not a full Node test runner). Counted 12,463 land grass tiles and 75 legal directional ledge tiles across target surface cells before connector/chart overlays. All 11 authored stair cells, 89 swimming cells and four bridge cells retain the prior masks. Nine regional portrait fixtures added; actual screenshot, physical-device, full CI and region-wide acceptance remain pending. Phase 11.22.14 is the next step.

## 11.22.14 implementation notes

- The region-wide audit of 1,638 surface route cells identified 21 blocked cardinal seams where authored stair directions pointed downhill. The runtime derives corrected uphill directions from consecutive rasterized route cells (26 stair cells corrected for display), preserves the original authored elevation metadata and levels, and permits one-level transitions only across actual authored route edges with a stair. Unrelated terrain retains the previous directional restriction; cave polylines never create surface routes. The earlier Route 64 cave-mouth correction remains intact.
- All 1,604 outdoor shared-route seams now permit bidirectional movement with full relevant capabilities; seven further seams overlap settlement charts. All 30 baked connectors support actual navigation round trips and retain requirements. All 13 distinct cave doorways support authorized round trips (14 authored endpoints including the repeated one).
- Checked 145,335 visible route border tiles for collision, 47,993 route grass tiles for mask exclusions, and all 252 visible ledge tiles for correct directional hops, progression gates and an ordinary walking return within their cell. Counts are for the source blueprint plus baked surface overlays; game-specific actors and dynamic events still require production integration checks.
- Verified exact save restoration on 1,635 cells, same-cell natural-border/ledge recovery on 782 cells, and 702 rejected under-badged recovery attempts. Fixed a separate cave-save bypass: a cave position now restores only if at least one of that cave's authored entrances is authorized. All 14 endpoint checks reject unauthorized saves without mutating the navigation position.
- Added five regression cases in tests/hoshino-regional-seams.test.mjs. Ran the actual JavaScript source with equivalent isolated assertions, not the full Node/CI suite. Actual browser screenshots, physical-device testing and end-to-end gameplay remain pending. Next: 11.22.15 encounter, progression and mobile performance tests.

## 11.22.15 implementation notes

- Added six regional regression cases exercising production habitat classification, resolver and weighted selection against 6,193 authored configurations, including 47,993 visible route grass tiles, 183,675 eligible aquatic tiles, 1,609 cavefloor and 149 hidden-forest detail encounter tiles. Original encounter pools and rates retained. All six passed in isolated JavaScript execution of the test bodies; full Node CI pending.
- Verified eight Gym admission thresholds, Paragon Badge 8, all explicit route requirements, three level-70 legendary definitions and history prerequisites, and bounded deterministic terrain cache across 72 sampled route cells. This is not a full gameplay playthrough.
- Previous mobile CI passed six static baseline scenes (approximately 60 draws/s; p95 draw 0.5–1.9ms in Chromium emulation). Expanded performance tests to seven scenes on each iPhone 13 and Pixel 5 profile including dense grass, swimming, cave and safe road, checking live encounter eligibility after save/reload. Existing CI smoke budgets retained. New browser results and physical device performance remain pending.
- Corrected three cross-VM strict equality assertions from 11.22.14 and rebaked the sole changed Akebana City connector (590 to 390 tiles) after the previous stair correction. All 30 connectors remain passable at full progression. Regional visible natural-border count is now 145,350; grass and ledge counts unchanged. No authored blueprint edits. Full CI must verify the updated data and tests.

## 11.22.16 visual acceptance evidence

- Phase 11.22.15 full regression: 473/473 passed on commit 7020d7b32a1517764252476c3e79e6ed4aeb5719. The previous native browser acceptance failed on both mobile profiles because it required original cave terrain byte-for-byte after intentional cave redesign.
- Updated the acceptance check to preserve exact dimensions, footprints and unchanged terrain outside explicitly listed cave edit coordinates; reject protected tile changes and incompatible materials. This is not a relaxation for unrelated maps.
- Added a route-ID keyed fixture pass on both iPhone 13 and Pixel 5 Chromium profiles, using authorized navigation positions and the real Continue flow. All 66 authored entries (including the separate Route 60 channel bridge and seven tunnels) must have nonblank game screenshots and exact fixture restoration. Per-profile JSON manifests record individual capture errors and leave visual review pending. Fixtures are not a full playthrough.
- Selection prioritizes terrain detail, elevation and unique route cells; tunnel views use reachable cavefloor near rock/wall detail. A representative view is not proof of every tile or seam. Visual approval still requires inspecting screenshots for irregular grass silhouettes, natural borders, ledge direction, route identity, seam quality and UI occlusion, recording defects and re-capturing corrections. Do not mark 11.22.16 complete until reviewed.
- No change to production terrain, authored geography, progression or asset selection in this evidence pass.

### Initial in-game visual inspection (11.22.15 artifact)

- Inspected 69 actual portrait screenshots from mobile rendering workflow 48082686549, covering 65 of 66 route records (Ascension Pass and Route 60 channel bridge included; Route 65 cave missing). The full 14-scene iPhone/Pixel performance run passed at approximately 60 draws/s, with p95 CPU draw 0.4–2.2 ms.
- Observed defects: horizontal grass banding in wilderness scenes, very straight and uniform dirt margins, indoor-brick appearance in caves, and full-viewport stair treads at Ascension Pass. Some old cave captures were partially obscured by dialogue. Open-water and bridge views are repetitive; some route centers have no visible shore or forest/cliff edge. These are not final visual approvals.
- Corrected original native-pixel grass root variation, dirt shoulder treatment, cavewall material and regional stair presentation (draw directional treads only where a legal height transition actually occurs). No gameplay, collision, authored geometry, encounter masks or asset selections changed. Cache-busted the game script and added targeted renderer regression tests.
- Outstanding: inspect the new full-route artifact including island cave; confirm stair-edge and grass changes in-game, close remaining art and fixture issues, and record 66 route-level review dispositions. Phase remains open until that evidence exists.

### Full 66-entry baseline visual review — December 8, 2026

Evidence: [acceptance run 321](https://github.com/SpluxeC/critters/actions/runs/48083717740), [artifact 16179276398](https://github.com/SpluxeC/critters/actions/runs/48083717740/artifacts/16179276398), exact code revision `1ee2418b890bdef11ab7d9830c2a6ef8f3264404` (before visual corrections). All 66 entries captured on iPhone 13 and Pixel 5, 132/132 game images, both report statuses pass, no page or asset errors. Inspected the paired game screenshots in six contact sheets, including the previously missing island cave. Native opening, atlas, migration, and terrain fixture assertions also passed. The observations below are the baseline, not a claim of approval of corrected pixels.

| Route entry | Observation on paired portrait evidence | Capture |
|---|---|---|
| Route 1 | Forest-framed starting crossroads; squared dirt shoulders. | 2/2 pass |
| Route 2 | Irregular forest/grass pockets; grass blade rows too regular. | 2/2 pass |
| Route 3 | Forest clearing and broad cross-path; squared shoulders. | 2/2 pass |
| Route 4 | Opening tunnel, chest and rock accents visible; brick-pattern walls and exterior void. | 2/2 pass |
| Route 5 | Forested grass pockets and clear lane; grass banding. | 2/2 pass |
| Route 6 | Forested road corridor; straight shoulder. | 2/2 pass |
| Route 7 | Forest grass and visible ledge; grass banding. | 2/2 pass |
| Route 8 | Swimmer visible; no shoreline in representative viewport. | 2/2 pass |
| Route 9 | High woodland grass and open lane; grass banding. | 2/2 pass |
| Route 10 | Forest corridor and terrace edge; squared dirt margin. | 2/2 pass |
| Route 11 | Forest-lined meadow path; straight margin. | 2/2 pass |
| Route 12 | Bridge deck and bank trees visible; earlier water-crossing capture supplies water context. | 2/2 pass |
| Route 13 | Ledge and forest clearings visible; straight path margin. | 2/2 pass |
| Route 14 | Bridge approach and rocky/grass banks; water context limited on iPhone view. | 2/2 pass |
| Route 15 | Sand path and rocky sides; square road margin. | 2/2 pass |
| Route 16 | Coastal bridge and cliff margins; water context limited on iPhone view. | 2/2 pass |
| Route 17 | Walkable pier on sand; earlier crossing screenshot confirms approach. | 2/2 pass |
| Route 18 | Coastal forest corridor; squared dirt shoulders. | 2/2 pass |
| Route 19 | Meadow and coastal forest; earlier view lacks visible shoreline. | 2/2 pass |
| Route 20 | Swimming shown; open-water viewport lacks shore context. | 2/2 pass |
| Route 21 | Grass landing junction framed by trees; squared margin. | 2/2 pass |
| Route 22 | Dense irregular encounter patches and trees; banded grass. | 2/2 pass |
| Route 23 | Wetland road with visible water/vegetation; right-angle road edge. | 2/2 pass |
| Route 24 | Wetland water, forest and dry corridor visible; squared shoulders. | 2/2 pass |
| Route 25 | Wooded grass openings; grass banding. | 2/2 pass |
| Route 26 | Entire viewport rendered as stairs; elevation-art defect. | 2/2 pass |
| Route 27 | Mountain road, cliffs and rocky props; squared shoulders. | 2/2 pass |
| Route 28 | Entire viewport rendered as stairs; elevation-art defect. | 2/2 pass |
| Route 29 | Cave approach crossroads and rocky margins; squared shoulders. | 2/2 pass |
| Route 30 | Mine corridors and rock accents; brick-pattern walls, exterior void visible. | 2/2 pass |
| Route 31 | Rocky road approach; squared shoulders. | 2/2 pass |
| Route 32 | Ridge tunnel chambers, NPC and rock accents visible; brick-pattern walls. | 2/2 pass |
| Route 33 | High rocky junction and natural cliff margins; squared shoulders. | 2/2 pass |
| Route 34 | Entire viewport rendered as stairs; elevation-art defect. | 2/2 pass |
| Route 35 | Mountain corridor and cliff sides; squared shoulders. | 2/2 pass |
| Route 36 | Ash cave corridor and alcove accents; brick-pattern walls. | 2/2 pass |
| Route 37 | Rocky descending junction; squared shoulders. | 2/2 pass |
| Route 38 | Swimmer shown in open water; no shore in representative viewport. | 2/2 pass |
| Route 39 | Forest road bend; squared shoulders. | 2/2 pass |
| Route 40 | Forest grass and ledge visible; grass banding. | 2/2 pass |
| Route 41 | Glacier tunnel corridor and doorway; brick-pattern walls. | 2/2 pass |
| Route 42 | Snow encounter vegetation and cliffs; grass banding. | 2/2 pass |
| Route 43 | Snow road and pine/cliff boundary; square path margins. | 2/2 pass |
| Route 44 | Snow terrace, ledge and pines; square path margins. | 2/2 pass |
| Route 45 | Entire viewport rendered as stairs; elevation-art defect. | 2/2 pass |
| Route 46 | Rice terrace rows beside a full-length stair texture; elevation-art defect. | 2/2 pass |
| Route 47 | Swimmer shown; distant bank on Pixel view. | 2/2 pass |
| Route 48 | Swimmer shown; no shore in representative viewport. | 2/2 pass |
| Route 49 | Rice terraces beside a full-length stair texture; elevation-art defect. | 2/2 pass |
| Route 50 | Rice rows and broad path with pond margin; square shoulder. | 2/2 pass |
| Route 51 | Swimmer shown in open water; older capture includes bank. | 2/2 pass |
| Route 52 | Meadow, grass fringes and sign; little visible natural border. | 2/2 pass |
| Route 53 | Wind cave alcoves, signs and rock accents visible; brick-pattern walls and exterior void. | 2/2 pass |
| Route 54 | Dry grass patches on rocky ground, cliffs; grass banding. | 2/2 pass |
| Route 55 | Desert route and sandstone borders; squared dirt shoulders. | 2/2 pass |
| Ascension Pass | Ascension Pass sandstone corridor and ledge; earlier stair fixture showed full-screen treads. | 2/2 pass |
| Route 57 | Woodland homestead branch, grass pockets and ledge; grass banding. | 2/2 pass |
| Route 58 | Western swimmer visible; open-water view without shore. | 2/2 pass |
| Route 59 | Rocky landing, sign and grass fringes; earlier capture little border detail. | 2/2 pass |
| Route 60 | Wetland forest, grass and ledge; grass banding. | 2/2 pass |
| Route 61 | Entire viewport rendered as stairs; elevation-art defect. | 2/2 pass |
| Route 62 | Dry grass and sandstone cliffs; grass banding. | 2/2 pass |
| Route 63 | Island swimmer visible; open-water view without shore. | 2/2 pass |
| Route 64 | Entire viewport rendered as stairs; elevation-art defect. | 2/2 pass |
| Route 65 | Island cave alcoves and rock accents visible on both devices; brick-pattern walls and exterior void. | 2/2 pass |
| Route 60 channel bridge | Channel bridge deck, grass banks; water visible at Pixel viewport edge; earlier capture shows water crossing. | 2/2 pass |

The baseline review confirms the stair-carpet defect also affects Routes 26, 28, 34, 45, 46, 49, 61 and 64. The shared regional stair-art correction already committed in `9b2ab4547db4a5aa0c04cecf743b231032420047` applies to all of these; no new route geometry or collision edits are required for this rendering defect. The grass, dirt shoulder and cave material corrections likewise apply region-wide. Representative water scenes do not prove all shoreline art or all route traversals; the earlier shoreline/bridge fixtures supplement them, and creator aesthetic review remains separate from automatic capture checks.

The corrected revision's [regression run 1375](https://github.com/SpluxeC/critters/actions/runs/48085369378) passed 475/475, and [native combat browser QA](https://github.com/SpluxeC/critters/actions/runs/48085369588) passed. The corrected revision's [full visual evidence run 322](https://github.com/SpluxeC/critters/actions/runs/48085369065) and [mobile rendering run 884](https://github.com/SpluxeC/critters/actions/runs/48085369022) have not yet published their results. Final closure requires checking those exact corrected-build artifacts, not substituting the earlier baseline. No physical-device verification is claimed.
