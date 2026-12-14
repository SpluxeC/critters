# Phase 11.31.9 — Safe staged native terrain compilation

2026-12-14. Follow-on phase selected after 11.31.8. Scoped source implementation; browser verification and owner acceptance pending.

## Workflow
1. In the local editor, paint eligible empty outdoor settlement ground cells only, then export a reviewed local draft.
2. From a matching checkout with Node, Git and Playwright Chromium installed, run:
   `node tools/world-editor/compile-draft.cjs /path/to/hoshino-reviewed-local-draft.json /path/to/new-output-folder`
3. The output folder must not already exist and must be outside the checkout. The command independently checks the complete source fingerprint, re-captures native occupancy in an isolated Chromium session, validates the draft, compiles an exact loader insertion, parses the candidate and starts a second isolated native loader to verify each edited tile, visual material and initial collision.
4. On success it writes candidate game.js and review.json (source/candidate SHA-256, sorted before/after operations). No automatic copy, commit, publication or player-save changes. Production review and full game regression are still required before manually replacing the original game.js.

Install Playwright before starting the draft session (installation can change the checkout fingerprint). Automated CI includes five focused Node checks plus a real Hinode candidate browser fixture, checkout-byte preservation and stale/existing-output rejection; results pending.

## Scope and guardrails
The native loader applies the batch after authored settlement and yard derivation, to prevent upstream generated passes overwriting edits. Native coordinates/IDs remain stable. Supports only walkable grass, yard, path, road, plaza and stone in inspected empty outdoor settlement chart cells. Rejects regional procedural terrain, mixed or asset/gameplay drafts, protected edges, existing decor, material overrides, gates, entrances, buildings and incompatible source revisions. Runtime checks the old material and protection before applying the whole batch and rolls back if the native surface/visual/collision postcondition fails. Repeated candidate compilation is rejected pending a dedicated merge/migration policy.

This is not a full production compiler. Dynamic decoration/visual changes beyond the edited cells, broader regression, full playtest, other asset adapters, global traversal and physical PC review remain pending. 11.31.8 editor and full regression runs were still queued during preflight. No production game source or live maps are changed by this implementation.
