# Critters — shared project memory

Initialized 2026-12-13. Durable project context for Cody and Kyle; not ChatGPT personal memory. This repository is public: store project decisions, not personal information, secrets or private chat transcripts.

## Read at the start of each development session

| File | Purpose |
| --- | --- |
| [CURRENT_PROGRESS.md](CURRENT_PROGRESS.md) | Latest verified progress, blockers and next tasks |
| [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) | Phase and feature status, future work |
| [DESIGN_DECISIONS.md](DESIGN_DECISIONS.md) | Established owner requirements |
| [ART_STANDARDS.md](ART_STANDARDS.md) | Art direction and placement |
| [EMERALD_COMPARISON.md](EMERALD_COMPARISON.md) | Feature gaps and proposed equivalents |
| [DEVELOPMENT_RULES.md](DEVELOPMENT_RULES.md) | Required maintenance and verification workflow |
| [AGENTS.md](AGENTS.md) | Repository assistant entry point |

## Durable context

Critters is an original Japanese-inspired creature-collecting browser RPG set in Hoshino. Cody and Kyle collaborate on design, implementation and artwork. Play at https://spluxec.github.io/critters/ (main branch). The original identity, owner-approved Hoshino layouts, Kyle's themed architecture, HD characters, gameplay and save compatibility are protected unless explicitly changed.

Pokémon Emerald is a benchmark for readable environments, cohesive pixel art, progression and replayability, never a source of production artwork. No copied franchise assets or Poké Ball-like emblems.

Main entry: index.html and game.js. Native world data and navigation: data/ and hoshino-* modules. Species/art registries: data/critters.json and data/critters-rebalanced.json. README.md includes historical prototype descriptions; current source, tests and current decisions take precedence.

Current visual focus: 11.28 environmental decoration. [11.28.1 source audit](docs/phase-11.28.1-outdoor-audit.md) completed; [11.28.2 gap/placement standards](docs/phase-11.28.2-decoration-standards.md) completed; 11.28.3 initial non-fence production completed; [batch 4 and handoff](docs/phase-11.28.3-batch4.md), [combined catalog](assets/hoshino-decoration/catalog.json). [Dedicated brown post and white picket modular fence kits](docs/phase-11.28.F-modular-fences.md) implemented; [Hinode Village / Route 1 benchmark](docs/phase-11.28.4-hinode-benchmark.md) source implemented; [11.28.5 remaining settlements](docs/phase-11.28.5-settlement-decoration.md) source implemented at owner request; live QA remains pending for both passes. [11.28.6 woodland/grassland routes](docs/phase-11.28.6-woodland-routes.md) source implemented across 16 scoped routes; live QA pending. [11.28.7 remaining biome-specific routes](docs/phase-11.28.7-biome-routes.md) source implemented; live QA pending. [11.28.8 selective environmental decoration animations](docs/phase-11.28.8-decoration-motion.md) source implemented; live QA pending. [11.28.9 purposeful NPC placement around props](docs/phase-11.28.9-npc-decoration-scenes.md) source implemented, existing scene dialogue and source artwork retained; live QA pending. [11.28.10 QA](docs/phase-11.28.10-decoration-qa.md) focused source and independent mobile-emulation checks passed, 47 existing regression failures tracked. Dedicated 11.28.10 source/mobile-emulation CI passed; [11.28.11 corrections](docs/phase-11.28.11-environment-polish.md) implementation and focused automation complete (8 passing source tests, 44 emulated captures); visual/physical-device and owner acceptance remain open, broader mobile Route 30 mine save recovery and 47 regression failures unresolved. Do not mark visual acceptance complete without inspecting screenshots and owner review; three dedicated fence captures were white-kit endpoints, not visual corner/brown-kit proof. Screen matching older artwork and specific remaining gaps during placement. No programmatically drawn-in scenery. Do not redesign approved layouts. Broader priorities: original audio, exploration, rare variants, progression, repeatable endgame. See roadmap for authorization status.

