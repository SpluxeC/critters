# Phase 11.31.2 — PC workspace, native artwork and asset previews

2026-12-14. Implemented source; core workspace browser smoke verified, final incremental visibility/HD-preview regression pending at this checkpoint. Owner PC visual acceptance not yet recorded. No production map/gameplay/save changes.

## Phase 11.31.1 verification recovery

Original Actions run 49389835616 passed all four Node foundation tests, but browser install failed because ubuntu-latest moved to Ubuntu 26.04, unsupported by pinned Playwright 1.56.1. Pin runner to ubuntu-24.04. Run 49391273355 on commit 7fb747f passed Node (4/4) and Chromium integration: 5,000×5,000 world, 14 chart center project/locate roundtrips, detached sample records, no adventure save, 40,000 regional overview samples, bounded viewport rejection, tile inspector, empty-patch download, native close-zoom renderer, asset filters and minimap. All six selected asset previews had real nontransparent source pixels (grass, brown corner, white straight, orchard door, flower cluster, waterfall); distinct native door animation frames; 300 native-source entries at that revision, 1,680 separate legacy paths, 138 legacy animation definitions, unique entry IDs. See https://github.com/SpluxeC/critters/actions/runs/49391273355. Latest visibility/HD source additions are covered by the extended smoke at af080da; wait for its actual result before claiming final verification.

## Implemented architecture

- Existing local-only Node server serves a temporary instrumented in-memory copy of the production game script; explicit unique source anchors fail closed when game renderer changes. Production game.js/index.html and old editor toggle unchanged.
- Native renderer: uses drawHoshino and its existing ground material, depth, facade, modular fence, forest, cliff, water, decoration, prop and NPC passes. Camera is supplied by the editor; player, interaction prompt, HUD and adventure loop omitted. Isolated minimal preview state, no adventure start/save; native ambient animation timing and day/night lighting. Weather preview, active NPC path simulation, and event-driven playtesting are future work. Preview motion is not a running adventure.
- Whole-world panning, pointer-centered zoom, fit world, chart jump, clickable minimap, fullscreen and keyboard shortcuts. Regional colors at far zoom (not a detailed artwork map); bounded native rendering at >=12 pixels per tile subject to viewport budget; semantic terrain sample view between. Canvas resolution capped, map/asset refresh throttled. PC performance profiling pending.
- Left searchable categorized asset library: native source entries separated from unreviewed legacy inventory; actual production themed buildings/forest, 98 themed door-role animation sources, terrain atlas materials, both modular fence styles including masks and gates, cave/cliff/waterfront/interactive atlases, approved art catalog with candidate status preserved, native decoration motion; individual waterfall and chest sequence, grass, named HD NPC and player references. Atlas-only entries are references until semantic placement adapters exist. No assumption that every inventory entry is approved or independently placeable.
- Right inspector: selected asset ID/path/status/anchor metadata where available, native tile sample, source manifest, view groups (scenery/vegetation, buildings, interactive props, actors), tile grid, chart boundaries, native collision overlay at close zoom. Visibility groups do not alter occupation/collision. Collision overlay uses initial progression capabilities. Separate interiors/caves UI, precise per-asset footprint and editing semantics, additional independent rendering layers, and comprehensive native catalog coverage remain later work.
- Asset preview page limited to 24; bounded source image cache; real native sprite crops and modular fence composition, native door sequence, grass/character frame selection, decoration frame source transformation and waterfall frames; older animations labelled unreviewed. The motion switch pauses supported preview sequences and native ambient effects. No changes to sprite files.
- Read-only mode: no painting, placement, movement or deletion. Phase 11.31.3 will establish typed native edits, occupancy checks and undo/redo. Empty patch only; no publish/persistence changes.

## Launch

From the updated local repository (Node 20+):
```sh
node tools/world-editor/server.cjs
```
Open http://127.0.0.1:4179/. The public GitHub Pages entry is unchanged. Stop with Ctrl+C. Do not expose loopback port. Source adapter uses the game's actual script; if source anchors change, update and verify the adapter, not the production game.

## Remaining verification

Full regression, PC usability/performance, visual screenshot acceptance, new layer/HD smoke outcome and prior separate mobile/11.18 checks must be reported independently. No claims of owner acceptance or full placement readiness. Next development scope: 11.31.3 editing transactions, native tile semantics, individual/bulk selection, non-destructive brush and undo/redo.
