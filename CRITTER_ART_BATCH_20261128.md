# Kyle's approved Critters art batch — 2026-11-28

For Cody and his AI: This branch is based on current v2.15 main (8f2227bfbc94f531ea8961a517916e17aab28519), not the older PR #6 base. It consolidates the earlier art PR and all subsequently completed sprite pairs. Do not merge previous overlapping art PRs separately without checking conflicts.

34 PNGs (17 front/back pairs), all 96x96 RGBA. 14 existing species attached, leaving 60 ready records, 209 total. Venolet is the approved display name for Poisonip; the stable ID remains cr-053-poisonip. All other existing IDs, names, habitats, types, evolution levels, stats, saves, gameplay unchanged.

Mappings:
- cr-047-skyfin: skyfin-front.png / skyfin-back.png
- cr-048-dusklet: serpent-stage-1-front.png / serpent-stage-1-back.png
- cr-049-shadepaw: serpent-stage-2-front.png / serpent-stage-2-back.png
- cr-050-gloomink: serpent-stage-3-front.png / serpent-stage-3-back.png
- cr-051-crepuskit: crepuskit-front.png / crepuskit-back.png
- cr-052-sablefin: owl-stage-2-front.png / owl-stage-2-back.png
- cr-053-poisonip: venolet-front.png / venolet-back.png
- cr-055-blightling: blightling-front.png / blightling-back.png
- cr-056-thoughtip: thoughtip-front.png / thoughtip-back.png
- cr-057-mindlet: mindlet-front.png / mindlet-back.png
- cr-058-dreamquill: dreamquill-front.png / dreamquill-back.png
- cr-064-grapplet: grapplet-front.png / grapplet-back.png
- cr-068-willowink: willowink-front.png / willowink-back.png
- cr-069-streamink: streamink-front.png / streamink-back.png

Unassigned assets (do not overwrite any species to attach them): owl-stage-1 (pure Flying), Driftkip (Water shrew; old ID now Granipup), Shroomini (approved pure Venom mushroom). Kyle has not assigned these distinct slots. Corrofin wasp concept approved but sprites not yet produced. Snake stage 2/3 names pending; stable IDs preserved. Owl stage2 currently Sablefin pending rename. Thoughtip/Mindlet/Dreamquill final designs have original curved green grass for stages 1/2 and darker emerald/magenta mature final form; visual venom palette was not a type change. Current registry has Psychic/Grass, Psychic/Water, Psychic/Normal respectively; do not change these silently. Confirm type intent later.

The current smoke test retains its PNG/gender-variant assertions and tests the exact art-ready IDs plus new paths. No other test changes. CI may have pre-existing failures; verify the new PR on current main before publishing.