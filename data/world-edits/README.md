# Permanent world edits — 11.32.1–11.32.15 (release tooling; publication gated)

The original world blueprint and connector files remain unchanged. The game and both editors read `manifest.json` after procedural map generation. The ordered manifest binds each immutable batch by byte count and SHA-256. Each batch contains exact map-local and world coordinates, the before/after scenery records and a digest of its original draft.

## Batch workflow

1. Retain the original Export draft JSON. In Editor Build 12, restore that draft against its original map and inspect any migration warnings.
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

Native property fence modification, cliff/ledge/stair/raised/pond construction, resident deletion, reward/furniture/quest/linked objects, authored and regional progression gates, other combined same-cell operations and linked entrance/gameplay changes remain pending adapters. No full native gameplay acceptance has been performed for these new categories. Protected structural and habitat conflicts still need their respective adapters and native traversal acceptance. Removing a native blocker is not a scenery-only action: its collision must change in the corresponding later phase. Evidence export is not a substitute for end-to-end native candidate validation. The release workflow below adds exact staged-byte review, native browser acceptance and review-branch preparation; publication of the first mixed draft still requires the original file and all outstanding adapters. The legacy source-injection compiler APIs remain available with their original restrictions; use the new complete entry point above for full drafts.

The initial manifest has no batches, so this foundation does not change the playable world layout.

## Release review and rollback (11.32.13–11.32.15)

The stage now retains the exact evidence JSON and original active manifest. From a clean committed checkout with Playwright Chromium installed:

