# Phase 11.17 — Hoshino visual fidelity (initial implementation)

Started, not complete. The 11.12 audit defines this phase as reuse of existing approved art, coherent terrain boundaries and interiors, elevation, daylight effects and depth ordering, with no changes to authored coordinates.

- Native Hoshino renderer now selects existing repository ground art for grass/yard/forest, water, sand/beach/desert, rice, road/path, bridge, stone, wall, floor, wood and plaza. Missing or loading textures retain the previous palette fallback. Water-only shore accents avoid bridges and paths.
- Building images preserve their aspect ratios; tall scenery, buildings, entrance markers and characters share a depth queue. Day/night tint uses the existing world clock, with reduced tint indoors. Signs reuse existing art.
- Added tests for asset references, deterministic selection, overlay precedence, shoreline bounds and rendering integration. The blueprint, navigation, encounters, saves and battle logic are unchanged by this pass.
- Remaining: inspect existing dedicated terrain/elevation assets and their exact orientation; refine transition artwork (including water/cliffs), snow, mountain, rock, volcanic and swamp ground, cave walls/floor, counters and door art; review regional and local building art, all Gym facades and interiors, furniture depth ordering and missing asset inventory. Fit-to-footprint building art, shoreline accents and tint require visual review; no pixel-level match to the planner or physical device verification claimed. Existing geometric fallback buildings still remain where no mapped art is available.
- Full visual/reference comparison and real UI walkthrough are phase 11.18.
