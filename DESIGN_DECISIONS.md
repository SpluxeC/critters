# Critters design decisions

Preserve these established decisions; latest explicit owner instructions supersede older ones. Record changes with date/context. Proposed work is tracked in the roadmap, not automatically authorized.

## World and identity
- Original Critters IP, Japanese-inspired Hoshino. No Poké Balls, franchise emblems or copied artwork. Veil Directorate is the renamed villain organization; preserve internal legacy IDs as needed.
- Eight Gyms, four Paragon members, Champion, existing legendary roles and progression. Continuous outdoor travel with no artificial region fades; legitimate interiors and caves may transition.
- Approved settlement layouts: Village C, Town A, Yukimine A, Kazehara C, Mizuhama C, Reedbank A, Kirisawa B, Aonagi C, Kagehara B, Takamine B, Ishimine C, Akebana B, Inaho A, Kawanami C. See [themed art](docs/hoshino-themed-town-art.md).
- Keep Kyle's original themed buildings; forest boundaries should look irregular, less dense where possible, but remain impassable. Avoid boxy parallel edges, huge empty regions, invisible barriers and stray mismatched tiles.
- Door entry by moving into actual door threshold, not adjacent tile; correct aspect ratio and collision. Keep reactive tall grass, natural ledges and encounter semantics.
- Green perimeter trees in starting village; some pink trees inside. Tree shadows canopy-shaped, sized to widest canopy, not dark squares.

## World editing tools
- 2026-12-15: Support whole-world drafts of up to 250,000 changed cells, IndexedDB recovery and conflict-safe merge. Identify clicked native artwork and terrain even if protected. Water/shoreline edits are visual drafts until a native water traversal/compiler adapter is verified; preserve bridges, linked objects and encounter semantics.
- 2026-12-15: Forest brush may replace ground flowers. Progression gate requirements and positions should be editable, with add/delete support; keep separate from fence gates and validate progression before applying.
- 2026-12-15: Permit planting trees and painting forest boundaries over empty route/path ground in the editor. Retain native travel until collision and connectivity review/compilation; no occupied-object overwrites.
- 2026-12-15: Owner requested painting over existing route tiles. Terrain appearance may be changed and compatible assets placed on empty route tiles; preserve travel semantics and validate protected connections.
- 2026-12-15: Owner requested a browser-based alternative to the local launcher. Keep PC-oriented editing and native art, isolate drafts from the game, and do not automatically publish map changes.
- 2026-12-14: Owner requested a PC-only world editor with whole-map panning, single/bulk selection, placement, moves and deletion, independent ground tile changes, empty-only asset painting by default, native animation, seamless fence/cliff/ledge line tools and forest painting from selectable constituent assets. See [World Editor design](docs/phase-11.31-world-editor-design.md). Additional architecture and tools remain proposed, not approved implementation.

## Characters and scenery
- 2026-12-13: Owner approved the brown post and white picket modular fence concept sheets for implementation. Both share cardinal connection geometry; no diagonal corners. Existing farm fence cosmetic selection is preserved; initial native fence style is white in the village and brown elsewhere, review during placement. See [11.28.F](docs/phase-11.28.F-modular-fences.md).
- 2026-12-13: Finish 11.28.3 without fences. Dedicated fence task follows: true vertical and horizontal sections, seamless cardinal 90-degree corners, end pieces, junctions and matching open/closed gates. No diagonal corner or horizontal-only fake corner. Reject isolated draft fence pieces for new placements; preserve existing game geometry until verified.
- 2026-12-13: Older environmental artwork may be reused if it matches current production art; no programmatically drawn-in scenery or geometric placeholder art. Redesign mismatched or missing assets as needed. Preserve protected approved art and geometry; see [11.28.2 standards](docs/phase-11.28.2-decoration-standards.md).
- Six player styles, three per selected gender; HD human sprites and smooth animations. New NPCs match player style rather than older mismatched art.
- NPC design batches: 8 Gym leaders, 4 Paragon, 5 Veil Directorate, 24 occupational, 16 trainer classes, 12 general residents (69 planned). Verify integration, don't infer completion.
- NPCs should appear occupied with believable tasks: near appropriate objects, dialogue reflecting jobs or events; full simulated jobs not required.
- Main menu: original Hoshino sunrise, title Critters only, no subtitle. Keep logo, starters and menu buttons stable; animate clouds, vegetation and petals with noticeable natural motion.

## Critters and battle
- Preserve 211 stable species IDs unless explicitly changed. Distinct front/rear approved art; no silent replacement or arbitrary stat/evolution changes.
- Eight-member active party, Capture Beam, home storage, Center maintenance and four Index modules. Retain natures, traits/abilities, held items, breeding and IV/EV systems; hide IVs/EVs in player party details.
- Type colors for occupied party slots, status labels and battle type labels below names. Male gender symbol blue, female pink, thicker readable symbols. Verify actual implementation before modifying.
- Attack moves arranged around player's Critter, fourth move accessible. Battle backgrounds distinct by environment, avoid identical dirt circles and ball-like emblems. Outdoor lighting variants; enclosed locations protected from ambient weather.
- Item icons cohesive, readable and not overly ornate. Fishing rods have no ball motif; one bicycle type preferred. Icons do not establish functional mechanics.
- Approved weather scope: natural rain, ground splashes, ripples, layered snow, drifting fog, transitions, battle overlays, improved audio and gradual storm lighting. Deferred: moving cloud shadows, general windblown leaves/particles, wet ground/puddles.

## Index and mobile

- 2026-12-17: Order the Index by evolution family, with the base form first and branches in their authored order. Assign successive player-facing numbers across the complete roster before filtering. Use those same numbers in encounter displays; never interpret that label as a stable species or save ID. In-battle transformations share one entry.
- Watch opens Map first. Main tabs Map, Party, Tools, Records; trainer and records merged, wardrobe removed. Tools may have subcategories.
- Mobile fit without scrolling where required; separate party detail screen with sprite, empty slots do nothing, no party/module slot numbering, red module sockets, larger party/encyclopedia sprites.
- Map pinch-to-zoom, location markers and clear legend, no overview/plus/minus or redundant discovered list. Preserve map fidelity to Hoshino.
- Narrator typewriter text, selected typography, approved weather icons including night/sheltered. Maintain reduced-motion and accessibility support.

## Hoshino boxing Critters
- 2026-12-16: The lime boxer is Grass/Fighting and female-only; the teal boxer is Shadow/Fighting and male-only. #174 replaces Psychelet with the lime boxer. One new Index slot (#213) is reserved for the teal boxer; existing #148 and #206 remain unchanged.

- Thawrath keeps the stable #148 species and legacy IDs, existing habitats and stats. It begins each battle as pure Ice; Reignite or Flash Freeze spends the current action resting, then changes its type and battle artwork at the next turn boundary without another skipped turn. The current form is battle-only and never written to a save. The approved pixel-art front and rear are provided per form. Kickquill keeps its identity, Fighting/Ghost types, habitats, learnset and stats; only its approved golem wrestler sprites and visual description are added.
