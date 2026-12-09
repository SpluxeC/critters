# Original themed Hoshino architecture — December 9, 2026

All fourteen creator-selected layouts remain exactly as implemented by Cody. This is a visual-only replacement for the procedural facade boxes and selected tree artwork: no change to buildings, indoor rooms, map footprints, protected terrain, NPCs, gates, encounters, route seams, progression or saves.

| Settlement | Approved layout | Original visual kit |
|---|---|---|
| Village | C / Two Hamlets | Terracotta roof cottages, orchard blossom, domed research laboratory |
| Town | A / Market Cross | Green glazed roofs, botanical flower awnings and Grass Gym |
| Yukimine | A / Sheltered Court | Snowy slate and crystal Ice Gym, alpine pines |
| Kazehara | C / Observatory Circuit | Sky blue curved roofs, wind flags, observatory and Flying Gym |
| Mizuhama | C / Canal Neighborhoods | Indigo maritime roofs, harbor lighthouse office and wave-crested Water Gym |
| Reedbank | A / Woodland Lane | Moss tiles, timber cottages, evergreens and trail outfitter |
| Kirisawa | B / Raised Boardwalk | Reed-thatch boardwalk houses, purple botanical Venom Gym, wetland field station |
| Aonagi | C / Garden Byways | Teal slate, floral window boxes, hanging willow, lake station |
| Kagehara | B / Old Quarter | Plum traditional roofs, lanterns, moon-crested Ghost Gym and memorial archive |
| Takamine | B / Training Courts | Gold-and-violet championship hall, training pavilion and stone-facing civic buildings |
| Ishimine | C / Switchback City | Basalt, copper, purple crystal Rock Gym and quarry survey hall |
| Akebana | B / Kiln Quarter | Terracotta brick, teal glaze, kiln buildings and Fire Gym |
| Inaho | A / Rice Lane | Rice-straw roofs, ginkgo tree and cooperative mill |
| Kawanami | C / Canal Walk | Curled teal tile, canal willow and boatwright crossing office |

Production PNGs and provenance: `assets/hoshino-town-art/v1/manifest.json`. 78 newly designed facade/tree sprites and 14 native four-frame door sheets (92 PNG files). Sprite sheets are original ImageGen architecture, normalized to logical pixel sizes; animated doorway trim is newly drawn native pixel art. Source SHA-256 and production asset dimensions/checksums are tracked. No third-party art or traced franchise assets. Some kits retain roles not currently present in their town; those files are available for future authoring and are not placed into the game.

The renderer selects the kit by the actual approved settlement theme and authored building role. Special gyms and civic landmarks have distinct artwork. Transparent corners reveal the surrounding location-appropriate ground material only inside the unchanged lot; existing collision/restriction metadata is never altered. Each door sheet is drawn at the existing threshold with exact 0/1/2/3 native door transition frame; background loading/missing assets retain original fallback drawing and entry logic.

QA evidence:
- Unit checks cover all 14 themes, 109 building lots, 436 frame placements, sprite file existence/dimensions, safe unloaded-image fallback, exact tree foot anchor and lot-only material underlay. Existing native door regression covers all 109 entry/exit links and timers.
- The native browser review uses iPhone 13 and Pixel 5 emulator profiles, actual Continue saves positioned at existing doors, the real canvas renderer and drawImage observations. Captures cover the fourteen approved settlements on each emulator; native input exercises a cottage opening and closing using the actual theme sprite frames. Test fixture saves are isolated and not user saves.
- Actual screenshots and report are CI artifacts `hoshino-town-art-evidence`. Owner visual approval remains pending; no physical device review is claimed. In-game portrait screenshots show individual buildings at door approach rather than a full map at once.
