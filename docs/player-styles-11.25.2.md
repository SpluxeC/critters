# Phase 11.25.2 — High-resolution player sprite assets

Six new original 32×48 native-grid player sprite designs, 384×192 transparent RGBA PNG sheets, 48 slots each. Existing style IDs, outfits, backpacks and wrist device preserved. Land anchor (16,44); seated water anchor (16,42); world scale 1. Idle visible height 39–40px. New native-grid polygon silhouettes, facial shading, clothing details and backpack seams are not a nearest-neighbor upscale of the older sheets.

![Actual 2× native sprite comparison](visual-review/player-styles-11.25.2.png)

Male top, female bottom; A/B/C left to right, down/left/right/up in each group. Some neutral passing poses repeat intentionally. Right-facing frames mirror left-facing geometry, including wearable details. The assets are staged separately and are not used by the current renderer until phase 11.25.4. No NPC, terrain, camera or gameplay modifications.

Regenerate: `node tools/generate-player-styles-hd.cjs`. Verify: `node --test tests/player-styles-hd.test.mjs`.
