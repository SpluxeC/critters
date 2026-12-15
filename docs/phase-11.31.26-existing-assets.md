# 11.31.26 — Existing asset editing expansion

Owner requested unrestricted existing asset editing with validation and undo. First scoped increment: Select / Rectangle select / Select same in view can select native editable ground decorations and eligible solid woodland. Select compatible library artwork and use Replace selected. All-or-nothing transactions preserve terrain, use new identities for changed decorations, retain identity and collision for solid canopy, and support undo/redo and draft restoration. Ordinary paint remains empty-only. Existing local decoration compilers accept safe different-art replacement at verified native ground cells; redundant replacements and protected geometry remain rejected. No live map changes.

Select existing NPC/door/building by clicking its native map tile/footprint when not selecting editable scenery; inspector reports protected status or existing relocation eligibility. Move linked object selects the native entity and switches to the existing validated destination tool. Building relocation still uses upper-left footprint and native door/interior checks; it is a proposal, not a rendered new facade. Exact door/NPC hits take priority over overlapping building footprints. Bulk linked relocation, building deletion, native fences/cliffs removal, arbitrary terrain/collision opening, and unsupported scenery remain blocked; these need additional native adapters, not an unrestricted bypass. Hosted edits remain drafts; no hosted compile/apply bridge yet.

Prior hosted CI 49654631060 and editor CI 49654631191 succeeded; prior game regression succeeded, separate Hoshino 11.18 acceptance failed and mobile run cancelled. New model, compiler and real workspace smoke fixtures added; execution pending. No claim of unrestricted editing, live deployment, or owner approval.

## Structural layout proposal increment

Explicit Structural layout proposals mode now enables direct native forest/fence/natural-cliff/ledge preview selection, bulk move/delete/compatible replacement, undo/redo and persisted draft recovery. The normal editing mode and empty-only brush remain unchanged. Native scenery is suppressed at edited source tiles; moved art uses existing atlas and depth drawing. Adjacent native fence masks account for proposal edits. Orange marks identify proposal cells. Native collision, terrain base and progression remain unchanged at source; destination draft collision can still be conservative. Validation emits an error for each structural proposal and staging refuses such records. This is a layout sketch mode, not full native structural compilation. Buildings with linked interiors, restricted NPCs, native elevation and protected objects still require dedicated adapters. No production maps modified. Tests added; CI pending.

Added native fence browser smoke coverage for direct selection, preview removal, validation error and undo, in both local and hosted sessions. Fixture now uses a non-fence occupied tile to isolate occupancy rejection from modular style conflict.

## Independent terrain and object layers

Terrain brush now paints captured ground beneath assets without clearing the asset. All registered material choices are usable as appearance proposals; compatible dry-ground changes retain existing native rules, whereas protected/incompatible changes are marked for review. Native scenery selection defaults on. The Select tool also exposes overlapping native scene objects (facades, endpoints, props, furniture and actors) in a picker; Move object preview and Delete manipulate the rendered draft only, with undo/redo and save recovery. Linked-object native relocation remains a separate action where supported. Native object previews are limited to their source chart and do not yet provide collision-aware overlap rejection or arbitrary art replacement. Visual proposals are blocked from staging and reviewed export. Existing procedural scenery without a capture adapter and interior maps outside the projected editor surface remain limitations. No live game changes. Automated browser verification pending.

Expanded capture to authored depth decorations such as benches, planters and wells; existing protected catalog ground decorations now select in the proposal layer. Added native browser acceptance for painting under a fence without deleting it and selecting/deleting/undoing an existing scene object. Native occupancy remains reserved during object preview changes. Verification pending.

## Town planting and fence shortcuts

Plant tree, Forest border, Brown fence and White fence shortcuts select the appropriate tools and modular assets. Inspected empty town grass/yard near buildings can accept tree and woodland placement as explicit review-only proposals when outside the native forest buffer. Cleared native boundary cells can be replanted with solid vegetation. Newly planted draft boundaries can be selected and removed with undo. Fence lines on inspected town path ground are preview proposals rather than unsupported native compiler edits. Empty-only placement, native building occupancy and modular connectivity remain protected. Existing standard compiler operations are unchanged; native boundary reshaping and protected layout proposals still need production adapters. No live map changes.

