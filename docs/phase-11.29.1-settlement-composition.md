# Phase 11.29.1 — Settlement property plans and placement engine

Status: implementation and transformed-source checks complete; no live placement changes. Phase 11.29.2 must implement and verify actual fence geometry, collision, save recovery and navigation before activation.

- Stable building IDs for all 62 homes across 14 creator-approved layouts; 20 brown, 8 white, 34 unfenced. Explicit property types and art roles, 27 public green-space zones (including secondary pockets), 18 selected non-residential frontages.
- Read-only deterministic candidate planner loaded before game.js: public zones have priority; closest named building owns a candidate, tied ownership is omitted. Existing buildings, interactions, doors and approaches, actors and patrols, gates, restrictions, elevation, encounters, connector overrides, recovery cells and caller reservations are excluded. No random placement or placeholder art. Art references checked against the 11.28 atlas catalog; eligibility is not individual visual approval.
- Candidate cells are not actual placements or proof that solid objects can be placed. Existing 11.28 artwork remains unchanged. No game.js, map, NPC, navigation or save changes. No new fence footprint or gate selected. Paved green-space edges are suggestions only; preserve street lanes in later placement. A connected pair is a preliminary screen, not a complete safe fence.
- Caller must provide live connector surface and connector list plus extra reservations (e.g. current decoration/actor claims) when using compile. No gameplay activation in this phase.

## Source verification
Executed settlement material and approved layout transforms, terrain, continuous connector surface and boundary refinement from main. Verified deterministic output, no map mutation, exclusive cell ownership, asset IDs and connector/restriction guards. 3767 candidate cells, 10 deferred entries (empty area or no connected fence candidate pair). Actual live NPC scene relocations, rendering and collision not exercised. Automated Node tests added; CI not claimed until run.

| Settlement | Homes | Green zones | Main green candidates | Total candidates | Deferred |
|---|---:|---:|---:|---:|---|
| Hinode Village | 4 | 1 | 47 | 240 | None |
| Komorebi Town | 4 | 2 | 16 | 344 | None |
| Mizuhama City | 7 | 3 | 30 | 537 | None |
| Kagehara Town | 3 | 2 | 25 | 244 | None |
| Kirisawa Town | 5 | 2 | 30 | 197 | None |
| Kazehara Village | 4 | 2 | 144 | 394 | Wind observatory: no unreserved suitable cell |
| Reedbank Village | 4 | 1 | 19 | 116 | None |
| Ishimine City | 6 | 2 | 94 | 302 | Terrace house: no unreserved suitable cell; Overlook cottage: no unreserved suitable cell; Overlook cottage: no connected fence candidate pair |
| Yukimine City | 6 | 2 | 73 | 342 | North shelter: no unreserved suitable cell; Summit residence: no unreserved suitable cell |
| Inaho Village | 3 | 1 | 18 | 128 | Seed keeper house: no connected fence candidate pair |
| Kawanami Village | 3 | 1 | 8 | 104 | None |
| Akebana City | 6 | 2 | 54 | 326 | None |
| Takamine City | 4 | 3 | 19 | 184 | West ridge home: no unreserved suitable cell; Caretaker house: no unreserved suitable cell; Caretaker house: no connected fence candidate pair |
| Aonagi Town | 3 | 3 | 69 | 309 | None |

## Next
11.29.2: select connected cardinal footprints, protect full door/path network, reconcile current 11.28 art, validate collision and same-map save recovery at low/full progression. Do not force deferred lots. 11.29.3: Hinode benchmark and actual screenshots. Existing 47 broad regression failures and mobile Route 30 issue remain open.
