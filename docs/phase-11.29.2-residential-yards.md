# 11.29.2 — residential yard footprints and fence collision

Implemented common runtime layer. Source checks passed; CI and visual/mobile acceptance pending.

- 23 of 28 proposed fenced properties receive 98 fence cells (15 brown and 8 white properties; 19 corners). All 62 property records retain layout and small exclusive yard footprints; compact lots remain open. Footprints are not painted gardens yet. Short cardinal runs and L-shapes leave access open; no closed gate mechanic.
- Both approved original fence atlases must load before collision is enabled; otherwise prior navigation/rendering remains. New fences share per-load records for movement, NPC pathfinding and depth rendering. No terrain or approved building geometry edits. Old decorative settlement fence runs are suppressed when the residential layer is active; existing other art remains.
- Preserve existing prop cells, NPCs, patrols, doors, gates, connector overrides, elevation, encounter and recovery reservations. Test directed local graph with zero progression, full dry traversal and full swimming; each removed cell needs an adjacent remaining valid cell. Old saves on fence cells recover one cardinal step within the same map, never on an endpoint or gate. Actor movement after load may temporarily occupy a recovery cell.
- Verified source with approved layout transforms, doorway alignment, boundary refinement and both NPC scene modules: 117192 local tile/profile comparisons, 294 successful same-map recoveries, mask topology and production script syntax. Runtime story configuration and actual mobile rendering not executed. New Node tests included. Existing browser fixtures target prior fence locations; update them during 11.29.3 visual benchmark. Existing broader regression issues remain open.

## Deferred fences
- Reedbank Village — Woodworker cottage
- Ishimine City — Overlook cottage
- Inaho Village — Seed keeper house
- Kawanami Village — Reed cottage
- Takamine City — Caretaker house

## Next
11.29.3 Hinode benchmark: actual landscaping, park and garden art placement and screenshot-based checks. Do not force a fence into a deferred lot.
