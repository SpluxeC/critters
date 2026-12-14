# 11.29.2 — residential yard footprints and fence collision

Implemented common runtime layer. Source checks passed; CI and visual/mobile acceptance pending.

- 23 of 28 proposed fenced properties receive 98 fence cells (15 brown and 8 white properties; 19 corners). All 62 property records retain layout and small exclusive yard footprints; compact lots remain open. Footprints are not painted gardens yet. Short cardinal runs and L-shapes leave access open; no closed gate mechanic.
- Both approved original fence atlases must load before collision is enabled; otherwise prior navigation/rendering remains. New fences share per-load records for movement, NPC pathfinding and depth rendering. No terrain or approved building geometry edits. Old decorative settlement fence runs are suppressed when the residential layer is active; existing other art remains.
- Preserve existing prop cells, NPCs, patrols, doors, gates, connector overrides, elevation, encounter and recovery reservations. Test directed local graph with zero progression, full dry traversal and full swimming; each removed cell needs an adjacent remaining valid cell. Old saves on fence cells recover one cardinal step within the same map, never on an endpoint or gate. Actor movement after load may temporarily occupy a recovery cell.
- Verified source with approved layout transforms, doorway alignment, boundary refinement and both NPC scene modules: 117192 local tile/profile comparisons, 294 successful same-map recoveries, mask topology and production script syntax. Runtime story configuration and actual mobile rendering not executed. New Node tests included. Existing browser fixtures targeted prior fence locations; corrected below. Existing broader regression issues remain open.

## Deferred fences
- Reedbank Village — Woodworker cottage
- Ishimine City — Overlook cottage
- Inaho Village — Seed keeper house
- Kawanami Village — Reed cottage
- Takamine City — Caretaker house

## Next
11.29.3 Hinode benchmark: actual landscaping, park and garden art placement and screenshot-based checks. Do not force a fence into a deferred lot.

## CI closeout and acceptance harness correction
- Exact implementation commit [7b1d49d](https://github.com/SpluxeC/critters/commit/7b1d49d5d24ffa92067b3247a9b514532c51caeb): [full regression job](https://github.com/SpluxeC/critters/actions/runs/49227220926) reports 586 pass / 47 fail (633 tests). All four new 11.29.2 tests and all three 11.29.1 tests passed, including preserved reachable doors and seams in three profiles. Prior baseline 579 pass / 47 fail of 626. Equal failure counts do not prove all failures equivalent. [Dedicated source job](https://github.com/SpluxeC/critters/actions/runs/49227220928) passed its existing decoration checks.
- Replaced obsolete forest-fence browser fixtures with actual residential fence records, checking collision and requiring both brown/white source-image draws and a corner fixture on each emulated device. Added 11.29.1 and 11.29.2 suites to dedicated decoration acceptance. Hook syntax checked; corrected mobile execution and screenshot inspection are pending. No production geometry altered in this closeout.
