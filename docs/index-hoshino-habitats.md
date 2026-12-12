# Critter Index: Hoshino catch locations

The Index now reads the same configured zone pools and supplemental species as native Hoshino battles. It checks that each distinct pool has an eligible land, cave, or water tile. Habitat filters, card summaries, and catch details share this read-only projection. Where there is no native spawn, an evolution, starter, or story hint is used when known; the Index no longer reports an old placeholder habitat as a current wild catch. Legacy mode retains its own habitat list. No map, encounter, gate, roster, player, or save data changes.

Examples: Pompom on Route 3 (tall grass, Lv. 5–9), Glint on Route 10, Trefoli in Route 57 meadow, and Plip in Route 58 water. The three story sanctuaries are listed only after the existing tablet reveal.

Tested in portrait iPhone 13 emulation through Index search, the actual habitat filter, card selection and page controls. Pompom changed from three stale areas to the real Route 3 grass entry; verified Plip, Glint and Trefoli against the same native data and Skorvyr as an evolved form. Opening and using the Index did not change the saved Hoshino position. No uncaught browser errors; no physical device run.

All three focused tests passed. Full suite: 576/623, with the same 47 unrelated failures as the previous live baseline (573/620).
