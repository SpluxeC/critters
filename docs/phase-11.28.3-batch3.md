# Phase 11.28.3 — alpine, quarry, workshop, wind and civic artwork, batch 3

Date: 2026-12-13. Input: [batch 2](phase-11.28.3-batch2.md), commit 2640c639664873537ae8aa8b9c0537d42c99325a. Phase remains active. This is artwork preparation only, not runtime integration.

## Visual screening

Compared actual PNG pixels for 16 paths: 3 protected alpine/quarry/thermal home references and 13 older candidates. Twelve examples held out of selection for flat appearance or insufficient role-specific detail; one wind-chime frame remains a conditional reuse candidate. See [per-file review](phase-11.28.3-batch3-review.csv). A held example does not disqualify its entire family; no files are deleted. The original approved architecture, native terrain and existing art are preserved. Older artwork provenance and additional variants remain to be reviewed.

## New original artwork

[Atlas](../assets/hoshino-decoration/v3/atlas.png) and [manifest](../assets/hoshino-decoration/v3/manifest.json) contain 16 static frames in a 160x160 transparent indexed PNG (4x4 grid of 40x40 cells). Exact rectangles, source and production checksums, proposed world sizes, ground anchor and role limitations are recorded.

| Row | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| 1 | Snow shrub | Snow boulder | Snow bench | Snow woodpile |
| 2 | Loaded ore cart | Mineral outcrop | Stonecutting bench | Stone blocks |
| 3 | Brick kiln | Pottery display | Wind vane | Windmill |
| 4 | Stone lantern | Memorial stone | Training equipment | Civic banner |

Designed for Yukimine, Ishimine, Akebana, Kazehara, Kagehara and Takamine plus compatible routes. Actual map placement, weather compatibility, actor-relative scaling and collision must be checked in later phases. The mineral palette is subdued after downsampling; verify readability in context. The windmill, kiln smoke, lantern and banner are static. No new rail, mining, crafting, training or wind mechanics. The dedicated shrine, glass sculpture, heat-resistant planter, bicycle rack and other unresolved roles are not covered by this atlas.

## Verification

The production PNG decoded locally. All sixteen rectangles are nonempty, contained within separate cells and non-overlapping. Every nontransparent pixel belongs to one declared rectangle, and alpha is binary. Reviewed the actual 4x nearest-neighbor preview. Remote blob SHA 7ea21708fd5056988b1f306f82e397c5f65edbde matches local bytes exactly. No browser, physical-device, runtime, collision or owner-acceptance tests performed. No gameplay changes.

## Cumulative totals

Batches 1–3: 48 new sprite frames (47 designs, two chest states sharing a design), 52 older paths inspected, 7 protected reference paths inspected, 45 held, 5 conditional reuse candidates and 2 terrain files outside prop scope. These are inspected paths, not a final missing-asset count. Remaining phase priorities include common civic/cultural props (shrine, fountain, stone or heat-resistant planter, bicycle rack), farm and resource states, sign/fence variants and other genuine gaps discovered by screening. Continue reuse-first; do not produce replacements solely to meet the old 176-variant target.
