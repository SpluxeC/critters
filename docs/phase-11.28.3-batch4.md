# Phase 11.28.3 — civic and garden artwork, batch 4; non-fence production handoff

Date: 2026-12-13. Input: [batch 3](phase-11.28.3-batch3.md), commit d52ed0cb4d77cca139331057a1bfac18c10601e2.

## Scope and completion

The initial non-fence artwork production pass is complete at the owner's requested fence deferral. Four atlases now supply 60 non-fence sprite frames for the upcoming benchmark/placement review; a historical isolated fence draft remains in batch 1 but is explicitly excluded from selection. No claim that every older file has been inspected or that all future map-specific variants already exist. Complete remaining optional/role-specific art only when actual placement review establishes a need, rather than generating to the old 176-variant coverage target. This is not runtime integration or final visual approval.

## Batch 4 artwork

[Atlas](../assets/hoshino-decoration/v4/atlas.png) and [manifest](../assets/hoshino-decoration/v4/manifest.json) contain 13 non-fence frames with binary transparency and exact crop bounds.

| Row | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| 1 | Shrine | Torii | Fountain | Village well |
| 2 | Bicycle rack | Stone flower planter | Basalt planter | Glass sculpture |
| 3 | Seedlings | Ripe crop | Harvested crop | Left trail sign |
| 4 | Neutral signboard | Transparent | Transparent | Transparent |

The last three cells of the original batch 4 sheet were cleared, not used as fences. The rejected follow-up fence concept also remains outside the production atlas. Torii is a traditional standalone arch, not a fence module. Crop frames are visual alternatives on a common proposed footprint and must map to the existing resource state only; no new cultivation system. Fountain/well are static; animation later. Left arrow and blank board complement the right arrow and noticeboard of batch 1.

## Review and cumulative totals

[Review CSV](phase-11.28.3-batch4-review.csv): 22 inspected paths (2 protected references, 20 older files); 14 held for style/role mismatch, 2 potential reuse, 2 deferred fence samples and 2 structural/animation files outside this prop pass. Two initially guessed fence/torii filenames returned 404 and were replaced with actual inventory paths; not counted as inspections.

| Metric | Total |
| --- | ---: |
| New atlas frames stored | 61 |
| Eligible non-fence frames for placement review | 60 |
| Excluded historic fence frame | 1 |
| Older paths visually screened | 72 |
| Protected reference paths inspected | 9 |
| Older paths held | 59 |
| Conditional older reuse candidates | 7 |
| Older structural/terrain/animation paths outside this pass | 4 |
| Older fence samples deferred | 2 |

The [combined catalog](../assets/hoshino-decoration/catalog.json) enumerates all four atlases and explicitly excludes the historic fence. Mushroom accents, rope/lily details and wind-chime frames remain conditional candidates, not automatically approved assets. Legacy sources are retained, and further provenance or alternative screening is required before use.

## Placement handoff

| Scope | Available initial roles | Placement-driven gaps / limitations |
| --- | --- | --- |
| Hinode and Route 1 | Signs, noticeboard, closed/open chest, mailbox, flower planter, flowers, shrubs, garden, woodpile, rock, log, fern, wildflowers | Fence separately; validate chest states/scale; no mailbox mechanic |
| Residential, market, civic | Bench, planter variants, signs, fountain, well, bike rack, market stall, cargo, jars, sacks, harvest basket, hay | Additional shop-specific props or palette variants only as needed |
| Woodland, grassland | Fern, wildflowers, shrubs, moss rock, fallen log; mushroom reuse candidates | Stump, branches, leaf litter, pale flower variants if actual placements require; no new encounter grass |
| Harbor, wetland, lake | Water barrel, net, rope, anchor, boat, mooring post, reeds, lilies, shore debris | Existing bridge and deck geometry unchanged; water overlays need placement review |
| Alpine, quarry, thermal, wind | Snow shrub/rock/bench/woodpile; ore cart, mineral cluster, stonecutting bench, blocks, kiln, pottery, wind vane, windmill, basalt planter, glass sculpture | Dedicated basalt bench, observation equipment, snow/lighting or animation variants if needed |
| Memorial, training and agriculture | Shrine, torii, stone lantern, memorial, training cluster, banner, crop states, harvest basket, sacks, hay | Statues, irrigation tools, reed-basket and other optional specialized art if existing candidates or initial roles do not fit |

Preserve actual authored IDs, geometry, gates, collision, story and resource semantics. A generic prop is not permission to change the identity of an authored specialty object; retain it unchanged until a matching replacement is ready. No new game mechanics. All artwork remains review-candidate status; no automatic renderer or editor promotion.

## Deferred fence task (next)

Design a dedicated 19-piece wooden modular kit: 2 straight cardinal sections, 4 right-angle corner orientations, 4 directional end pieces, 4 T-junctions, 1 four-way junction, 4 open/closed horizontal/vertical gate states. Actual perspective-correct north/south art, not rotated horizontal artwork; uniform post and rail levels, grid-aligned endpoints and shared posts; no diagonal corners. Validate complete closed rectangles, irregular enclosures, junctions and gates at native scale, with no gaps, duplicate posts or overlapping rails. No fence design or placement in this commit.

## Verification

Locally decoded all four PNGs; each is 160x160, binary-alpha, with 16/16/16/13 occupied cells. Verified new batch 4 exact bounds, three transparent fence cells, and exact Git blob checksum 2a772e7538434dfe59a103b0d3bee8256fd5204e. Checked catalog ID uniqueness, total counts, manifest dimensions and bounds. No gameplay or runtime files changed; no browser, mobile, collision, animation or owner-acceptance tests claimed. Next: dedicated fence kit, then 11.28.4 Hinode Village and Route 1 benchmark.
