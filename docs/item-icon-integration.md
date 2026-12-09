# Approved item icons: deferred asset upload

The owner approved 172 extracted PNGs (171 canonical assignments and one alternate Bloom Berry). The game now has an optional artwork bridge, not new gameplay items. Existing IDs, names, prices, item effects, merchant inventories and save data remain unchanged.

## Upload and activate

1. Extract `critters_final_item_icons.zip` so that its `manifest.json`, category folders and PNGs are under `assets/item-icons/v1/` (for example `assets/item-icons/v1/medicine/potion.png`). Do not nest the archive's root directory under this path. Keep the approved image bytes intact. The review sheets and provenance files may be stored alongside.
2. Verify the manifest's 172 PNG paths and SHA-256 digests. Its `by_runtime_key` maps existing IDs; `by_name` supplies optional artwork for future inventory names.
3. In `index.html`, switch the `item-icons.js` script's `data-pack-ready="false"` to `"true"` in the same commit as the files. With the flag disabled, the game makes no icon requests. With it enabled, it loads the manifest once, adds icons to shop and bag rows without altering controls, and hides missing/broken images rather than changing item availability.
4. Run `node --test tests/item-icons.test.mjs` and existing regressions. Verify shops, field and battle bag, held items, beam batteries, watch designs and mapped property cosmetics on desktop and portrait mobile.

The 102 planned artwork assignments do not create items, unlock shops or add a bicycle mechanic. Missing art is documented in the pack's coverage-gaps.json. Keep the existing Capture Beam, one bicycle design, ordinary fishing lures and no battle reward shop. Do not activate until the approved pack is present.
