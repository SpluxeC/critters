# Pokémon-scale base stats: review draft
December 17, 2026 · Baseline a38a61b · Activation candidate pokemon-scale-v1

[Proposal data](../data/proposals/pokemon-scale-base-stats.json) records the exact six before/after base stats from the roster workbook. It contains 213 entries, with 198 proposed changes and 15 unchanged profiles. The game does not read the original proposal file. The two game registries contain the reconciled activation candidate, revision `pokemon-scale-v1`.

## Roster-wide means

| Base stat | Current | Draft | Pokémon |
| --- | ---: | ---: | ---: |
| HP | 73.7 | 71.8 | 70.2 |
| Attack | 67.8 | 71.1 | 77.5 |
| Defense | 65.6 | 67.6 | 72.5 |
| Special Attack | 64.7 | 66.1 | 70.1 |
| Special Defense | 63.2 | 65.1 | 70.2 |
| Speed | 62.0 | 63.5 | 67.2 |
| Total | 397.1 | 405.1 | 427.7 |

Pokémon data: [default varieties](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon.csv), [evolution links](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_species.csv), and [base stats](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_stats.csv), National Pokédex #001–#1025. The draft is a partial adjustment by evolution stage, not a blanket match to the whole-roster average. Starters, five legendary profiles, and Fulgaris remain unchanged. First-form mean total goes from 281.4 to 294.7 versus Pokémon's 303.5. All 115 evolution edges retain total base-stat growth.

## Activation reconciliation

The original proposal's 12 tier-cap exceptions and 13 linear evolution links with stat drops are retained under `review` for traceability. The activation candidate keeps each stat between its old and proposed values and minimizes the total movement away from the draft subject to the existing caps, evolution checks, and already-approved stat targets. It differs from the proposal on 30 profiles, with 114 total points of absolute adjustment across the full roster. No existing gates were weakened. Average base-stat total is now 404.5, up from 397.1. Fulgaris retains 167 Speed, and starter and legendary profiles remain unchanged. Stable IDs, moves, art, evolution requirements, and encounter metadata are unchanged.

The original proposal used a seeded level-50 fixed-power damage benchmark. It did not model status, abilities, switching, weather, or form changes and is not progression QA. Early routes, the first Gym, and later standalones should be reviewed in actual play. Do not claim deployment from this document.
