# Early-route evolution links

Kyle requested working evolutions for early routes. Scruffin → Ruffguard Lv16 → Barkwarden Lv22; Falquill → Falrift Lv14 → Falgrath Lv25; Toxidot → Mothoxin Lv10. All stable IDs, stats, types, moves, art, gender ratios, and habitats retained. This is a separate PR; reconcile with sprite/type catalog PRs #10/#11 without overwriting changes.

## Additional approved evolution levels
Mossplate → Bramblevault 16; Sparkhorn → Thundelope 15; Pebblusk → Mastolith 20; Quilldash → Aerosaur 16; Sludgip → Toxotter 12 → Venomwake 24; Wispurr → Phantompaw 18; Mindwink → Seerclaw 20; Duskhound → Noctirush 20; Jewel Beetle stages 8 and 16. All existing art and IDs preserved. Owlish 16, Fire Bat 18 and Magmole → Volcanmole 22 remain pending correct roster-slot mappings. Sprigadon line is staged in PR #10.

## Evolution timing rule
Weaker species evolve early, most final forms by Lv32; only rare powerhouses later. Current evolutionReady already requires level >= minLevel; XP gain calls tryEvolveChain after each level-up so overleveled unevolved Critters catch up. Existing stone and time/area conditions still apply; fainted Critters cannot evolve until eligible. No engine change required.
