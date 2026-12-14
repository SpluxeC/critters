# Phase 11.30.1 — remaining drawn-in environment art audit

Date: 2026-12-14. Source baseline: [f937e01](https://github.com/SpluxeC/critters/commit/f937e01032b00fe018b20191c4ccdd541bd41cb0).
Scope reconstruction: the prior 11.30 roadmap was not persisted in the repository. This phase is recorded as a source-level audit and replacement plan for remaining drawn-in environmental artwork, based on the preceding request to identify assets lacking dedicated artwork. This is not a claim that all artwork has been replaced or that a previous unrecorded specification has been recovered.

## Method and classification

Inspected the complete `game.js` and `hoshino-environment-art.js` render paths, their invocation guards, the current repository tree (4,092 entries including directories; not truncated), relevant recent commits, and the existing art standards and 11.28 asset audit. Scope is the active native Hoshino environment renderer, not every legacy prototype, UI element, character or battle effect. Source paths below are anchored to the baseline commit. A filename match is a reuse candidate, not proof of compatible style, alpha, dimensions, provenance, animation registration or visual approval.

* **Drawn primary / conditional**: a recognizable environmental object or material is painted by code in an ordinary render path, sometimes only outside the newer decoration scopes.
* **Fallback**: approved/dedicated sprite path takes precedence; procedural art remains reachable when loading, matching or rendering fails.
* **Composition/effect**: clipping, shadow masks, animation, lighting, neighbor selection and tiny environmental particles are render operations, not necessarily standalone asset gaps.

## Replacement register

| ID | Family | Source evidence (baseline lines) | Existing reuse candidates / required work | Priority |
| --- | --- | --- | --- | --- |
| E01 | Signs and route markers | game.js 6897–6902, 7873–7875; benchmark scopes take precedence | assets/direction-sign.png; assets/outdoor-scenery/outdoor-signpost-*; screen and select consistent readable sign kit | High |
| E02 | Reward chests, closed/opening/open | game.js 6903–6916, 7873–7876 | assets2/interactive-animated/interactive-props/wooden-chest-{closed,opening-1,opening-2,open}.png; preserve existing four-state reward animation and bottom pivot | High |
| E03 | Grass tufts, flowers, resource markers | game.js 6324–6330, 7833, 7878; environment-art 281–304 | assets/grass-tuft-01.png, grass-tuft-02.png, flowerbed-*; keep resources visible and separate from encounter grass | High |
| E04 | Isolated boulders, mineral rocks and specialized solid scenery | game.js 6680–6692, 6891–6896, 7807, 7832 | assets/outdoor-scenery/outdoor-rock-*; root boulder*.png and cave-crystal*.png are candidates; screen thematic alpine, quarry, memorial and thermal variants | High |
| E05 | Outdoor reeds, rice and wetland plants, shell/leaf/mineral details | game.js 7661–7673, 7721–7755, 7523–7535; environment-art 281–304 | assets/rice-gold-01.png, rice-gold-02.png; inspect existing biome decoration pack first; produce missing low-profile transparent variants only | Medium |
| E06 | Submerged reef and water banks | game.js 7675–7687, 7368–7393, 7426–7429 | assets/shore-01.png through shore-12.png; verify suitable modular reef center/cardinal/corner pieces and submerged edge palette | High |
| E07 | Bridges and deck edging | game.js 7405–7414, 7433 | assets/outdoor-scenery/outdoor-bridge-*; create only missing modular deck/edge/approach pieces; no new collision rails | High |
| E08 | Animated waterfalls | game.js 7394–7403, 7556 | assets2/interactive-animated/environment-animated/small-waterfall-flow-1.png through -4.png; assets/pond-waterfall.png; verify cardinal orientation and seam continuity | High |
| E09 | Interactive switches, beacons, miscellaneous mechanisms and detached thresholds | game.js 7864–7867, 7877–7880 | assets2/grass-gym/gym-leaf-switch-01.png and assets2/laboratory/lab-alarm-beacon-134.png are candidates only; need role-specific states; preserve exact interaction and gate semantics | High |
| E10 | Furniture and miscellaneous named props, indoor and outdoor | game.js 7047–7080, 7137–7162, 7852–7855, 7879 | existing residential-furniture, Critter Center, laboratory and outdoor assets; outdoor/other branches can draw procedural prop before trying mapped file; audit asset-first eligibility per name | High |
| E11 | Continuous base terrain material textures | game.js 7301–7358, 7415–7423 | HOSHINO_GROUND_ART references existing ground images, but cached procedural surfaces take precedence; inspect unbordered seamless grass, dirt, road, snow, rock, cave, water and other biome materials; preserve world-space wrapping | Medium |
| E12 | Settlement ornamentation, crop rows, court/inlay markings and ground landmarks | game.js 6645–6670, 7523–7535, 7780–7801 | existing themed decoration art and landscape placements; some older paths are guarded by expanded scopes; prove actual map visibility before producing additional art | Medium |
| E13 | Snow undergrowth and forest floor low vegetation | hoshino-environment-art.js 184–210; game.js 7652–7657, 7828–7830 | dedicated approved shrub path for non-snow shrub plans; snow and low marks still drawn; screen dedicated snow shrubs and undergrowth; maintain solid boundary cue | Medium |

The register contains 13 grouped families, not 13 missing image files. Several groups have reusable existing sprites that are not selected on every path.

## Already implemented on current main — do not regress

| Family | Source / status |
| --- | --- |
| Cliff faces, rims, ledges and stairs | assets/hoshino-cliff-art/v1/cliff-atlas.webp, game.js 6793–6889 and 6978 onward. Six biome rows; approved atlas-first paths; remaining procedural code is fallback. 11.30.2 and 11.30.3 commits already present. |
| Cave mouths | assets/hoshino-cave-art/v1/cave-entrances.webp, game.js 6917–6952; six dedicated variants, fallback only if image unavailable. Cave preload commit uses 11.30.4 label. |
| Tall encounter grass | assets/tall-grass-hd/{green,cold,dry}.png, game.js 6313–6322; dedicated foreground/background animation. |
| Themed trees, buildings, exterior doors | town-art and environment-art modules; sprite-first renderers, legacy procedural facade, door, tree and pine branches remain as fallbacks or unmatched roles. Audit load failures separately before deleting fallback code. |
| Modular fences and approved decoration | existing 11.28.F and 11.28.3–11.28.11 packs and guarded placement modules. Keep approved assets, placement and collision. |

## Keep render operations distinct from missing art

Do not turn dynamic shadow projection, terrain neighbor masks, world-coordinate texture sampling, environmental lighting, fog/weather, water ripple fragments, animation transforms, selection indicators or tiny ambient particles into mandatory image files simply because Canvas draws them. Evaluate seam artwork separately from the composition logic. Ground collision and presentation remain independent.

## Production sequence and acceptance

1. Screen existing approved candidates first (particularly E01–E04, E07–E10). Record asset paths, provenance, native dimensions, frame/anchor, intended role, and visual approval. Do not ship archived or pending-swipe art just because it exists.
2. Replace recognizable props that currently use procedural primaries; retain authored IDs, interaction cells, depth, state transitions and collision. Missing optional decorations may be omitted; essential interactables must remain discoverable during load/failure.
3. For environmental modular artwork, preserve the 32-unit world grid, cardinal joins, biome transitions, elevation and continuous travel. Do not re-author the approved cliff/cave kits in this pass.
4. Verify each changed family with exact asset-path/frame checks, draw-path tests, navigation/save regressions, and real browser screenshots at native and portrait mobile scale. No visual acceptance without explicit review.
5. Record each later implementation independently. This audit authorizes no speculative map or gameplay changes.

## Verification and outstanding work

Source inspection and candidate path existence verified from GitHub at the baseline. The source audit identified both active/conditional procedural paths and fallbacks. No image decode/visual suitability check, browser capture, runtime test, deployment check or owner approval was performed in this phase. Existing later art tests are present (hoshino-cliff-art, hoshino-traversal-art, hoshino-cave-art), but their execution is not asserted here. Full repository clone was unavailable in this session. No game code or art bytes changed.
