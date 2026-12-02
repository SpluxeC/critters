# Phase 17.4 — Emerald move statistics

Reference: https://github.com/pret/pokeemerald/blob/master/src/data/battle_moves.h (blob 82892120fa908a5c6ba2121b341d24b0033f7a7b). Audited 322 live moves; 24 exact display-name matches, 15 changed, 9 already aligned. Reference accuracy 0 is represented as null (no standard accuracy check), not literal 0% accuracy. Data fields are power, accuracy, PP, priority. Original moves and signature statistics are intentionally unchanged (298 without exact reference names). Do not interpret matching numbers as full mechanic equivalence.

| Stable ID | Name | Before | After |
|---|---|---|---|
| embercoil | Ember | 40/100/25/0 | 40/100/25/0 |
| brook-dart | Water Gun | 40/100/25/0 | 40/100/25/0 |
| pebble-knock | Rock Throw | 35/100/30/0 | 50/90/15/0 |
| nerve-jolt | Thunder Wave | 0/90/15/0 | 0/100/20/0 |
| glacier-lance | Ice Beam | 60/95/20/0 | 95/100/10/0 |
| feather-jab | Peck | 35/100/30/0 | 35/100/35/0 |
| gale-whisper | Gust | 40/100/25/0 | 40/100/35/0 |
| wingline-cut | Wing Attack | 55/100/20/0 | 60/100/35/0 |
| toxin-pin | Poison Sting | 35/100/30/0 | 15/100/35/0 |
| septic-sting | Poison Powder | 0/90/15/0 | 0/75/35/0 |
| confound | Confuse Ray | 0/90/15/0 | 0/100/10/0 |
| breaker-kick | Rolling Kick | 55/100/20/0 | 60/85/15/0 |
| measured-blow | Pound | 45/100/30/0 | 40/100/35/0 |
| quick-nudge | Quick Attack | 40/100/25/1 | 40/100/30/1 |
| paw-tap | Tackle | 55/100/25/0 | 35/95/35/0 |
| sidestep | Double Team | 0/100/16/0 | 0/—/15/0 |
| heavy-tackle | Headbutt | 75/90/12/0 | 70/100/15/0 |
| sunbreak | Sunny Day | 0/—/5/0 | 0/—/5/0 |
| raincall | Rain Dance | 0/—/5/0 | 0/—/5/0 |
| dust-gale | Sandstorm | 0/—/10/0 | 0/—/10/0 |
| frostfall | Hail | 0/—/10/0 | 0/—/10/0 |
| sunlance | Solar Beam | 120/100/10/0 | 120/100/10/0 |
| stormbolt | Thunder | 120/70/10/0 | 120/70/10/0 |
| bloom-renewal | Synthesis | 0/—/5/0 | 0/—/5/0 |

## Deferred
- Gust: airborne-target interaction requires later engine work
- Poison Sting: secondary chance 20% vs 30%
- Confuse Ray: type differs (Psychic vs ghost)
- Rolling Kick: secondary chance 20% vs 30%
- Pound: type differs (Typeless vs normal)
- Category alignment phase 17.5; descriptions phase 17.6; additional effects phase 17.7. Preserve original types and IDs; Confuse Ray and Pound are Critters-specific type adaptations.
- Current PP is clamped to the updated maximum; increasing maximum PP does not refill existing saved PP. New moves begin at full PP. Test exercised actual normalization expression.
- All 322 moves passed bounds checks; no invalid authored species learnset references. Syntax passed. Live playtesting and balance remain outstanding.
