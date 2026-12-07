# Phase 11.20 — visual correction register

Source: `full-asset-inventory.csv` (1,984 reviewed files, no pending reviews). Review completion is not implementation completion.

## Implemented in the production Hoshino renderer
- Continuous native-pixel ground materials, unbacked decorative tufts and separate encounter grass layers; seamless wall and cave-wall materials.
- Original stepped-roof building facades for homes, laboratory, shops, centers, gyms and public buildings. Native door frames use the actual threshold and animate for all eight gyms. No outdoor chart portals are rendered as doors.
- Original tree, boulder, sign, cave-mouth, chest and directional elevation art, with fixed feet/base anchors. Chest lids animate after collection and open state persists through the existing discovery record.
- Original generic NPC silhouettes with direction and walking pose; dedicated character and approved creature art remains intact.
- Authored furniture names map to original furniture and equipment silhouettes, with the previous fallback preserved for new unmapped names.
- Eighteen original limited-palette pixel scene treatments for battle and the Index, with phase overlays; original source illustrations remain available.
- Regression tests cover grass, surface wrapping, facade thresholds/frames, prop coverage, chest animation and distinct shared scene artwork.
- Browser opening acceptance follows the actual continuous surface seam instead of the old planner portal center.

## Outstanding
- Verify the latest exact revision in browser acceptance, mobile rendering and native combat QA; inspect screenshots for subjective visual quality.
- Source-level individual redraws and cleanup for editor-only or legacy artwork, unused variants, dedicated character sheets and approved Critter sprite front/back alignment have not been completed by this renderer pass. Preserve original assets and do not mark these rows corrected without evidence.
- Asset provenance and license verification remain unresolved wherever the inventory says license unverified.
- Physical iOS/Android testing and final approval remain outstanding.

No map blueprint, collision rules, species designs, save schema or battle mechanics were intentionally changed. The new production artwork is generated from original pixel geometry, rather than copying reference-game assets.

## Source asset correction batch
- Replaced all 12 directional stair, cliff and ledge SVGs with native-pixel art; retained the 32×32 bounds, direction names and navigation semantics.
- Replaced the legacy 28-column, four-direction NPC atlas with original native-pixel silhouettes, retaining its 896×128 layout, column indexing and role colors where available. Dedicated/approved character artwork remains unchanged.

- Replaced 55 reviewed PNGs at their existing paths: grass/paving, seven water frames, four encounter-grass overlays, floor/sand materials, outdoor ground/foliage and masonry/cliff faces. These are original 32×32 indexed-palette pixel tiles; the exact replacement blob hashes are in `phase-11.20-terrain-corrections.csv`.
- Added automated source checks for PNG decoding/CRC/blob integrity, indexed palette and alpha, distinct water frames, directional SVG geometry and NPC atlas layout. Source asset corrections total 68 files in this batch; other reviewed source files are not implicitly marked corrected.
- Browser acceptance at the earlier `c2f0e39` revision passed its unit suite but both mobile profiles failed to walk to the post-tutorial Route 1 seam. This remains unresolved, not a visual pass.

- Replaced all 24 source frames across six animated building families (home, neighbor, laboratory, Center, Shop and Grass Gym) with original transparent 96×80 pixel facades. Exact blobs are tracked in `phase-11.20-facade-corrections.csv`; new tests assert that architecture and thresholds remain pixel-identical outside the moving door leaf.
- The 313-test regression suite passed at `b76481d`; browser acceptance failed on both mobile profiles at the village exit. The acceptance walker now replans after each observed movement and records input, navigation and frame state if blocked; it still uses actual controls and requires an exact successful seam crossing.

- Replaced 44 original indexed-palette animation source frames: wooden chest, supply crate, display case, cabinet, mailbox, calibration machine, research workstation, scanner, specimen tank, storage pod and starter station. Transparent 48×48 or 64×48 canvases; fixed bases/chassis; tracked in `phase-11.20-prop-corrections.csv`. Starter station capsules are empty pending approved starter-art composition; the specimen vessel uses a fixed sample vial, not an approved creature. These substitutions do not complete the original creature-content review findings.
- The 314-test regression suite passed at `8df74c2`. Both browser diagnostics showed the tutorial completed and the route passable, but movement blocked by an open modal. The test now acknowledges the native defeat/blackout Continue button and asserts the modal has closed before walking. No collision or tutorial rules changed.

