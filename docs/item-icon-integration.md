# Approved item icons: active artwork pack

The approved 172 PNGs (171 canonical assignments and one alternate Bloom Berry) are installed in `assets/item-icons/v1/`. Uploaded flat PNG paths were restored to the original manifest category directories using the original Git blobs; eight category review sheets remain in the pack root. No sprite redraws or changes to image bytes.

The `item-icons.js` script is activated in `index.html`. Shops, field and battle bag, held items, Capture Beam batteries, modules, watch designs and mapped homestead cosmetics use the same manifest. Missing artwork retains the existing text fallback. The artwork loader does not change purchases, inventory keys, progression or save data.

Verification: `node --test tests/item-icons.test.mjs` checks all 172 PNGs against the approved manifest SHA-256 digests, RGBA format, dimensions and all 69 runtime/171 canonical mappings. The item icon browser workflow checks the live shop and bag on desktop and mobile viewports.

The 102 planned item assignments remain artwork only, not newly unlocked gameplay items. The coverage gaps are listed in `assets/item-icons/v1/coverage-gaps.json`. Preserve the Capture Beam, one bicycle, ordinary fishing lures and no battle reward shop.
