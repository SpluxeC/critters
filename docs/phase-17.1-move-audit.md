# Phase 17.1 — Emerald move library audit

Audit only. No live gameplay, assets, move IDs, descriptions, or species data are changed. Snapshot: game.js 86800149dc5af4fff17e61f2b7740d42bafba530; moves.json e717bdda879366e7b31dc2d7ef15f4faab3f2b4a; critters.json fd91c61c2a6fad1b6de605943d5851107c527eed. Reference: pret/pokeemerald src/data/battle_moves.h 82892120fa908a5c6ba2121b341d24b0033f7a7b (354 non-NONE records). Reference numbers and effect identifiers are factual comparison data, not copied descriptions or code. See https://github.com/pret/pokeemerald/blob/master/src/data/battle_moves.h and https://bulbapedia.bulbagarden.net/wiki/Damage_category.

## Findings

- 315 JSON moves plus seven runtime weather moves = 322; JSON moveCount says 312 (stale metadata). 211 species, 1,621 combined authored learnset entries. No duplicate move IDs/names, duplicate same-level learnset entries, or unresolved learnset references.
- 75 category mismatches under the provisional mapping below. 28 damaging moves in types without a direct Gen III counterpart.
- 81 moves not referenced by an authored species learnset; this is not proof of unreachable moves because fallback pools and trainer loadouts may reference them. Do not delete.
- 87 illustrative candidate comparisons (not equivalence claims), 3 protected starter signatures, 60 custom review rows, 172 other review rows. Do not rename a move into a misleading reference if its effects remain different; multiple candidates for the same name require unique-name resolution.
- Protected Tidal Heart, Bedrock Vow, Storm Promise. Preserve IDs even if names change. Keep rare types and custom mechanics; no Pokémon species or descriptions are imported.
- Standard category mapping: Fire, Water, Grass, Electric, Ice, Psychic, Dragon special; Normal, Fighting, Ground, Flying, Rock, Ghost, Steel physical. Venom=Poison (physical), Shadow=Dark (special) are proposed functional analogues, not a request to rename types. Beast, Primordial, Typeless require a design decision. No Bug type is introduced.
- Existing template move progression (recurring power/PP/accuracy tiers) produces repeated roles. Review individual effects, not just numeric values. PP migration must clamp remaining PP and must not refill saved moves unintentionally.
- Status moves with self/field targets currently skip accuracy checks; null accuracy and 100% accuracy are distinct. Direct freeze, custom ailments, max-HP recoil, partial guard and type terrain are not exact Emerald counterparts.
- Damage engine currently combines modifiers after base calculation, so staged truncation, weather/burn placement and critical interactions need Phase 18 tests. Priority exists, but move-specific priority values, multi-hit, fixed damage, variable power, drain, charge/hidden-state, trapping, screens, hazards, critical stages, immunity and double-target damage need review.
- Runtime weather entries are not in the JSON master catalog; consolidate in a later phase with matching loader, learnset, and cache updates. Do not duplicate IDs. Existing weather implementation stays intact.
- Phase 17.2: choose clearer generic labels only where existing behavior matches or the planned effect change is explicit. 17.3 preserve signatures; 17.4 compare values; 17.5 category migration and balance; 17.6 write descriptions from implemented effects; 17.7 implement missing effects; 17.8 verify species/level/coverage; 17.9 test save IDs and PP. Animation/audio excluded.
- Limitation: reference comparisons are curated, not a one-to-one port of all 354 Emerald moves. Unmatched entries require design review. No runtime playtest was performed.

## Complete per-move inventory

Current and reference numeric fields are power / accuracy / PP / priority. Reference accuracy zero is the source encoding, not a literal 0% hit rate. Reference effect names indicate behavior to check; no automatic mapping. Learned count is number of distinct species, excluding trainer/fallback-only references. Status moves keep status category.

