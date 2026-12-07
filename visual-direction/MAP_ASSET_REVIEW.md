# Map Asset Review (development only)
A separate touch-first tool for Kyle and Cody. Open `map-asset-review.html` directly after this branch is published, at the existing Critters GitHub Pages site. It is intentionally not linked into the game and never imports game.js, changes world maps, or deletes files. The code uses the current map-editor manifest on each page load, rather than a hardcoded asset list.

## Review workflow
1. Select your reviewer identity, Kyle or Cody, from the top-right field.
2. Browse all categories or choose a category. Swipe right or tap Keep; swipe left or tap Reject. Skip defers without recording a keep/reject decision. Undo reverses the most recent local choice.
3. Progress stays in local browser storage under a review-specific key. Use the review filters to revisit previous votes.
4. Each reviewer exports JSON and shares the file with the other, who imports it under Collaborate & export. Two people can use the same page URL on separate devices. Decisions do not synchronize automatically or leave the device; no server or authentication is configured. Profiles are convenient local author labels, not authenticated accounts.
5. The most recent decision by the same reviewer is retained on import. Different reviewers' votes never overwrite one another; an exactly tied contradictory timestamp stays local and is reported. The disagreement filter shows conflicting votes.
6. CSV contains a separate row for each asset path with both reviewers' independent decisions. A rejection is only feedback; check references, replacements and current art before removing or changing anything.

## Catalog scope
The active map-editor palette and registered animation frame paths are the source of truth; the initial development snapshot (main ae78d9ec3a0d5ed2de3dcec1a42d1001f48ac18d) contains 1,671 environment image files in 1,515 cards after excluding 9 NPC/character paths. There are 52 multi-frame sets; all frames remain viewable and export their individual paths under a single group decision. Unregistered root-level older scenery, archive art, battle scenes, region atlas UI, NPC/character/player art, and Critters are excluded.

This is a design feedback tool, not the visual QA gate. Votes refer to current asset paths; confirm the assets are unchanged before acting on older reviews. No review result is treated as approval until the actual reviewer makes it.

## Verification
`node --test tests/map-asset-review.test.mjs` covers the complete environment inventory, per-reviewer persistence/merge, disagreement, skip/undo, exports, gesture thresholds and separation from the game. A standalone Playwright mobile browser QA workflow checks touch swipes, reloads, separate browsers, JSON merge, and visual evidence screenshots on emulated iPhone 13 and Pixel 5. A physical device acceptance test is separate from emulation.
