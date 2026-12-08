# Hoshino 11.23 — Settlement redesign
Status: 11.23.1 settlement surface and landscaping pass implemented for all 14 settlements; browser visual acceptance pending.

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
- [ ] 11.23.2 Opening Village, Town and Reedbank: individual building composition and portrait approval.
- [ ] 11.23.3 Mizuhama, Kirisawa and Aonagi: waterfronts and wetland streets.
- [ ] 11.23.4 Ishimine, Akebana and Yukimine: mountain and thermal architecture, elevation integration.
- [ ] 11.23.5 Inaho, Kawanami and Kazehara: rice, canal and wind districts.
- [ ] 11.23.6 Kagehara and Takamine: memorial and championship districts.
- [ ] 11.23.7 Full settlement visual acceptance, save migration if needed, gates, doors, transitions and performance.