- Replaced all 24 environmental animation frames across six families (paper/stone lantern, waterfall, water channel, village well, wind chime). Original indexed-palette PNGs retain fixed supports, banks, pivots and bases. Exact source blobs are tracked in `phase-11.20-environment-corrections.csv`; the stone lantern intentionally reuses one flicker pose in its four-state loop.
- At `ce7d493`, all 315 regression tests passed; both mobile browser profiles crossed the actual Route 1 seam and reached migration verification. Migration fixture injection occurred before reload, where the real pagehide save overwrote it (250 instead of 1234). Fixtures now install after reload on the title screen and are checked before pressing native Continue. Production save behavior remains unchanged.

- Replaced 32 directly referenced outdoor scenery and residential furniture PNG sources, including tree/bamboo/rock/stump, flower/shrub/planter, directional beds, bookshelf, wardrobe, desk, kitchen counter, dining/tea tables, sink and stove. Exact replacement blobs are tracked in `phase-11.20-scenery-corrections.csv`; tests check decode, source integrity, palette, transparency, bottom anchors and distinct directional beds. These are source art changes, not changes to navigation or furniture footprints. Remaining outdoor and residential variants require separate corrections and in-game visual approval.

- Replaced another 31 source assets: all 23 remaining directly named outdoor scenery assets, plus eight residential sofa, armchair, futon and bonsai assets. The scenery ledger now covers 63 files, including all 39 explicit outdoor scenery names in game.js. Source-level corrections total 223 files across the recorded batches; this is not a count of all reviewed assets corrected. Outdoor fountain water is static in this source; independent animation remains an outstanding review item. The previous low-table seating anchor assertion now recognizes its seven-pixel clearance, matching the intended low furniture silhouette. Latest regression and browser acceptance require a new successful run.

- Replaced the remaining 83 reviewed residential furniture files with original 48×48 transparent pixel source art, bringing residential source coverage to 107/107 and the scenery ledger to 146 files (107 residential, 39 outdoor). All filenames remain stable. Added complete inventory coverage, wall mounting anchor and directional variant checks. Total source asset replacements across all recorded batches: 306. The prior `bdb87d2` revision passed regression, mobile rendering and Hoshino browser acceptance; the new batch requires verification. No approved creature or dedicated character sprites were changed.

- Replaced 51 remaining tree and bamboo source variants with original native 48×64 indexed PNGs: seasonal broadleaf, cherry blossom, autumn, golden autumn, evergreen, fruit, willow and bamboo motifs. All 55 reviewed tree/bamboo files now have tracked replacements across the scenery and outdoor-variant registers. Added file integrity, palette, transparency, canopy and ground-anchor coverage tests. Total recorded source replacements: 357; 484 outdoor scenery source variants still outstanding. These programmatic redraws preserve filenames and motif categories but need subjective editor/in-game visual approval. Some near-identical variants may remain; no collision or occlusion geometry was changed.

- Replaced 140 remaining reviewed natural scenery sources: 35 rocks/pebbles, 41 shrubs, 26 flower/grass tufts, seven foliage, 13 stumps and 18 logs. All reviewed files in those six families now have tracked replacements, with original motif-specific procedural PNGs and stable filenames. Three reproducible generators are retained under `visual-direction/generators/`. The cumulative recorded source replacements are 497; outdoor coverage is 250/594 with 344 still outstanding. Source integrity tests added; current batch not yet browser-verified or subjectively approved. No collision rules changed, and no approved dedicated character or Critter art was modified. An initial oversized tool batch exceeded the call limit; the subsequent smaller batches committed all 140 files successfully.

- Replaced six remaining wicker baskets and four ceramic jars with original 48×48 indexed PNGs, distinct silhouettes and grounded bases; recorded exact blobs, reproducible generator and integrity/coverage tests. Cumulative source replacements: 507; outdoor coverage 260/594, 334 outstanding. At the preceding `d7a884d` revision regression, mobile rendering and Hoshino browser acceptance all passed. New replacements require exact-revision QA and subjective approval. No gameplay geometry changed.
