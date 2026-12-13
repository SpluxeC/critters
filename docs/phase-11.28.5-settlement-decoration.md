# Phase 11.28.5 — Remaining 13 settlements

Date: 2026-12-13. Source 870d67b8437a539354772ae614f27164c4ad0cdd. Source implementation and verification, not live visual acceptance. Owner requested expansion before live Hinode acceptance.

All four original atlas manifests (60 eligible frames) are available. Fixed chart-local placements chosen near named buildings from the transformed authored maps; guards protect lots, entrances, gates, NPC/patrol proximity, encounters, elevation, restrictions and connector overrides. New solid props use existing blocked forest/rock edges; rocky base remains visible. Ground cover is low, fences use contiguous blocked forest cells. Existing signs, containers, matched furniture and uncollected Bloom Berry resources receive art without changing IDs, mechanics or collision. Hidden rewards remain hidden. No map, navigation, NPC or save changes. Existing unmatched specialized roles and required-art loading fallbacks remain; rice-field terrain and other structural surfaces unchanged. No water overlays on potentially swimmable tiles. No new fence gates.

| Settlement | Ground | Solid props | Fence cells | Mapped existing anchors |
| --- | ---: | ---: | ---: | ---: |
| Komorebi Town | 7 | 7 | 3 | 4 |
| Mizuhama City | 3 | 4 | 0 | 7 |
| Kagehara Town | 4 | 3 | 0 | 6 |
| Kirisawa Town | 6 | 3 | 0 | 7 |
| Kazehara Village | 4 | 6 | 0 | 5 |
| Reedbank Village | 5 | 7 | 0 | 1 |
| Ishimine City | 1 | 8 | 0 | 9 |
| Yukimine City | 0 | 2 | 0 | 5 |
| Inaho Village | 4 | 7 | 0 | 2 |
| Kawanami Village | 3 | 4 | 0 | 2 |
| Akebana City | 1 | 5 | 0 | 11 |
| Takamine City | 0 | 9 | 0 | 5 |
| Aonagi Town | 5 | 6 | 3 | 3 |
| Total | 43 | 71 | 6 | 67 |

Exact coordinates and named anchors: hoshino-settlement-decoration.js. Counts are source candidates, not measured live draws.

## Deferred candidates
- Mizuhama City: water-barrel @ Harbor office; stacked-crates @ Harbor office; fishing-net @ Harbor office; produce-basket @ Market residence (no suitable source cell found within target search radius).
- Kagehara Town: shrine @ Memorial archive; stone-lantern @ Memorial archive; memorial-stone @ Memorial archive; stone-lantern @ Courtyard home (no suitable source cell found within target search radius).
- Kirisawa Town: stone-flower-planter @ Wetland field station; cattails @ Raised garden house; wood-bench @ Raised garden house (no suitable source cell found within target search radius).
- Kazehara Village: civic-banner @ Wind observatory (no suitable source cell found within target search radius).
- Reedbank Village: brown fence (no suitable source cell found within target search radius).
- Yukimine City: snow-woodpile @ North shelter; snow-bench @ North shelter; snow-boulder @ North shelter; snow-boulder @ Avalanche survey station; snow-bench @ Avalanche survey station; snow-woodpile @ Avalanche survey station (no suitable source cell found within target search radius).
- Inaho Village: woodpile @ Mill cottage; brown fence (no suitable source cell found within target search radius).
- Kawanami Village: anchor @ Boatwright cottage; mooring-post @ Crossing office; stacked-crates @ Crossing office (no suitable source cell found within target search radius).
- Akebana City: glass-sculpture @ Glassworker home; basalt-planter @ Glassworker home; ceramic-jars @ Glassworker home (no suitable source cell found within target search radius).
- Aonagi Town: fishing-net @ Fisher cottage; rope-coil @ Fisher cottage (no suitable source cell found within target search radius).

## Existing unmatched specialized roles
- Kirisawa Town: reed weaving table (ambient-scene:hoshino-rp4-a9246be12eda5532a0e0)
- Kirisawa Town: water-level display (ambient-scene:hoshino-rp4-4624ab223a285384a829)
- Kazehara Village: kite work table (ambient-scene:hoshino-rp6-b38a4038cb915495b129)
- Reedbank Village: reed weaving table (ambient-scene:hoshino-rp3-1850831165745e67a055)
- Akebana City: Basalt bench (hoshino-rp5-a1bc9a0e13bd5e11b251)
Retain existing rendering for these; redesign when necessary. Lily/pond placement also remains open.

## Verification
Actual settlement/opening layout transforms, terrain, continuous connector surface, boundary refinement and NPC scene placement executed from source. 120 guarded candidate cells across 13 maps verified for uniqueness, valid sprite IDs, connected fence masks and unchanged blueprint serialization. Syntax checks for game and both modules passed. Focused guard tests across 13 maps passed; 60 mock-canvas atlas draws passed crop bounds. No live browser screenshots, full playthrough, mobile tests or owner approval; runtime guards may reject further candidates. Next scope 11.28.6 woodland/grassland routes.

## Follow-up regression checks
Re-executed the existing Hinode benchmark, modular fence and new settlement-decoration test scripts using their committed module sources in the connector's JavaScript execution environment. All three passed. These are source-level checks, not a full browser session or CI result. The new fence placements are six white picket cells in Komorebi and Aonagi; brown fence candidates in Reedbank and Inaho were deferred because no suitable connected blocked cells were found. Both existing fence styles remain available.
