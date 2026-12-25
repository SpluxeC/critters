# Kyle's starter balance direction — 2026-11-29

## Approved design
Apply from the **first form (stage 1)** of each starter family, through middle evolution and final form. Do not wait until the final evolution to establish its identity. All three should be above average overall for their evolutionary stage with one exceptional signature stat, and distinct stat distributions. Keep equal budget across the three at corresponding stages; final forms currently total 520 and should remain equal at 520.

- Rock: Craglet → Granibuck → Monolithorn. Physical tank; exceptional Defense, strong physical Attack, slowest starter. Emphasize appropriate physical moves over special damage.
- Electric: Sparkin → Voltrix → Tempestrike. Exceptional Speed, fastest of the three at every corresponding stage; good Special Attack, lower Defense.
- Water: Drizzlet → Riptalon → Tidalisk. Exceptional Special Attack, good HP and Special Defense, distinct from Rock and Electric.

## Level growth — approved
From first form through level 45, gradually develop each starter's signature stat identity. At level 45 that identity should be fully mature. Levels 46–100 should provide smaller incremental stat growth, not another major power ramp. This does not change evolution levels. The current linear level-based stat formula does not itself implement this curve; design and test a starter-specific or otherwise explicitly agreed growth curve before changing live mechanics. Exact growth percentages remain to be balanced.

## Synapip
Pure Psychic, standalone (cr-061-synapip). Kyle wants exactly one of Speed, Special Attack, Special Defense to be near the highest assigned roster value. Special Attack is the preferred direction; speed is another acceptable option. Do not make all three near-max. Current Special Attack is 99; proposed 138 (third-highest versus current roster); exact number not finalized.

## Aussie Fighting family — approved direction
Scruffin → Ruffguard → Barkwarden: blue-merle males should have higher Speed, red-merle females higher physical Attack. Preserve equal base stat totals between sexes at each stage, current appearance mapping, evolution and save compatibility. This is a species-specific gender stat distinction, not a global gender rule. Suggested symmetric redistribution (Attack / Speed, exact numbers pending balancing):
- Scruffin: male 50 / 48, female 60 / 38 (BST 261).
- Ruffguard: male 67 / 71, female 83 / 55 (BST 386).
- Barkwarden: male 86 / 94, female 110 / 70 (BST 504).
All other stats unchanged in this proposal. Use the stored gender and stable species ID to calculate the appropriate stats; do not reroll gender on reload or evolution.

## Current baseline / proposals only
As of review: final forms' stat order HP / Attack / Defense / Special Attack / Special Defense / Speed.
- Monolithorn: 110 / 103 / 126 / 54 / 81 / 46
- Tempestrike: 73 / 85 / 60 / 109 / 64 / 129
- Tidalisk: 95 / 72 / 82 / 110 / 95 / 66
- Proposed Monolithorn redistribution: Attack 120, Special Attack 37; not a finalized number.
- Current roster maxima: Attack 140 (Roundpaw), Speed 136 (Falgrath), Special Attack 144 (Coalbit), Special Defense 120 (Eonolith).
- Actual formula base-stat cap is 250; roster maxima are not engine caps.

The balancing pass must preserve stage budgets and stable species IDs, existing saves, and approved gameplay; reconcile both active and ordinary species catalogs, check move pools and test. This document is a design handoff only, not authorization to silently apply unapproved exact numbers. No gameplay or stats changed by this PR.