## World editor planning
Phase 11.31 [World Editor design](docs/phase-11.31-world-editor-design.md) is the PC-only editor specification. [11.31.1 foundation](docs/phase-11.31.1-world-editor-foundation.md) source implemented: run node tools/world-editor/server.cjs locally; Hoshino-native diagnostic read-only viewer, not the disabled legacy editor. Foundation and core [11.31.2 workspace](docs/phase-11.31.2-world-editor-workspace.md) browser checks passed on Ubuntu 24.04; final visibility/HD browser checks passed; PC review pending. [11.31.3](docs/phase-11.31.3-world-editor-editing.md) scoped native ground-decoration and terrain draft editing implemented; 10 Node tests and Chromium passed in 49393601882. [11.31.4](docs/phase-11.31.4-world-editor-construction.md) modular draft construction implemented, seven new model checks passed, latest CI pending; live elevation validation remains gated. [11.31.5 forest painting](docs/phase-11.31.5-world-editor-forest.md) scoped native forest draft editing implemented; eight forest checks and Chromium 49400566834 passed; global escape/progression validation pending. [11.31.6 gameplay draft and validation](docs/phase-11.31.6-world-editor-gameplay-validation.md) scoped implementation committed: collision blocks, native encounter profiles, eligible NPC/threshold relocation, bounded three-stage connectivity and paired-link audits. 29 focused checks passed; browser and live/global validation pending. 11.31.4 browser passed. [11.31.7 persistence](docs/phase-11.31.7-world-editor-persistence.md) scoped implementation: browser-local autosave/checkpoints, strict v2 revision import/export, reviewed local bundle and isolated native walkthrough. 36 focused checks passed; latest browser, production compiler and full adventure playtest pending. No production writes; broader asset adapters remain gated. Preserve native map semantics and the 11.30.9 verified regression baseline. See roadmap for scope and authorization.

[11.31.8 benchmark](docs/phase-11.31.8-world-editor-benchmark.md): chart perimeter and native step audit, Hinode south approach, two desktop screenshot sets, pan/zoom checks and CI evidence added; actual CI, physical PC and owner review pending. No production write authorization.

[11.31.9 staged terrain compiler](docs/phase-11.31.9-world-editor-terrain-compiler.md): local command compiles terrain-only outdoor settlement drafts into separately staged candidate game.js; strict revision/occupancy guard and independent Chromium candidate recheck. Never applies automatically; asset/region/gameplay compilation and PC acceptance still gated.

[11.31.10 staged decoration compiler](docs/phase-11.31.10-world-editor-asset-compiler.md): separate candidate supports ten native nonblocking ground decoration IDs, empty placement, deletion and native bulk moves with stable identity and original motion renderer. No live changes; CI, broader asset/region/gameplay compilers and owner acceptance pending.

[11.31.11 modular construction compiler](docs/phase-11.31.11-world-editor-construction-compiler.md): staged native brown/white fence, open/closed gate and solid cliff compilation with native collision and adjacency; ledge/stair traversal, broader adapters, CI and PC acceptance remain gated. No production writes.

[11.31.12 traversal compiler](docs/phase-11.31.12-world-editor-traversal-compiler.md): raised-ground levels 1–3, explicit stair and ledge approaches, separately staged candidate navigation and game loader. Existing live source untouched; global/CI/PC gates remain.

[11.31.13 forest compiler](docs/phase-11.31.13-world-editor-forest-compiler.md): staged native canopy replacement/thinning and empty settlement ground planting, preserves existing blocked boundaries and checks affected-chart connectivity. No live changes; broader regional and mixed compilation, CI and PC acceptance pending.

[11.31.14 gameplay compiler](docs/phase-11.31.14-world-editor-gameplay-compiler.md): scoped native stationary resident moves, local encounter profile painting and additive collision, candidate-only; facade/warp and global acceptance pending.

[11.31.15 entrance compiler](docs/phase-11.31.15-world-editor-entrance-compiler.md): same-facade front entrance relocation with preserved IDs and reciprocal return, recomputed native facade collision. Arbitrary warps, saved threshold migration and global/CI/PC acceptance pending.

[11.31.16 unified compiler](docs/phase-11.31.16-world-editor-unified-compiler.md): one reviewed mixed draft composes supported adapters at distinct cells, verifies combined chart connectivity and reciprocal building links; overlapping cell edits and unsupported prior operations remain gated. No live changes.

[11.31.17 layered compiler](docs/phase-11.31.17-world-editor-layered-compiler.md): compatible terrain with one scenery or gameplay layer on inspected empty native cells, ground-first rebasing and conflict guards; unsupported overlapping pairs and CI/global/PC acceptance remain gated. No live changes.

[11.31.18 regional compiler](docs/phase-11.31.18-world-editor-regional-compiler.md): sparse dry regional material/ground-decoration overrides on inspected route margins; native travel rules unchanged, broader regional adapters pending.

[11.31.19 regional forest](docs/phase-11.31.19-world-editor-regional-forest.md): new regional vegetation and solid collision with bounded detour guard. Five proposed closeout phases 11.31.20–24; full CI and owner acceptance outstanding. No live changes.

[11.31.20 regional construction](docs/phase-11.31.20-world-editor-regional-construction.md): sparse native regional fence, elevation and blocked pond records; actual traversal and conservative detour guards. Four proposed closeout phases remain; CI/PC pending.

