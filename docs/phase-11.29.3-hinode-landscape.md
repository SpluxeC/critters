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
