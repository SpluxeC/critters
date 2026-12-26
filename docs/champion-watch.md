# Critter Watch: Gym badges and Champion finish

The eight socket positions use normal gym progression. In order: Grass (emerald leaf), Tide (sapphire wave), Reed (amethyst venom fang), Summit (smoky quartz peaks), Ember (ruby flame), Glacier (aquamarine snow crystal), Gale (citrine wing), and Relic (iolite ghost). These are 192×192 transparent WebP exports of the original approved Critters badge artwork, not character art or assets from another game. The 128×100 Champion crest is from the approved team-and-buffs Watch mockup. The game uses live party sprites and installed modules, not the mockup's placeholder creatures or effects.

Collecting eight badges adds a subtle bezel accent, but does not unlock Champion. The existing Paragon and final rival win unlock the Champion finish; new wins equip it, and existing Championship winners can equip it from **Index → Tools → Designs**. The same menu retains Standard, Industrial, Explorer, Jade and Slate. Tap the equipped Champion crest for an up-to-date eight-slot team and module effects, then use Party details / View modules or the existing navigation. Other finishes still open the map. Module installation remains at Critter Centers; no effects, prices, unlock thresholds, or map layouts change.

Browser verification can be run against a local static server with `CRITTERS_URL=http://127.0.0.1:8765/ node tests/champion-watch-browser.mjs`. The suite uses a disposable profile and controlled progression presets. The final knockout is seeded, then the production turn, reward and ceremony run normally; this is not a manual campaign clear.

## Verification

- Base: `206edcf1c1e1f8a48fa7649f76c34c3c3ee6d3d1` (public 17.4). Local candidate is not a public deployment.
- Node: candidate 742 passing out of 751; the nine failures match the base run exactly (739 passing out of 748). They cover existing building-animation, terrain-material, ledge, and touch controls; there are no new failures.
- Phone-sized Chromium, 390 × 664 game viewport, disposable save: fresh startup, 0 → 7 → 8 sockets, actual victory and auto-equip path with a seeded final knockout, Hall of Fame dismissal, team/module links, map return, dragging and save reload. Physical iPhone Safari and a full manual League playthrough were not tested.
- The separate Tufto browser test times out on the same evolution-button locator on exact base `206edcf1` and this candidate under the same Chromium runner; that failure predates the Watch.
- Approved design artwork was reviewed before integration; in-game results were checked separately. Review screenshots were captured at native device-pixel ratio for the phone-sized Chromium profile.
