# Phase 11.28.10 — Decoration QA and acceptance
Base: 381384e9d53a1663252a45a3faf99b344e7108ae. Status: active; targeted source verification complete, live visual acceptance and physical-device checks pending.

## Evidence reviewed
- [Phase 11.28.9 regression run](https://github.com/SpluxeC/critters/actions/runs/49194507589): 579 passing / 47 failing of 626.
- [Phase 11.28.8 comparison run](https://github.com/SpluxeC/critters/actions/runs/49193473481): 577 passing / 47 failing of 624. Compared all failing test names: zero added, zero removed. The two new NPC-scene tests passed (geometry, authored interactions and matching source art).
- [Prior Hoshino acceptance run](https://github.com/SpluxeC/critters/actions/runs/49194507557) failed at the full regression prerequisite. [Prior mobile rendering run](https://github.com/SpluxeC/critters/actions/runs/49194507616) failed before screenshots: opening narrator was still visible after three taps; existing typewriter consumes the first tap to finish typing. Correct the test to wait for complete lines before testing screen taps. The game's narrator itself is not changed.
- Three other workflows passed: native combat, approved item icons and type palette screenshots. Not evidence of decoration appearance.
- Re-executed six current committed focused JS test scripts against their corresponding modules in the JS execution environment, using a compatible strict assertion shim for the motion test: all passed. Fence suite reported 50 geometry cases. Benchmark, settlement, woodland-route and biome-route tests verified guard behavior; motion tests verified rooted alpha bounds, stable timing, reduced motion, static exclusions, cache fallback and draw cap. Reviewed the actual four source atlas images; consistent original art, not a live world screenshot.
- Existing 11.28.9 transformed map audit (587 assertions) and two CI tests verify no geometry, gates, interaction IDs, terrain or protected actor metadata changes; targeted stand and neighbor validity. No new production geometry or artwork modifications in this QA change.

## Independent QA
The new decoration acceptance workflow runs the six .test.js suites (omitted by the old .test.mjs-only full-suite glob) plus the two NPC tests, independently from the browser job. The browser job serves the exact checkout, captures all 14 settlement fixtures, four representative regional routes and a reduced-motion revisit in iPhone portrait and Pixel landscape emulation. It records actual atlas/fence/animated canvas draws, actual draw timing, visible canvas diversity, fixture position, reduced-motion compliance and exceptions; captures screenshots even on scene failures and uploads the JSON report. Budgets are existing smoke thresholds: >=20 draws/s, p95 draw <=50 ms, p95 frame gap <=100 ms, max gap <=500 ms. Fixtures use advanced test saves, not a playthrough. These are test specifications, not measured results.

## Open acceptance gates
- Review new workflow outcomes and actual screenshots for decoration placement, clipping, depth, fence joins, NPC orientation and motion.
- Review outstanding broader 47 regression failures, including stale or incompatible legacy tests; no blanket waiver or assertion that they are all harness-only.
- Real touch traversal at gates, seams, stairs and doors, sustained running and physical portrait/landscape device pacing; owner visual approval.
- Previously deferred unmatched specialist art and unsafe candidate placements are not newly implemented by this QA pass.

No phase is marked visually complete based on source checks alone.

## Follow-up evidence from 11.28.11
[Dedicated source and mobile-emulation workflow](https://github.com/SpluxeC/critters/actions/runs/49197435508) passed both jobs and produced 38 scene captures. Route 13 and Route 43 had zero atlas/fence/animated draws on both profiles; the original route gate did not assert that art was visible. All other route captures and 14 settlements reported artwork on both profiles; reduced-motion revisits reported zero animated draws. [Evidence archive](https://github.com/SpluxeC/critters/actions/runs/49197435508/artifacts/16711267035). Broader [mobile run](https://github.com/SpluxeC/critters/actions/runs/49197435517) failed at Route 47 restored position (2867,2987 rather than 2873,2987); broader [regressions](https://github.com/SpluxeC/critters/actions/runs/49197435456) remained 579 pass, 47 fail. See 11.28.11 for corrections; no owner acceptance or physical-device results claimed.
