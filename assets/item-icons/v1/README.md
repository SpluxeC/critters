# Critters — approved item icon assets

- 172 transparent 128×128 PNGs; 171 canonical item assignments and 1 alternate Bloom Berry.
- 69 existing game/system/cosmetic mappings and 102 planned item assignments.
- Exact owner-selected artwork; no generated replacements. Source JPEG retained. Original object pixels are approximately 45–101 pixels across; the 128×128 canvas is padding, not newly generated resolution.
- External light matte and stray connected crop fragments removed, select bracelet openings cleared, edge alpha adjusted, and sprites centered with integer placement. No artwork redesign.
- `manifest.json` is the source-of-truth lookup. `item-assignments.csv` is the human-readable index. Runtime keys use existing names and IDs. The alternate is not a separate gameplay item.
- `coverage-gaps.json` records artwork still needed; future names are assigned within this pack but not yet approved as functional definitions.
- Preserve Capture Beam; no capture balls. One bicycle. Fishing rods use existing ordinary float/lure art. No Battle Reward Shop.
- No GitHub or game logic changes. Use the manifest for later shop and bag integration, without changing saved inventory keys or progression.
