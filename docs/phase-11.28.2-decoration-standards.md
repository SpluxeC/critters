# Phase 11.28.2 — artwork gaps and placement standards

Date: 2026-12-13. Input: [11.28.1 source audit](phase-11.28.1-outdoor-audit.md), commit e577e038b59ac9e80e4acc7bf3bddf3a39e6ad0b. Scope is analysis, selection requirements and placement specification; no runtime or map edits. Owner clarification: older artwork is eligible if it matches current art; no programmatically drawn-in scenery; redesign mismatched or missing artwork as needed.

## Evidence and decision states

The source inventories contain 594 outdoor pack records, 461 adjacent candidates and 102 non-door anchors. Anchor categories: other 5, sign 58, hidden 13, container 2, resource 3, furniture 21. Anchor counts are not counts of new artwork. Native Hoshino still uses procedural signs, chests and prop mappings; legacy draw paths do not establish native use. An asset path, editor registration, old review, animation registration or exact correction hash does not prove visual fit, provenance, owner approval or placement. Existing approved themed architecture, tree art and HD reactive grass remain protected.

Use these dispositions:
- **Reuse candidate:** existing file/family covers the role; inspect actual pixels against native art and confirm provenance before selection.
- **Integration gap:** role has existing art candidates, but source audit identifies procedural or missing native rendering. Prefer asset-backed substitution at existing anchors.
- **Unresolved art gap:** no clearly named dedicated candidate in audited inventories; inspect broad families, other repository folders and contributor artwork before generating. Not a repository-wide absence claim.
- **Redesign:** only after inspection establishes mismatch, procedural origin, unusable state/scale, unsuitable provenance, or missing required variant. Original replacement rather than tracing or geometric stand-ins.
- **Protected:** leave established native artwork and geometry alone unless specifically authorized.

## Prioritized gap register

| Priority | Role / current issue | Existing evidence to screen | Disposition |
| --- | --- | --- | --- |
| P0 | Native signs, trail markers, directories and noticeboards | sign (3), signpost (12), noticeboard (10); assets/direction-sign.png | Integration gap; choose readable original sign faces; retain interaction IDs |
| P0 | Benches, planters, memorial lanterns, garden furniture | bench (14), planter (13), lantern (35), stone-lantern (4), garden-bed (10) | Integration gap; map specific roles, no generic drawn fallback |
| P0 | Visible storage containers and resources | assets2/interactive-animated/interactive-props/wooden-chest-closed.png and other chest frames; garden-bed, flowers-grass, basket | Integration gap / resource-specific appearance review; preserve open/harvest state and rewards; hidden anchors stay hidden |
| P1 | Residential vegetation, fences, flowerbeds, everyday yards | shrub (44), flowers-grass (29), foliage (7), fence (16), fence-gate (9), garden-bed (10), clothesline (5) | Reuse candidates; screen connected fence/corner/end variants |
| P1 | Town public spaces, merchant and worker props | fountain (3), market-stall (8), crate (13), barrel (16), basket (7), cart (10), sack (9), well (11) | Reuse candidates; integrate selectively |
| P1 | Mailboxes and rural equipment | assets2/interactive-animated/interactive-props/mailbox-idle.png and state frames; assets/wagon-wheel.png; hay, trough, woodpile | Reuse candidates; do not order new mailbox art yet |
| P1 | Forest floor and route edges | log (19), stump (14), rock (38), foliage (7), assets/mushrooms-brown.png, assets/mushrooms-red.png | Reuse candidates; inspect foliage for fern/roots/branch variants; dedicated ferns or leaf litter unresolved |
| P1 | Waterfront scenery | bridge (27), deck (7), deck-segment (4), water-edge (8), pond (6), assets/lily-pads.png, assets/lily-flowers.png, assets/rope-coil.png, assets/pond-waterfall.png and animated waterfall frames | Reuse candidates; dedicated reeds, nets, anchors, boats and mooring post unresolved |
| P2 | Snowy public props, snowbanks, alpine ground details | protected snowy themed kit, cold HD grass, shrub/rock/woodpile families | Unresolved snow-specific prop variants; do not duplicate established terrain |
| P2 | Wind observation / wind equipment | assets/windmill.png, assets2/interactive-animated/environment-animated/wind-chime-left.png and other frames, banner (3) | Reuse candidates; dedicated wind vane/observation apparatus unresolved |
| P2 | Mining and kiln specialties | cart (10), rock (38), jar (4), woodpile (10), themed quarry/kiln buildings | Unresolved role-specific loaded ore cart, minerals, kiln display, clay supplies, glass sculpture; inspect existing generic assets first |
| P2 | Farming and wetland | assets/rice-gold-01.png, assets/rice-gold-02.png, assets/rice-pale.png; basket, hay, trough, garden-bed, bamboo | Reuse candidates; reed basket and irrigation details need review |
| P2 | Civic / training and traditional culture | shrine (3), torii (3), stone-lantern (4), wall (9), banner (3), gate (10) | Reuse candidates; dedicated training equipment, memorial stones, statues and bicycle rack unresolved; no new mechanics |

