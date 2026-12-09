# Hoshino town artwork — December 9

Kyle requested new themed assets for every town using Cody's selected layouts, with animated building doors. The fourteen approved settlement themes and their production lots are the source of truth; no changes to the 109 facade thresholds, map geometry, collision, actors, saved progress, interiors, route seams or encounter rules are included in this art branch. The existing four-state native door timing is reused (opening/closing QA handled separately). Tall-grass response is a separate branch.

## Approach
An original town-specific pixel-art kit is preferable to either recoloring the existing procedural boxes or baking complete maps into images. The latter would undermine gameplay and the approved layouts. Each kit includes building roles and local vegetation; render exactly within the authored building lot, using the existing native door threshold as the only visible animated entrance. Keep the established procedural renderer as a safe image-loading fallback. No old images are overwritten. Do not claim owner visual approval prematurely.

## Scope
- Fourteen town-specific palettes, architecture silhouettes, market/clinic identities, civic or gym landmarks and local tree art; additional civic assets where distinct functions require them.
- Use dedicated four-frame transparent pixel doors with theme material and trim at the current 30×52 visual bounds. No change to animation scheduling, passage or collision.
- Make all assets native pixel-sized, sharp and original, with alpha margins managed and provenance tracked. Use theme-specific foliage only at existing rendered tree locations, never introduce new obstacles or alter gameplay.
- Provide a reproducible asset preview and actual native browser screenshots when possible; validate all 109 lots and four door states, fallback rendering, existing regression suite, and protected navigation.
