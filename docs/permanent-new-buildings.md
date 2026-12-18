# Permanent new building compilation

A `building-add` draft action is now supported by the existing evidence export and whole-draft batch compiler. The immutable batch stores the original proposal, projected anchor and exact dry-ground baseline for the footprint plus one-tile approach. The runtime validates art, projection, occupancy and protected terrain again; it materializes an original facade, stable room ID, front/return thresholds and conservative roof-overhang collision. It tests stepping into and returning from the room and interior save restoration. Review compares existing world anchors and links after excluding only the explicitly added rooms/links. No automatic publication, map placement, shop/Center service, or save migration is implied. Existing interior draft compilation can be used after publishing the parent building; use the original room ID. The same manifest rollback procedure removes the last building batch, subject to dependency and audit checks.

## Owner workflow
1. Place buildings in the editor and export the map draft.
2. Export native world edit evidence for the same draft (Drafts panel).
3. Stage with `node tools/world-editor/batch-compiler.cjs draft.json /outside/stage batch-new-buildings evidence.json`.
4. `node tools/world-editor/release-batch.cjs prepare /outside/stage` runs the candidate checks and creates a review branch; publish only after review. A new building alone does not add shop/Center functionality. Retain backups and do not roll back a building that contains an active saved position or has dependent interior edits.

Status: source implementation; automated and real browser/owner review pending.

An interior draft exported before its new parent building is published may be compiled/imported after publication only when the original geography files match and every generated room's native before-state matches exactly. Existing room drafts keep the strict manifest check. This does not merge conflicting room edits.
