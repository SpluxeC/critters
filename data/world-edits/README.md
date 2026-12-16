# Permanent world edits — 11.32.1–11.32.6 + 11.32.7–11.32.9 candidate

The original world blueprint and connector files remain unchanged. The game and both editors read `manifest.json` after procedural map generation. The ordered manifest binds each immutable batch by byte count and SHA-256. Each batch contains exact map-local and world coordinates, the before/after scenery records and a digest of its original draft.

## Batch workflow

1. Retain the original Export draft JSON. In Editor Build 11, restore that draft against its original map and inspect any migration warnings.
2. Use **Export complete native edit evidence** in the Drafts panel. This includes the exact draft, inspected baseline asset identities, native terrain and eligibility results for each asset or terrain edit.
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

## Candidate structural, habitat and object adapters (11.32.7–11.32.9)

The `phase-11.32.7-9-candidate` branch adds new optional `construction`, `habitats`, and `objects` arrays to version-1 immutable batches. Old manifests and batches remain valid. The existing evidence export now includes candidate-native evidence bound to the exact draft; re-export evidence from this branch before staging. The full draft compiler still refuses candidate generation when any operation remains pending.

- Construction: local and regional modular fences, fence gates, solid cliffs, raised platforms, stairs and ledges, with regional blocked ponds (local ponds use native water). Persistent construction supports removal/replacement, including eligible authored yard fences and local authored elevation cells on grass/yard; cardinal joins, elevation landing requirements and bounded regional detour checks are enforced. Authored regional natural cliff boundaries, linked buildings, protected approaches and unsupported native relocation identities remain protected.
- Habitats: assign existing authored land or aquatic profiles, or erase native habitats, on eligible inspected chart or exact fine-grid regional tiles. The native source configuration and before state are rechecked on load. Water retains mount gating and fishing uses the same native profile. Simultaneous terrain + habitat changes remain deferred to 11.32.11.
- Objects: move or delete eligible stationary local residents and repeatable, reward-free, requirement-free signs and other nonprogression props. Identity, dialogue and interaction are retained on moves. Create optional stationary residents and signs with a unique ID, name and dialogue/sign text using the Add optional map object panel. New objects cannot introduce quests, rewards or progression effects. Progression actors/rewards, entrances and gates remain protected or pending.
- Native load checks chart connectivity at three progression capabilities for construction and object changes; same-batch target/source conflicts remain blocked. Nineteen isolated fixture tests passed, exercising mocked native chart/surface APIs, fishing profile lookup and the real planner. The test suite is registered in editor CI. `node tools/world-editor/native-layer-7-9-browser.cjs` exercises the exact evidence-to-CLI-to-native-reload path in Chromium with temporary staged files; the focused permanent native map layers workflow runs it. Run `node --test tools/world-editor/native-layer-7-9.test.cjs` in a checkout. The real browser/CLI test is implemented but its passing run has not yet been confirmed. Full-world combined traversal remains a later acceptance gate. This is a candidate branch, not a deployment or completed phase sign-off.

## Permanent checkpoint, layered and gameplay adapters (11.32.10–11.32.12 candidate)

- **11.32.10:** Existing checkpoint identity is retained when changing name, requirement or location; add and delete supported for local gates and regional non-admission checkpoints. Regional gate coverage is a 25×25 planner cell and its native requirement index is refreshed without changing route/zone metadata. One-way/admission gates, connector overlap and unsupported requirement grammar are rejected. A requirement change can intentionally alter progression: the global progression audit remains necessary before publishing.
- **11.32.11:** Two actions on one cell compile as an indivisible record for compatible terrain + native land/aquatic encounter changes (including draining water and clearing a habitat), or dry terrain + nonblocking decoration placement/replacement/removal on eligible grass/yard. The ledger counts both original operations. Combined structural/forest/linked changes and native identity moves within these pairs still require dedicated review; none are silently dropped.
- **11.32.12:** Add local collision blocks and remove only earlier editor-owned blocks; chart connectivity guards retain existing walkable components. The existing reciprocal facade adapter now supports eligible front-door relocation and detached building moves, with native facade collision regeneration and entry/exit traversal verification during world loading. Until ordered linked/physical transactions are supported, a linked move reserves its entire chart across all published history. General warps, protected properties, and arbitrary native collision opening remain blocked.

The previous 11.32.7–9 focused Chromium run passed (GitHub Actions 49743706830). The extended test suite contains 29 isolated native fixture checks, including the new gate lifecycle, combined records, collision block removal and linked proof/reservations. Extended Chromium staging and native reload is registered in CI; actual passing result for Build 11 is still required. No production manifest edits.

## Not yet supported by the complete compiler

Construction, encounter and object operations outside the candidate scope above, protected checkpoints and unsupported combined same-cell operations remain pending adapters. Protected structural and habitat conflicts still need their respective adapters and native traversal acceptance. Removing a native blocker is not a scenery-only action: its collision must change in the corresponding later phase. Evidence export is not a substitute for end-to-end native candidate validation. Browser acceptance, automatic promotion and rollback, and publishing the first mixed draft are later phases. The legacy source-injection compiler APIs remain available with their original restrictions; use the new complete entry point above for full drafts.

The initial manifest has no batches, so this foundation does not change the playable world layout.