```sh
node tools/world-editor/release-batch.cjs check /path/to/staging-folder
node tools/world-editor/release-batch.cjs prepare /path/to/staging-folder
node tools/world-editor/release-batch.cjs rollback batch-0001
````

`check` independently reconstructs the entire staged ledger from the exact original draft and evidence, verifies the active base, and compares both manifest and candidate bytes. `prepare` repeats those checks, creates a detached temporary Git worktree, runs native baseline and candidate browser sessions, checks each loaded batch record and the global authored anchor/link/seam audit, and prepares a **local review branch** containing only the new batch and manifest. No automatic push, production approval or modification of the user's existing checkout/save. `rollback` prepares a separate review branch removing only the final manifest reference, preserving the immutable batch file. It also runs the native baseline/candidate audit. Earlier batches cannot be removed ahead of later dependent edits. Review the resulting Git commit and verify all required CI and physical PC/gameplay acceptance before merging. No real player save compatibility is certified. Older stage folders must be regenerated with evidence and baseline manifest retention. A missing original or pending edit blocks publication, not merely a warning.

First mixed draft (18,637 cells): original JSON and matching current native evidence are required; neither is checked into the empty published manifest. Do not fabricate a replacement or publish a subset.

Build 12 adds a dedicated CI-only native release/rollback fixture. Its disposable synthetic batch and local review refs are not production data. CI and physical PC verification are required before real publication.

## Build 13 — native adapter coverage and remaining release checks

Permanent layers now support modular new cliff/stair/raised/ledge/pond placement and deletion of editor-created structures, compatible property-fence changes, independent ambient resident removal, identity-preserving relocation of supported interactive props, two-way local checkpoints, and unlinked coarse regional checkpoints with exact audited deltas. Linked front entrance relocation is supported for eligible one-tile facade moves with a reciprocal transition and old-threshold save recovery. Combined terrain/decoration, terrain/collision and terrain/habitat actions are retained as explicit paired operations. The release planner still rejects unsafe combinations and linked story locations, one-way checkpoints, arbitrary building relocation, authored elevation removal, or conflicting entrance/checkpoint footprints; these require exact native review rather than a blanket bypass.

The native release review now independently checks explicit gate changes and doorway moves without suppressing unrelated progression or seam differences. The mobile geometry test rebuilds the approved source with the full boundary, yard, facade and spatial composition pipeline rather than comparing the current runtime with the obsolete pre-composition terrain reference. The native entrance browser fixture also exercises permanent staged replay and review commit preparation. Build 13 CI, physical PC playthrough, and the original full draft/evidence are required before actual publication. The active manifest remains unchanged.

Checkpoint recovery follow-up: autosave refresh preserves the selected revision; restore captures that exact revision before awaiting the save queue. The browser smoke test now asserts that restored cells exactly match the original checkpoint. This avoids stale index selection when asynchronous IndexedDB saves refresh the list.

## Original-file evidence extraction (Build 13.2)

If a mixed draft cannot be restored, use **Saved drafts → Export evidence directly from draft file** and select the original Export draft JSON. This does not restore or alter the editor workspace, autosave or draft envelope. Matching world baseline hashes are still required; all native eligibility checks are retained. The evidence contains the original draft and the revision inspected, and may report protected or unsupported operations. The complete compiler requires this native evidence with the original JSON; separate validated and habitat exports are optional for intake, not a way to bypass pending edits. The validated export intentionally rejects unresolved structural proposals. Review the complete ledger before publication.

## First-draft evidence repair (11.32.17)

The first original draft and the initial evidence have identical authored base and cell records but different hosted source revisions. The batch planner now explicitly records this exact revision-only reconciliation without rewriting either file; all other envelope changes still fail closed. Native tall grass previously returned from the renderer before the scenery-capture branch, leaving habitat erasure evidence uninspected. The editor instrumentation now captures the native grass branch without enabling ordinary scenery placement. Native encounter profile, protected terrain, and traversal checks remain mandatory. Fresh evidence and native release acceptance are required; no production map data is changed.

## Approved first-draft compatibility expansion

Checkpoint-margin woodland placement may be evaluated without removing or changing the underlying gate. The actual marker, native paths, bridges, seams and other protected features remain guarded; detour proof checks each accessible progression state. Local dry path-to-ground repaint paired with a new forest placement now compiles atomically and retains native chart graph checks. Terrain-only repaint beneath compatible native decorative art creates an explicit identity-preserving scenery record rather than discarding the decoration. These are adapter changes, not publication authorization. Fresh native evidence and complete replay remain required.

## Owner-approved first map draft

The exact original draft SHA-256 is recorded in `data/world-edits/approvals/first-draft.json`. All 18,707 operations are design-approved. This includes every previously flagged compatibility issue. Staging and release recomputation both distinguish design approval from native execution status; the planner must never request further cell approval for this original draft. `node tools/world-editor/stage-approved-draft.cjs original.json /outside/new-stage batch-first-map` reacquires evidence directly from the isolated native runtime and stages the original bytes without a validated export or an editor import. Technical failures still appear in the ledger and prevent promotion until implemented and replayed; no operation may be silently discarded.

## First map owner playtest

The complete approved first-map candidate is compiled into `preview/packed.txt` plus `preview/metadata.txt`. Both streams are SHA-256 checked on load, and the original authored world baseline is pinned. All 18,707 operations (17,774 asset edits, 273 terrain edits, 657 encounter removals, three NPC moves) are installed in the native game through the separate `/preview/` entry point. Newly placed preview assets use deterministic coordinate IDs; original draft and evidence remain the production release source of record. The preview does not alter the production manifest or real player saves. It intentionally permits approved redesigns and reports playtest diagnostics instead of requesting further design approvals. Production replay and acceptance remain distinct.

## First map live release (11.32.18)

Owner approved the entire native playtest on December 16, 2026. Native browser verification on 437c9fc applied all 18,707 operations with zero diagnostic warnings. The active manifest now selects the exact same immutable packed data; the game installs it directly before incremental world batches, verifies both decoded digests and original world fingerprints, and preserves the normal player save path with a one-time `critters-v1-before-first-map-release` backup. No approved map geometry was modified during promotion. The editor baseline now includes the active manifest. To roll back this first release (only while there are no dependent incremental batches), remove the `firstMap` descriptor from the manifest; keep the packed files and rollback save backup. Existing subsequent ordinary batch rollback remains separate. The packed baseline uses native runtime evidence rather than ordinary batch replay; future structural editing of the released layout remains subject to native evidence and adapter support.

## Building interior workspace (Build 14)

Double-click a building or main doorway with Select, or use the Interiors toolbar button. Back to exterior preserves the camera and outdoor draft. The independent room canvas renders native artwork with room-local coordinates. Initial operations: paint terrain, move furniture/props/NPCs, place supported furniture, delete independent furniture, undo/redo, pan/zoom and separate interior export/import. Exports retain original and edited room snapshots and active world baseline. Doors and protected fixtures are retained. Interior publication requires a separate native compiler/replay adapter; no game saves or production geometry are changed.

## Permanent interior compiler (Build 14.1)

Export `hoshino-interior-draft.json` from the room editor. From a clean checkout with Playwright/Chromium installed, run `node tools/world-editor/interior-compiler.cjs stage draft.json /outside/new-stage interior-release-name`. The compiler verifies the active world fingerprints and exact native room snapshots, independently replays every operation, stages an immutable hashed batch and candidate manifest, and boots the candidate through the real native runtime in an isolated browser. Existing door identities, object metadata, spawn and reachable interaction approaches are checked; NPC patrols must remain on valid tiles. `publish draft.json interior-release-name` repeats the verification and atomically activates the batch in the local checkout; commit the manifest and batch to deploy. `rollback interior-release-name` removes only the newest interior descriptor and preserves archived data and exterior edits. The live runtime loads interior batches after outdoor layers; the editor sees the published interiors through the same runtime. A blocked saved position in a changed room is recovered to a nearby exit-connected legal tile. No room edits are published until a real draft is supplied and compiled.

## Second map intake

The owner supplied `hoshino-editor-draft (6).json`: 42,968 cells and 43,419 operations. The source is stored losslessly in `data/world-edits/intake/second-map` and reconstructed with the exact original SHA-256. `second-map-stage.cjs` captures native evidence on the published first-map baseline and stages all operations, never a filtered subset. The dedicated workflow retains the full stage and compatibility ledger. The second draft includes four NPC moves, a furniture move, a prop move and two building moves; unsupported object adapters are technical work, not additional design approvals. The active manifest remains unchanged until a complete candidate is verified.

## Second map owner-authorized live playtest (14.2)

The second map release applies the complete approved original after the first map, including native forest/terrain/encounter edits, regional actor positions and two overlapping-source building moves. Building footprint and facade collision move together; existing interior identities and return doors are checked by reciprocal native navigation before a release commit is made. The strict compatibility ledger remains archived; warnings are playtest findings rather than design approval requests. The candidate branch must be activated on main to deploy. Rollback removes only the secondMap descriptor (preserve its release file); later edits based on it require reconciliation.

## Build 14.3 collision, NPC behavior and room dimensions

Exterior inspector: open Collision & NPC behavior. Erase/Paint/Restore collision operates on a separate physical layer, retaining artwork, water, elevation, seams and progression checks. Select NPC, rotate or choose facing, add ordered patrol waypoints, or clear path to make stationary. Export collision / NPC draft is separate from ordinary map edits. Compile with `node tools/world-editor/advanced-compiler.cjs stage draft.json advanced-name /outside/stage` or `publish draft.json advanced-name` (local manifest activation after native browser verification). Interior workspace supports equivalent collision/behavior tools and width/height resizing, anchored at the existing top-left; original door coordinates stay fixed, objects cannot be cropped. Added area uses chosen floor material; old walls may be repainted. Interior edits use the existing permanent interior compiler. No map geometry is changed by installing the tools. The native collision override does not bypass gates or water/elevation checks. Restore native removes an override; it does not delete existing artwork.

Room resizing also supports all four corner anchors, allowing a bottom doorway to stay on the same side while changing height. Native compilation translates linked doorway coordinates and coordinate-bound room data together, verifies unchanged link IDs and connectivity, and refuses shifted anchors for special fixed spawns or rear links. The existing top-left mode remains available for those rooms.
