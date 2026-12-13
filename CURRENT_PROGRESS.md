# Critters — current progress

Updated 2026-12-13. Source snapshot before specialty artwork batch: [2640c63](https://github.com/SpluxeC/critters/commit/2640c639664873537ae8aa8b9c0537d42c99325a). Reconcile current main before new development.

## Current focus
Phase 11.28.1 source audit completed; [audit report](docs/phase-11.28.1-outdoor-audit.md). 11.28.2 gap analysis and placement standards completed; [report](docs/phase-11.28.2-decoration-standards.md). Phase 11.28.3 active: [benchmark batch 1](docs/phase-11.28.3-batch1.md), [coastal/occupational batch 2](docs/phase-11.28.3-batch2.md) and [specialty batch 3](docs/phase-11.28.3-batch3.md), 48 new original sprite frames, 52 older candidates visually screened; remaining art/provenance review stays open. Preserve layouts; benchmark Hinode Village and Route 1 before expanding.

## Roster artwork

| Metric | Count |
| --- | ---: |
| Total species | 211 |
| Ready, both front and rear files present | 202 |
| Awaiting upload/integration | 9 |
| Remaining front/rear assignments | 18 |

Both roster files agree on counts. Feralune integration (#49) superseded the earlier 201/211 count. Pending artwork may already exist outside the repository.

| Stable ID | Name | Types |
| --- | --- | --- |
| cr-085-veiloo | Veiloo | Ghost |
| cr-101-eonolith | Eonolith | Primordial / Rock |
| cr-119-rimesnout | Rimesnout | Ice / Ground |
| cr-120-snowwhisk | Snowwhisk | Ice / Normal |
| cr-148-sootsprite | Cinderwisp | Fire / Ice |
| cr-174-psychelet | Psychelet | Psychic / Fire |
| cr-191-polarip | Polarip | Ice / Ghost |
| cr-206-kickquill | Kickquill | Fighting / Ghost |
| cr-209-drakoryn | Drakoryn | Dragon / Fire |

Rimesnout → Snowwhisk is an existing draft evolution family. Keep stable IDs and legacy aliases. Eonolith and Drakoryn remain legendary art slots.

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
- Continue 11.28.3 with remaining civic/cultural props, specialty displays, farm/resource states and connected fence/sign variants after reuse screening. Batches 1–3 prepared; no runtime placement, final missing sprite count, live QA or owner approval claimed. No drawn-in scenery.
- Integrate remaining approved Critter artwork as provided.
- Broader proposed priorities: original audio, rare variants, fishing/bike, move tutoring, friendship and repeatable postgame battle facilities.
- Live visual, audio and mobile checks remain pending unless later evidence confirms them. Read current CI results; do not assume historical regression failures are resolved.
- No account memory or background automation is enabled by these files.
