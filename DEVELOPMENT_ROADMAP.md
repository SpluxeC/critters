# Critters development roadmap

Initial snapshot: 2026-12-13. See [CURRENT_PROGRESS.md](CURRENT_PROGRESS.md). Statuses: Proposed (not yet authorized), Active, Implemented (committed), Verified (specific checks passed), Owner-approved (explicit approval), Deferred. Multiple statuses can apply.

## Recent milestones

| Work | Status |
| --- | --- |
| 11.20 visual asset review | Deferred for creator swiping/selection; do not infer universal approval |
| 11.22–11.23 continuous Hoshino and approved settlement layouts | Implemented; preserve geometry |
| 11.24–11.27 HD character and environment improvements | Implemented / iterative; live visual QA as needed |
| NPC design program | Planned 69 designs; verify current integration |
| Six outdoor battle background batches, lighting variants and enclosed scenes | Implemented in recent development; comprehensive visual review pending |
| Weather overhaul | Implemented, live audio/visual/mobile checks pending |
| Title background motion, stronger intensity | Implemented, latest live visual review pending |
| Species artwork | Active; current count in CURRENT_PROGRESS.md |

## Phase 11.28 — decoration and asset placement

11.28.1 source audit and 11.28.2 gap/placement specification completed; subsequent gameplay/visual phases still require a development request. Retain approved buildings, terrain, routes and layout.

| Phase | Task | Status |
| --- | --- | --- |
| 11.28.1 | Audit existing outdoor decoration assets and actual placements | Implemented / source inventory verified; [audit](docs/phase-11.28.1-outdoor-audit.md); live visual/approval review pending |
| 11.28.2 | Identify gaps and establish placement standards | Implemented (source-based specification); [report](docs/phase-11.28.2-decoration-standards.md); image suitability and live QA pending |
| 11.28.3 | Screen older art; produce only genuinely missing or mismatched original art | Complete for initial non-fence production — [batch 4 / handoff](docs/phase-11.28.3-batch4.md); 60 non-fence frames ready for placement review; remaining specific gaps/provenance checked during placement |
| 11.28.F | Dedicated seamless cardinal modular fence artwork (19 pieces per style) | Implemented — [brown and white modular kits](docs/phase-11.28.F-modular-fences.md); geometry and mock draw verified, live QA pending |
| 11.28.4 | Decorate starting village as benchmark (include Route 1 benchmark review) | Implemented — [benchmark](docs/phase-11.28.4-hinode-benchmark.md); syntax and mock checks passed, live visual QA pending |
| 11.28.5 | Decorate remaining settlements | Implemented — [13-settlement decoration](docs/phase-11.28.5-settlement-decoration.md); 120 source placements, 67 mapped anchors; live QA pending |
| 11.28.6 | Decorate woodland and grassland routes | Implemented — [woodland route decoration](docs/phase-11.28.6-woodland-routes.md); 16 scoped routes, source checks passed; live QA pending |
| 11.28.7 | Decorate remaining biome-specific routes | Implemented — [biome route pass](docs/phase-11.28.7-biome-routes.md); source checks passed; live QA pending |
| 11.28.8 | Selective environmental decoration animations | Implemented — [source-art motion](docs/phase-11.28.8-decoration-motion.md); focused pure-function checks passed; live QA pending |
| 11.28.9 | Purposeful NPC placement around props | Implemented — [guarded resident scenes](docs/phase-11.28.9-npc-decoration-scenes.md); transformed-map source checks passed; live QA pending |
| 11.28.10 | Visual review, collision and mobile performance testing | Verified focused source and exact-checkout mobile-emulation jobs; [QA report](docs/phase-11.28.10-decoration-qa.md); visual/physical-device approval and 47 broader regressions remain |
| 11.28.11 | Final environmental polish and corrections | Implementation and focused automation complete — [correction report](docs/phase-11.28.11-environment-polish.md); 8 source tests and 44 emulated captures passed; visual/physical-device and owner acceptance pending; broader mobile Route 30 and 47 regression failures open |

### Proposed coverage targets, not missing-asset counts

| Batch | Category | Variants |
| --- | --- | ---: |
| 1 | Flowers, bushes, ground vegetation | 20 |
| 2 | Fences, walls, property borders | 16 |
| 3 | Signs, mailboxes, route markers | 12 |
| 4 | Benches, lanterns, public props | 16 |
| 5 | Forest debris, rocks, natural scenery | 20 |
| 6 | Farming and residential props | 18 |
| 7 | Waterfront scenery | 18 |
| 8 | Merchant and occupational props | 16 |
| 9 | Biome-specific props | 24 |
| 10 | Japanese cultural decorations | 16 |
| Total | Audit and reuse existing art first | 176 |

## Phase 11.29 — Settlement composition and landscaping