Counts are filename family totals, not verified visual variants. Existing 176 proposed variants are coverage targets, not an order or confirmed gap count. No final number of new sprites is justified yet.

## Native anchor and placement contract

1. Render new scenery from original/licensed, visually matching artwork files; no canvas-drawn prop silhouettes, generated geometric SVG placeholders, or procedural illustrations as production scenery. Canvas drawImage, clipping, compositing, lighting, occlusion and existing effects are rendering operations, not substitutes for prop artwork. A PNG containing a procedural placeholder also fails. Do not infer origin solely from extension. Existing native terrain/effects remain unchanged in this phase. Do not remove old assets until actual usage and replacement coverage are verified.
2. For every selected asset, record asset path, SHA, source/license, art review status, role/biome, frame dimensions, logical footprint, anchor, depth/occlusion, passability, animation and fallback policy. Use current themed architecture/trees and HD humans as comparison; consistent three-quarter perspective, crisp pixel clusters, muted material palette, no vector-looking or franchise motifs. Check native zoom and portrait mobile scale. Older art is allowed; date alone is not a rejection criterion.
3. For a replacement, preserve native object ID, coordinates, interaction range, requirements, state, rewards and collision. Use exact existing foot/ground anchor, natural shadow shape, and actor-relative scale; no horizontal stretch. Preload required art before switching renderer. If optional art fails, omit only nonessential decoration; if gameplay-critical art fails, do not promote the replacement until compatible asset-backed fallback and state coverage are verified. Do not hide a gameplay object or change its collision to mask failure.
4. Author noninteractive decorative instances separately from gameplay objects with deterministic stable IDs, chart/world coordinates, layer, footprint and explicit passability; project once at seams. Ground details under feet, solid props sorted by foot Y, approved canopy occlusion over actors. Do not treat the transparent image rectangle as collision. Use only visible ground footprints for any approved blocking placement; prefer nonblocking ground detail or already blocked margins. No new navigation restriction without explicit review.
5. Protect doors and approach tiles, full-width exits, route seams, required path connectivity, ledges/stairs, bridges, water traversal, encounter grass and visible boundary barriers, NPC paths and standing/interact tiles, story gates and reward/hidden-object behavior. Preserve collision topology and save compatibility by default. Validate both travel directions and interaction reachability before promotion.
6. Composition: cluster props around believable activities and edges, with asymmetry and empty space. Suggested starting budget per visible neighborhood: one focal cluster and one or two supporting clusters, typically 2–4 props each, not a mandatory quota. Avoid equal spacing, identical repeated motifs, random rocks on roads, giant open areas or clutter covering doorways. Use low contrast details near routes, distinct landmarks at decisions, clear tall-grass silhouettes. Never fill every tile.
7. Prefer static artwork first. Reuse appropriate existing animation frames only where movement serves place identity; stable pivots, asynchronous deterministic phase, viewport culling, bounded animation counts and reduced-motion static frame. No new weather overlay scope or interaction mechanics. Profile actual frame pacing rather than promise FPS.
8. Require asset-path/provenance checks, footprint/anchor checks, duplicate and overlap detection, native renderer draw trace, no procedural replacement branch in promoted roles, regression checks for routes/doors/saves/interaction, portrait and landscape screenshots with day/night and relevant weather, then owner visual review. Record failures and keep unreleased assets out of production selection.

