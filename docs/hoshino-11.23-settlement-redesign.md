# Hoshino 11.23 — Settlement redesign
Status: 11.23.7 regression fixes and expanded acceptance automation implemented; full regression passed on 98135f7; final mobile evidence and visual approval pending.

## Reference library
Original GBA Pokémon Emerald maps by Jaromaru / BetterVGMaps: https://vgmaps.de/maps/gba/pokemon-emerald-version
Littleroot and Oldale demonstrate compact residential clearings; Petalburg and Verdanturf suggest landscaped service centers; Slateport and Lilycove suggest harbor districts; Dewford, Mossdeep and Pacifidlog suggest coastal circulation; Fortree suggests integrating greenery and timber circulation; Rustboro and Mauville suggest civic paving; Lavaridge and Fallarbor suggest local material identity (https://vgmaps.de/maps/view?m=23457 and https://vgmaps.de/maps/view?m=23446); Sootopolis and Ever Grande suggest terrain enclosure and formal approaches. References are not distributed or copied into the game.

| Settlement | Reference and original design | Changed tiles |
|---|---|---:|
| Village | Littleroot / Oldale — orchard hamlet, dirt lanes, home gardens and lab forecourt | 412 |
| Town | Petalburg / Verdanturf — garden-market town, civic paving and botanical spaces | 497 |
| Mizuhama City | Slateport / Lilycove — harbor paving, canal promenades and sandy waterfront | 1545 |
| Kagehara Town | Fallarbor / Sootopolis — ceremonial spine and memorial garden | 745 |
| Kirisawa Town | Fortree / Petalburg — dry boardwalks, reeds and research commons | 859 |
| Kazehara Village | Fortree / Mossdeep — wind garden commons and planted plots | 870 |
| Reedbank Village | Fortree / Oldale — wooded lanes, timber commons and planted yards | 311 |
| Ishimine City | Rustboro / Sootopolis — stone avenues and mineral courtyards | 1189 |
| Yukimine City | Sootopolis / Ever Grande — snow, stone roads and shelter approaches | 2667 |
| Inaho Village | Verdanturf — original rice rows, dirt lanes and cooperative square | 560 |
| Kawanami Village | Pacifidlog / Dewford — dry boardwalks and boatwright yards | 449 |
| Akebana City | Lavaridge / Fallarbor — geothermal circuit, kiln and market quarters | 1075 |
| Takamine City | Ever Grande / Rustboro — formal stone approach and training courts | 959 |
| Aonagi Town | Verdanturf / Mossdeep — lakeside timber promenade and service square | 737 |

## Verification and boundaries
- Compared 39064 settlement tiles at full and zero progression with production navigation; 12875 material changes; no passability differences. All 30 continuous seams still cross at full progression. Original planner, existing building footprints and doors, NPCs, encounters, restrictions, elevations and links retained. No pending asset selection overridden.
- Added three tests for deterministic design, metadata, passability, seam continuity and runtime wiring; corrected browser geometry expectations to account for intentional settlement paint. New visual evidence pending.
- 11.22.16 corrected screenshot acceptance remains separate; do not mark that phase complete without evidence.
- This pass is material and landscaping redesign, not building relocation or final individual architecture.

## Sequence
- [x] 11.23.1 Reference library, inventory, distinct surface and landscaping designs for 14 settlements.
- [x] 11.23.2 Opening Village, Town and Reedbank: composition and architecture implemented; isolated navigation validation passed; portrait approval pending.
- [ ] 11.23.3 Mizuhama, Kirisawa and Aonagi: waterfronts and wetland streets.
- [ ] 11.23.4 Ishimine, Akebana and Yukimine: mountain and thermal architecture, elevation integration.
- [ ] 11.23.5 Inaho, Kawanami and Kazehara: rice, canal and wind districts.
- [ ] 11.23.6 Kagehara and Takamine: memorial and championship districts.
- [ ] 11.23.7 Full settlement visual acceptance, save migration if needed, gates, doors, transitions and performance.

## 11.23.2 implementation
- Village: move Garden and Riverside cottages toward smaller residential clusters; trim unused road head, garden pockets and research forecourt; retain home, laboratory, Rival, all gates and signs.
- Town: move Market house, Orchard cottage, Townhouse and Gardener cottage into staggered neighborhoods around a landscaped market and Gym forecourt. Retain all service and Gym entrances.
- Reedbank: move Woodworker and Orchard cottages onto previously clear terrain; their old forest-restricted lots stay forested. Add woodland boardwalks and smaller garden spaces; preserve shop and both route connectors.
- 17 existing facades receive original palettes/profiles (13 style families); retain exact native door threshold, animation and interior IDs. Eight cottage doors translate with their lots. 474 additional ground material changes; no NPCs, gates, resources, encounter or elevation edits.
- Isolated production navigation check: 10,688 tile/progression combinations, 360 successful same-chart save recoveries (180 coordinates × 2 progression levels), 17 door round trips and all six opening seams reachable. Recovery is limited to formerly walkable newly obstructed coordinates and never uses gated/restricted cells or endpoints. Added four regression tests and native Continue screenshot/recovery fixtures on both emulated phones. No physical or corrected-image approval claimed.


## Creator-approved restart (supersedes the original sequence above)
- [x] 11.23.1: 42 illustrated A/B/C concepts.
- [x] 11.23.2: creator selection of all fourteen settlements.
- [x] 11.23.3: tile-aligned composition, existing geography preserved.
- [x] 11.23.4: integrate settlement-specific architecture, scenic motifs and established scenery sprites; screenshot approval deferred to 11.23.7.
- [x] 11.23.5: actor/entrance verification and Takamine approach correction.
- [x] 11.23.6: full continuous overworld checks (isolated production-module audit).
- [ ] 11.23.7: visual acceptance, mobile QA and regression workflows (automation implemented; visual/mobile results pending).

| Settlement | Approved | Design |
|---|---|---|
| Village | C | Two Hamlets |
| Town | A | Market Cross |
| Yukimine City | A | Sheltered Court |
| Kazehara Village | C | Observatory Circuit |
| Mizuhama City | C | Canal Neighborhoods |
| Reedbank Village | A | Woodland Lane |
| Kirisawa Town | B | Raised Boardwalk |
| Aonagi Town | C | Garden Byways |
| Kagehara Town | B | Old Quarter |
| Takamine City | B | Training Courts |
| Ishimine City | C | Switchback City |
| Akebana City | B | Kiln Quarter |
| Inaho Village | A | Rice Lane |
| Kawanami Village | C | Canal Walk |

Runtime applies the approved overlay after the previous material and opening passes. 7,726 changed ground tiles, 21 additional building/door relocations; preserve source planner, regional portals, elevations, NPC coordinates, gates, restrictions, encounters, interior IDs and return links. The concept illustrations are not literal geometry: protected canal/terrain shapes and elevation remain unchanged, and candidate lots that cannot safely fit are left in place. No new asset approval assumed.

Isolated production-module comparison: 109 building round trips, 30 seam crossing rules unchanged at low/full progression, 78,128 tile/progression combinations, 1,582 newly blocked previously valid positions recovered, zero newly disconnected previously reachable endpoints. Takamine's two edge arrivals could not reach its building district in the isolated baseline or approved layout; no claim of full navigation acceptance. Full browser/physical mobile and visual fidelity checks remain pending.


## 11.23.4 — approved visual direction
- Fourteen themed architecture palettes; distinct original observatory dome, kiln chimneys, snow roofs, traditional timber and civic profiles, Gym roof motifs and service architecture. Native door artwork and animation remain at the existing threshold.
- Ground artwork: orchard flowers, market paving and botanical beds, harbor/wetland/canal shoreline-facing boardwalk trim, memorial inlay, observatory green edging, alpine court borders, quarry inlay and minerals, rice rows, kiln court inlay, two championship court outlines and lakeside gardens.
- Five existing base scenery sprites (flowerbed, rope coil, stone lantern, fallen log and hay bale) reused only on already-solid terrain. No selection from the pending swipe pool is assumed. No new collision, terrain, actor, interior, encounter, route or progression edits.
- Isolated checks: production JavaScript syntax; all 14 art profiles; 109 building footprints and 436 mocked facade/door frame renders; 1,770 candidate ground-decoration cells (boardwalk trim requires actual neighboring water); five asset paths present in the master manifest. Added automated regression tests. No real browser screenshots or physical device review performed here; visual fidelity against the concept boards remains subject to 11.23.7. Takamine approach issue from 11.23.3 remains open.

## 11.23.5 — actor and entrance verification
- Takamine's two edge arrivals were each isolated on a single tile by pre-existing rock fill. The avenue, two residential side paths, court access and southern cottage walkway now replace 101 unprotected internal rock tiles with stone. Existing signs, building footprints, actors, patrols, doors, regional coordinates, outer border, restrictions and progression requirements are unchanged. No source blueprint or connector edits.
- The approved B / Training Courts layout is retained. Both Ascension Pass seams are traversable in both directions at Badge 8 and reject Badge 7. All nine local building entrances and five exterior actors are reachable from either arrival.
- Isolated production-module tests with authored blueprint and baked connectors: all 14 settlements, 30 arrival seams, 109 building round trips, 66 exterior actors, 53 patrol waypoints, 386 absolute arrival-to-door/actor checks, and 78,128 low/full progression tile checks including 1,582 save recoveries. All five approved-layout test cases passed using a lightweight in-memory test harness against the committed JS modules.
- The actor checks cover initial spawn, waypoint validity, entrance occupancy and adjacent interaction reachability, not every live patrol timing permutation, runtime story overlay, full browser playthrough, screenshots or physical mobile tests. Full continuous overworld and browser/mobile regression checks remain in 11.23.6–7.

## 11.23.6 — continuous overworld verification
- Added four regression cases in tests/hoshino-approved-continuous.test.mjs, using both production settlement composition passes and the baked connectors rather than the unmodified planner.
- All 30 connector paths, 3,118 unique regional connector tiles, and 6,256 bidirectional navigation steps passed with the actual population collision provider and with neither Water Critter nor saddle. Connector surfaces suppress random encounter habitats and tall grass; no outdoor teleport transitions, overlapping connectors, or unintended swimming.
- Verified 39,064 settlement tile projection round trips, all chart perimeter edges (only the 30 registered seams allow crossings), 600 progression/direction combinations, and save/restore at each seam. The actual game motion interpolation and atlas projection maintain one-tile continuous world-space movement across all seams in both directions.
- Verified all 66 authored routes: 1,611 shared regional route-cell seams, 1,604 bidirectional regional crossings and seven seams covered by settlement charts. All 13 indexed cave portals round-trip using their intentional interior transitions.
- All four new test bodies passed in an isolated JavaScript harness against fetched committed source, including extracted production motion/habitat functions. No additional runtime corrections were necessary, and no source planner, approved layout, terrain, asset, progression or connector changes were made in this phase.
- Full browser/Node CI, real rendered transitions, dynamic actor timing, physical mobile performance and visual acceptance are not yet verified; these remain in 11.23.7.

## 11.23.7 — final QA and visual evidence
- The full regression workflow at c66b267 initially passed 492 of 494 tests. Fixed the stale opening-layout cache assertion and made facade theme lookup safe when no navigation object exists. The full regression workflow at 98135f7 then passed all 494 tests (run 48129769085).
- Expanded the actual browser acceptance script to capture all fourteen approved settlements, including those without building relocations, and exercise all thirty registered outdoor seams using native keyboard movement. Both iPhone 13 and Pixel 5 profiles require complete per-settlement and per-seam manifests, nonblank settlement canvases, successful exact fixture restore and adjacent movement without an outdoor transition.
- Expanded the existing Chromium mobile performance test to sample all fourteen approved settlement scenes on both profiles in addition to the seven existing baseline scenes. No settlement, progression, terrain or asset selections changed.
- The expanded performance/acceptance workflows were triggered on commit 461dedc076c7cfb2e4fe06e25c5d85aac0552ca6 (runs 48129810143 and 48129810292). At time of recording, their results and screenshots were not yet available. The full visual acceptance checkbox remains open until actual screenshot review, any required correction/recapture and mobile QA pass. Physical iOS/Android testing is separate and still unverified.