| Phase | Task | Status |
| --- | --- | --- |
| 11.29.1 | Property plans and placement engine | Implemented; [source verification](docs/phase-11.29.1-settlement-composition.md); no live placements |
| 11.29.2 | Residential yard footprints, modular fences and collision | Implemented; [source and CI checks](docs/phase-11.29.2-residential-yards.md); new focused tests passed, mobile/visual pending |
| 11.29.3 | Hinode Village spatial redesign and building collision | Fourth revision: woodland buffers, rear-only private kitchen garden and preserved public links; [tile brief and source checks](docs/phase-11.29.3-hinode-spatial.md); browser and owner acceptance pending |
| 11.29.4 | Komorebi Town and Reedbank Village | Proposed / next |
| 11.29.5 | Mizuhama, Kirisawa and Aonagi | Proposed |
| 11.29.6 | Yukimine, Ishimine and Akebana | Proposed |
| 11.29.7 | Kazehara, Inaho and Kawanami | Proposed |
| 11.29.8 | Kagehara and Takamine | Proposed |
| 11.29.9 | NPC activity, commercial frontages and street refinement | Proposed |
| 11.29.10 | All-settlement visual review | Proposed |
| 11.29.11 | Navigation, mobile and final corrections | Proposed |

## Phase 11.30 — Dedicated environment artwork

The phase numbering is reconstructed from recent implementation commits and the remaining-drawn-art request; no earlier 11.30 roadmap entry was persisted.

| Phase | Task | Status |
| --- | --- | --- |
| 11.30.1 | Audit remaining drawn-in environment art and identify reusable dedicated assets | Source audit and replacement register complete; [report](docs/phase-11.30.1-environment-art-audit.md); visual validation of candidates pending |
| 11.30.2 | Modular biome cliff art | Already implemented on main; source integration and regression files present; live visual QA pending |
| 11.30.3 | Directional ledges and joined stair artwork | Already implemented on main; source integration and regression files present; live visual QA pending |
| 11.30.4 | Dedicated natural cave entrances | Already implemented on main (cave preload uses this phase label); live visual QA pending |
| 11.30.5 | Modular bridges, shorelines, reefs and waterfalls | Implemented; [waterfront artwork](docs/phase-11.30.5-waterfront-art.md); focused source harness passed; live visual QA pending |
| 11.30.6 | Natural scenery, minerals and vegetation | Implemented; [natural artwork](docs/phase-11.30.6-natural-art.md); focused source harness passed; live visual QA pending |
| 11.30.7 | Interactive objects, mechanisms and furniture | Implemented; [interactive artwork](docs/phase-11.30.7-interactive-art.md); focused source harness passed; live visual QA pending |
| 11.30.8 | Dedicated seamless terrain materials | Implemented; [terrain artwork](docs/phase-11.30.8-terrain-art.md); focused source harness passed; live visual QA pending |
| 11.30.9 | Environmental cleanup and regression fixes | Implementation complete; [verification and closeout](docs/phase-11.30.9-environment-cleanup.md); 718/718 regression tests passed, decoration and sampled regional visual review passed; full mobile and separate 11.18 acceptance pending |

## Phase 11.31 — PC World Editor (proposed)

Owner authorized continuation through 11.31.22 (scoped staged native compilers). See [World Editor design](docs/phase-11.31-world-editor-design.md).

| Phase | Scope | Status |
| --- | --- | --- |
| 11.31.1 | Native world and asset audit, read-only world and exact roundtrip | Implemented; 4/4 Node tests and native browser smoke passed in 49391273355; PC review pending |
| 11.31.2 | Desktop workspace, world navigation, asset catalog and animation | Implemented; [workspace](docs/phase-11.31.2-world-editor-workspace.md); core and final visibility/HD browser smoke passed; PC review pending |
| 11.31.3 | Selection, bulk editing, empty-only asset brush, terrain brush, undo | Scoped core implemented; [editing](docs/phase-11.31.3-world-editor-editing.md); 10 Node tests and Chromium passed in 49393601882; broader asset coverage pending |
| 11.31.4 | Connected lines, fences, cliffs, ledges, elevation and terrain transitions | Scoped draft construction implemented; [details](docs/phase-11.31.4-world-editor-construction.md); seven model checks and Chromium 49397687022 passed; live elevation validation pending |
| 11.31.5 | Mixed forest brush, presets, thinning and boundary validation | Scoped forest draft implemented; [details](docs/phase-11.31.5-world-editor-forest.md); eight forest checks and Chromium 49400566834 passed; global escape validation pending |
| 11.31.6 | Linked objects, collision, warp and progression validation | Scoped gameplay draft and bounded validation implemented; [details](docs/phase-11.31.6-world-editor-gameplay-validation.md); eight new checks passed; Chromium and global/live validation pending |
| 11.31.7 | Local drafts, reviewed export and isolated playtest | Scoped persistence and native walkthrough implemented; [details](docs/phase-11.31.7-world-editor-persistence.md); seven new checks passed; production compiler/full playtest and Chromium pending |
| 11.31.8 | Hinode/Route 1 benchmark, regression and PC owner review | [Benchmark source implemented](docs/phase-11.31.8-world-editor-benchmark.md); CI, visual/physical PC review and production gates pending |

| 11.31.9 | Staged native terrain compiler and candidate verification | [Scoped implementation](docs/phase-11.31.9-world-editor-terrain-compiler.md); only empty outdoor chart ground, full compiler and acceptance pending |

