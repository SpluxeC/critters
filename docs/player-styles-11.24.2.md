# Phase 11.24.2 — Player sprite production assets

Six original, compact 16×24 pixel characters are provided as transparent 192×96 RGBA PNG sheets. They are native pixel-art adaptations of the approved concept boards, not resized concept illustrations.

![Native sprite review](visual-review/player-styles-11.24.2.png)

The comparison is enlarged 4×: male top, female bottom; A (Classic Adventurer), B (Modern Explorer), C (Hoshino Traveler) left to right. Each group is down, left, right, up.

Each sheet has four direction rows and twelve animation columns (48 frame slots): idle 0, walk 1–4, run 5–8, water rider 9–10, interact 11. Neutral passing poses may repeat intentionally. Standing sprite alpha bounds are 19–20 pixels high. The land foot anchor is (8,22), immediately below occupied row 21; water rider frames are seated. Backpacks are built into the character art. The palette and silhouettes are simplified for the native grid.

Run `node tools/generate-player-styles.cjs` to regenerate. Run `node tools/generate-player-styles.cjs --check` to validate dimensions, checksums, decompressed pixel equality, frame bounds, anchor, directional animation poses and manifest. PNG compression can vary without changing pixels.

No renderer, collision, character creation, or save changes are made in this phase. Selection and integration are scheduled separately.
