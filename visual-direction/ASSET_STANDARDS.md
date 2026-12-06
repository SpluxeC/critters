# Asset standards
- Proposed authoring grid: 16x16 logical art pixels per base tile; validate against existing renderer and assets before changing runtime tile size. Larger sprites use integer multiples or explicit anchors. Do not silently rescale existing maps.
- Nearest-neighbor sampling, integer pixel alignment at native render resolution, no antialiasing, no fractional texture sampling, no unintended transparent gutters.
- Terrain families include center, cardinal borders, outer/inner corners, and required transition variants. Test repeated 8x8 patches and mixed terrain in game, including chart boundaries.
- Grass and stone walkways must look continuous. Use deliberate low-frequency variants; avoid individually outlined ground tiles.
- Building kits include coherent roofs, walls, windows, shadows, grounded entrances and matching open/closed door frames. Door anchors and collision must align with actual visible thresholds.
- Trees and props use consistent scale, foot anchors, collision and foreground occlusion; avoid giant decorative objects or random style mixtures.
- Character walk frames share canvas, palette and foot pivot; front and rear Critter battle art must depict the same original species.
- Record source, creator, license, dimensions, anchor, frame layout and approval status for each asset family. Reject ripped Pokémon graphics, unlicensed packs, placeholders and incompatible perspective.