| 11.31.10 | Staged native decoration compilation | [Scoped implementation](docs/phase-11.31.10-world-editor-asset-compiler.md); ground decoration placement, deletion, bulk moves; CI and broader adapters pending |

| 11.31.11 | Staged native modular construction | [Scoped implementation](docs/phase-11.31.11-world-editor-construction-compiler.md); fences, gates, solid cliffs; directional traversal and CI pending |

| 11.31.12 | Staged raised terrain and directional traversal | [Scoped implementation](docs/phase-11.31.12-world-editor-traversal-compiler.md); native candidate checks and global acceptance pending |

| 11.31.13 | Staged native forest compilation | [Scoped implementation](docs/phase-11.31.13-world-editor-forest-compiler.md); regional replant and settlement planting; CI/global acceptance pending |

| 11.31.14 | Staged native gameplay compilation | [Scoped implementation](docs/phase-11.31.14-world-editor-gameplay-compiler.md); resident, habitat and collision; entrance/warp and CI pending |

| 11.31.15 | Staged front entrance and reciprocal transition compilation | [Scoped implementation](docs/phase-11.31.15-world-editor-entrance-compiler.md); general warps and acceptance pending |

| 11.31.16 | Unified staged native compilation | [Scoped implementation](docs/phase-11.31.16-world-editor-unified-compiler.md); distinct-cell mixed drafts; CI/global acceptance pending |

| 11.31.17 | Layered native tile compilation | [Scoped implementation](docs/phase-11.31.17-world-editor-layered-compiler.md); compatible pairs, CI pending |

| 11.31.18 | Regional dry ground and decoration compilation | [Scoped implementation](docs/phase-11.31.18-world-editor-regional-compiler.md); broader regional adapters and CI pending |

| 11.31.19 | Regional forest and boundary compilation | [Scoped implementation](docs/phase-11.31.19-world-editor-regional-forest.md); CI/global acceptance pending |
| 11.31.20 | Regional construction, elevation and water transitions | [Scoped implementation](docs/phase-11.31.20-world-editor-regional-construction.md); CI and broader water traversal pending |
| 11.31.21 | Multi-tile assets, linked objects and editing coverage | [Scoped implementation](docs/phase-11.31.21-world-editor-building-footprints.md); new buildings and broader asset coverage pending |
| 11.31.22 | Candidate application, backups, rollback and save recovery | [Scoped implementation](docs/phase-11.31.22-world-editor-local-application.md); conservative offline recovery, CI pending |
| 11.31.23 | Global progression validation and full regression/playtest | [Editor suite verified](docs/phase-11.31.23-world-editor-global-validation.md); broader game regression and full playthrough pending |
| 11.31.24 | PC packaging, performance, usability and owner acceptance | [Windows automated acceptance verified](docs/phase-11.31.24-world-editor-pc.md); physical PC and owner acceptance pending |

All 24 numbered phases have scoped implementations. The editor suite passed at 421032d and Windows acceptance at 865344e. Broader regression, latest exact-checkout editor rerun and physical PC owner acceptance remain pending. Release is not approved.

## Phase 11.31.25 — Hosted editor extension

Owner authorized browser-based access on 2026-12-15. [Hosted workspace](docs/phase-11.31.25-hosted-editor.md): implemented static draft editing; deployment and CI pending. Hosted-to-native compilation/application bridge remains outstanding. Local release gates remain in force.

## Phase 11.31.26 — Existing asset editing expansion

[Scoped implementation](docs/phase-11.31.26-existing-assets.md): direct replacement and linked selection; structural layout preview mode implemented; native structural compilation and full linked asset editing remain active, not unrestricted. Native fence/cliff removal, linked property changes and arbitrary multi-tile assets still require collision/progression adapters.

## Phase 11.31.27 — Route path painting

[Scoped implementation](docs/phase-11.31.27-route-painting.md): existing dry, walkable regional path overlays can be painted with supported materials and compatible nonblocking decorations. Native travel/access semantics preserved; verification pending.

## Broader proposed roadmap

| Group | Scope | Priority / status |
| --- | --- | --- |
| A | Remaining approved art, individual creature animations, original soundtrack and effects | Very high; art active, rest proposed |
| B | Fishing, one bicycle type, traversal and hidden rewards | High / proposed |
| C | Rare color variants, friendship, move tutors, move relearning | High / proposed; rare variants very high |
| D | Repeatable original battle facilities, bosses, rankings, rewards, Gym rematches | Very high / proposed |
| E | Wildlife park, cultivation, showcases, puzzles, excavation and optional activities | Medium / proposed |
| F | Player trades/battles and shared homestead visits | Future / proposed |

Deferred weather scope: moving cloud shadows, general windblown leaves/particles, puddles/wet ground. Title petals are separate. No automatic implementation of these proposals. Update status upon actual changes; note tests and separate visual/owner acceptance.

- New building creation: permanent native batch adapter implemented; owner layout publication and browser acceptance pending. See [permanent new buildings](docs/permanent-new-buildings.md).
