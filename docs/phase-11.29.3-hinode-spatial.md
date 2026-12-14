# 11.29.3 — Hinode spatial redesign, fourth revision

Owner direction: reduce unstructured empty green space, create purposeful neighborhoods and natural boundaries, and give selected homes private backyards accessible only from an interior second door. Keep the improved facade collision unchanged.

## Tile-level design brief

Coordinates are zero-based, inclusive, on the existing 46 × 34 approved Hinode grid.

| Zone | Coordinates | Treatment |
| --- | --- | --- |
| Player home | Building x7–15 y5–9; fence x4 y6–10 and y10 x5–9 | White-fenced side garden and front entrance at (11,9); no repeated rear enclosure. |
| Neighbor cottage | Building x7–14 y13–16 | Open sitting terrace at y17, planted edges and woodland buffer on west. |
| Laboratory | Building x28–39 y5–11 | Preserve civic frontage and door (34,11); woodland buffer to west, x23–26 y4–12. |
| Orchard Green | x31–41 y14–19 | Retain public landscaped square, well and benches; preserve walk-through public connections. |
| Garden cottage | Building x24–31 y23–27 | Front entrance (28,27) unchanged; private brown-fenced kitchen garden x23–28 y19–22. |
| Riverside cottage | Building x35–42 y21–25 | Open/semi-private service yard and natural planting, no identical full fence. |
| Southwest orchard | Candidate rows x6–18 y22–29 | Replace redundant grass with irregular woodland; retain all safe public connections. |
| Southern edge | x27–40 y29–30 | Woodland pockets without narrowing the southern tutorial exit. |
| West/north neighborhood | x4–6 y11–16; x7–19 y4–6 | Small tree buffers separating open residential space. |

### Private kitchen garden

The 6 × 4 outer rectangle (23,19)–(28,22) has 15 brown modular fence tiles. The only gap is (26,22), the rear doorway threshold adjoining the cottage. The eight garden tiles x24–27 y20–21 plus threshold (26,22) form a private navigation zone. Crop rows are at x24,25,27; x26 is a clear aisle. The existing interior front door (7,10) remains unchanged. The new rear interior door (7,0) connects to (26,22) in the village. Both directions use the existing walk-on doorway transition. Movement across the private/public boundary is rejected even if a facade alpha mask opens an adjoining roof tile. Fences use existing cardinal connectivity masks and approved brown artwork. No public gate is added.

### Actual accepted woodland cells (transformed-source baseline)

- Southwest orchard: 60.
- Laboratory buffer: 24.
- Southern edge: 5.
- West neighborhood buffer: 5.
- North residential edge: 4.
- Eastern park edge: 0; candidates retained as walkable/unchanged when protected or needed for connectivity.

The exact accepted coordinate sets are computed by the deterministic guarded patch planner in `hoshino-hinode-spatial.js`. It reserves existing lots, paths, props, NPCs, encounter tiles, gates, elevation and connector overrides, and compares public reachability against the frozen pre-change components across all three capability profiles. Failed broad patches are split into smaller groups. No other settlement is changed by this layer.

## Implementation and verification

Runtime loads this layer after the existing yard and landscape assets are ready. Existing facade alpha collision code and approved building positions are unchanged. A missing atlas leaves the previous layout in place. Existing saves on newly solid woods/fences can recover on legal public tiles in the same map without crossing gates or the private boundary.

Executed transformed-source checks: 98 new forest tiles; 15 brown enclosure segments replacing the old six; nine private tiles; public valid tiles 676→563 (early) and 696→583 (later profiles). All previously connected public endpoints and surviving public tiles remained reachable. All 98 new forest cells matched projected surface samples. Fourteen private boundary edges were blocked; front/rear transitions and both return directions passed; 327 old-save recovery checks passed. Five focused regression cases in `tests/hoshino-hinode-spatial.test.mjs` were evaluated against fetched repository source and passed.

Limitations: these checks used the approved map transforms and source navigation, not actual decoded browser facade masks, live rendering or the full CI suite. The exact accepted forest cells can differ if browser/runtime conditions alter the eligible graph. The rear door is rendered with existing door artwork and needs visual review in context. Phase remains open for owner acceptance; do not expand the design to other settlements yet.

## Fifth revision — house/yard alignment