| Stable ID | Current name | Type | Current category | Current values | Current effect | Species | Proposed category | Emerald comparison (reference values; effect) | Disposition | Review flags |
|---|---|---|---|---|---|---:|---|---|---|---|
| cinder-tap | Cinder Tap | Fire | physical | 35/100/30/0 | — | 8 | special | — | Retain / review | category mismatch |
| embercoil | Embercoil | Fire | special | 40/100/25/0 | ailment: burn | 8 | special | EMBER (40/100/25/0; BURN_HIT) | Compare / rename candidate | — |
| kindle-heart | Kindle Heart | Fire | status | 0/100/20/0 | raise_stat | 10 | status | — | Retain / review | — |
| ash-veil | Ash Veil | Fire | status | 0/95/20/0 | lower_stat | 7 | status | — | Retain / review | — |
| furnace-claw | Furnace Claw | Fire | physical | 55/100/20/0 | — | 4 | special | FIRE PUNCH (75/100/15/0; BURN_HIT) | Compare / rename candidate | category mismatch; reference differs: power, pp |
| blazeline | Blazeline | Fire | special | 60/95/20/0 | — | 7 | special | — | Retain / review | — |
| singe-mark | Singe Mark | Fire | status | 0/90/15/0 | ailment: burn | 4 | status | WILL O WISP (0/75/15/0; WILL_O_WISP) | Compare / rename candidate | reference differs: accuracy |
| coalguard | Coalguard | Fire | status | 0/100/15/0 | raise_stat | 8 | status | — | Retain / review | — |
| scorch-lunge | Scorch Lunge | Fire | physical | 75/95/15/0 | lower_stat | 7 | special | — | Retain / review | category mismatch |
| magma-whorl | Magma Whorl | Fire | special | 80/95/15/0 | ailment: burn | 11 | special | — | Retain / review | — |
| heat-haze | Heat Haze | Fire | status | 0/100/10/0 | terrain: fire-zone | 4 | status | — | Retain custom / review | — |
| pyre-talon | Pyre Talon | Fire | physical | 90/90/10/0 | — | 4 | special | — | Retain / review | category mismatch |
| flare-torrent | Flare Torrent | Fire | special | 95/90/10/0 | — | 6 | special | FLAMETHROWER (95/100/15/0; BURN_HIT) | Compare / rename candidate | reference differs: accuracy, pp |
| wildfire-rhythm | Wildfire Rhythm | Fire | status | 0/100/10/0 | raise_stat | 3 | status | — | Retain / review | — |
| volcanic-rend | Volcanic Rend | Fire | physical | 110/85/5/0 | recoil | 10 | special | TAKE DOWN (90/85/20/0; RECOIL) | Compare / rename candidate | category mismatch; max-HP recoil; review damage-based; reference differs: power, pp |
| sunforge-surge | Sunforge Surge | Fire | special | 120/85/5/0 | recharge | 12 | special | BLAST BURN (150/90/5/0; RECHARGE) | Compare / rename candidate | reference differs: power, accuracy |
| ripple-jab | Ripple Jab | Water | physical | 35/100/30/0 | — | 11 | special | — | Retain / review | category mismatch |
| brook-dart | Brook Dart | Water | special | 40/100/25/0 | — | 10 | special | WATER GUN (40/100/25/0; HIT) | Compare / rename candidate | — |
| tidal-calm | Tidal Calm | Water | status | 0/100/20/0 | raise_stat | 6 | status | — | Retain / review | — |
| mist-curtain | Mist Curtain | Water | status | 0/95/20/0 | lower_stat | 2 | status | — | Retain / review | — |
| current-lash | Current Lash | Water | physical | 55/100/20/0 | — | 5 | special | — | Retain / review | category mismatch |
| foam-burst | Foam Burst | Water | special | 60/95/20/0 | — | 7 | special | BUBBLE BEAM (65/100/20/0; SPEED_DOWN_HIT) | Compare / rename candidate | reference differs: power, accuracy |
| drench-mark | Drench Mark | Water | status | 0/90/15/0 | ailment: drench | 5 | status | — | Retain / review | — |
| reef-shell | Reef Shell | Water | status | 0/100/15/0 | raise_stat | 2 | status | — | Retain / review | — |
| undertow-grip | Undertow Grip | Water | physical | 75/95/15/0 | lower_stat | 4 | special | — | Retain / review | category mismatch |
| rainneedle | Rainneedle | Water | special | 80/95/15/0 | ailment: drench | 4 | special | — | Retain / review | — |
| floodplain | Floodplain | Water | status | 0/100/10/0 | terrain: water-zone | 3 | status | — | Retain custom / review | — |
| breaker-fang | Breaker Fang | Water | physical | 90/90/10/0 | — | 4 | special | — | Retain / review | category mismatch |
| tidewell | Tidewell | Water | special | 95/90/10/0 | — | 3 | special | SURF (95/100/15/0; HIT) | Compare / rename candidate | reference differs: accuracy, pp; verify reference targeting |
| riverstep | Riverstep | Water | status | 0/100/10/0 | raise_stat | 5 | status | — | Retain / review | — |
| abyss-break | Abyss Break | Water | physical | 110/85/5/0 | recoil | 4 | special | — | Retain / review | category mismatch; max-HP recoil; review damage-based |
| moonwell-deluge | Moonwell Deluge | Water | special | 120/85/5/0 | recharge | 4 | special | HYDRO CANNON (150/90/5/0; RECHARGE) | Compare / rename candidate | reference differs: power, accuracy |
| leaf-nudge | Leaf Nudge | Grass | physical | 35/100/30/0 | — | 8 | special | VINE WHIP (35/100/10/0; HIT) | Compare / rename candidate | category mismatch; reference differs: pp |
| pollen-stitch | Pollen Stitch | Grass | special | 40/100/25/0 | ailment: sleep | 9 | special | — | Retain / review | — |
| green-vigor | Green Vigor | Grass | status | 0/100/20/0 | raise_stat | 8 | status | — | Retain / review | — |
| frond-screen | Frond Screen | Grass | status | 0/95/20/0 | lower_stat | 8 | status | — | Retain / review | — |
| briar-swipe | Briar Swipe | Grass | physical | 55/100/20/0 | — | 6 | special | RAZOR LEAF (55/95/25/0; HIGH_CRITICAL) | Compare / rename candidate | category mismatch; reference differs: accuracy, pp; verify reference targeting |
| clover-gust | Clover Gust | Grass | special | 60/95/20/0 | — | 4 | special | — | Retain / review | — |
| spore-tangle | Spore Tangle | Grass | status | 0/90/15/0 | ailment: entangle | 3 | status | — | Retain / review | — |
| bark-shelter | Bark Shelter | Grass | status | 0/100/15/0 | raise_stat | 3 | status | — | Retain / review | — |
| thornpath | Thornpath | Grass | physical | 75/95/15/0 | lower_stat | 3 | special | — | Retain / review | category mismatch |
| sunpetal | Sunpetal | Grass | special | 80/95/15/0 | ailment: entangle | 3 | special | — | Retain / review | — |
| verdant-field | Verdant Field | Grass | status | 0/100/10/0 | terrain: grass-zone | 3 | status | — | Retain custom / review | — |
| vine-scythe | Vine Scythe | Grass | physical | 90/90/10/0 | — | 3 | special | LEAF BLADE (70/100/15/0; HIGH_CRITICAL) | Compare / rename candidate | category mismatch; reference differs: power, accuracy, pp |
| canopy-ray | Canopy Ray | Grass | special | 95/90/10/0 | — | 4 | special | — | Retain / review | — |
| rootbound-tempo | Rootbound Tempo | Grass | status | 0/100/10/0 | raise_stat | 3 | status | — | Retain / review | — |
| ironwood-crash | Ironwood Crash | Grass | physical | 110/85/5/0 | recoil | 5 | special | — | Retain / review | category mismatch; max-HP recoil; review damage-based |
| elderbloom | Elderbloom | Grass | special | 120/85/5/0 | recharge | 6 | special | FRENZY PLANT (150/90/5/0; RECHARGE) | Compare / rename candidate | reference differs: power, accuracy |
| pebble-knock | Pebble Knock | Rock | physical | 35/100/30/0 | — | 8 | physical | ROCK THROW (50/90/15/0; HIT) | Compare / rename candidate | reference differs: power, accuracy, pp |
| quartz-ray | Quartz Ray | Rock | special | 40/100/25/0 | — | 7 | physical | — | Retain / review | category mismatch |
| stone-resolve | Stone Resolve | Rock | status | 0/100/20/0 | raise_stat | 5 | status | — | Retain / review | — |
| grit-cloud | Grit Cloud | Rock | status | 0/95/20/0 | lower_stat | 8 | status | SAND ATTACK (0/100/15/0; ACCURACY_DOWN) | Compare / rename candidate | reference differs: accuracy, pp |
| crag-tackle | Crag Tackle | Rock | physical | 55/100/20/0 | — | 6 | physical | — | Retain / review | — |
| shardbeam | Shardbeam | Rock | special | 60/95/20/0 | — | 7 | physical | — | Retain / review | category mismatch |
| gravel-snare | Gravel Snare | Rock | status | 0/90/15/0 | ailment: stagger | 1 | status | — | Retain / review | — |
| bedrock-brace | Bedrock Brace | Rock | status | 0/100/15/0 | raise_stat | 2 | status | — | Retain / review | — |
| flint-hammer | Flint Hammer | Rock | physical | 75/95/15/0 | lower_stat | 4 | physical | — | Retain / review | — |
| geode-burst | Geode Burst | Rock | special | 80/95/15/0 | ailment: flinch | 5 | physical | ROCK SLIDE (75/90/10/0; FLINCH_HIT) | Compare / rename candidate | category mismatch; reference differs: power, accuracy, pp; verify reference targeting |
| seismic-ridge | Seismic Ridge | Rock | status | 0/100/10/0 | terrain: rock-zone | 3 | status | — | Retain custom / review | — |
| obsidian-edge | Obsidian Edge | Rock | physical | 90/90/10/0 | — | 2 | physical | — | Retain / review | — |
| crystal-fault | Crystal Fault | Rock | special | 95/90/10/0 | — | 5 | physical | — | Retain / review | category mismatch |
| mountain-stance | Mountain Stance | Rock | status | 0/100/10/0 | raise_stat | 1 | status | — | Retain / review | — |
| boulderfall | Boulderfall | Rock | physical | 110/85/5/0 | recoil | 7 | physical | — | Retain / review | max-HP recoil; review damage-based |
| continental-split | Continental Split | Rock | special | 120/85/5/0 | recharge | 5 | physical | — | Retain / review | category mismatch |
| spark-nudge | Spark Nudge | Electric | physical | 35/100/30/0 | — | 11 | special | SPARK (65/100/20/0; PARALYZE_HIT) | Compare / rename candidate | category mismatch; reference differs: power, pp |
| circuit-flicker | Circuit Flicker | Electric | special | 40/100/25/0 | — | 12 | special | THUNDER SHOCK (40/100/30/0; PARALYZE_HIT) | Compare / rename candidate | reference differs: pp |
| coil-charge | Coil Charge | Electric | status | 0/100/20/0 | raise_stat | 6 | status | — | Retain / review | — |
| static-blur | Static Blur | Electric | status | 0/95/20/0 | lower_stat | 8 | status | — | Retain / review | — |
| arc-talon | Arc Talon | Electric | physical | 55/100/20/0 | — | 10 | special | — | Retain / review | category mismatch |
| voltstream | Voltstream | Electric | special | 60/95/20/0 | — | 10 | special | — | Retain / review | — |
| nerve-jolt | Nerve Jolt | Electric | status | 0/90/15/0 | ailment: paralysis | 4 | status | THUNDER WAVE (0/100/20/0; PARALYZE) | Compare / rename candidate | reference differs: accuracy, pp |
| grounding-field | Grounding Field | Electric | status | 0/100/15/0 | raise_stat | 4 | status | — | Retain / review | — |
| ion-rush | Ion Rush | Electric | physical | 75/95/15/0 | lower_stat | 5 | special | — | Retain / review | category mismatch |
| plasma-needle | Plasma Needle | Electric | special | 80/95/15/0 | ailment: paralysis | 8 | special | — | Retain / review | — |
| storm-net | Storm Net | Electric | status | 0/100/10/0 | terrain: electric-zone | 4 | status | — | Retain custom / review | — |
| thunderhook | Thunderhook | Electric | physical | 90/90/10/0 | — | 3 | special | — | Retain / review | category mismatch |
| skywire-flash | Skywire Flash | Electric | special | 95/90/10/0 | — | 3 | special | THUNDERBOLT (95/100/15/0; PARALYZE_HIT) | Compare / rename candidate | reference differs: accuracy, pp |
| surge-cycle | Surge Cycle | Electric | status | 0/100/10/0 | raise_stat | 8 | status | — | Retain / review | — |
| overcurrent | Overcurrent | Electric | physical | 110/85/5/0 | recoil | 10 | special | — | Retain / review | category mismatch; max-HP recoil; review damage-based |
| tempest-conduit | Tempest Conduit | Electric | special | 120/85/5/0 | recharge | 13 | special | — | Retain / review | — |
| frost-nip | Frost Nip | Ice | physical | 35/100/30/0 | — | 7 | special | — | Retain / review | category mismatch |
| snowmelt-ray | Snowmelt Ray | Ice | special | 40/100/25/0 | — | 7 | special | POWDER SNOW (40/100/25/0; FREEZE_HIT) | Compare / rename candidate | verify reference targeting |
| cold-focus | Cold Focus | Ice | status | 0/100/20/0 | raise_stat | 7 | status | — | Retain / review | — |
| hail-screen | Hail Screen | Ice | status | 0/95/20/0 | lower_stat | 4 | status | — | Retain / review | — |
| rime-claw | Rime Claw | Ice | physical | 55/100/20/0 | — | 4 | special | ICE PUNCH (75/100/15/0; FREEZE_HIT) | Compare / rename candidate | category mismatch; reference differs: power, pp |
| glacier-lance | Glacier Lance | Ice | special | 60/95/20/0 | ailment: freeze | 4 | special | ICE BEAM (95/100/10/0; FREEZE_HIT) | Compare / rename candidate | reference differs: power, accuracy, pp |
| chillbind | Chillbind | Ice | status | 0/90/15/0 | ailment: freeze | 4 | status | — | Retain / review | direct freeze |
| permafrost-skin | Permafrost Skin | Ice | status | 0/100/15/0 | raise_stat | 7 | status | — | Retain / review | — |
| sleet-slash | Sleet Slash | Ice | physical | 75/95/15/0 | lower_stat | 5 | special | — | Retain / review | category mismatch |
| prism-flurry | Prism Flurry | Ice | special | 80/95/15/0 | ailment: freeze | 5 | special | — | Retain / review | — |
| whiteout | Whiteout | Ice | status | 0/100/10/0 | terrain: ice-zone | 5 | status | — | Retain custom / review | — |
| icicle-rend | Icicle Rend | Ice | physical | 90/90/10/0 | — | 3 | special | — | Retain / review | category mismatch |
| frozen-arc | Frozen Arc | Ice | special | 95/90/10/0 | — | 3 | special | BLIZZARD (120/70/5/0; FREEZE_HIT) | Compare / rename candidate | reference differs: power, accuracy, pp; verify reference targeting |
| winter-stillness | Winter Stillness | Ice | status | 0/100/10/0 | raise_stat | 3 | status | — | Retain / review | — |
| avalanche-rush | Avalanche Rush | Ice | physical | 110/85/5/0 | recoil | 8 | special | — | Retain / review | category mismatch; max-HP recoil; review damage-based |
| polar-crown | Polar Crown | Ice | special | 120/85/5/0 | recharge | 11 | special | — | Retain / review | — |
| feather-jab | Feather Jab | Flying | physical | 35/100/30/0 | — | 8 | physical | PECK (35/100/35/0; HIT) | Compare / rename candidate | reference differs: pp |
| gale-whisper | Gale Whisper | Flying | special | 40/100/25/0 | — | 7 | physical | GUST (40/100/35/0; GUST) | Compare / rename candidate | category mismatch; reference differs: pp |
| updraft-poise | Updraft Poise | Flying | status | 0/100/20/0 | raise_stat | 9 | status | — | Retain / review | — |
| dustwing | Dustwing | Flying | status | 0/95/20/0 | lower_stat | 9 | status | — | Retain / review | — |
| wingline-cut | Wingline Cut | Flying | physical | 55/100/20/0 | — | 9 | physical | WING ATTACK (60/100/35/0; HIT) | Compare / rename candidate | reference differs: power, pp |
| zephyr-needle | Zephyr Needle | Flying | special | 60/95/20/0 | — | 9 | physical | — | Retain / review | category mismatch |
| airlock-gust | Airlock Gust | Flying | status | 0/90/15/0 | ailment: confusion | 4 | status | SUPERSONIC (0/55/20/0; CONFUSE) | Compare / rename candidate | reference differs: accuracy, pp |
| tailwind-shroud | Tailwind Shroud | Flying | status | 0/100/15/0 | raise_stat | 4 | status | — | Retain / review | — |
| skyhook | Skyhook | Flying | physical | 75/95/15/0 | lower_stat | 3 | physical | — | Retain / review | — |
| cloudpiercer | Cloudpiercer | Flying | special | 80/95/15/0 | ailment: confusion | 4 | physical | — | Retain / review | category mismatch |
| crosswind | Crosswind | Flying | status | 0/100/10/0 | terrain: flying-zone | 3 | status | — | Retain custom / review | — |
| raptor-dive | Raptor Dive | Flying | physical | 90/90/10/0 | — | 2 | physical | — | Retain / review | — |
| cyclone-sweep | Cyclone Sweep | Flying | special | 95/90/10/0 | — | 5 | physical | — | Retain / review | category mismatch |
| aerial-rhythm | Aerial Rhythm | Flying | status | 0/100/10/0 | raise_stat | 4 | status | — | Retain / review | — |
| stormtalon | Stormtalon | Flying | physical | 110/85/5/0 | recoil | 7 | physical | TAKE DOWN (90/85/20/0; RECOIL) | Compare / rename candidate | max-HP recoil; review damage-based; reference differs: power, pp |
| horizon-break | Horizon Break | Flying | special | 120/85/5/0 | recharge | 8 | physical | — | Retain / review | category mismatch |
| shade-scratch | Shade Scratch | Shadow | physical | 35/100/30/0 | — | 10 | special | BITE (60/100/25/0; FLINCH_HIT) | Compare / rename candidate | category mismatch; reference differs: power, pp |
| dusk-thread | Dusk Thread | Shadow | special | 40/100/25/0 | — | 7 | special | — | Retain / review | — |
| quiet-resolve | Quiet Resolve | Shadow | status | 0/100/20/0 | raise_stat | 9 | status | — | Retain / review | — |
| blindfold-mist | Blindfold Mist | Shadow | status | 0/95/20/0 | lower_stat | 6 | status | — | Retain / review | — |
| umbral-talon | Umbral Talon | Shadow | physical | 55/100/20/0 | — | 7 | special | FAINT ATTACK (60/0/20/0; ALWAYS_HIT) | Compare / rename candidate | category mismatch; reference differs: power, accuracy |
| gloam-dart | Gloam Dart | Shadow | special | 60/95/20/0 | — | 7 | special | — | Retain / review | — |
| dread-whisper | Dread Whisper | Shadow | status | 0/90/15/0 | ailment: dread | 7 | status | — | Retain / review | — |
| nightmantle | Nightmantle | Shadow | status | 0/100/15/0 | raise_stat | 5 | status | — | Retain / review | — |
| eclipse-slice | Eclipse Slice | Shadow | physical | 75/95/15/0 | lower_stat | 6 | special | CRUNCH (80/100/15/0; SPECIAL_DEFENSE_DOWN_HIT) | Compare / rename candidate | category mismatch; reference differs: power, accuracy |
| blackglass-beam | Blackglass Beam | Shadow | special | 80/95/15/0 | ailment: dread | 8 | special | — | Retain / review | — |
| long-shadow | Long Shadow | Shadow | status | 0/100/10/0 | terrain: shadow-zone | 5 | status | — | Retain custom / review | — |
| nocturne-rend | Nocturne Rend | Shadow | physical | 90/90/10/0 | — | 3 | special | — | Retain / review | category mismatch |
| void-lantern | Void Lantern | Shadow | special | 95/90/10/0 | — | 3 | special | — | Retain / review | — |
| cloakstep | Cloakstep | Shadow | status | 0/100/10/0 | raise_stat | 8 | status | — | Retain / review | — |
| abyssal-hook | Abyssal Hook | Shadow | physical | 110/85/5/0 | recoil | 12 | special | — | Retain / review | category mismatch; max-HP recoil; review damage-based |
| midnight-bloom | Midnight Bloom | Shadow | special | 120/85/5/0 | recharge | 11 | special | — | Retain / review | — |
| specter-tap | Specter Tap | Ghost | physical | 35/100/30/0 | — | 7 | physical | LICK (20/100/30/0; PARALYZE_HIT) | Compare / rename candidate | reference differs: power |
| wisp-murmur | Wisp Murmur | Ghost | special | 40/100/25/0 | — | 7 | physical | — | Retain / review | category mismatch |
| spirit-focus | Spirit Focus | Ghost | status | 0/100/20/0 | raise_stat | 8 | status | — | Retain / review | — |
| fading-curtain | Fading Curtain | Ghost | status | 0/95/20/0 | lower_stat | 7 | status | — | Retain / review | — |
| phantom-clasp | Phantom Clasp | Ghost | physical | 55/100/20/0 | — | 8 | physical | — | Retain / review | — |
| ectoshard | Ectoshard | Ghost | special | 60/95/20/0 | — | 8 | physical | SHADOW PUNCH (60/0/20/0; ALWAYS_HIT) | Compare / rename candidate | category mismatch; reference differs: accuracy |
| haunt-mark | Haunt Mark | Ghost | status | 0/90/15/0 | ailment: haunt | 5 | status | — | Retain / review | — |
| graveglass-ward | Graveglass Ward | Ghost | status | 0/100/15/0 | raise_stat | 9 | status | — | Retain / review | — |
| veil-ripper | Veil Ripper | Ghost | physical | 75/95/15/0 | lower_stat | 5 | physical | — | Retain / review | — |
| moonlit-echo | Moonlit Echo | Ghost | special | 80/95/15/0 | ailment: haunt | 6 | physical | SHADOW BALL (80/100/15/0; SPECIAL_DEFENSE_DOWN_HIT) | Compare / rename candidate | category mismatch; reference differs: accuracy |
| haunted-ground | Haunted Ground | Ghost | status | 0/100/10/0 | terrain: ghost-zone | 6 | status | — | Retain custom / review | — |
| soulhook | Soulhook | Ghost | physical | 90/90/10/0 | — | 6 | physical | — | Retain / review | — |
| hollow-star | Hollow Star | Ghost | special | 95/90/10/0 | — | 9 | physical | — | Retain / review | category mismatch |
| afterimage-waltz | Afterimage Waltz | Ghost | status | 0/100/10/0 | raise_stat | 5 | status | — | Retain / review | — |
| grim-reprise | Grim Reprise | Ghost | physical | 110/85/5/0 | recoil | 10 | physical | — | Retain / review | max-HP recoil; review damage-based |
| beyondlight | Beyondlight | Ghost | special | 120/85/5/0 | recharge | 10 | physical | — | Retain / review | category mismatch |
| scale-knock | Scale Knock | Dragon | physical | 35/100/30/0 | — | 0 | special | — | Retain / review | category mismatch; no authored learnset |
| wyrm-gleam | Wyrm Gleam | Dragon | special | 40/100/25/0 | — | 0 | special | — | Retain / review | no authored learnset |
| ancient-bearing | Ancient Bearing | Dragon | status | 0/100/20/0 | raise_stat | 0 | status | — | Retain / review | no authored learnset |
| drake-glare | Drake Glare | Dragon | status | 0/95/20/0 | lower_stat | 1 | status | — | Retain / review | — |
| fangwheel | Fangwheel | Dragon | physical | 55/100/20/0 | — | 0 | special | — | Retain / review | category mismatch; no authored learnset |
| draconic-pulse | Draconic Pulse | Dragon | special | 60/95/20/0 | — | 0 | special | DRAGON BREATH (60/100/20/0; PARALYZE_HIT) | Compare / rename candidate | no authored learnset; reference differs: accuracy |
| dominion-cry | Dominion Cry | Dragon | status | 0/90/15/0 | ailment: intimidate | 0 | status | — | Retain / review | no authored learnset |
| scale-bastion | Scale Bastion | Dragon | status | 0/100/15/0 | raise_stat | 0 | status | — | Retain / review | no authored learnset |
| clawstorm | Clawstorm | Dragon | physical | 75/95/15/0 | lower_stat | 1 | special | — | Retain / review | category mismatch |
| comet-breath | Comet Breath | Dragon | special | 80/95/15/0 | ailment: intimidate | 1 | special | — | Retain / review | — |
| elder-territory | Elder Territory | Dragon | status | 0/100/10/0 | terrain: dragon-zone | 0 | status | — | Retain custom / review | no authored learnset |
| skybreaker | Skybreaker | Dragon | physical | 90/90/10/0 | — | 0 | special | — | Retain / review | category mismatch; no authored learnset |
| primal-flare | Primal Flare | Dragon | special | 95/90/10/0 | — | 0 | special | — | Retain / review | no authored learnset |
| dragonstep | Dragonstep | Dragon | status | 0/100/10/0 | raise_stat | 1 | status | DRAGON DANCE (0/0/20/0; DRAGON_DANCE) | Compare / rename candidate | reference differs: accuracy, pp; verify reference targeting |
| crownshatter | Crownshatter | Dragon | physical | 110/85/5/0 | recoil | 1 | special | — | Retain / review | category mismatch; max-HP recoil; review damage-based |
| genesis-roar | Genesis Roar | Dragon | special | 120/85/5/0 | recharge | 0 | special | — | Retain / review | no authored learnset |
| toxin-pin | Toxin Pin | Venom | physical | 35/100/30/0 | ailment: poison | 7 | physical | POISON STING (15/100/35/0; POISON_HIT) | Compare / rename candidate | reference differs: power, pp |
| mire-spray | Mire Spray | Venom | special | 40/100/25/0 | — | 10 | physical | ACID (40/100/30/0; DEFENSE_DOWN_HIT) | Compare / rename candidate | category mismatch; reference differs: pp; verify reference targeting |
| bitter-focus | Bitter Focus | Venom | status | 0/100/20/0 | raise_stat | 10 | status | — | Retain / review | — |
| noxious-screen | Noxious Screen | Venom | status | 0/95/20/0 | lower_stat | 9 | status | — | Retain / review | — |
| fang-drip | Fang Drip | Venom | physical | 55/100/20/0 | — | 8 | physical | — | Retain / review | — |
| venom-hiss | Venom Hiss | Venom | special | 60/95/20/0 | — | 5 | physical | — | Retain / review | category mismatch |
| septic-sting | Septic Sting | Venom | status | 0/90/15/0 | ailment: poison | 7 | status | POISON POWDER (0/75/35/0; POISON) | Compare / rename candidate | reference differs: accuracy, pp |
| antidote-skin | Antidote Skin | Venom | status | 0/100/15/0 | raise_stat | 4 | status | — | Retain / review | — |
| corrode-claw | Corrode Claw | Venom | physical | 75/95/15/0 | lower_stat | 7 | physical | — | Retain / review | — |
| sporegas | Sporegas | Venom | special | 80/95/15/0 | ailment: poison | 4 | physical | SLUDGE BOMB (90/100/10/0; POISON_HIT) | Compare / rename candidate | category mismatch; reference differs: power, accuracy, pp |
| poison-marsh | Poison Marsh | Venom | status | 0/100/10/0 | terrain: venom-zone | 7 | status | — | Retain custom / review | — |
| viper-rend | Viper Rend | Venom | physical | 90/90/10/0 | — | 5 | physical | — | Retain / review | — |
| miasma-lance | Miasma Lance | Venom | special | 95/90/10/0 | ailment: toxic | 5 | physical | TOXIC (0/85/10/0; TOXIC) | Compare / rename candidate | category mismatch; reference differs: power, accuracy; damage/status semantic mismatch |
| viral-surge | Viral Surge | Venom | status | 0/100/10/0 | raise_stat | 4 | status | — | Retain / review | — |
| acidfall | Acidfall | Venom | physical | 110/85/5/0 | recoil | 13 | physical | — | Retain / review | max-HP recoil; review damage-based |
| plague-bloom | Plague Bloom | Venom | special | 120/85/5/0 | recharge | 12 | physical | — | Retain / review | category mismatch |
| paw-swat | Paw Swat | Beast | physical | 35/100/30/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| howl-burst | Howl Burst | Beast | special | 40/100/25/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| pack-resolve | Pack Resolve | Beast | status | 0/100/20/0 | raise_stat | 0 | status | — | Retain custom / review | no authored learnset |
| predator-stare | Predator Stare | Beast | status | 0/95/20/0 | lower_stat | 1 | status | — | Retain custom / review | — |
| rending-pounce | Rending Pounce | Beast | physical | 55/100/20/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| primal-yowl | Primal Yowl | Beast | special | 60/95/20/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| territory-mark | Territory Mark | Beast | status | 0/90/15/0 | ailment: bleed | 0 | status | — | Retain custom / review | no authored learnset |
| hideguard | Hideguard | Beast | status | 0/100/15/0 | raise_stat | 1 | status | — | Retain custom / review | — |
| razor-stampede | Razor Stampede | Beast | physical | 75/95/15/0 | lower_stat | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| hunters-call | Hunter's Call | Beast | special | 80/95/15/0 | ailment: bleed | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| wildground | Wildground | Beast | status | 0/100/10/0 | terrain: beast-zone | 0 | status | — | Retain custom / review | no authored learnset |
| feral-tusk | Feral Tusk | Beast | physical | 90/90/10/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| predators-roar | Predator's Roar | Beast | special | 95/90/10/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| instinct-dance | Instinct Dance | Beast | status | 0/100/10/0 | raise_stat | 0 | status | — | Retain custom / review | no authored learnset |
| alpha-maul | Alpha Maul | Beast | physical | 110/85/5/0 | recoil | 1 | TBD | — | Retain custom / review | custom category; max-HP recoil; review damage-based |
| savage-dominion | Savage Dominion | Beast | special | 120/85/5/0 | recharge | 1 | TBD | — | Retain custom / review | custom category |
| relic-jab | Relic Jab | Primordial | physical | 35/100/30/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| origin-spark | Origin Spark | Primordial | special | 40/100/25/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| firstlight-focus | Firstlight Focus | Primordial | status | 0/100/20/0 | raise_stat | 1 | status | — | Retain custom / review | — |
| ageveil | Ageveil | Primordial | status | 0/95/20/0 | lower_stat | 0 | status | — | Retain custom / review | no authored learnset |
| epoch-knuckle | Epoch Knuckle | Primordial | physical | 55/100/20/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| ancient-glyph | Ancient Glyph | Primordial | special | 60/95/20/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| timemark | Timemark | Primordial | status | 0/90/15/0 | ailment: fracture | 1 | status | — | Retain custom / review | — |
| amber-aegis | Amber Aegis | Primordial | status | 0/100/15/0 | raise_stat | 0 | status | — | Retain custom / review | no authored learnset |
| rift-cleave | Rift Cleave | Primordial | physical | 75/95/15/0 | lower_stat | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| genesis-beam | Genesis Beam | Primordial | special | 80/95/15/0 | ailment: fracture | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| cradle-realm | Cradle Realm | Primordial | status | 0/100/10/0 | terrain: primordial-zone | 0 | status | — | Retain custom / review | no authored learnset |
| monolith-crush | Monolith Crush | Primordial | physical | 90/90/10/0 | — | 1 | TBD | — | Retain custom / review | custom category |
| origin-current | Origin Current | Primordial | special | 95/90/10/0 | — | 1 | TBD | — | Retain custom / review | custom category |
| aeon-rhythm | Aeon Rhythm | Primordial | status | 0/100/10/0 | raise_stat | 0 | status | — | Retain custom / review | no authored learnset |
| timeworn-rupture | Timeworn Rupture | Primordial | physical | 110/85/5/0 | recoil | 0 | TBD | — | Retain custom / review | custom category; no authored learnset; max-HP recoil; review damage-based |
| first-dawn | First Dawn | Primordial | special | 120/85/5/0 | recharge | 1 | TBD | — | Retain custom / review | custom category |
| mind-tap | Mind Tap | Psychic | physical | 35/100/30/0 | — | 10 | special | — | Retain / review | category mismatch |
| thought-needle | Thought Needle | Psychic | special | 40/100/25/0 | — | 11 | special | CONFUSION (50/100/25/0; CONFUSE_HIT) | Compare / rename candidate | reference differs: power |
| calm-center | Calm Center | Psychic | status | 0/100/20/0 | raise_stat | 8 | status | CALM MIND (0/0/20/0; CALM_MIND) | Compare / rename candidate | reference differs: accuracy; verify reference targeting |
| blurred-senses | Blurred Senses | Psychic | status | 0/95/20/0 | lower_stat | 7 | status | — | Retain / review | — |
| psyche-push | Psyche Push | Psychic | physical | 55/100/20/0 | — | 5 | special | — | Retain / review | category mismatch |
| neuron-prism | Neuron Prism | Psychic | special | 60/95/20/0 | ailment: sleep | 6 | special | — | Retain / review | — |
| confound | Confound | Psychic | status | 0/90/15/0 | ailment: confusion | 7 | status | CONFUSE RAY (0/100/10/0; CONFUSE) | Compare / rename candidate | reference differs: accuracy, pp |
| thoughtwall | Thoughtwall | Psychic | status | 0/100/15/0 | raise_stat | 3 | status | LIGHT SCREEN (0/0/30/0; LIGHT_SCREEN) | Compare / rename candidate | reference differs: accuracy, pp; verify reference targeting |
| willbreaker | Willbreaker | Psychic | physical | 75/95/15/0 | lower_stat | 3 | special | — | Retain / review | category mismatch |
| astral-line | Astral Line | Psychic | special | 80/95/15/0 | ailment: confusion | 5 | special | — | Retain / review | — |
| dreamfield | Dreamfield | Psychic | status | 0/100/10/0 | terrain: psychic-zone | 5 | status | — | Retain custom / review | — |
| mindscythe | Mindscythe | Psychic | physical | 90/90/10/0 | — | 6 | special | — | Retain / review | category mismatch |
| starlit-idea | Starlit Idea | Psychic | special | 95/90/10/0 | — | 5 | special | PSYCHIC (90/100/10/0; SPECIAL_DEFENSE_DOWN_HIT) | Compare / rename candidate | reference differs: power, accuracy |
| clairvoyant-beat | Clairvoyant Beat | Psychic | status | 0/100/10/0 | raise_stat | 7 | status | — | Retain / review | — |
| cerebral-crash | Cerebral Crash | Psychic | physical | 110/85/5/0 | recoil | 9 | special | — | Retain / review | category mismatch; max-HP recoil; review damage-based |
| infinite-focus | Infinite Focus | Psychic | special | 120/85/5/0 | recharge | 10 | special | — | Retain / review | — |
| training-jab | Training Jab | Fighting | physical | 35/100/30/0 | — | 7 | physical | KARATE CHOP (50/100/25/0; HIGH_CRITICAL) | Compare / rename candidate | reference differs: power, pp |
| spirit-thrust | Spirit Thrust | Fighting | special | 40/100/25/0 | — | 7 | physical | — | Retain / review | category mismatch |
| battle-breath | Battle Breath | Fighting | status | 0/100/20/0 | raise_stat | 9 | status | — | Retain / review | — |
| feint-stare | Feint Stare | Fighting | status | 0/95/20/0 | lower_stat | 7 | status | — | Retain / review | — |
| breaker-kick | Breaker Kick | Fighting | physical | 55/100/20/0 | ailment: flinch | 9 | physical | ROLLING KICK (60/85/15/0; FLINCH_HIT) | Compare / rename candidate | reference differs: power, accuracy, pp |
| force-palm | Force Palm | Fighting | special | 60/95/20/0 | — | 9 | physical | — | Retain / review | category mismatch |
| pressure-lock | Pressure Lock | Fighting | status | 0/90/15/0 | ailment: stagger | 4 | status | — | Retain / review | — |
| iron-guard | Iron Guard | Fighting | status | 0/100/15/0 | raise_stat | 7 | status | BULK UP (0/0/20/0; BULK_UP) | Compare / rename candidate | reference differs: accuracy, pp; verify reference targeting |
| spiral-elbow | Spiral Elbow | Fighting | physical | 75/95/15/0 | lower_stat | 3 | physical | — | Retain / review | — |
| kinetic-wave | Kinetic Wave | Fighting | special | 80/95/15/0 | ailment: flinch | 3 | physical | — | Retain / review | category mismatch |
| challenge-ring | Challenge Ring | Fighting | status | 0/100/10/0 | terrain: fighting-zone | 7 | status | — | Retain custom / review | — |
| comet-uppercut | Comet Uppercut | Fighting | physical | 90/90/10/0 | — | 5 | physical | SKY UPPERCUT (85/90/15/0; SKY_UPPERCUT) | Compare / rename candidate | reference differs: power, pp |
| focused-impact | Focused Impact | Fighting | special | 95/90/10/0 | — | 4 | physical | — | Retain / review | category mismatch |
| second-wind | Second Wind | Fighting | status | 0/100/10/0 | raise_stat | 3 | status | — | Retain / review | — |
| final-roundhouse | Final Roundhouse | Fighting | physical | 110/85/5/0 | recoil | 12 | physical | — | Retain / review | max-HP recoil; review damage-based |
| victory-burst | Victory Burst | Fighting | special | 120/85/5/0 | recharge | 11 | physical | — | Retain / review | category mismatch |
| opening-flick | Opening Flick | Typeless | physical | 30/100/35/1 | — | 51 | TBD | — | Retain custom / review | custom category |
| measured-blow | Measured Blow | Typeless | physical | 45/100/30/0 | — | 42 | TBD | POUND (40/100/35/0; HIT) | Compare / rename candidate | custom category; reference differs: power, pp |
| roundhouse-sweep | Roundhouse Sweep | Typeless | physical | 65/95/20/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| breakthrough | Breakthrough | Typeless | physical | 80/90/15/0 | lower_stat | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| last-stand | Last Stand | Typeless | physical | 100/85/5/0 | recoil | 0 | TBD | — | Retain custom / review | custom category; no authored learnset; max-HP recoil; review damage-based |
| quickstep | Quickstep | Typeless | status | 0/100/25/0 | raise_stat | 40 | status | AGILITY (0/0/30/0; SPEED_UP_2) | Compare / rename candidate | reference differs: accuracy, pp; verify reference targeting |
| steady-breath | Steady Breath | Typeless | status | 0/100/20/0 | raise_stat | 0 | status | — | Retain custom / review | no authored learnset |
| brace-up | Brace Up | Typeless | status | 0/100/20/0 | raise_stat | 39 | status | HARDEN (0/0/30/0; DEFENSE_UP) | Compare / rename candidate | reference differs: accuracy, pp; verify reference targeting |
| battle-sense | Battle Sense | Typeless | status | 0/100/15/0 | raise_stat | 0 | status | — | Retain custom / review | no authored learnset |
| tactical-swap | Tactical Swap | Typeless | status | 0/100/10/0 | switch | 0 | status | BATON PASS (0/0/40/0; BATON_PASS) | Compare / rename candidate | no authored learnset; reference differs: accuracy, pp; verify reference targeting |
| field-rally | Field Rally | Typeless | status | 0/100/10/0 | team_buff | 0 | status | — | Retain custom / review | no authored learnset |
| cover-partner | Cover Partner | Typeless | status | 0/100/10/0 | guard | 0 | status | PROTECT (0/0/10/3; PROTECT) | Compare / rename candidate | no authored learnset; not Protect equivalent; reference differs: accuracy, priority; verify reference targeting |
| restore-spark | Restore Spark | Typeless | status | 0/100/10/0 | heal | 0 | status | RECOVER (0/0/20/0; RESTORE_HP) | Compare / rename candidate | no authored learnset; reference differs: accuracy, pp; verify reference targeting |
| second-breath | Second Breath | Typeless | status | 0/100/5/0 | heal | 0 | status | — | Retain custom / review | no authored learnset |
| taunting-cry | Taunting Cry | Typeless | status | 0/100/15/0 | lower_stat | 0 | status | — | Retain custom / review | no authored learnset |
| watchful-eye | Watchful Eye | Typeless | status | 0/100/15/0 | reveal | 0 | status | FORESIGHT (0/100/40/0; FORESIGHT) | Compare / rename candidate | no authored learnset; reference differs: pp |
| echo-strike | Echo Strike | Typeless | special | 55/100/20/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| vibration-wave | Vibration Wave | Typeless | special | 75/95/15/0 | — | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| resonance-burst | Resonance Burst | Typeless | special | 100/85/5/0 | recharge | 0 | TBD | — | Retain custom / review | custom category; no authored learnset |
| helping-signal | Helping Signal | Typeless | status | 0/100/15/0 | team_buff | 0 | status | HELPING HAND (0/100/20/5; HELPING_HAND) | Compare / rename candidate | no authored learnset; reference differs: pp, priority; verify reference targeting |
| clean-slate | Clean Slate | Typeless | status | 0/100/10/0 | cure_status | 0 | status | HEAL BELL (0/0/5/0; HEAL_BELL) | Compare / rename candidate | no authored learnset; reference differs: accuracy, pp; verify reference targeting |
| disrupt-pattern | Disrupt Pattern | Typeless | status | 0/95/15/0 | lower_stat | 0 | status | — | Retain custom / review | no authored learnset |
| parting-shield | Parting Shield | Typeless | status | 0/100/10/0 | team_guard | 0 | status | — | Retain custom / review | no authored learnset; not Protect equivalent |
| fortune-step | Fortune Step | Typeless | status | 0/100/10/0 | raise_stat | 0 | status | — | Retain custom / review | no authored learnset |
| quick-nudge | Quick Nudge | Normal | physical | 40/100/25/1 | — | 11 | physical | QUICK ATTACK (40/100/30/1; QUICK_ATTACK) | Compare / rename candidate | reference differs: pp |
| tail-flick | Tail Flick | Normal | physical | 50/100/25/0 | — | 9 | physical | TAIL WHIP (0/100/30/0; DEFENSE_DOWN) | Compare / rename candidate | reference differs: power, pp; damage/status semantic mismatch; verify reference targeting |
| calm-posture | Calm Posture | Normal | status | 0/100/16/0 | raise_stat | 11 | status | — | Retain / review | — |
| paw-tap | Paw Tap | Normal | physical | 55/100/25/0 | — | 9 | physical | TACKLE (35/95/35/0; HIT) | Compare / rename candidate | reference differs: power, accuracy, pp |
| echo-bark | Echo Bark | Normal | special | 60/100/25/0 | — | 0 | physical | — | Retain / review | category mismatch; no authored learnset |
| sidestep | Sidestep | Normal | status | 0/100/16/0 | raise_stat | 0 | status | DOUBLE TEAM (0/0/15/0; EVASION_UP) | Compare / rename candidate | no authored learnset; reference differs: accuracy, pp; verify reference targeting |
| wide-swipe | Wide Swipe | Normal | physical | 68/100/25/0 | — | 11 | physical | SLASH (70/100/20/0; HIGH_CRITICAL) | Compare / rename candidate | reference differs: power, pp |
| steady-rhythm | Steady Rhythm | Normal | status | 0/100/16/0 | raise_stat | 9 | status | — | Retain / review | — |
| sound-burst | Sound Burst | Normal | special | 75/90/12/0 | — | 0 | physical | — | Retain / review | category mismatch; no authored learnset |
| heavy-tackle | Heavy Tackle | Normal | physical | 75/90/12/0 | ailment: flinch | 0 | physical | HEADBUTT (70/100/15/0; FLINCH_HIT) | Compare / rename candidate | no authored learnset; reference differs: power, accuracy, pp |
| rally-breath | Rally Breath | Normal | status | 0/100/16/0 | heal | 0 | status | RECOVER (0/0/20/0; RESTORE_HP) | Compare / rename candidate | no authored learnset; reference differs: accuracy, pp; verify reference targeting |
| rushing-steps | Rushing Steps | Normal | physical | 85/90/12/0 | — | 0 | physical | — | Retain / review | no authored learnset |
| resonant-call | Resonant Call | Normal | special | 90/90/12/0 | ailment: infatuation | 0 | physical | — | Retain / review | category mismatch; no authored learnset |
| focus-stance | Focus Stance | Normal | status | 0/100/16/0 | raise_stat | 0 | status | — | Retain / review | no authored learnset |
| wild-momentum | Wild Momentum | Normal | physical | 105/85/5/0 | recoil | 0 | physical | DOUBLE EDGE (120/100/15/0; DOUBLE_EDGE) | Compare / rename candidate | no authored learnset; max-HP recoil; review damage-based; reference differs: power, accuracy, pp |
| final-flourish | Final Flourish | Normal | special | 110/85/5/0 | recharge | 0 | physical | HYPER BEAM (150/90/5/0; RECHARGE) | Compare / rename candidate | category mismatch; no authored learnset; reference differs: power, accuracy |
| tin-tap | Tin Tap | Steel | physical | 40/100/25/1 | — | 12 | physical | METAL CLAW (50/95/35/0; ATTACK_UP_HIT) | Compare / rename candidate | reference differs: power, accuracy, pp, priority |
| rivet-jab | Rivet Jab | Steel | physical | 50/100/25/0 | — | 8 | physical | — | Retain / review | — |
| steel-iron-guard | Steel Iron Guard | Steel | status | 0/100/16/0 | raise_stat | 11 | status | IRON DEFENSE (0/0/15/0; DEFENSE_UP_2) | Compare / rename candidate | reference differs: accuracy, pp; verify reference targeting |
| chrome-beam | Chrome Beam | Steel | physical | 55/100/25/0 | — | 7 | physical | — | Retain / review | — |
| metal-clang | Metal Clang | Steel | special | 60/100/25/0 | lower_stat | 3 | physical | METAL SOUND (0/85/40/0; SPECIAL_DEFENSE_DOWN_2) | Compare / rename candidate | category mismatch; reference differs: power, accuracy, pp; damage/status semantic mismatch |
| gear-grind | Gear Grind | Steel | physical | 75/100/25/0 | — | 3 | physical | — | Retain / review | — |
| mirror-shield | Mirror Shield | Steel | status | 0/100/16/0 | guard | 8 | status | PROTECT (0/0/10/3; PROTECT) | Compare / rename candidate | not Protect equivalent; reference differs: accuracy, pp, priority; verify reference targeting |
| alloy-rush | Alloy Rush | Steel | physical | 75/100/25/0 | — | 4 | physical | — | Retain / review | — |
| magnet-arc | Magnet Arc | Steel | special | 75/90/12/0 | — | 0 | physical | — | Retain / review | category mismatch; no authored learnset |
| forge-heart | Forge Heart | Steel | status | 0/100/16/0 | raise_stat | 0 | status | — | Retain / review | no authored learnset |
| steel-hammer | Steel Hammer | Steel | physical | 80/90/12/0 | — | 0 | physical | IRON TAIL (100/75/15/0; DEFENSE_DOWN_HIT) | Compare / rename candidate | no authored learnset; reference differs: power, accuracy, pp |
| silver-torrent | Silver Torrent | Steel | physical | 85/90/12/0 | — | 0 | physical | — | Retain / review | no authored learnset |
| tempered-edge | Tempered Edge | Steel | special | 90/90/12/0 | lower_stat | 0 | physical | — | Retain / review | category mismatch; no authored learnset |
| unbreakable-wall | Unbreakable Wall | Steel | status | 0/100/16/0 | team_guard | 0 | status | — | Retain / review | no authored learnset; not Protect equivalent |
| foundry-crash | Foundry Crash | Steel | physical | 105/85/5/0 | recoil | 0 | physical | — | Retain / review | no authored learnset; max-HP recoil; review damage-based |
| titan-pulse | Titan Pulse | Steel | special | 110/85/5/0 | recharge | 0 | physical | — | Retain / review | category mismatch; no authored learnset |
| dust-kick | Dust Kick | Ground | physical | 40/100/25/1 | — | 7 | physical | MUD SLAP (20/100/10/0; ACCURACY_DOWN_HIT) | Compare / rename candidate | reference differs: power, pp, priority |
| burrow-jab | Burrow Jab | Ground | physical | 50/100/25/0 | — | 5 | physical | — | Retain / review | — |
| sand-veil | Sand Veil | Ground | status | 0/100/16/0 | raise_stat | 7 | status | — | Retain / review | — |
| clay-shot | Clay Shot | Ground | physical | 55/100/25/0 | — | 5 | physical | MUD SHOT (55/95/15/0; SPEED_DOWN_HIT) | Compare / rename candidate | reference differs: accuracy, pp |
| quake-stomp | Quake Stomp | Ground | special | 60/100/25/0 | — | 2 | physical | MAGNITUDE (1/100/30/0; MAGNITUDE) | Compare / rename candidate | category mismatch; reference differs: power, pp; verify reference targeting |
| mud-snare | Mud Snare | Ground | status | 0/100/16/0 | lower_stat | 0 | status | SAND ATTACK (0/100/15/0; ACCURACY_DOWN) | Compare / rename candidate | no authored learnset; reference differs: pp |
| dune-spear | Dune Spear | Ground | physical | 68/100/25/0 | — | 5 | physical | — | Retain / review | — |
| dust-cloud | Dust Cloud | Ground | physical | 75/100/25/0 | lower_stat | 5 | physical | — | Retain / review | — |
| earthen-armor | Earthen Armor | Ground | status | 0/100/16/0 | raise_stat | 0 | status | — | Retain / review | no authored learnset |
| rift-strike | Rift Strike | Ground | physical | 75/90/12/0 | — | 0 | physical | — | Retain / review | no authored learnset |
| silt-wave | Silt Wave | Ground | physical | 80/90/12/0 | — | 0 | physical | — | Retain / review | no authored learnset |
| gravel-crush | Gravel Crush | Ground | physical | 85/90/12/0 | lower_stat | 0 | physical | — | Retain / review | no authored learnset |
| terra-ward | Terra Ward | Ground | status | 0/100/16/0 | team_guard | 0 | status | — | Retain / review | no authored learnset; not Protect equivalent |
| faultline | Faultline | Ground | physical | 75/90/12/0 | — | 0 | physical | EARTHQUAKE (100/100/10/0; EARTHQUAKE) | Compare / rename candidate | no authored learnset; reference differs: power, accuracy, pp; verify reference targeting |
| seismic-burst | Seismic Burst | Ground | physical | 105/85/5/0 | recharge | 0 | physical | — | Retain / review | no authored learnset |
| landfall | Landfall | Ground | special | 110/85/5/0 | recoil | 0 | physical | — | Retain / review | category mismatch; no authored learnset; max-HP recoil; review damage-based |
| starter-water-tidal-heart | Tidal Heart | Water | special | 75/100/10/0 | — | 3 | special | — | Protect signature | — |
| starter-rock-bedrock-vow | Bedrock Vow | Rock | physical | 75/100/10/0 | — | 3 | physical | — | Protect signature | — |
| starter-electric-storm-promise | Storm Promise | Electric | special | 75/100/10/0 | — | 3 | special | — | Protect signature | — |
| sunbreak | Sunbreak | Fire | status | 0/—/5/0 | weather: sun | 3 | status | SUNNY DAY (0/0/5/0; SUNNY_DAY) | Compare / rename candidate | verify reference targeting |
| raincall | Raincall | Water | status | 0/—/5/0 | weather: rain | 3 | status | RAIN DANCE (0/0/5/0; RAIN_DANCE) | Compare / rename candidate | verify reference targeting |
| dust-gale | Dust Gale | Rock | status | 0/—/10/0 | weather: sandstorm | 2 | status | SANDSTORM (0/0/10/0; SANDSTORM) | Compare / rename candidate | verify reference targeting |
| frostfall | Frostfall | Ice | status | 0/—/10/0 | weather: hail | 2 | status | HAIL (0/0/10/0; HAIL) | Compare / rename candidate | verify reference targeting |
| sunlance | Sunlance | Grass | special | 120/100/10/0 | — | 3 | special | SOLAR BEAM (120/100/10/0; SOLAR_BEAM) | Compare / rename candidate | — |
| stormbolt | Stormbolt | Electric | special | 120/70/10/0 | ailment: paralysis | 3 | special | THUNDER (120/70/10/0; THUNDER) | Compare / rename candidate | — |
| bloom-renewal | Bloom Renewal | Grass | status | 0/—/5/0 | heal | 3 | status | SYNTHESIS (0/0/5/0; SYNTHESIS) | Compare / rename candidate | verify reference targeting |

## Implementation acceptance

Keep every stable move ID, verify unique visible names, validate all learnsets, preserve signatures, add original descriptions only after effect behavior is verified, and test both fresh and existing saves. For phase 17.2 use candidate comparisons as a starting list, not authorization to alter mechanics prematurely.
