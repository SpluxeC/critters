# Critters art standards and decoration brief

Read the detailed [Art Bible](visual-direction/ART_BIBLE.md), [asset standards](visual-direction/ASSET_STANDARDS.md), [animation standards](visual-direction/ANIMATION_STANDARDS.md), [world standards](visual-direction/WORLD_DESIGN_STANDARDS.md), [visual QA checklist](visual-direction/VISUAL_QA_CHECKLIST.md) and [themed town art](docs/hoshino-themed-town-art.md). These remain authoritative for their scopes.

Original Japanese-inspired top-down three-quarter pixel art. Emerald is a composition/readability benchmark, not production art. Consistent perspective, crisp clusters, restrained shading, coherent materials, appropriate human-relative scale and readable silhouettes. Preserve approved architecture, trees, HD actors, 32-unit logical tile grid, camera, collision and saves. Avoid franchise motifs, square shadows, overbusy ground, random repeated dirt circles and mixed styles.

## Audit before generation
The [11.28.1 source audit](docs/phase-11.28.1-outdoor-audit.md) inventories 594 outdoor-scenery images (590 distinct blobs); registration, reference, correction and owner-approval evidence are separate. Use its per-file CSV before generating new artwork. Audit file paths, manifests, runtime usage, scale, provenance, approval and missing variants; inspect assets/, assets/hoshino-town-art/v1/, assets/outdoor-scenery/ and assets2/interactive-animated/. Reuse matching original/licensed older artwork before generating; no drawn-in procedural scenery or geometric placeholder artwork. Redesign missing or mismatched assets as needed, preserving protected approved artwork. Follow the [11.28.2 gap register and placement contract](docs/phase-11.28.2-decoration-standards.md).

The [11.28.3 benchmark art batch](docs/phase-11.28.3-batch1.md) supplies a 16-frame original atlas for initial village/route decoration review; no automatic approval or placement. Use the manifest for exact rectangles and anchors. The [coastal/occupational batch](docs/phase-11.28.3-batch2.md) adds 16 static frames with its own manifest. The [specialty batch](docs/phase-11.28.3-batch3.md) adds 16 alpine, quarry, kiln, wind and civic static frames with its own manifest. The [batch 4 / handoff](docs/phase-11.28.3-batch4.md) adds 13 non-fence frames. The [combined catalog](assets/hoshino-decoration/catalog.json) supplies 60 non-fence placement candidates and excludes the historical isolated fence. [Dedicated fence artwork](docs/phase-11.28.F-modular-fences.md) implements both approved brown post and white picket styles, 19 logical variants each: true N/S and E/W sections, 90-degree corners, shared grid-aligned posts and rails, and seamless enclosures. Gate state/collision semantics remain unchanged. Other variants remain subject to placement-driven screening.

## Placement standards (11.28.2)
Cluster small props deliberately; preserve negative space and clear paths. Residential yards get purposeful flowerbeds, fences, hedges, planters, stepping stones and gardens. Commercial areas get signs, crates, barrels, baskets and work areas. Public spaces get benches, lanterns, noticeboards, fountains, mailboxes and bicycle racks where appropriate. Keep entrances, story triggers, NPC access, route seams, encounter grass and elevation clear. Ensure collision corresponds to visible solidity; decoration cannot accidentally alter navigation. Use consistent shadows, foot anchors and depth sorting. Place NPCs near relevant objects without breaking dialogue, routines or progression.

| Settlement | Proposed signature decorations |
| --- | --- |
| Hinode Village | Flower gardens, fences, blossoms, vegetable patches |
| Starting town | Market stalls, flowerbeds, shop signs, planters |
| Yukimine City | Snowbanks, snowy shrubs, stacked firewood, ice |
| Kazehara | Windmills, wind flags/chimes, observation equipment |
| Mizuhama | Nets, barrels, ropes, anchors, dock equipment |
| Reedbank | Timber fences, wood piles, ferns, woodland gardens |
| Kirisawa | Reeds, wetland plants, boardwalks, reed baskets |
| Aonagi | Lily ponds, ornamental bridges, willows, benches |
| Kagehara | Traditional lanterns, memorial stones, shrines, pale flowers |
| Takamine | Training equipment, banners, statues, paved courtyards |
| Ishimine | Stone blocks, mining carts, minerals, quarry equipment |
| Akebana | Ceramic pots, kilns, clay supplies, firewood |
| Inaho | Rice baskets, farm equipment, haystacks, irrigation |
| Kawanami | Small boats, riverside benches, docks, fishing equipment |

Route decoration categories: forest ferns, stumps, branches, mushrooms, leaves, moss logs; natural rocks, roots, gravel, ledges, worn dirt; waterfront reeds, lilies, stones, docks, driftwood, waterfalls; exploration markers, signs, camps, rest areas, crates, hidden-item cues. Do not create new traversal/interactable mechanics without authorization.

Selective proposed animation: flowers/reeds, banners, windmills, fountains, lanterns, waterfalls, clotheslines, butterflies and boats. Reuse existing approved presets, support reduced motion and cap rendering cost.

[Hinode Village / Route 1 benchmark](docs/phase-11.28.4-hinode-benchmark.md) source implementation uses explicit guarded yard clusters, original atlas props, existing-blocked-cell fence accents and sparse route-margin art; [11.28.5 remaining settlements](docs/phase-11.28.5-settlement-decoration.md) extends those standards with fixed chart-local guarded clusters and exact prop replacements. Live review remains pending. No layout redesign. Verify actual in-game screenshots in portrait/landscape, scale, collision, connectivity, NPC accessibility, performance and accessibility. Only explicit approval establishes final visual acceptance.

[11.28.6 woodland routes](docs/phase-11.28.6-woodland-routes.md) uses original atlas artwork on deterministic sparse safe verges and exposed blocked forest understory; no authored geometry, habitat or canopy changes. Live review pending.

[11.28.7 biome route pass](docs/phase-11.28.7-biome-routes.md) applies matching original atlas art to guarded dry verges and already blocked margins; preserve open water, bridges, rice terrain, structural cliffs, encounter masks and navigation. Unmatched dry scenery remains deferred; live visual review pending.

[11.28.8 selective motion](docs/phase-11.28.8-decoration-motion.md) animates original atlas pixels only, keeps sprite bases and masonry stationary, limits active draws and respects reduced motion. Do not animate solid structures as a whole or add unmatched legacy art; specialized rotor/fabric/boat artwork remains a separate gap. Live review pending.

[11.28.9 resident scenes](docs/phase-11.28.9-npc-decoration-scenes.md) use existing original atlas scenery for job/rest anchors, retain HD NPCs and milestone dialogue, and forbid new solid props or unsafe occupied tiles. Unmatched specialty furniture retains its prior renderer, not newly drawn art. Live review pending.

[11.28.10 QA gate](docs/phase-11.28.10-decoration-qa.md) separates original atlas review and focused source collision tests from actual portrait/landscape rendering, performance evidence and owner approval. Retain unresolved visual and compatibility issues until verified.

[11.28.11 environmental polish](docs/phase-11.28.11-environment-polish.md): decorative fence edges require both endpoint cells to satisfy the same live guard; zero-mask decorative cells fall back to the existing boundary renderer rather than drawing an isolated post. Preserve original atlas artwork and approved geography. Visual acceptance remains separate.