Owner reported misaligned backyards. The active private garden perimeter is now x24–28/y19–22, entirely behind the cottage's x24–31 footprint. The existing public path at x29 prevents a wider centered fence. Rear threshold is (27,22), one of the two central cottage columns, with a clear x27 aisle. Thirteen brown fence tiles and seven private cells replace the former fifteen/nine. The player home white side rail returns at x7 on y10 instead of continuing across to x9; the open approach remains. No building or public path is moved, no facade collision rules are changed. The older garden fallback is unchanged if the spatial layer cannot activate. Added geometry regression alongside privacy, door round-trip, recovery and connectivity checks. Transformed-source candidate produced 98 woodland cells; actual browser asset rendering and owner acceptance remain unverified.

## Sixth revision — roof overhang collision

Owner requested walkable space behind buildings and beneath overhanging roof sides. Approved settlement facade collision now measures the lower opaque wall band from the same rendered artwork and uses a contiguous ground footprint, not the full roof alpha silhouette. The rear third (rounded to tile rows) of facades at least three tiles high is treated as elevated projection; side clearance follows the wall-band extent at tile-center resolution. The contiguous footprint keeps window holes solid; missing/unusable artwork retains the older conservative collision fallback. Building locations, fence placements, existing door transitions, private garden boundary rules, and depth sorting are unchanged. The rear-depth convention is an estimate, not an artist-authored ground polygon; visual review is required before acceptance. Added synthetic roof/wall and navigation regressions.

## Sixth layout revision — centered rear gardens

After owner confirmed facade collision fixed, moved the player home's white fence and side planting to the north/rear of the home (x6–16/y3, return at x16/y4). The x7–15/y4 rear strip stays walkable with an open west approach. The northern outer woodland boundary is retained. Expanded the Garden cottage's brown private enclosure across its complete x24–31 width, with 19 fence segments and 13 private cells. The rear threshold remains (27,22), and the new planting has an open central aisle. Shifted the short public lane to x32–34/y18–22 to avoid a laterally offset yard. Both homes, all door links, and facade ground collision are unchanged; unfenced homes and public park retain their distinct layouts. The existing guarded spatial transformation rolls back if public connectivity changes. All six focused spatial regression cases passed using fetched repository source in a JavaScript harness, including both rear approaches, projected lane terrain, private boundary crossings, door round trips, and old-save recovery. Full CI and browser-rendered visual acceptance remain unverified; changes are scoped to Hinode's active spatial layer.

## Seventh layout revision — rear wall attachment

Owner screenshot showed a walkable public strip between Garden cottage and its private garden, and a freestanding door on the southern fence. The private garden now spans x25–30/y20–24, including the two roof-overhang rows, with a rear threshold at (27,24), immediately north of the solid rear wall at y25. Twenty brown fence segments form only the north and side boundaries, returning to the cottage's ground footprint at y25; the house replaces the former south fence. The existing crop beds and central aisle remain. The exterior rear door is drawn with its owning facade before the roof, and is excluded from the standalone endpoint draw loop. The decoded building collision mask is preserved unchanged; only the known private rear passage has a scoped fallback when no mask was available. The spatial transformation rolls back if required ground-mask cells or public connectivity are unavailable. All six focused regression cases passed in source harnesses with both the scoped fallback and a simulated decoded ground footprint; the latter retained the original collision-mask object. Full browser-rendered acceptance and CI remain outstanding.

## 11.29.3j — world-wide front entrance visibility

Owner requested removal of the tall trees hiding the Garden cottage front door, then expanded the scope to the entire map. Added a shared projected-world canopy/door overlap rule to both settlement and regional forest render paths. Only foreground trees with overlapping conservative sprite bounds are replaced by existing low shrub understory, with no tree shadow. Impassable terrain, route borders, encounters, facades, and private rear-door geometry are unchanged. Rear-facing doors are intentionally excluded.

Source audit of the transformed world covered 34 detail maps, all 14 approved settlements, and 126 projected outdoor endpoints (109 buildings, 4 facilities, 13 cave entrances). Identified 23 candidate canopies across 11 entrances: Hinode Garden cottage (3); Komorebi Critter Center (1) and Critter Shop (1); Reedbank Reed cottage (5), Riverside cottage (3), Trail supply shop (1); Kirisawa Critter Shop (1), Reed worker house (3), East bank house (3); Aonagi Ranger home (1); Takamine East ridge home (1). Counts are conservative geometric candidates, not browser pixel measurements; existing decoration and runtime conditions may reduce the number of visible replacements. Three focused regression cases passed in the fetched-source JS harness, including the three Hinode candidates and unchanged collision. Browser visual acceptance and full Node/CI execution remain outstanding. Runtime cache keys updated.
