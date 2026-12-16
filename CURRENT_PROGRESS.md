# Critters — current progress

Updated 2026-12-13. Source snapshot before non-fence artwork handoff: [d52ed0c](https://github.com/SpluxeC/critters/commit/d52ed0cb4d77cca139331057a1bfac18c10601e2). Reconcile current main before new development.

2026-12-16 — Owner-approved Brumbral replaces the unfinished Veiloo design in Index #085 as a standalone Shadow Critter, encountered in Hidden Forest. The roster remains 212, and #085 and its legacy save alias are preserved. Both 96×96 battle views are the unchanged approved artwork. Archive Keeper and Warden Veyra retain a Ghost team member at the same levels using Wispcoil and Wraithmane respectively. No map or player sprite changes.

## Current focus
2026-12-16 — 11.32.1–11.32.3 implementation: complete draft planning/250,000-cell operation ledger and staged compiler entry point; persistent hash-checked ordered world-edit manifest with native scenery overrides and erasure tombstones loaded by game and editor; native walkable decoration placement/replacement/move/erase adapter with baseline evidence export (Editor Build 8). All 8 new fixture tests passed in isolated JavaScript harness, including 250,000 cells and cross-batch moves; hosted renderer instrumentation and edited script syntax checks passed. Empty manifest: no map edits published. Legacy compiler remains for existing narrow candidate tests. Native scenery requiring collision changes, all later operation categories and same-cell combinations remain pending adapters; actual browser/native candidate acceptance and CLI filesystem execution not independently verified. First 18,637-cell mixed draft remains unpublished, reserved for 11.32.15. See data/world-edits/README.md.

2026-12-15 — Editor build 7: 250,000 draft-cell capacity enforced consistently across model, persistence and runtime, with version mismatch detection and 25,000-cell stroke budget. Added explicit native encounter removal, land/aquatic profile painting, normal eraser integration, and separate native habitat plan export. Added habitat-compiler.cjs for isolated candidate loader generation with fine-grid regional/local water and encounter changes, native mount-gated passability and protected-target checks. 39 tests passed in isolated JS harness (compiler native fixture mocked), candidate and hosted renderer syntax checks passed. Live Pages deployment, native full-world traversal acceptance and fishing-specific integration remain unverified/incomplete; do not publish candidate until verified.

2026-12-15 — Large editor drafts: 250,000 total changed-cell cap (10,000 per stroke), spatial chunk indices for native draft rendering and editor overlays, incremental import recapture, IndexedDB autosave and legacy migration, conflict-safe merge, capacity display, native identification inspector, water/grass/sand shortcuts and review-only shoreline edits. 34 forest/persistence regression cases passed in JavaScript harness; renderer/control syntax passed; standalone model restored exactly 250,000 cells and rejected an additional cell. IndexedDB tested using asynchronous contract fake, not live browser storage. Full browser deployment/performance acceptance and native water traversal/compilation remain pending.

2026-12-15 — Field scenery follow-up: captured loose rocks, plants, flowers and logs on grass/yard can be replaced or erased; safe empty field tiles are captured across route/biome branches even if native compiler eligibility is unavailable. Additional rock/log artwork is review-only. Standalone rock depth capture added; terrain, encounter grass, linked objects and physical boundaries retain native protection. All 19 forest/model tests passed in a JavaScript harness; hosted renderer and controls syntax checks passed. Live browser/deployment verification remains outstanding.

2026-12-15 — Blocking boundary selection activates Forest, replaces flowers and skips unrelated obstacles without cancelling the stroke; skipped cells are reported as potential gaps. Eraser handles mixed ordinary and review-only decorations in one undoable stroke without requiring structural mode for captured decorations. Procedural tufts and minor ground detail capture extended. All 18 forest/model cases passed in a JavaScript harness; hosted renderer and controls syntax checks passed. Live browser/deployment and native map compilation remain unverified.

2026-12-15 — Flower placement follow-up: ordinary asset and construction brushes now share the ground-flower replacement exception with the forest brush. Captured procedural settlement and ambient flowers are suppressed when a replacement is drafted. Other occupied assets remain protected; replacements are review-only. Hosted and loopback instrumentation updated, cache version bumped. All 16 forest/model regression cases passed in a JavaScript harness, and hosted instrumented game plus runtime bridge compiled with three procedural flower hooks. Full browser and deployment verification pending.

2026-12-15 — Forest brush may replace ground flower clusters and wildflower grass, while preserving other assets. Progression gate editor adds a checkpoint list, location markers, editable supported requirements, move/add/delete draft operations; local and regional semantics distinguished. Gate changes remain review-only, native progression unchanged. Tests pending.

2026-12-15 — Route forest brush eligibility separated from native path compiler permissions. Empty dry route approaches and paths can show green and accept forest proposals even when protected for gameplay. Occupied tiles, water and physical structures remain excluded. Prior route editor and hosted CI passed at b7947b1; new tests pending.

2026-12-15 — Route tree/forest placement: allow individual trees and connected mixed vegetation on inspected empty dry route and local path tiles as review-only structural edits. Ground appearance retained, occupied tiles and protected connectors excluded; compiler publication remains gated. Model tests added, browser acceptance pending.

2026-12-15 — Hosted draft recovery hardening: verify unchanged world manifests, avoid redundant revision dialog, preserve all supported visual records through explicit recovery markers when ordinary restore rejects, retain original backup, block compiler/validation publication. Focused tests pending CI; no native map changes.

2026-12-15 — Earlier hosted draft import: explicit recovery for version-2 hosted drafts with matching world manifests, native recapture and validation, original revision checkpoint, clear mismatch errors. Strict compiler guard unchanged. Browser verification pending; no live map changes.

2026-12-15 — Editor usability pass: common tools, draft-first header, saved-backup download, focus map, zoom to edit, panel navigation, context hints and optional review outlines. Prior tree/border/fence shortcut editor and hosted CI passed at fd5e204. New browser and PC checks pending. No native map changes.

2026-12-15 — Town planting and fence shortcuts: select single trees, mixed border brush, brown/white connected fences; allow inspected near-building town planting and town path fence layouts as review-only proposals, plus replant cleared border cells. Tests pending; no game map changes.

2026-12-15 — 11.31.26 independent terrain/object layers: paint under assets, default structural selection, overlapping object picker and reversible native facade/prop/actor/endpoint preview moves and deletion; publication gated until native adapters exist. Tests pending.

2026-12-15 — 11.31.26 structural layout proposals: native fence, forest, natural cliff and ledge preview selection/move/delete/replacement, persisted history, orange review markers and explicit validation/staging block. Native collision adapters and unrestricted linked building edits still pending. No game changes.

2026-12-15 — [11.31.27 route path painting](docs/phase-11.31.27-route-painting.md): route overlay appearance and compatible empty nonblocking scenery, native route metadata preserved; tests pending. No live map changes.

2026-12-15 — [11.31.26 existing asset editing](docs/phase-11.31.26-existing-assets.md): explicit single/bulk nonblocking decoration replacement, direct solid canopy selection/replacement and click selection of linked objects using existing relocation guards. Hosted baseline smoke previously passed at 03a422a. New tests pending; unsupported native fence/cliff removal, building deletion and hosted native application remain open.

2026-12-15 — [11.31.25 hosted editor](docs/phase-11.31.25-hosted-editor.md): static Pages browser workspace at /critters/editor/, native draft tools, storage isolation and hosted source fingerprint, parity and static browser smoke added. Deployment/CI pending; hosted export is not a production map patch.

2026-12-15 — The three-stage Glacier Teal Rimesnout line adds Index #212 without replacing an existing species. Rimesnout evolves at level 18; the new middle form uses an Ice Stone at level 30 or later to evolve into Snowwhisk. Six original battle sprites are mapped. Rimesnout and Snowwhisk keep both their stable save IDs and legacy aliases.

2026-12-15 — Carcazahn replaces the unfinished Polarip at Index #191. Standalone Water/Steel, caught once at level 70 while swimming on Route 58 after Badge 8. The original trio and 211 stable roster IDs are unchanged. iPhone 13 emulation exercised the Index, encounter gates, both battle views, capture and save reload; no physical device test.

2026-12-15 — Feralune and Eonolith match Drakoryn’s longest visible battle-sprite dimension in 1v1. Original silhouettes, artwork, doubles scaling, encounters, stats, and saves remain unchanged.

2026-12-15 — At the owner’s request, Whitefire Drakoryn’s 1v1 battle art was increased again, to 212% front and 172% rear relative to its original render. No sprite bytes, stats, encounter rules, saves, or other species’ sizing changed. Doubles retain their existing space budget. On portrait screens, Drakoryn’s allied rear pose sits lower so his full-size wings keep clear of the opponent.

2026-12-14 — World Editor automated acceptance verified: [133/133 Node tests and all four browser groups](https://github.com/SpluxeC/critters/actions/runs/49423733181) at 421032d; [Windows launcher and Chromium acceptance](https://github.com/SpluxeC/critters/actions/runs/49425331666) at 865344e. All 13 native compiler stages plus audit and workspace smoke passed. No failed editor jobs to repair. Broader regression/mobile/11.18 and latest exact-checkout editor rerun queued; physical PC and owner review pending. No production map or save changes.

2026-12-14 — [11.31.24 PC launcher and acceptance](docs/phase-11.31.24-world-editor-pc.md): double-click Windows launcher, native preflight, fixed loopback address, Windows Chromium viewport and responsiveness evidence job. Implementation only; 11.31.23 regression, Windows CI and owner PC signoff outstanding. No map/save changes.

2026-12-14 — [11.31.23 candidate-wide validation](docs/phase-11.31.23-world-editor-global-validation.md): native links/anchor/seam progression comparison before every candidate application; actual prior Node and nine browser stages passed on earlier snapshots, remaining CI and new audit pending. Phase active; release not approved.

2026-12-14 — [11.31.22 guarded local application](docs/phase-11.31.22-world-editor-local-application.md): explicit PC-only recompile/apply, external backup journal, guarded rollback and conservative offline save recovery; no production deployment, full CI pending. Two closeout phases remain.

2026-12-14 — [11.31.21 linked building footprints](docs/phase-11.31.21-world-editor-building-footprints.md): scoped detached building relocation and footprint reservation, preserved door/interior links and collision; CI pending. Three closeout phases remain.

2026-12-14 — [11.31.20 regional construction](docs/phase-11.31.20-world-editor-regional-construction.md): scoped native regional fences, cliffs, raised terrain, stairs, low-drop ledges and blocked ponds; bounded detour and native movement guards. Four proposed closeout phases remain; CI pending. No live changes.

2026-12-14 — [11.31.19 regional forest](docs/phase-11.31.19-world-editor-regional-forest.md): scoped mixed regional planting and native solid collision with bounded detour certificate; fixed two failing CI fixtures, full CI pending. Five proposed closeout phases remain; no live changes.

2026-12-14 — [11.31.18 regional compiler](docs/phase-11.31.18-world-editor-regional-compiler.md): sparse dry regional ground appearance and nonblocking decoration overrides, native travel metadata retained; CI pending. No live changes.

2026-12-14 — [11.31.17 layered compiler](docs/phase-11.31.17-world-editor-layered-compiler.md): compatible ground+scenery/gameplay pairs, deterministic rebasing, layer conflict checks and report; scoped implementation, CI pending. No live changes.

2026-12-14 — [11.31.16 unified compiler](docs/phase-11.31.16-world-editor-unified-compiler.md): multi-category reviewed drafts at distinct cells, strict native source insertion composition, combined chart/link checks and candidate per-category verification; CI pending. No live changes.

2026-12-14 — [11.31.15 staged entrances](docs/phase-11.31.15-world-editor-entrance-compiler.md): scoped same-facade front door relocation, actual facade collision and reciprocal native transition checks; arbitrary warps, save recovery and CI pending. No live changes.

2026-12-14 — [11.31.14 gameplay compiler](docs/phase-11.31.14-world-editor-gameplay-compiler.md): scoped native stationary resident moves, land habitats, additive collision and affected-chart connectivity; facade and warp compilation still gated. Tests added; CI pending; no live changes.

2026-12-14 — [11.31.13 staged woodland compiler](docs/phase-11.31.13-world-editor-forest-compiler.md): native mixed vegetation, new settlement woodland boundaries, native canopy replant/thinning with collision preserved, chart connectivity and candidate rendering checks; CI pending. No live changes.

2026-12-14 — [11.31.12 traversal compiler](docs/phase-11.31.12-world-editor-traversal-compiler.md): raised ground palette, staged native stair/ledge movement adapter, landing and return-stair guards, dual-file candidate verification. CI/global progression and physical PC review pending; no live changes.

2026-12-14 — [11.31.11 staged modular construction](docs/phase-11.31.11-world-editor-construction-compiler.md): scoped native fence, gate and solid cliff compilation, native collision and topology guards, candidate walk verification; ledge/stair traversal and broader adapters remain gated. Six focused tests added; CI pending. No production game/map/save changes.

2026-12-14 — [11.31.10 staged decoration compiler](docs/phase-11.31.10-world-editor-asset-compiler.md): scoped native ground decoration placement/deletion/bulk move, original atlas/motion renderer, stable identity checks and independent candidate recapture; five focused tests added, CI pending. No production map/game/save changes.

2026-12-14 — [11.31.9 staged terrain compiler](docs/phase-11.31.9-world-editor-terrain-compiler.md): scoped outdoor-chart ground compiler, strict source/occupancy checks, candidate loader with atomic runtime guard, separate output and native candidate Chromium verification command; five new focused tests added. Runtime/CI acceptance pending; full asset compiler and playtest remain gated. No production game/map/save changes.

2026-12-14 — [11.31.8 editor benchmark](docs/phase-11.31.8-world-editor-benchmark.md): native chart perimeter/connector audit, Hinode south approach, two desktop viewport screenshot and navigation checks, JSON evidence and CI artifact upload added. Source implementation only; browser/full regression execution and physical PC/owner acceptance pending. Production compiler, full adventure playtest and global directed traversal remain gated; no production map or save changes.


2026-12-14 — [11.31.7 persistence and walkthrough](docs/phase-11.31.7-world-editor-persistence.md): browser-local autosave, eight named checkpoint revisions, v2 strict source fingerprint, import/native recapture, undoable recovery, reviewed local bundle, isolated native navigation walkthrough. 36 focused checks and syntax passed; latest Chromium 49404766107 queued. 11.31.5 CI 49400566834 passed; 11.31.6 CI 49403136667 queued. Production source compiler/full adventure playtest and global/PC acceptance remain outstanding; no production data/save writes.

2026-12-14 — [11.31.6 gameplay editing and validation](docs/phase-11.31.6-world-editor-gameplay-validation.md): scoped collision/encounter draft brushes, ambient resident relocation, unlocked adjacent threshold proposals, native overlay, paired link audit and bounded three-stage route validation with clickable issues. 29 focused model checks passed and syntax passed; Chromium 49403136667 queued. 11.31.4 editor CI 49397687022 passed; 11.31.5 CI 49400566834 queued. Global directed progression/escape validation, unrestricted gameplay authoring, actual facade/warp compiler and PC review pending. No production game/map/save changes.

2026-12-14 — [11.31.5 forest painting](docs/phase-11.31.5-world-editor-forest.md): native mixed tree/understory brush, deterministic weights/density/seed, connected blocking strokes, protected thinning and canopy replant, presets and collision preview. All 21 focused model checks passed (8 new forest), instrumented syntax passed; full Chromium verification pending. 11.31.4 browser job in progress. Existing uncaptured boundaries and protected routes/doors remain gated; live escape/progression validation and source application pending. No production map/game/save changes.

2026-12-14 — [11.31.4 modular construction](docs/phase-11.31.4-world-editor-construction.md): connected line/rectangle, native brown/white fence masks, gate conversion, cliff/ledge/stairs draft types, atomic topology validation and history. Seven construction and six prior model checks passed in isolated JS harness; full CI 49397687022 queued. 11.31.3 CI 49393601882 passed 10 Node tests and Chromium. Live elevation/traversal, existing native elevation edits, full transitions, publishing and PC review pending. No production game/map writes.

2026-12-14 — [11.31.3 draft editing](docs/phase-11.31.3-world-editor-editing.md): scoped editing core implemented (native safe ground decor, independent compatible terrain, select/rectangle/group move/delete, copy/paste, brush, undo/redo, draft export). Six focused model tests and script syntax checks passed in isolated JavaScript harness; full Node/Chromium workflow 49393601882 queued. 11.31.2 final browser run 49391628559 passed. Full all-asset editing, multi-tile/solid adapters, persistence/application and PC acceptance remain pending. Production runtime/map/save unchanged.

2026-12-14 — [11.31.2 desktop World Editor](docs/phase-11.31.2-world-editor-workspace.md): source implemented (native game renderer in local-only bridge, full-world navigation/minimap, search and animated asset palette, visibility/grid/collision controls). Run 49391273355 passed 4 Node tests and real Chromium smoke including 14 chart roundtrips, 300 native source entries at tested revision, six real sprite previews, door frame animation and save isolation. Ubuntu runner compatibility blocker resolved. Extended visibility/HD asset smoke pending; PC visual/performance review and native editing remain open. No production runtime/map/save changes.

2026-12-14 — [11.31.1 World Editor foundation](docs/phase-11.31.1-world-editor-foundation.md): source implementation committed. Authoritative Hoshino loader (legacy editor intentionally disabled), read-only local loopback viewer, native projection and diagnostic tile inspection, exact-byte empty-patch codec for two source JSON files. Repository audit checked 200×200 regional grid, 34 details, 102 nested interiors, 30 unique connectors and source terrain array lengths; dedicated Node/Chromium CI added, execution/PC review pending. No production gameplay/map/save changes.

2026-12-14 — Phase 11.31 [World Editor design](docs/phase-11.31-world-editor-design.md): proposed PC-only whole-world editing workflow documented at owner request; empty-only asset placement, animated assets, bulk editing, tile painting, modular connected lines and multi-asset forest brushes. No editor code or runtime changes yet; source adapter audit and implementation pending authorization.

2026-12-14 — [11.30.9 environmental cleanup](docs/phase-11.30.9-environment-cleanup.md): implementation complete; mine restore fixed in production and browser-verified through route screenshots; full regression 718/718 passed, zero skipped; decoration and representative regional visual review passed. Full mobile and separate 11.18 acceptance workflows still pending at closeout. No additional gameplay changes in test reconciliation.

2026-12-14 — [11.30.8 dedicated terrain textures](docs/phase-11.30.8-terrain-art.md): nineteen 240×240 world-space material textures, preserved irregular verges with neighboring texture samples, existing shoreline/bridge/cliff/lighting integration and cache retry. ${cases} source sample cases and ${wrap} double-wrap cases exercised. No map/navigation/save changes. Full CI/live acceptance pending; previous regression, mobile, decoration and 11.18 failures unresolved.

2026-12-14 — [11.30.7 interactive objects and props](docs/phase-11.30.7-interactive-art.md): nine-row mechanism atlas, existing approved sign and four-stage chest artwork, sprite-first furniture/props. ${calls} bounded mock draws, read-only Gym state checks and ${refs.length} mapped file references verified. No gameplay/map/save changes. Full CI/live QA and owner approval pending; preceding natural-art workflows reported regression, mobile, decoration and 11.18 acceptance failures.

2026-12-14 — [11.30.6 natural scenery and vegetation](docs/phase-11.30.6-natural-art.md): reused matching production decoration atlas sprites for rocks, minerals, flowers, ferns, shrubs, reeds and crops; dedicated transparent rice overlay derived from existing art; cave mineral accents on blocked exposed walls only, distinct existing resource pickup visuals. ${calls} bounded source-harness draws and 130 cave guard seeds exercised; no map/navigation/save changes. Full Node/CI and live visual acceptance pending. Prior waterfront regression and phase 11.18 acceptance workflows reported failure, unresolved.

2026-12-14 — [11.30.5 modular waterfront artwork](docs/phase-11.30.5-waterfront-art.md): dedicated 128×256 transparent atlas for bridge decks/edge trims, five bank materials, connected reef surfaces and four-frame directional waterfalls. Integrated into existing ground and environment passes; unchanged navigation, collision, authored water flags and saves. Focused source harness exercised 256 shore masks, 256 reef masks, 81 bridge configurations and 64 waterfall cases. Full Node/CI, browser/mobile visual checks and owner acceptance pending.

2026-12-14 — [11.30.1 remaining environment artwork audit](docs/phase-11.30.1-environment-art-audit.md): source review at [f937e01](https://github.com/SpluxeC/critters/commit/f937e01032b00fe018b20191c4ccdd541bd41cb0) identifies 13 grouped replacement families, separates primary/conditional drawing from sprite fallback and dynamic effects, and records existing reuse candidates. Scope reconstructed because 11.30 was not yet recorded in the roadmap. No runtime changes in this audit. Cliff atlas (11.30.2), joined directional ledges/stairs (11.30.3), and cave entrance artwork (cave preload labeled 11.30.4) are already committed on main; image suitability, browser/mobile QA and owner acceptance remain outstanding.


[11.29.3 Hinode spatial redesign](docs/phase-11.29.3-hinode-landscape.md) remains open for owner visual review. Fourth revision replaces 98 formerly open tiles with woodland (60 in southwest orchard), uses a 15-segment brown private garden enclosure with 9 interior/door tiles and a working second door in Garden cottage. Public paths, existing structures, gate conditions and facade masks preserved. All five new transformed-source spatial regressions passed using the authored map and navigation; 327 old-save recoveries, 14 private boundary edges checked and all 98 new woodland surface samples matched. Browser screenshots, real decoded facade-mask integration and full CI/mobile review remain pending. Hold 11.29.4.

[11.29.2 residential yards](docs/phase-11.29.2-residential-yards.md) implemented: 23 fenced properties, 98 connected fence cells, shared navigation/render records and save recovery. All four new yard tests and three composition tests passed in CI; full suite 586 pass / 47 fail. Corrected residential mobile fixtures; new mobile evidence and visual acceptance pending. 11.29.3 Hinode benchmark implemented above.

[11.29.1 settlement composition](docs/phase-11.29.1-settlement-composition.md) implemented: 62 named residences, 14 approved maps, 27 green zones and deterministic read-only candidate planner. 11.29.2 is next; no live yard, fence or collision changes yet. Earlier 11.28 visual and regression blockers retained.

Phase 11.28.1 source audit completed; [audit report](docs/phase-11.28.1-outdoor-audit.md). 11.28.2 gap analysis and placement standards completed; [report](docs/phase-11.28.2-decoration-standards.md). Phase 11.28.3 initial non-fence artwork production completed; [batch 4 and handoff](docs/phase-11.28.3-batch4.md), 61 stored sprite frames including 1 excluded fence draft, 60 non-fence placement candidates, 72 older paths visually screened. Dedicated fence kit implemented: [11.28.F](docs/phase-11.28.F-modular-fences.md), 19 logical variants per approved brown/white style, existing barrier/farm render paths updated; live visual checks pending. [11.28.4 Hinode Village / Route 1 benchmark](docs/phase-11.28.4-hinode-benchmark.md) source implemented. [11.28.5 remaining settlements](docs/phase-11.28.5-settlement-decoration.md) implemented at owner request: 120 new guarded source placements and 67 existing mapped anchors across 13 settlements. [11.28.6 woodland and grassland routes](docs/phase-11.28.6-woodland-routes.md) implemented across 16 scoped routes; source verification passed. Live visual approval pending. Preserve layouts.

## Roster artwork

| Metric | Count |
| --- | ---: |
| Total species | 212 |
| Ready, both front and rear files present | 208 |
| Awaiting upload/integration | 4 |
| Remaining front/rear assignments | 8 |

Both roster files agree on counts. The approved [ivory-and-red Whitefire Drakoryn](data/approved-drakoryn-mapping.json) now has its original 96×96 front and rear battle sprites mapped to the existing Dragon/Fire species. Its Route 61 encounter, moves, stats, and save IDs are unchanged. The approved [Reef Crown Eonolith](data/approved-eonolith-mapping.json) uses its exact original 96×96 front and rear art; the Route 65 island sanctuary encounter and save IDs are unchanged. The approved [Flipped D Carcazahn](data/approved-carcazahn-mapping.json) replaces the unfinished Polarip in Index #191, keeping the stable save IDs and 211 entries. It is an optional level-70 Water/Steel encounter while swimming on Route 58 after Badge 8; already captured saves do not reroll it. Wraithmane fills the two former Polarip trainer positions so the legendary does not appear on NPC teams. The three original legendary encounters are unchanged. Pending artwork may already exist outside the repository.

| Stable ID | Name | Types |
| --- | --- | --- |
| cr-085-veiloo | Veiloo | Ghost |
| cr-148-sootsprite | Cinderwisp | Fire / Ice |
| cr-174-psychelet | Psychelet | Psychic / Fire |
| cr-206-kickquill | Kickquill | Fighting / Ghost |

## Recent milestones

| Area | Status and outstanding work |
| --- | --- |
| 14 approved layouts and themed building kits | Implemented; complete playthrough/owner visual acceptance not established here |
| HD actors, reactive tall grass, tree/boundary refinements | Implemented; current mobile visuals/collision review as needed |
| Battle background replacements | Implemented in recent development; full current environment/lighting review pending |
| Weather | Implemented in commits 81e109e and 424a03a; prior syntax and simulated fades/render branches passed; live visual/audio/mobile review pending |
| Animated title | Implemented, stronger motion in 65c2ca9; prior simulated scheduling/reduced motion checks passed, latest live intensity review pending |
| Decoration inventory | 594 files / 590 distinct blobs; 39 explicit source references, 83 animation-registered files, 535 exact correction-register matches. Per-file audit committed; live placement and individual owner approval not established. 176 proposed variants are not confirmed missing. |
| Emerald gap review | Initial source audit documented; recheck individual systems before implementation |
| Shared knowledge base | Seven files plus AGENTS/README integration in this change; maintain during development |

## Next actions / blockers
- [11.28.11 final environmental polish](docs/phase-11.28.11-environment-polish.md): implementation and focused automated acceptance complete. Reciprocal fence guards and decoration-aware fixtures verified in [passing CI](https://github.com/SpluxeC/critters/actions/runs/49217850424) (8 source tests, 44 emulated captures, ~60 draws/s). Route 13/43 now draw artwork; three white fence endpoint fixtures draw fence art. Visual corner/brown-kit review, physical-device traversal, owner approval, five specialist art roles and unsafe deferred candidates remain open. Broader mobile QA passed Route 47 but failed Route 30 mine save recovery; 47 of 626 broader regression tests still fail. No new runtime or artwork changes in the evidence closeout.
- [11.28.7 remaining biome-specific routes](docs/phase-11.28.7-biome-routes.md) implemented; source checks passed, live visual review pending. [11.28.8 selective environmental decoration animations](docs/phase-11.28.8-decoration-motion.md) implemented with bounded source-pixel animation; focused pure-function checks passed, live QA pending. [11.28.9 purposeful NPC placement](docs/phase-11.28.9-npc-decoration-scenes.md) implemented; existing job scenes retained, matching original atlas props and guarded new decoration-facing stands integrated. Transformed-map source checks passed; live QA pending. [11.28.10 visual/collision/mobile QA](docs/phase-11.28.10-decoration-qa.md) active; six focused decoration suites passed in JS source execution, both NPC tests passed in CI. The same 47 full-suite failures as 11.28.8 remain. Mobile QA timed out during typewriter dialogue; harness corrected and independent exact-checkout decoration acceptance workflow added. Dedicated exact-checkout mobile evidence now passed (see 11.28.11), but the subsequent broader mobile smoke run progressed past Route 47 and failed at Route 30 mine; no physical-device or owner approval claimed. Live 11.28.6 visual review also pending. Live review of 11.28.4 and 11.28.5 remains pending; verify fence rendering, props and gates in context. See the 11.28.5 report for deferred unsafe placements and five unmatched specialized props. [Combined decoration catalog](assets/hoshino-decoration/catalog.json) excludes the old fence. Four non-fence artwork batches prepared; further specific art/provenance review is placement-driven. Benchmark runtime rendering implemented; exhaustive older-art review, actual live placement count, live QA and owner approval not claimed. Source layout test accepted 26 of 29 village candidates, including seven connected fence cells. No drawn-in scenery.
- Integrate remaining approved Critter artwork as provided.
- Broader proposed priorities: original audio, rare variants, fishing/bike, move tutoring, friendship and repeatable postgame battle facilities.
- Live visual, audio and mobile checks remain pending unless later evidence confirms them. Read current CI results; do not assume historical regression failures are resolved.
- No account memory or background automation is enabled by these files.
