# Phase 17.5 — Type-based damage categories

Damage categories follow Emerald's pre-Generation IV rules: each damaging type uses one attack/defense stat pair. Status moves remain status regardless of type. Original Critters types remain intact: Venom maps to Poison's physical category, Shadow maps to Dark's special category. Beast is physical, Primordial is special, Typeless is physical and remains without STAB. These three classifications are provisional design decisions, chosen to preserve the physical Beast and special Primordial signature identities and universal basic attacks. Dragon is special, including Crownshatter.

Physical: Normal, Fighting, Flying, Venom, Ground, Rock, Ghost, Steel, Beast, Typeless.
Special: Fire, Water, Grass, Electric, Psychic, Ice, Dragon, Shadow, Primordial.

88 catalog moves reclassified; 322 active moves checked. Runtime classification is enforced when registering catalog, weather and fallback moves. Damage calculations and damage-related abilities use the same rule; AI and trainer preparation read the classified registry. Fallback selection no longer assumes each type has both damage categories. No species base stats, move IDs, learning levels, PP, power, priority, effects or type effectiveness changed. Descriptions that explicitly contradicted changed categories were minimally corrected; full description pass is next.

| Stable move ID | Type | Before | After |
|---|---|---|---|
| cinder-tap | Fire | physical | special |
| furnace-claw | Fire | physical | special |
| scorch-lunge | Fire | physical | special |
| pyre-talon | Fire | physical | special |
| volcanic-rend | Fire | physical | special |
| ripple-jab | Water | physical | special |
| current-lash | Water | physical | special |
| undertow-grip | Water | physical | special |
| breaker-fang | Water | physical | special |
| abyss-break | Water | physical | special |
| leaf-nudge | Grass | physical | special |
| briar-swipe | Grass | physical | special |
| thornpath | Grass | physical | special |
| vine-scythe | Grass | physical | special |
| ironwood-crash | Grass | physical | special |
| quartz-ray | Rock | special | physical |
| shardbeam | Rock | special | physical |
| geode-burst | Rock | special | physical |
| crystal-fault | Rock | special | physical |
| continental-split | Rock | special | physical |
| spark-nudge | Electric | physical | special |
| arc-talon | Electric | physical | special |
| ion-rush | Electric | physical | special |
| thunderhook | Electric | physical | special |
| overcurrent | Electric | physical | special |
| frost-nip | Ice | physical | special |
| rime-claw | Ice | physical | special |
| sleet-slash | Ice | physical | special |
| icicle-rend | Ice | physical | special |
| avalanche-rush | Ice | physical | special |
| gale-whisper | Flying | special | physical |
| zephyr-needle | Flying | special | physical |
| cloudpiercer | Flying | special | physical |
| cyclone-sweep | Flying | special | physical |
| horizon-break | Flying | special | physical |
| shade-scratch | Shadow | physical | special |
| umbral-talon | Shadow | physical | special |
| eclipse-slice | Shadow | physical | special |
| nocturne-rend | Shadow | physical | special |
| abyssal-hook | Shadow | physical | special |
| wisp-murmur | Ghost | special | physical |
| ectoshard | Ghost | special | physical |
| moonlit-echo | Ghost | special | physical |
| hollow-star | Ghost | special | physical |
| beyondlight | Ghost | special | physical |
| scale-knock | Dragon | physical | special |
| fangwheel | Dragon | physical | special |
| clawstorm | Dragon | physical | special |
| skybreaker | Dragon | physical | special |
| crownshatter | Dragon | physical | special |
| mire-spray | Venom | special | physical |
| venom-hiss | Venom | special | physical |
| sporegas | Venom | special | physical |
| miasma-lance | Venom | special | physical |
| plague-bloom | Venom | special | physical |
| howl-burst | Beast | special | physical |
| primal-yowl | Beast | special | physical |
| hunters-call | Beast | special | physical |
| predators-roar | Beast | special | physical |
| savage-dominion | Beast | special | physical |
| relic-jab | Primordial | physical | special |
| epoch-knuckle | Primordial | physical | special |
| rift-cleave | Primordial | physical | special |
| monolith-crush | Primordial | physical | special |
| timeworn-rupture | Primordial | physical | special |
| mind-tap | Psychic | physical | special |
| psyche-push | Psychic | physical | special |
| willbreaker | Psychic | physical | special |
| mindscythe | Psychic | physical | special |
| cerebral-crash | Psychic | physical | special |
| spirit-thrust | Fighting | special | physical |
| force-palm | Fighting | special | physical |
| kinetic-wave | Fighting | special | physical |
| focused-impact | Fighting | special | physical |
| victory-burst | Fighting | special | physical |
| echo-strike | Typeless | special | physical |
| vibration-wave | Typeless | special | physical |
| resonance-burst | Typeless | special | physical |
| echo-bark | Normal | special | physical |
| sound-burst | Normal | special | physical |
| resonant-call | Normal | special | physical |
| final-flourish | Normal | special | physical |
| metal-clang | Steel | special | physical |
| magnet-arc | Steel | special | physical |
| tempered-edge | Steel | special | physical |
| titan-pulse | Steel | special | physical |
| quake-stomp | Ground | special | physical |
| landfall | Ground | special | physical |

Tests: all 322 IDs unique, all authored learnset references valid, every damaging move type aligned, status category unchanged, isolated battle damage model selects correct stats and applies burn only to physical attacks, fallback moves available for physical and special types, syntax passed. Full live gameplay, base-stat fit, mixed-type coverage, boost/debuff relevance and boss balance require later phases. Signature effects unchanged.
