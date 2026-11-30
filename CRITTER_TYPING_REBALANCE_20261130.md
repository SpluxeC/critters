# Proposed untouched-placeholder typing rebalance

Kyle approved rebalancing only Critters whose designs have not been started. 33 placeholder typings change; all designed species, approved art, legendary types, stable IDs, names, habitats, stats, and moves stay untouched. This keeps 102 single and 107 dual species across the 209 roster. Changes are deliberately reviewable before merge. Revisit placeholder names and move sets during design; current moves may no longer match the proposed type. This PR is stacked on art PR #10, so integrate #10 first; no approved designs change.

| Slot | Old type | New type |
|---|---|---|
| cr-112-chargill | Electric | Steel |
| cr-115-plasmip | Electric | Steel |
| cr-145-ohmlet | Electric | Steel |
| cr-150-buzzmink | Electric | Ground |
| cr-106-flametip | Fire | Ground |
| cr-160-ashwhirl | Fire | Ground |
| cr-087-hollowkin | Ghost | Normal |
| cr-135-shroudbun | Ghost | Ice |
| cr-176-spooklet | Ghost | Normal |
| cr-133-fogwisp | Ghost | Ground |
| cr-084-blacket | Shadow | Normal |
| cr-082-nightquill | Shadow | Normal |
| cr-151-midnibug | Shadow | Ground |
| cr-100-visifin | Psychic | Normal |
| cr-143-boxibun | Fighting | Ground |
| cr-202-vialisk | Venom | Rock |
| cr-203-noxmink | Venom | Rock |
| cr-099-bitterbun | Normal/Venom | Normal/Grass |
| cr-073-petaloor | Grass/Venom | Grass/Water |
| cr-173-stinglet | Venom/Flying | Grass/Flying |
| cr-090-sludgekip | Venom/Ground | Ground/Steel |
| cr-089-rotwhisk | Venom/Ghost | Ghost/Grass |
| cr-104-furnacat | Normal/Fire | Ground/Fire |
| cr-127-aerobun | Normal/Flying | Ghost/Flying |
| cr-152-roundpaw | Normal/Fighting | Grass/Fighting |
| cr-117-glacibun | Ice/Normal | Ice/Ground |
| cr-120-snowwhisk | Ice/Normal | Ice/Ground |
| cr-172-flashbun | Normal/Electric | Ghost/Electric |
| cr-077-winterpaw | Ice/Electric | Ice/Ghost |
| cr-157-splashowl | Water/Electric | Water/Flying |
| cr-096-dimling | Shadow/Fighting | Shadow/Ground |
| cr-170-fistip | Fighting/Psychic | Fire/Psychic |
| cr-167-clairling | Psychic/Steel | Steel/Rock |

## CI follow-up
- Preserve Updrift and Gustwing as Flying; both are authored Highland Gym opponents. Restored original typing to avoid invalidating existing gym teams. Revised pure counts Flying 9, Normal 5; other counts unchanged. The roster remains 102 pure / 107 dual.
- PR #10 CI: existing three unrelated ReferenceErrors and an Index adjacency failure for the approved Verdarex replacement of Junibun. Preserve stable IDs; reconcile ordering explicitly rather than renumbering or merely weakening the test.
- Before promoting this draft, review level-up moves for all retyped placeholders; many no longer have damaging same-type moves. Kyle requested typing-only changes, so move sets have remained intact. Coordinate design and gameplay follow-up rather than automatically changing unrelated moves.
