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

## Fourth revision — spatial organization and private backyards (owner-approved direction)

The owner clarified that the issue was surplus uninterrupted green space rather than a lack of decorations. Hinode remains a 46×34 map; the five existing buildings stay in their approved positions and the previously improved facade collision is unchanged. This revision organizes public routes, semi-private home frontage, a truly private yard and natural woodland. Coordinates are zero-based chart-local tiles with origin in the northwest; ranges are inclusive.

| Zone | Exact target / footprint | Treatment |
| --- | --- | --- |
| Player home | building x7–15, y5–9; white fence x4 y6–10 and y10 x5–9 | Open front access and planted side garden; retained. |
| Neighbor cottage | building x7–14, y13–16 | Unfenced sitting terrace and garden; retained. |
| Laboratory | building x28–39, y5–11; west woodland target x23–26, y4–12 | Campus frontage retained; irregular wooded buffer narrows the unused north space. |
| Orchard Green | x31–41, y14–19; central paved court x35–39, y15–18 | Public well, seating and plant borders; retained. |
| Garden cottage | building x24–31, y23–27; rear enclosure x23–28, y19–22 | Brown fence around perimeter except rear threshold (26,22); private planting x24–27, y20–21. |
| Riverside cottage | building x35–42, y21–25 | Open/semi-private service yard; retained. |
| Southwest orchard | target x6–18, y22–29 | 60 added forest tiles; existing green/blossom tree art, irregular edge. |
| Southern wooded edge | target x27–40, y29–30 | 5 added forest tiles. |
| West neighborhood buffer | target x4–6, y11–16 | 5 added forest tiles. |
| North residential edge | target x7–19, y4–6 | 4 added forest tiles. |
| Laboratory buffer | target x23–26, y4–12 | 24 added forest tiles. |

The exact accepted woodland coordinates are computed by `hoshino-hinode-spatial.js` from authored row ranges, existing terrain and frozen pre-change connectivity. Large candidate groves are subdivided when needed; remaining public tiles reachable before the change must remain reachable after it. No new forest is placed on roads, buildings, existing landscaping, NPC/interaction/gate cells, restrictions, elevations, encounters or connector overrides. The proposed eastern park edge was rejected by these checks and remains unchanged. The existing terrain renderer and green/blossom tree assets render the new forest; no new art or changes outside Hinode.

### Private garden door and navigation

The Garden cottage keeps its original public front threshold (28,27) and original interior front door (7,10). A second interior door at (7,0) leads directly to the rear exterior threshold (26,22). The nine private garden cells are x24–27/y20–21 plus (26,22); the 15 connected brown fence segments fill the remaining perimeter. The second door is rendered using the existing orchard door atlas. The player walks onto doors to transition, never by tapping an adjacent tile. Private/public cardinal crossing is denied even if a facade edge is transparent. The existing front door remains usable in both directions. Old saves inside the newly private yard remain loadable; old saves on newly solid woodland or fence tiles recover on the public side. No public gate or new quest lock is added.

### Verification and status

Executed the five new regression cases from `tests/hoshino-hinode-spatial.test.mjs` against transformed authored source using a JS harness: all passed. 98 new woodland cells matched the projected world surface; 327 pre-change legal forest/fence save locations recovered across three capability profiles; all 14 private boundary edges rejected crossing; original door/seam connectivity and all surviving previously connected public tiles preserved. Full front-to-rear-to-front walking and transition round trip passed, including a synthetic exposed facade-edge bypass check. Existing lot locations, NPCs and gates unchanged. This evaluation did not decode the actual browser images, run the full Node/CI suite or capture the live game. Phase 11.29.3 remains open pending visual owner acceptance; do not expand to 11.29.4 yet.

## Fourth revision — spatial design rather than decoration

Superseded by the [Hinode tile-level spatial brief and implementation](phase-11.29.3-hinode-spatial.md). Existing facade collision unchanged. 98 woodland tiles and rear-door-only kitchen garden implemented; owner visual review and full browser/CI verification remain pending.
