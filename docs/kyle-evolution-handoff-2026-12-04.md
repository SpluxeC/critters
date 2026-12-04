# Kyle's eleven evolution families

Base: v2.79 (a2d52724). PR24 registered 18 sprites, including two approved retags and corresponding learnsets (Echomind and Stormew), not merely eight sprites. It passed Pages with 203/235 regression tests and 32 pre-existing failures. v2.79 has 205/237 passing, same 32 failures, and mobile QA still times out at #shade.show.

This branch links eleven pairs without changing stable species IDs or increasing the 211 roster. Existing adult artwork is reused; four new front/back pairs registered. No player or save schema changes. Early adult wild encounters transfer to the base before evolution level; higher-level encounters stay adult. Existing authored trainer references are preserved. Adult stats rise at least 50 BST. Approved names and levels:

- cr-182-quartzling → Gemhorn (cr-144-gemhorn), Lv18
- cr-090-sludgekip → Marshling (cr-175-marshling), Lv18
- cr-026-emberpuff → Sootsnooze (cr-160-ashwhirl), Lv20
- cr-037-froststoat → Glacifang (cr-208-blizzlet), Lv22
- cr-040-driftkip → Steelmaw (cr-098-echomind), Lv22
- cr-038-brinefin → Voltbloom (cr-113-stormew), Lv20
- cr-039-coraloo → Psybell (cr-168-astralkip), Lv18
- cr-030-thornix → Venofrill (cr-204-shiverkin), Lv22
- cr-041-glintgill → Lumivolt (cr-145-ohmlet), Lv18
- cr-042-wavetail → Chirronin (cr-096-dimling), Lv22
- cr-043-icicleaf → Emberwing (cr-173-stinglet), Lv18

The mudskipper line keeps its current catalog typings (Venom/Ground → Water/Ground), including Marshling's Water gym role. Existing saved in-progress breeding pairs and eggs retain cached roots; newly assigned pairs should use new family roots. 115/211 illustrated, 66 standalone species after linking. Verify regression counts against baseline, not merely total passes.
