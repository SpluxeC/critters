# Continuous Hoshino overworld and encounter vegetation

Owner requested a single continuous outdoor world rather than section changes, and tall grass only for outdoor land encounters.

## Implemented
- Native renderer uses the existing three tall-grass variants, including a foreground pass over feet.
- Habitat classification is shared with wild encounters. Land paint on traversable outdoor tiles receives tall grass; water, caves, interiors, roads, bridges, doors, safe unpainted areas, restrictions and objects are excluded. Encounter rates, species, collision and source geography are unchanged.
- Shared-world layout module projects all 14 portal-linked settlements to their exact regional marker centers at native tile resolution. Every local tile is addressable in world space, with viewport queries and reverse lookup. All 30 existing route links retain their original junction, requirement and direction. Tests cover every local tile in these settlements.

## Continuous geometry and navigation implemented
- All 30 connectors have deterministic, contiguous regional paths (3,318 tiles across the paths), respecting authored terrain restrictions, regional elevation steps, and progression-zone bounds. Baked data avoids runtime pathfinding.
- Mizuhama west joins the nearest reachable Route 15 footprint outside the settlement at (1848,4035), retaining the original junction in the source. Its Route 17 pier uses a precisely scoped four-tile bridge overlay on the existing restricted water strip. Neither changes the uploaded blueprint.
- The shared surface resolves tiles by global coordinates, applies connector requirements in addition to original regional collision, and permits only registered settlement seam edges.
- Navigation now supports opt-in continuous movement through the shared surface. It steps across adjacent tiles rather than teleporting, disables outdoor portal transitions in that mode, and keeps existing local save coordinates. The regression tests walk all 30 complete connector paths in both directions, verify gate rejection, and check the baked geometry. Source-level test assertions passed in a JavaScript execution environment; full GitHub CI and browser/mobile verification are separate.
 
## Not yet active in production
The live game still uses the existing outdoor transition mode. The new navigation option is not enabled until rendering, camera tracking and gameplay integration are ready.

Remaining acceptance gates:
1. Render adjacent settlement and regional tiles, buildings, actors and props in a shared global viewport; preserve smooth motion, texture sampling, and depth sorting across chart boundaries.
2. Wire the shared surface into production initialization and remove the outdoor transition/cross-dissolve path. Keep true interiors and caves separate. Handle saved regional positions now covered by a settlement chart and confirm atlas and encounter behavior.
3. Verify regional actor/prop visibility and collision, all progression-stage access (including off-route gate bypass), save migration, trainer routines, building entries, and aquatic access. Confirm the derived route geometry visually matches the intended world.
4. Complete regression and real browser/mobile walking and running tests across all seams. Do not call the continuous overworld released until these checks pass.
