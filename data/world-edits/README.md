# Permanent world edits — 11.32.1–11.32.3

The original world blueprint and connector files remain unchanged. The game and both editors read `manifest.json` after procedural map generation. The ordered manifest binds each immutable batch by byte count and SHA-256. Each batch contains exact map-local and world coordinates, the before/after scenery records and a digest of its original draft.

## Batch workflow

1. Retain the original Export draft JSON. In Editor Build 8, restore that draft against its original map and inspect any migration warnings.
2. Use **Export native scenery evidence** in the Drafts panel. This includes the exact draft, inspected baseline asset identities and eligibility results for each edited asset cell.
3. Run from the repository checkout:

```sh
node tools/world-editor/unified-compiler.cjs draft.json /path/to/new-staging-folder batch-0001 scenery-evidence.json
```

The staging folder must be new and outside the checkout. The command writes the original draft and a complete operation report. A pending or conflicting operation prevents candidate generation (exit status 2); nothing is filtered out. With complete scenery support and matching evidence, it also writes a candidate `data/world-edits/manifest.json` and the new batch JSON. The command never modifies the checkout or claims production readiness. Review and test the candidate in a separate checkout before promoting both files together. Existing referenced batch files must remain unchanged.

## Implemented scope

- Lossless planning for up to 250,000 changed cells, preserving every action and proposal marker.
- Persistent ordered scenery overrides with explicit null removal records. Overrides replace the native procedural scenery pass, and the editor captures them as its baseline.
- Registered nonblocking decorations on inspected, native walkable cells can be placed, replaced, moved and erased. Native moves must retain their identity, artwork and dimensions and remove their source in the same batch. New draft identities become stable batch-scoped published identities.
- Active publication manifest is included in subsequent draft baseline proofs. Empty manifest preserves the original two-file baseline for older drafts.
- Native rendering continues to use existing decoration atlas and motion systems. No scenery-only operation changes native terrain, encounter data or collision.

## Not yet supported by the complete compiler

Blocking forest removal/placement, terrain and water, construction, encounters, NPCs/interactive objects, gates and combined same-cell operations remain pending adapters. Removing a native blocker is not a scenery-only action: its collision must change in the corresponding later phase. Evidence export is not a substitute for end-to-end native candidate validation. Browser acceptance, automatic promotion and rollback, and publishing the first mixed draft are later phases. The legacy source-injection compiler APIs remain available with their original restrictions; use the new complete entry point above for full drafts.

The initial manifest has no batches, so this foundation does not change the playable world layout.
