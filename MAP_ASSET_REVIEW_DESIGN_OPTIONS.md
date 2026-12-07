# Map Asset Review — four design choices

The independent Kyle and Cody profiles compare A (the exact current map image), B, C and D. Any combination, including none, is a valid explicit reviewed ballot. A blank/unsaved draft is different from a saved zero-selection ballot. The game and original source files are never altered by this review tool.

## Option sources

- A: current registered map-editor art, exact source bytes.
- B: earlier original repository artwork from `ae78d9e` where every frame of the card has archived artwork; otherwise a generated classic pixel treatment. The pinned source blobs in `review-alternatives/ae78d9e/` were all already in the repository at that commit; each is identified by the original Git blob SHA. The browser verifies the old bytes. Different-size earlier artwork is fitted to the current canvas for review.
- C: generated natural/handcrafted pixel study, with alternate silhouette proportions where a standalone non-modular prop allows them and grouped material texture.
- D: generated graphic/angular pixel study, with alternate proportion treatment, stronger outlines and precise color/material shading.

Generated studies are deterministic programmatic design alternatives, not individual artist-authored or owner-approved redraws. They preserve current canvas dimensions; geometry is not reshaped for connected modules, terrain or animations. Before any approved design is placed into the game, validate the specific asset's tile connections, collision, occlusion, scale and animation against the visual QA checklist. No option is considered a production replacement just because it is available or liked.

The source revision and variant scheme (including pinned historical hashes) travel with each vote. Earlier binary swipe votes remain in history, not silently converted into a four-option ballot. Any changed source or option scheme triggers re-review, and no old decisions are silently deleted. Each profile can independently export/import JSON and export CSV to compare per-option decisions. Local browser storage is per device, not a shared server database.

The 712 prior art files are review-only, outside the map-editor `assets/` and `assets2/` directories. They are excluded from game loading and the review card inventory.