[11.31.21 linked building footprint](docs/phase-11.31.21-world-editor-building-footprints.md): scoped detached building relocation with full-lot reservation and reciprocal links; new building creation, broader multi-tile coverage and CI pending. Three proposed closeout phases remain.

[11.31.22 guarded local apply](docs/phase-11.31.22-world-editor-local-application.md): explicit fresh browser recompile, external backup journal, guarded local replacement/rollback and conservative offline save copy; no automatic browser save writes or deployment. Two proposed closeout phases remain.

[11.31.23 candidate-wide validation](docs/phase-11.31.23-world-editor-global-validation.md): native detail-anchor and reciprocal transition comparison, all badge levels and seam audit, required before staged application; full CI and release acceptance remain outstanding.

[11.31.24 PC launcher](docs/phase-11.31.24-world-editor-pc.md): use Start-World-Editor.cmd from the Git checkout; fixed local browser origin, native preflight, Windows acceptance job. All numbered phases have scoped implementation; regression and owner acceptance remain open.

Final automated editor evidence: [11.31.23 full editor suite](https://github.com/SpluxeC/critters/actions/runs/49423733181) (133 Node tests, 13 native compiler browser stages, world audit and workspace smoke) and [11.31.24 Windows launcher](https://github.com/SpluxeC/critters/actions/runs/49425331666) passed on their respective revisions. Broader game and physical-PC acceptance remain pending; not production approval.

[11.31.25 hosted editor](docs/phase-11.31.25-hosted-editor.md): Pages route /critters/editor/ for browser-local drafts without Node/Git; no online publication or native compile/apply bridge yet. Keep local editor and candidate gates.

[11.31.26 existing asset editing](docs/phase-11.31.26-existing-assets.md): explicit replacement of supported native nonblocking decorations, solid canopy replacement and direct linked-object selection. Empty-only brush remains default. Full native asset edit coverage and hosted compile/apply remain pending.

[11.31.27 route painting](docs/phase-11.31.27-route-painting.md): paint inspected walkable regional paths without rewriting route geometry or progression. Protected connectors and blocking construction remain excluded.

11.31.26 structural layout proposal mode supports draft move/delete/replace of captured native forest, fences, natural cliffs and ledges; collision/progression unchanged until native adapters are implemented. Validation and staging deliberately block publication.

11.31.26 independent terrain and scene-object layers: terrain brush can recolor protected ground as a visual proposal without removing scenery; Select defaults to native structural assets and exposes overlapping scene objects. Preview move/delete is not production collision/link editing.

Town editor shortcuts: Plant tree, Forest border, Brown fence, White fence. Empty inspected town ground near buildings supports preview planting; native border edits remain gated, and new draft boundaries are removable. Fence line/rectangle uses modular topology.

Desktop usability: tool strip, draft export/import and backup, focus map, zoom-to-edit, tool hints, panel jumps, diagnostic export moved to Developer diagnostics. Review overlays may be hidden without altering validation. Preserve draft revision guard.

Earlier hosted editor drafts may be explicitly recovered when world/connector manifest matches, after native recapture and validation. Keep original envelope checkpoint; never bypass local compiler source guards or accept changed world data silently.

Hosted visual recovery is restricted to matching-world draft imports with no gameplay records; recoveries preserve original visual fields and are explicitly blocked from native compilation. Original source envelope retained; unknown assets or coordinates reject. Do not publish user draft contents.

Route/path tree and forest planting supports inspected empty dry tiles in preview mode; route ground remains intact, existing objects are preserved and native publication is gated.

Route vegetation hover uses actual proposal placement eligibility, separate from native path permissions. Empty dry route approaches accept forest proposals even when ordinary native editing is restricted. No collision changes in production.

## Maintenance

Read these documents at the start of new development conversations; reconcile against current main. Update CURRENT_PROGRESS.md and other affected files alongside each meaningful development change. Preserve Git history. Do not equate committed code with live verification or owner approval. This requires repository access and active participation; no background monitoring or automatic cross-chat memory is implied.

Forest brush flower replacement exception and progression gate draft panel: projected local gates and regional checkpoints, supported requirement expressions, add/move/delete and save/undo. Native compilation and independent route/link requirements remain separate.

Large-draft editor now targets 250,000 changed cells with 10,000 per stroke, spatial chunk display, IndexedDB autosave/legacy migration, nonconflicting draft merge, native inspection and water/land/shoreline appearance brushes. The game map, swimming and collision semantics are not published by this editor change. Full browser and performance acceptance remain pending.

Permanent new building workflow: export the map draft and native world edit evidence, stage/review via existing batch compiler, then publish the reviewed immutable batch; building-add creates a stable native room and doorway. No automatic online publication or service NPCs. Interior edits may be published separately after the building is live. See docs/permanent-new-buildings.md.
