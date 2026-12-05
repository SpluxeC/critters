# Hoshino integration — Phase 10.1

Baseline: `cb082054d4477c1f89ca738623951dfd5f5487c9`. Rollback ref: `backup/pre-hoshino-2026-12-05`. Development ref: `hoshino-development`. Do not merge or deploy this branch before Phase 10.20 release review. The rollback ref is a Git snapshot, not an exported backup of individual players' local saves.

## Isolated development entry point

Serve the repository over localhost (or HTTPS); open `hoshino/index.html`. Select the exact `hoshino-world-design-09.critters.json` (5508096 bytes, SHA-256 `6ef529d7fc4ac997c3e41a4f79a9a63e6eac825f58505c13dbe31a2fba1745f2`). The workbench rejects altered input, checks schema/terrain lengths, map and route counts and the three fixed level-70 markers. It does not load game.js, invoke network requests, or read/write browser saves. The master source is supplied separately; do not use a similarly named older draft. This phase does not publish the blueprint or generate a playable world.

## Integration contract

- Existing `index.html`, `game.js`, `world-map-data.js`, `data/published-world.js`, assets and gameplay registries remain authoritative for the legacy world. No edits to those files in Phase 10.1.
- Phase 10.2 must convert the v4 JSON losslessly into versioned, compact region and local-map data; retain IDs, nested interiors, portal links, progression and cutter zones, restrictions, encounter tables, elevation and user coordinates. Do not allocate a 25-million-tile dense world at startup (200 × 200 cells, 25 tiles per cell axis). Use lazy chunks and a bounded cache.
- Before activating a playable preview, implement a separate Hoshino save namespace and world/version discriminator. Never load or overwrite `critters-v1` from Hoshino. Verify migration on copied saves only; preserve the live save schema and rollback path.
- Keep original species/move IDs, authored boss mechanics and capture rules; resolve blueprint labels against the current registry during conversion. All three legendary encounter levels must be 70 when runtime integration lands, and remain unique scripted encounters.
- Each subsequent stage must have focused automated tests and a regression check for the legacy game. No claim of mobile/playable acceptance until actual browser/device playtests in the final stages.

## Phase sequence

10.2 conversion; 10.3 generation; 10.4 rendering; 10.5 collision; 10.6 elevation; 10.7 routes; 10.8 settlements; 10.9 interiors; 10.10 caves; 10.11 scenery; 10.12 NPCs; 10.13 encounters; 10.14 interactions; 10.15 progression; 10.16 Gyms; 10.17 story/legendaries; 10.18 championship and optional content; 10.19 performance; 10.20 release testing.
