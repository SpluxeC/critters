# Phase 11.31.12 — Staged raised ground and directional traversal

2026-12-14. Scoped source implementation; previous browser/regression jobs queued.

Added raised-ground level 1–3 assets to the construction palette. Paint or draw contiguous raised surfaces, place stairs facing uphill, and ledges facing downhill. A stair needs explicit raised ground on its uphill side at its own level and a safe lower approach one level below. Ledges require a raised source and lower landing; the middle is never a standing or NPC tile. Every raised component needs an uphill-connected staircase. Compiler rejects protected approaches, missing landings, wrong levels, incompatible joins and incomplete platforms.

A traversal candidate stages both game.js and hoshino-navigation.js, with individual source and candidate hashes. Original native elevation records drive stair and plateau collision; candidate-only local navigation supports downhill two-tile hops using the existing game hop animation, prevents side/reverse entry, and restricts stair lateral entry to compatible stairways. Existing regional navigation remains unchanged. Candidate browser checks actual stair/ledge movement in both directions and native collision; no automatic production application. Use both candidate files together only after full review. Draft walkthrough remains conservative until compilation, and full directed chart/world progression and player-save recovery review are still required.

Only empty verified outdoor settlement grass/yard construction batches are supported; regional ledge/height changes, mixed compiler batches and repeated application remain gated. No live game, map, art or save modifications. Focused tests added; CI and physical PC approval pending.

Added a bounded full-settlement graph comparison (up to 20,000 cells per affected chart, three capability samples). It rejects splitting or merging original two-way components or creating new directed edges between them. This is a conservative local chart proof, not global adventure progression verification. Candidate native step checks are separate.

Verification: seven isolated validation/graph/source checks, eight actual patched-native navigation movements on a synthetic chart, and actual game candidate syntax passed in a JS harness. Added native movement Node fixture and real settlement Chromium staged candidate test with both original source files checked byte-exact. Full Node/Chromium and regression execution remain pending.
