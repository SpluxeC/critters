# Pokémon-scale base stats: review draft
December 17, 2026 · Baseline a38a61b · No active gameplay changes

[Proposal data](../data/proposals/pokemon-scale-base-stats.json) records the exact six before/after base stats from the roster workbook. It contains 213 entries, with 198 proposed changes and 15 unchanged profiles. The current and staged game registries are untouched; the game does not read the proposal file.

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

## Before activation

- **Resolve 12 tier-cap exceptions** (1–4 points above the current caps) and **13 linear evolution links where an individual stat decreases**. The exact cases are listed under `review` in the JSON. Reconcile the proposed values or explicitly approve any rules exceptions; do not disable the existing checks.
- Compare early-available and late-available standalone Critters separately before committing to their proposed strength. A roster-average match is not a campaign balance target.
- Playtest early routes, the first Gym, saved-party HP refresh, and representative later battles before enabling. A seeded level-50 benchmark ran 541,872 duels per build. It used fixed-power damaging moves and did not model status, abilities, switching, weather, or form changes; it is not progression QA.
