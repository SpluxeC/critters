# Phase 11.25.3 — HD NPC sprites

44 original native 32×48 NPC sheets, 20 frame slots each (880 slots). 36 generic role variants, eight named art IDs. Existing named art is reinterpreted by role and palette; exact likeness to existing dedicated artwork has not been verified against every source image. Generic seeded profiles support more variants at integration. Foot anchor (16,44), scale 1. Idle and neutral passing poses can repeat. Right-facing geometry mirrors left-facing. No runtime changes until 11.25.4.

![Native sprite preview](visual-review/npc-styles-11.25.3.png)

Preview: first eight entries are named NPCs in manifest order; following twelve are first variants of each generic role. Each cell shows down/left above right/up. Regenerate with `node tools/generate-npc-styles-hd.cjs`; test with `node --test tests/npc-styles-hd.test.mjs`.
