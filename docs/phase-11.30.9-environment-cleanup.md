# Phase 11.30.9 — environmental cleanup and regression triage (implementation pass 1)

Baseline [2d86b85](https://github.com/SpluxeC/critters/commit/2d86b85a45cfc87f84bf6b822734032bd29d4e1f). The actual full regression workflow [49375509318](https://github.com/SpluxeC/critters/actions/runs/49375509318) reported 651 passed / 49 failed. Phase 11.18 acceptance failed the same full suite. Previous mobile [49370424609](https://github.com/SpluxeC/critters/actions/runs/49370424609) failed Route 30 mine saved-position restoration; previous decoration [49370424277](https://github.com/SpluxeC/critters/actions/runs/49370424277) had 20 pass / 1 fail on an obsolete exact cache-bust version, while its browser job passed.

## Corrections committed

- Terrain: pending shared material atlas uses the existing base palette without generating a separate old 240px procedural surface for every material during initial load. Existing cache retry remains; the legacy generated surface stays available on actual error. World-frame exception recovery now also drops the cached Hoshino ground layer.
- Grass: preload all three biome sheets; cold/dry can temporarily use the existing green dedicated sheet if their own sheet is not ready. No procedural tall grass introduced.
- Ice floor beacons: render beneath characters rather than as depth-sorted standing props. Saved puzzle state, authored coordinates and walk-over activation unchanged.
- Regression maintenance: explicit cave fallback geometry, current projected-water resolver, signed-zero directional comparison, actual script dependency instead of obsolete cache-busting literal, forest canopy thinning with solid understory, dedicated grass frame tests, frame-pump mock dependencies and ground cache invalidation. These tests preserve relevant assertions rather than skipping failures. Updated script version.

## Verification and remaining blockers

Source JS parsed; 21600 dedicated grass sprite draw cases exercised with bounded source rectangles; pending ground mock verified no legacy generation. The raw blueprint Route 30 mine fixture at (23,26) was independently tested against terrain, settlements, layout, world surface and navigation with Badge 3; valid and restore both returned true. The browser failure therefore needs a production-configured restore/fixture investigation; it has not been fixed or waived. No map/collision/progression/save files were edited.

Other outstanding baseline failures include old VM extraction markers and missing dependencies, obsolete UI/battle art and tree/door expectations, route border/count and basin/volcanic habitat discrepancies, doorway interaction tests that still expect adjacent activation, and mobile acceptance. No full Node/CI or live visual suite was executed locally; these remain open. Do not mark 11.30.9 fully accepted until the remaining failures are fixed and browser visual review across the map has passed. Existing procedural art is retained where it is an essential loading/error fallback; no assets removed speculatively.

## Second remediation pass

The first-pass CI run [49376537279](https://github.com/SpluxeC/critters/actions/runs/49376537279) reported 663 passed / 39 failed. Commit c200196 repairs 11 obsolete habitat extraction, actor motion, and Party index test fixtures. The mine failure was reproduced with the real NPC scene planner: its generated survey notice board occupied the center lane at (23,26). Cave scene furniture now prefers safe wall-adjacent positions; the mine board relocates to (24,27), preserving the surveyor and passage. A focused source harness using the approved map layout, terrain, navigation, population and scene planner confirmed the original Badge 3 coordinate is valid and restores exactly. A dedicated regression test protects that coordinate and the Badge 3 entry gate. Full CI, browser QA, remaining route/habitat and visual acceptance remain pending; this phase is not yet fully accepted.
