# Phase 11.17 — Hoshino visual fidelity

Implementation complete; final CI and phase 11.18 visual acceptance are separate gates. The uploaded blueprint, terrain geometry, collision, authored coordinates, progression, encounters and save format are unchanged.

## Implemented
- All authored terrain kinds and route overlays have a deterministic existing-art mapping, with palette fallback while textures load. Forest, swamp, mountain, volcanic, snow, desert and cave materials have distinct presentation tints; water-edge accents stay on water and avoid bridges and roads.
- Directional stairs and cliffs reuse the four existing directional elevation assets. Elevation and restriction logic remains authoritative; rendering does not alter a tile's passability.
- Each of the eight Gyms has a distinct facade palette, accent trim and interior flooring/wall treatment. The Grass Gym uses its existing dedicated facade; other Gym facades are procedural because bespoke approved exterior art has not been supplied. Shared floor textures are reused.
- Existing homes, labs, Centers, Shops and suitable public buildings use existing proportionally fitted artwork. Unmapped monumental/public architecture retains a labeled geometric fallback.
- Furniture and interactive equipment select existing matching sprites where available. Buildings, tall scenery, doors, furniture, props and characters share a stable depth queue. Interior detection and day/night lighting are based on the native map, not legacy area metadata.
- Cache version refreshed. Regression coverage checks all authored terrain kinds, all eight Gym styles, all elevation directions, referenced furniture paths, shoreline bounds, overlay precedence, and renderer wiring.

## Explicit art gaps
- Dedicated facades for Water, Venom, Rock, Fire, Ice, Flying and Ghost Gyms; unique monumental/public architecture (e.g. Forgotten Ruins, Memorial archive, Championship information hall); dedicated wind vane and other unmatched story/puzzle props.
- Bespoke snow, volcanic and swamp textures and purpose-built cave art are not present as mapped dedicated textures; existing assets and tints are used. Some public buildings reuse residential facade art. These are deliberate interim art choices, not creator-approved new bespoke art.
- Existing geometric fallbacks remain for unrepresented or temporarily unloaded assets. No new source geometry or new unapproved asset files were introduced.

## Verification boundary
Phase 11.18 must capture planner/game reference comparisons, representative local/interior screenshots and actual UI-driven fresh and migrated adventure walkthroughs, plus mobile emulation and progression coverage. Physical device testing remains deferred. This phase does not claim pixel fidelity, a full playthrough, or final asset approval.
