# Editor overhaul 11.34

Owner-approved scope: unrestricted layered editing; interior brushes, copy/paste and templates; complete asset palettes; bulk exterior tools; desktop UI; progressive areas and runtime; NPC and gameplay tools; playtesting; unified exports and backups; performance and regression tests.

11.34.1 in progress: allow overlapping terrain/scenery/collision/encounter draft layers, scenery-first erase and terrain edits inside building reservations. Native publication adapters and multi-object stacking remain outstanding. Existing approved map data unchanged.

11.34.10: configurable treasure chests with placeholder art and opening animation, complete item registry picker, persistent unique collection IDs, optional locks and respawn. Dedicated art deferred by owner.

Build 15.4: opt-in scenery stacks, top-first brush erase, draft persistence and preview. Stack publication remains explicitly blocked pending a native runtime adapter.

Build 15.5: owner playtest loader for hoshino-layered-playtest.json, stacked scenery renderer and collision override, relaxed building lot preview. Native building creation/deletion and arbitrary linked object moves still require adapters. No acceptance testing requested.

11.34.2 / Build 15.6: adjustable 1–32 tile interior brushes for terrain, furniture, erasure and collision; interpolated drag strokes with grouped undo/redo; whole-room layout clipboard with origin or cursor placement; named browser-local room templates. Paste copies supported floor/wall materials, independent furniture and collision overrides, clips to destination dimensions, preserves protected tiles, doors, NPCs and story fixtures, and emits the existing flat interior draft operations. Undo groups are session-local; templates are stored separately from interior exports. Owner will test; no acceptance run performed. Existing published interiors unchanged.

11.34.3 / Build 15.7: production and reference palette expansion, categorized legacy inventory with animation frame grouping, native waterfront detail previews, searchable material and artwork metadata, Homestead & farm shortcut, favorites (browser-local), recent selections, editable counts and explicit review/reference badges. All 95 homestead registry assets have editor scenery access; farmhouse stages and worker tools now render through the standalone benchmark adapter as visual proposals. Farmhouse previews have a 128×112 px bounding box with a single tile anchor; stage-area semantics, building footprints/entrances and stage-specific runtime publication are separate future work. Interior palette provides search over supported furniture names, not arbitrary legacy sprite placement. Unreviewed artwork is browseable but not made placeable automatically. No gameplay or acceptance tests run at owner request; existing published maps unchanged.
