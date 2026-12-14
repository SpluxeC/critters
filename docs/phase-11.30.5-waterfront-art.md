# Phase 11.30.5 — Dedicated modular waterfront art

Baseline: [22c6a7b](https://github.com/SpluxeC/critters/commit/22c6a7bd51f79d373676feda2c226f52d916238a). Phase number assigned after the existing cave-art 11.30.4 label.

## Artwork

Screened the existing 12 shore tiles, representative horizontal and vertical outdoor bridge sprites, wood floors, shallow-water sprite and four legacy small waterfall frames. Existing shore art has straight square borders and a sandy palette; older bridge art has raised posts or fixed rails and older waterfall frames are a narrow rectangular cascade. These are useful references but not directly interchangeable modular overlays. No archived artwork or franchise asset was used.

New original project-specific native pixel atlas: `assets/hoshino-waterfront-art/v1/waterfront-atlas.png`, 128×256, indexed PNG with transparency; 32×32 slots. Authored as a standalone raster asset offline (not Canvas object painting). All slots stay inside a logical tile.

| Atlas row (zero-based) | Columns |
| --- | --- |
| 0 | Horizontal-travel transverse planks; vertical-travel planks; neutral junction deck |
| 1 | Four low edge trim pieces; cardinal rotation at draw time |
| 2–6 | Vegetated, sand, rock, snow and masonry banks: two shared-end profiles and a diagonal corner; col 3 rows 2–5 contains four waterfall frames |
| 7 | Two reef body variants with shared edge pixels, irregular reef edge, diagonal reef notch |

No tall rails or gameplay obstacles are added. Bridge rails appear only along existing water-facing edges; approaches and deck junctions remain open. Banks suppress seams between water and water and retain the existing road/path/bridge exception. Diagonal shore/reef corners fill isolated notches, and adjacent strips meet through miter clipping. Reef collision is still owned by the authored terrain. Four waterfall frames use the existing explicitly authored flag, cardinal orientation, 120 ms cadence and stationary reduced-motion frame. Existing ripple, weather and elevation logic remains intact.

## Runtime and verification

`hoshino-waterfront-art.js` handles sprite selection, neighbor plans, rotations and clipping. `game.js` uses it for the cached bridge/shore ground layer, reef and waterfall passes. Ground cache redraws while art is loading, with existing procedural visuals retained only as a safe missing/failed-image fallback. Image preload and script cache versions updated. No navigation, save, encounter, collision or map files changed.

Source harness: game and module syntax parsed; all 256 shore masks, 256 reef masks, 81 bridge neighbor combinations and 64 waterfall direction/frame/reduced-motion combinations exercised with bounded sprite sampling and balanced Canvas state. Dedicated regression file `tests/hoshino-waterfront-art.test.mjs` records asset dimensions, loading order, masks, directions, fallbacks and integration checks. Full Node suite, actual browser captures, physical mobile performance and owner visual approval remain unverified; this phase is implemented, not visually accepted. Original source PNG and its Git blob were byte-matched during transfer.
