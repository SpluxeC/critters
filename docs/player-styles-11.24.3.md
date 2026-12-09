# Phase 11.24.3 — Character creation

New Adventure presents gender, three matching style choices, then name and Begin Adventure. Switching gender remembers the other gender's choice within the current screen. Returning to the title and opening a new adventure resets selection to Male A and clears the name. Each style preview is the actual production sprite, drawn with nearest-neighbor scaling. The game initializes playerStyle on the save object and uses the chosen sheet in the overworld; old saves without style default to the matching Classic Adventurer. Invalid or cross-gender IDs resolve to that default. The full running, water, interaction and appearance persistence regression pass is planned for 11.24.4. No camera, collision or battle changes.

Tests: tests/player-styles.test.mjs and tests/player-style-selection-browser.mjs (iPhone 13 / Pixel 5). Browser screenshots are uploaded with Hoshino acceptance evidence.
