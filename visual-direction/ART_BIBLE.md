# Critters art bible
Status: project direction established; exact visual benchmark pending owner approval.

## Goal
Original Japanese-inspired creature RPG with the visual cohesion, readability, density and polish of Pokémon Emerald on GBA. Match the artistic principles, not its actual artwork or exact compositions. Use original Critters creatures, architecture, UI, branding and geography.

## Visual grammar
- Top-down three-quarter view, consistent roof/front-wall visibility and character scale.
- Crisp pixel clusters, deliberate outlines, restrained hue-shifted shading, coherent daylight from upper left (proposed default), no arbitrary gradients or smooth vector shapes.
- Distinct material palettes for grass, dirt, stone, sand, wood and water; reserve strong contrast for interactive subjects. Avoid checkerboard repetition and mismatched saturation.
- Japanese-inspired settlements should vary in street layout, rooflines, gardens and landmarks while sharing a common pixel grammar.
- Logical occlusion: characters can pass behind foreground canopies and roofs where collision allows.
- Battle backgrounds communicate actual habitat; original front/rear Critter sprites share visual weight and perspective; UI readable on portrait phones.

## Reference and acceptance
See [reference catalog](reference-images/README.md). Reference images are analysis only, never trace, extract, redistribute or ship their assets. Use original or appropriately licensed art and record provenance.
Build the [benchmark area](BENCHMARK_PLAN.md) before broad aesthetic replacement; only owner-approved screenshots and assets become gold standards. Functional tests are necessary but insufficient.

## Production environment baseline (11.26.1)
Kyle's original fourteen themed settlement kits in `assets/hoshino-town-art/v1/` are the environmental style reference, including native tree silhouettes, facades and animated doors. Retain their original pixel detail and muted palette; do not substitute unapproved swipe variants. Use world-aligned seamless materials, restrained two-pixel clusters, broken organic path shoulders, anchored layered canopies and low blocked-cell understory. Preserve 32-unit logical tiles, camera framing, HD actor size, and all gameplay geometry. See `docs/environment-refinement-11.26.1-3.md`. Owner visual acceptance remains separate.
