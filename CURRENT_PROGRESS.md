# Critters — current progress

Updated 2026-12-13. Source snapshot before documentation commit: [b338fd0](https://github.com/SpluxeC/critters/commit/b338fd03aa06b2a0c656d75dab65b193ec8eb554). Reconcile current main before new development.

## Current focus
Shared knowledge base creation is authorized. Next proposed visual phase: 11.28.1 — audit existing outdoor decoration assets and actual placements. Preserve current layouts; benchmark Hinode Village and Route 1 before expanding. No phase 11.28 implementation authorized merely by documenting it.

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
| Decoration inventory | 594 outdoor-scenery image files counted; detailed use/approval/gap audit not done. 176 proposed variants are not confirmed missing. |
| Emerald gap review | Initial source audit documented; recheck individual systems before implementation |
| Shared knowledge base | Seven files plus AGENTS/README integration in this change; maintain during development |

## Next actions / blockers
- When requested, begin 11.28.1 and reuse existing approved assets. Keep layouts intact.
- Integrate remaining approved Critter artwork as provided.
- Broader proposed priorities: original audio, rare variants, fishing/bike, move tutoring, friendship and repeatable postgame battle facilities.
- Live visual, audio and mobile checks remain pending unless later evidence confirms them. Read current CI results; do not assume historical regression failures are resolved.
- No account memory or background automation is enabled by these files.