Added browser smoke checks for actual town tree placement and boundary brush placement with undo, plus both fence shortcuts; brush hover now reflects proposal-eligible planting. Browser execution pending.

## Desktop workspace usability pass

Shared hosted/local interface: prominent draft export/import, saved backup download (including stale revisions), active-tool buttons and shortcuts, grouped full tool selector, tool guidance, selected-artwork label, edit feedback/counts, zoom-to-edit and focus-map view, panel navigation, optional review outlines and developer-only empty patch diagnostic. Existing tool IDs and draft formats remain. Revision guard intentionally retained; stale drafts can be downloaded without unsafe restore. Added browser and desktop focus tests; CI pending. No native map or game changes.

## Earlier browser draft recovery

Editor-only source updates change the hosted revision fingerprint. Explicit earlier-version recovery now accepts version-2 hosted drafts with identical world and connector manifests, after confirmation, full native recapture, model restore checks and runtime validation. Original envelope retained as a named checkpoint; re-export binds to the current revision. Changed world data, invalid records, unknown formats and local compiler revision mismatches remain rejected. Matching world manifests do not prove native art/occupancy unchanged; review issues remain visible and production gates unchanged. No user file inspected or live maps altered. Focused tests and hosted smoke added; browser CI pending.

## Visual draft recovery hardening

An earlier browser draft can contain protected ground, moved native scenery and scene-object proposals together. Matching world manifests alone are insufficient for strict current native occupancy checks. Normal restore remains first; if it rejects a hosted visual-only draft, retain every record and mark it as recovered, rechecking projection, supported materials/assets, stable scene object identity and source clear records for moved native decorations. Original envelope retained only after successful restore. Recovery is preview-only, orange-marked, and rejected by validation and both compiler entry points. No redundant version confirmation for an empty workspace. Unknown art, invalid coordinates, changed world files and gameplay recovery remain blocked. No private uploaded draft data added to repository; regression fixtures synthetic. Browser verification pending.

Hosted browser smoke now exercises an intentionally protected terrain-plus-native-fence draft import: recovery retains both edits, preserves the original envelope, emits a review error and supports undo. Verification pending.

## Route tree and forest placement

Plant tree, the asset brush and Forest border now accept inspected empty dry regional route paths and local path/road/plaza/stone cells with visual structural proposals enabled. Native terrain stays unchanged; existing objects, water, elevation and protected entrance buffers are excluded by the capture guards. Mixed solid boundary strokes remain connected and atomic. Undo, delete, save and restore preserve proposal markers; native compilation remains blocked until collision/connectivity adapters are available. Added model regression and native regional renderer acceptance fixture. No production maps changed.

## Route forest brush eligibility correction

Native path compilation has stricter access and connector-buffer checks than visual forest placement. The renderer now records a separate empty dry path proposal flag for regional overlays and local/raw paths, including empty approach tiles previously blocked by navigation buffers; visual proposals do not grant native permissions. Both forest brushes use the same placement predicate and route forest proposals do not require opting into other structural proposal tools. Source objects, occupied lots, physical elevation, water and existing vegetation remain protected. Browser scripts versioned to reduce stale cached editor logic. Native publication gates retained. Model and browser acceptance tests added; no live map changes.

Browser regression now checks the actual brush hover state (green/allowed) and commits/undoes both single tree and mixed boundary on a captured town path. The tree test turns off the other structural proposal toggle to ensure route planting stays available. Browser run pending.

## Forest flowers and progression gate drafts

Forest brush explicitly replaces ground flower clusters/wildflower grass without deleting other objects, with native replacement staged as structural proposals. Dedicated progression gate list and marker view supports local gates and regional non-admission checkpoints, names and recognized requirements, add/move/delete, draft storage and undo. Regional checkpoints use coarse planner cell semantics; one-way sources and nonprojected interiors remain read-only/outside scope. Gate proposals are not native navigation or route requirement changes and are blocked by existing object-proposal validation/compiler gates. No live map changes.

Added checkpoint overlap rejection, source-anchor location recovery, strict native requirement grammar, and browser acceptance for add/requirement/delete. Hosted browser verification pending.
