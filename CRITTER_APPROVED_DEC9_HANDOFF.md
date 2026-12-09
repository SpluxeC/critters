# December 8–9 approved Critters batch

17 additional named approved designs have matching original 96×96 RGBA front and distinct rear battle art in `assets/critters/approved-dec9`. Source: Kyle's December 8–9 approval conversation and the supplied game-ready PNGs. No outside production assets. Roster remains 211 stable species IDs. Both registries match. The exact aliases, IDs, types and evolution relationships are listed in `data/approved-dec9-mapping.json`.

- Pebblin → Scalmind → Pangoracle — Ground/Psychic, Lv18/32.
- Moolet → Mournatee → Revenaut — Water/Ghost, Lv18 with the existing Ghost Stone, then Lv30.
- Stitchip → Scarrow → Wickerath — Ghost/Fighting, Lv12 and Lv28 at night (existing draft rules).
- Snowsnip → Crystclaw → Glacrust — Ice/Steel, Lv16/30.
- Hallowhusk — Ghost/Steel, single form.
- Poyzi → Pestrel → Miastrut — Venom/Fighting, Lv16/30.
- Pipruff — Flying, all existing day/night/faint-based branches unchanged.

Evolution levels not explicitly confirmed in the approval conversation are provisional; the pre-existing Ghost Stone and night evolution mechanics are preserved. Existing unillustrated draft slots were selected to preserve gym typing and all stable IDs, not to overwrite approved art. The moves already authored for these slots remain in the learnset to preserve old trainer and saved loadouts. Added native type moves ensure new typings have matching attacks. Stats were retained except the minimal increases needed to meet the game's approved tier budgets and nondecreasing individual evolution stats. Legacy area habitats were range-clipped for new stage eligibility; old Hoshino blueprint entries, rates and trainer names remain unchanged and resolve via legacy aliases. Supplemental habitat slots use existing zone labels.

Old saves retain IDs, nature, experience, IVs, EVs and compatible move PP through the existing metadata migration. No terrain, engine, player art, saves or other approved creature sprites were modified.

QA: all 34 PNGs verified 96×96 RGBA with transparency; new automated tests cover both registries, alias resolution, evolution stages and branches; test-only local browser fixture checks actual Index art and both combat sides.
