# Phase 11.28.3 — coastal, wetland and occupational artwork, batch 2

Date: 2026-12-13. Input: [batch 1](phase-11.28.3-batch1.md), commit c965cb9c1ad1e47d820366220158c981ebceeb57. Phase remains active. This is preparation of artwork, not placement or gameplay integration.

## Review

Inspected actual image pixels for 14 files: 2 protected harbor/wetland references and 12 older candidates. Eight older flat prop examples were held out of new selection; three small rope/lily sprites remain conditional reuse candidates, and one rice terrain tile remains outside this prop pass. See [review CSV](phase-11.28.3-batch2-review.csv) for exact paths, SHAs and observations. Not all variants in these families have been reviewed. Provenance for older candidates remains pending. No files removed.

## Original artwork

[Atlas](../assets/hoshino-decoration/v2/atlas.png) and [manifest](../assets/hoshino-decoration/v2/manifest.json): 16 static frames, each separate 40x40 cell with exact opaque bounds recorded in a 160x160 transparent indexed PNG. The sheet covers eight redesigned merchant/farm prop roles, larger matching rope and lily display variants (retain smaller older candidates where suitable), and provisional specialty roles including a mooring post, fishing net, rowboat, anchor, cattails and shore debris. Dedicated role absence across the entire repository has not been proven.

| Row | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| 1 | Water barrel | Produce basket | Stacked crates | Handcart |
| 2 | Market stall | Ceramic jars | Grain sacks | Hay bales |
| 3 | Rope coil | Mooring post | Fishing net | Rowboat |
| 4 | Anchor | Cattails | Lily cluster | Shore debris |

These are scenery sprites, not new fishing, boating, storage, harvesting or shop mechanics. The boat has bank greenery and is intended as a shore display, not a floating vehicle. The cart is not a loaded ore cart. Water-facing assets require appropriate layer and scale review; preserve authored travel and collision. Palette and dimensions are provisional pending benchmark screenshots. No new map placements.

## Verification

Local PNG was decoded, all 16 declared rectangles contained opaque pixels, rectangles did not overlap, all opaque pixels were covered, and alpha values were binary. Inspected a nearest-neighbor preview at 4x. Remote Git blob SHA b6db4a240a06c6742853aa9808e00cef1f2b384f matches the exact local bytes. No runtime, physical-device, animation or owner-acceptance tests were performed.

## Running totals

Across batches 1 and 2: 32 new sprite frames, 39 older candidates inspected, 4 reference images inspected, 33 held, 4 conditional reuse candidates, 2 terrain files outside prop scope. The counts refer to inspected paths, not all missing assets. Two chest states share a role.

Next priorities: snowy/alpine, quarry/ore equipment, kiln/display, wind vane, memorial lanterns/stones and training/civic props; inspect candidate alternatives before generation. Further variants, harvest states, fence connectivity, sign orientation, provenance and final live QA remain pending.
