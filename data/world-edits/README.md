# Permanent world edits — 11.32.1–11.32.12 (partial native adapter coverage)

The original world blueprint and connector files remain unchanged. The game and both editors read `manifest.json` after procedural map generation. The ordered manifest binds each immutable batch by byte count and SHA-256. Each batch contains exact map-local and world coordinates, the before/after scenery records and a digest of its original draft.

## Batch workflow

1. Retain the original Export draft JSON. In Editor Build 11, restore that draft against its original map and inspect any migration warnings.
2. Use **Export native world edit evidence** in the Drafts panel. This includes the exact draft, inspected baseline asset identities, native terrain, encounter profiles, construction identities and object source/destination evidence.
3. Run from the repository checkout:

```sh
node tools/world-editor/unified-compiler.cjs draft.json /path/to/new-staging-folder batch-0001 scenery-evidence.json
```

The staging folder must be new and outside the checkout. The command writes the original draft and a complete operation report. A pending or conflicting operation prevents candidate generation (exit status 2); nothing is filtered out. With complete adapter support and matching evidence, it also writes a candidate `data/world-edits/manifest.json` and the new batch JSON. The command never modifies the checkout or claims production readiness. Review and test the candidate in a separate checkout before promoting both files together. Existing referenced batch files must remain unchanged.

## Implemented scope

- Lossless planning for up to 250,000 changed cells, preserving every action and proposal marker.
- Persistent ordered scenery overrides with explicit null removal records. Overrides replace the native procedural scenery pass, and the editor captures them as its baseline.
- Registered nonblocking decorations on inspected, native walkable cells can be placed, replaced, moved and erased. Native moves must retain their identity, artwork and dimensions and remove their source in the same batch. New draft identities become stable batch-scoped published identities.
- Active publication manifest is included in subsequent draft baseline proofs. Empty manifest preserves the original two-file baseline for older drafts.
- Native rendering continues to use existing decoration atlas and motion systems. No scenery-only operation changes native terrain, encounter data or collision.

## Physical layers and fishing

Forest records now support native boundary removal/replacement and new woodland on eligible regional and chart cells. The collision layer uses the same permanent material/forest records as rendering; previously published forests can be removed without losing the underlying biome. Terrain and water records update native fine-grid material, use existing transition artwork and preserve seam and route rules. Water requires a Water Critter and Saddle for swimming. Authored bridges, waterfalls, linked doorways, elevation, checkpoint and encounter constraints remain protected. Forest blocking of authored route overlays is deferred to combined traversal review. Native aquatic fishing uses the exact adjacent water habitat; the reusable Fishing Rod is available for 200 currency at Critter Shops, equipped from Index Tools, and used via the existing double-tap hand-item interaction. Newly created water without an aquatic encounter profile is swimmable but not fishable until a profile is assigned by the encounter adapter. No new swimming-only legendary pool is added by fishing.

## Additional native adapters (Build 10)

- Permanent land and aquatic habitat assignment and erasure on inspected, unprotected cells; complete rate and species/weight configuration is copied from a native profile. Sources resolve before same-batch erasures. New standalone water habitats feed the native fishing action.
- New brown/white fences and aligned open/closed fence gates, including movement, replacement and erasure of previously published fence segments. Cardinal joins are recomputed, regional blockers use a bounded detour certificate, and affected local charts compare retained traversal components at three capability levels.
- Same-chart stationary ambient resident moves and plain sign moves/deletions preserve IDs and native record contents; sources, destinations and accessible approaches are checked. Other entities are not silently converted to decorations.

## Gameplay rules and layered habitat edits (Build 11)

- New standalone local gates may be added and subsequently moved, renamed, assigned a recognized native requirement, or removed; the native gate list, collision and rendering use the same record. Existing authored progression checkpoints remain protected. Three capability samples and retained chart connectivity are checked; regional/coarse checkpoints and intentional chokepoint restructuring require further native review.
- Combined terrain and habitat records support compatible material changes, including water plus aquatic encounter assignment and land reclamation plus habitat removal. Both operations are counted in the ledger but persisted atomically. Profile sources are resolved before same-batch edits.
- Explicit local gameplay collision blocks are persisted against inspected walkable ground. Overlapping rules, protected cells and unsupported layer combinations remain pending; no automatic collision removal or linked entrance moves are enabled.

## Not yet supported by the complete compiler

Native property fence modification, cliff/ledge/stair/raised/pond construction, resident deletion, reward/furniture/quest/linked objects, authored and regional progression gates, other combined same-cell operations and linked entrance/gameplay changes remain pending adapters. No full native gameplay acceptance has been performed for these new categories. Protected structural and habitat conflicts still need their respective adapters and native traversal acceptance. Removing a native blocker is not a scenery-only action: its collision must change in the corresponding later phase. Evidence export is not a substitute for end-to-end native candidate validation. Browser acceptance, automatic promotion and rollback, and publishing the first mixed draft are later phases. The legacy source-injection compiler APIs remain available with their original restrictions; use the new complete entry point above for full drafts.

The initial manifest has no batches, so this foundation does not change the playable world layout.
