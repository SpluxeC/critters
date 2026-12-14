# Phase 11.29.3 — Hinode Village landscaping benchmark

Source implementation and transformed-map checks complete; actual browser screenshots and visual approval pending. Production implementation: [f1d4dcf](https://github.com/SpluxeC/critters/commit/f1d4dcf91266d059621429eb4f97d2a2ed8aaa07). Existing approved option C map, roads, buildings, gates, NPCs and nine residential fence cells unchanged. Only Hinode receives this landscaping layer. Existing original atlas art; no new artwork or interactions. Activation requires all required source atlases plus existing fence atlas readiness. Ground flowers/ferns stay walkable; solid props share navigation and depth records and same-map recovery. Prior decoration and Route 1 retained.

## Actual accepted source placements

- Player home: mailbox (13,10), flowers (14,10; 15,10; 16,9), shrub (6,8); existing white fence.
- Neighbor cottage: bench (7,17), flowers (8,17; 9,17; 15,15); open yard.
- Garden cottage: vegetable beds (26,22; 27,22), water barrel (30,28); existing brown fence.
- Riverside cottage: ferns (34,24; 34,25; 41,26), woodpile (42,26); open yard.
- Orchard Green: benches (35,14; 39,19), shrubs (32,19; 38,14), flowers (31,14; 32,14; 36,14; 37,14; 33,19; 34,19; 40,19).
- Research laboratory: noticeboard (27,8), planter (40,8).

29 placements (13 solid, 16 walkable). Orchard Green retains its clear center; new art is on its north/south edges. No deferred candidates in transformed source.

## Verification

Executed actual authored data, approved transforms, threshold alignment, refined boundaries, NPC scenes and yard planner. 4,692 tile/profile comparisons and 39 legal old-save recoveries; all previously connected doors and seams retained in three profiles. No source-map changes except the landscaping record, no other settlement activated. Production scripts parsed. New dedicated source tests and six per-device exact-draw capture fixtures included; CI and actual screenshot inspection remain pending for this change. Earlier broader regression and Route 30 mobile issues remain open. Do not treat source tests as owner visual acceptance.

Next: 11.29.4 Komorebi Town and Reedbank Village, after reviewing Hinode benchmark evidence.

## Owner feedback and composition correction

The first pass did not make yards and public space visually legible. It is superseded by the composition revision: connected corner fence shapes for the player house and kitchen garden, actual ground-material planning for Orchard Green and crop rows, a village well as the park focal point, benches on the pedestrian route, grouped plantings, and lab planters by its frontage. Superseded scattered village sprites are hidden only while the new composition is active; original NPC scene anchors are retained. Original atlas props and the existing seamless terrain renderer are reused. No new artwork, building relocation, road-network relocation or story changes. The first implementation's 29 placements and nine fence cells are historical, not revised totals. New screenshot acceptance and owner review are still pending. The intended 11-piece white fence was rejected by the safety planner; a 10-piece L-shaped alternative was accepted during source evaluation, with the shrub relocated to avoid obstructing the narrow side of the home. The prior dedicated decoration workflow passed for the initial design only, not the revision.

Final source revision [75c1f72](https://github.com/SpluxeC/critters/commit/75c1f7276bb2b219ecf1831fa40204acf294c4eb): 55 accepted props (20 solid, 35 walkable), 24 ground-material cells, 16 fence cells (10 white, 6 brown). Two of 26 old benchmark records retained for existing NPC scenes; the others are superseded (including seven already inactive legacy fence cells). The relocated shrub at (16,6) was still unsafe and is deferred. Executed 4,692 local tile/profile comparisons and 108 legal same-map recoveries against the final source; all previously connected doors and seams remained connected, both corner masks verified, asset-unready fallback passed. No claim of live visual approval. Keep Phase 11.29.4 on hold until the revised benchmark is reviewed.

## Third revision: facade collision and spatial composition

Owner reports landscaping still does not read naturally and collision exceeds the visible buildings. Approved-settlement runtime now decodes the existing facade images before navigation initialization and samples the exact facade draw (including socket remap, excluding decorative shadow) to open connected transparent edge tiles. The original lot remains a decoration reservation; terrain, elevation, gates, actors, solid props and door endpoints remain independent blockers. Missing art or failed alpha reads preserve conservative collision. This remains tile-resolution collision, not arbitrary pixel movement.

Hinode uses a connected 5-by-4 plaza around a centered well, an approach path, planted margins, sitting terrace, garden rows and service pads, and separate laboratory frontage paving. Existing approved artwork is reused; well, benches and planters receive modest scale adjustments. Superseded legacy decoration reservations are removed only for the active composition; NPC scene reservations remain. No approved lot relocation.

Source evaluation on the transformed map (without browser-decoded facade masks): 57 accepted placements (20 solid, 37 walkable), 72 ground material cells, 16 fence cells, no deferred placements. 4,692 tile/capability comparisons, 60 same-map recoveries, and preservation of previously connected doors/seams passed. Synthetic alpha-mask and navigation integration checks passed. Updated regression tests are committed; full CI, actual decoded-image collision measurements, live screenshots and owner acceptance are not yet verified. Phase remains open; do not expand 11.29.4.

## Second owner review — composition and oversized building collision

Owner reports that landscaping improved but remains unconvincing and building collision extends beyond visible structures. The new revision retains approved building locations, roads, doors, story and NPC anchors. It expands the park from a narrow path to a 5×4 paved plaza with a central well, edge seating and planted borders; adds distinctly surfaced garden beds, cottage terraces, a service pad and two lab frontage pads; and scales the well/bench/planter artwork within its existing tile-anchor model. Only retained NPC scene decorations reserve legacy cells in the active composition; old unused art is no longer an artificial placement exclusion. Existing approved art, seamless terrain materials and fence kits are used.

For approved settlements, facade images are decoded before navigation initialization, drawn to an offscreen canvas with the same socket remapping as the live renderer, and sampled around each tile's player-foot/body center. Only clear cells connected to the exterior are released; opaque walls remain blocked. Shadows and blank/failed assets cannot create walkable buildings. The authored rectangular lots still reserve building placement, and the navigation mask does not bypass terrain, gates, NPCs, furniture or endpoint conditions. Missing/failed image loads retain conservative lot collision and the existing procedural fallback; no asynchronous collision changes while the player is moving.

Executed transformed-source evaluation (without browser image decoding): 57 accepted props, 20 solid props, 72 surface material cells (22 path, 13 stone, 37 plaza), 16 fence cells, no deferred props, 4,692 tile/profile comparisons and 60 same-map recoveries. The full 5×4 plaza was accepted, all previously connected door/seam pairs stayed connected, and a synthetic facade mask released only the selected lot edge while retaining the adjacent solid tile. Synthetic alpha and navigation regression tests included. Browser pixel masks and screenshots have not been verified; full suite/mobile evidence and owner acceptance remain outstanding. Do not advance Phase 11.29.4 yet.
