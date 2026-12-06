# Phase 11.14 — Hoshino atlas and fast travel
- Index > Map uses the authored 200×200 regional grid, projected live coordinates, terrain fog, visited settlements/interiors and explored routes. Zoom, scroll, locate and destination selection use the existing watch layout.
- Discovery is saved separately from legacy Valley flags. The last previously used native Center is recoverable; other old Center flags do not grant Hoshino travel.
- Speak with an authored Center attendant to unlock its destination. Travel requires the completed opening, current progression, a valid dry arrival, and an available overworld state; no battle, Gym, cave, league or protected facility travel.
- Owned Personal Home resolves to its authored interior and requires Badge 4. Existing ownership is respected; additional homestead NPC interactions are outside this atlas phase.
- Fast travel updates native navigation and saved position, without granting healing, badges or other rewards. Failed save restores the old location and discovery.
- No changes to the supplied blueprint. Added automated tests; physical-device UI and full gameplay verification remain separate.

- Regression follow-up: the original 11.13 researcher test attempted to walk onto an authored counter. The player can now speak across that counter, like at a Center, and the test walks to the actual interaction tile. Legacy atlas geometry remains independently testable.