## Settlement and route composition plan

All fourteen approved layouts are locked. Names below use the authored map labels where applicable; Village = Hinode benchmark, Town = first market town. Proposals are roles/locations, not changed coordinates or approved placements.

| Location | Purposeful decoration | Preserve |
| --- | --- | --- |
| Hinode Village | House garden clusters, flowerbeds, short fences, mailbox, lab-side planter, trail sign and woodpile; green perimeter and selective pink interior trees | Home container, village trail sign, door approaches, exits |
| Town | Market cross stall/crates, shop signs, planters and garden | Directory, garden resource/hidden reward |
| Reedbank | Timber fence, stacked wood, woodland greenery, communal garden | Trail board, berry patch and cache |
| Mizuhama | Harbor barrels, ropes, bench, noticeboard; inspect dock equipment | Pier/crossing access and canal paths |
| Kirisawa | Reed/plant clusters by boardwalk edges, baskets, benches | Raised routes, herbalist garden and survey board |
| Ishimine | Stone planter, ore-cart display, quarry materials | Switchbacks, memorial and mine approach |
| Akebana | Clay jars, workshop wood, kiln and glass-display candidates | Existing workshop supplies and research notice |
| Yukimine | Snow-compatible shrubs, sheltered bench, firewood | Descent and city access |
| Aonagi | Lily pond edge, garden planters, lookout bench | Lake path and shoreline access |
| Inaho | Rice and harvest baskets, field-edge tools and hay | Irrigation routes and seed cache |
| Kawanami | Rope coil, riverside bench and mooring candidate | Dock access and crossing |
| Kazehara | Windmill/chimes, banners and wind-vane candidate | Tunnel, observatory and training access |
| Kagehara | Memorial lanterns, pale flowers, shrine-side props | Memorial approach and checkpoint |
| Takamine | Courtyard benches, banners and training-area props | City approaches and sanctuary notice |

Route 1 benchmark: keep approved road, boundary and tall-grass encounter geometry; test trail-side flower/grass groups, shrub/rock/log clusters on margins and asset-backed existing sign if applicable. Check open travel lane, natural boundaries, transition into Hinode, foreground depth, route direction and reduced motion. Do not invent new anchors or coordinates until phase 11.28.4 source inspection.

Other route passes: woodland/grassland (stumps, shrubs, flowers, mushrooms, logs); wetland/lake/coast (lilies, reeds, shore stones and existing dock art); alpine (snow-appropriate foliage and rocks); volcanic/quarry/desert (sparse appropriate rock, debris and existing signs); agricultural/wind (rice, hay, fences, banners). Use each actual route's authored biome and geometry, not guessed route IDs. Keep the 66 authored routes and regional connectivity unchanged.

## Next phase and acceptance

11.28.3: inspect candidate pixels at in-game scale, establish provenance, select existing assets first, and make a small replacement sheet only for documented failed or genuinely missing roles. First priority is benchmark sign/bench/planter/container and garden/route-edge candidates; do not generate all 176. A benchmark preview and source/runtime checks belong to 11.28.4 before region-wide placement. This phase does not grant approval to every older asset or change live gameplay. Source-inventory reconciliation and document checks only; actual image review, new sprite creation, renderer implementation, browser/device tests and owner acceptance remain outstanding.
