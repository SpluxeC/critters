# Phase 11.28.3 — benchmark artwork production, batch 1

Date: 2026-12-13. Input: [11.28.2](phase-11.28.2-decoration-standards.md), commit c56bb5f0d543492d641be8de541fb77ed07b1163. Status: benchmark artwork prepared; overall artwork screening and specialty coverage remain active. No runtime changes or visual owner approval.

## Visual screening

Inspected actual PNG pixels for 29 paths: 2 protected reference images and 27 older candidates. 25 held out of benchmark selection for visual mismatch, 1 potential reuse candidate (brown mushrooms; provenance/placement pending), 1 ground tile not subject to this prop redesign. See [per-file review](phase-11.28.3-batch1-review.csv). The flat, geometric-looking signs, chests, fences, bushes and props have insufficient material detail next to the detailed orchard home/tree. Visual appearance alone does not establish how an asset was made. Do not remove them or claim all variants fail; uninspected variants retain their prior status. Preserve existing protected architecture, trees, terrain and reactive grass.

## New original artwork

[Atlas](../assets/hoshino-decoration/v1/atlas.png) and [manifest](../assets/hoshino-decoration/v1/manifest.json) contain 16 transparent sprite frames (15 distinct prop designs; chest closed/open share a role). Art was generated for the project and normalized into a 160x160 palette PNG with 40x40 cells; no procedural silhouette drawing. Source generation ID and SHA-256, production PNG SHA-256 and Git blob SHA, exact crop rectangles, proposed dimensions, ground anchor, layer and limitations are in the manifest.

| Row | Column 1 | Column 2 | Column 3 | Column 4 |
| --- | --- | --- | --- | --- |
| 1 | Trail sign | Noticeboard | Bench | Flower planter |
| 2 | Closed chest | Open chest | Mailbox | Timber fence |
| 3 | Flower cluster | Shrub | Vegetable bed | Woodpile |
| 4 | Moss rock | Fallen log | Fern cluster | Wildflower grass |

The fern is a provisional dedicated gap candidate after reviewing one foliage example; broad foliage and other folders are not exhaustively screened. All artwork is prepared for benchmark review, not final approval. The chest states share width and baseline but animated intermediate frames are not included. Fence is an isolated segment, not a complete connected fence kit. Sign faces point right; orientation variants must be evaluated when placing. The vegetable bed is decorative, not a harvest-state asset. Do not add mailbox interactions.

## Verification

Local PNG decoded successfully: 160x160, 16 nonempty rectangles within their intended cells, no rectangle overlap, every opaque pixel inside one declared rectangle, binary alpha, chest baseline/width aligned. Visual preview at 4x nearest-neighbor inspected for silhouettes and palette. Remote Git blob SHA matches the exact local bytes (6026fb875ed9e721fb4effa526c67dfa684d87ae). No map changes, gameplay tests, runtime draw trace, mobile tests or owner approval; not yet integrated.

## Remaining phase work

Review additional matching older artwork and its provenance before producing specialty props; unresolved examples include maritime nets, boats, anchors and mooring posts, wetland reeds, snow variants, wind vane, ore cart, kiln, memorial/civic decorations and training props. Review existing alternate artwork before ordering any new sheet. Benchmark art is available for 11.28.4 once authorized; region-wide reuse and gap closure cannot be inferred from a sample. No deletion of legacy assets.
